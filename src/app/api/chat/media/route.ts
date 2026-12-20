import crypto from "node:crypto";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { ChatMessage, ChatRoom } from "@/lib/db/models/chat.model";
import { canEditRoomAvatar, canRead, canWrite, postChatMessage, revealsDeleted } from "@/lib/chat/core";
import { checkRateLimit } from "@/lib/rate-limit";
import { getDownloadPresignedUrl, getUploadPresignedUrl, uploadBuffer } from "@/lib/storage/r2";
import { User } from "@/lib/db/models/user.model";
import { isPremium } from "@/lib/premium";
import { chatFileLimit, cleanFileName, fileExt, formatFileSize, isBlockedFile } from "@/lib/chat/files";

// Chat media: ovozli xabar, rasm va dumaloq video xabar.
// Dumaloq video (60 s gacha) server xotirasidan o'tmaydi: POST JSON {action:"note-sign"} → imzolangan havola, brauzer
// omborga to'g'ridan-to'g'ri yuklaydi → {action:"note"} xabarni yaratadi. Fayllar chat/note/ ostida (30 kunda o'chadi).
// POST (multipart): room, kind = "voice" | "image", file, voice uchun duration, rasm uchun width/height/caption/replyTo.
// GET ?m=<xabar id> — ruxsat tekshirilib, vaqtinchalik (10 daqiqalik) havolaga yo'naltiriladi.
// Guruh rasmi: POST kind = "avatar" (file; bo'sh bo'lsa — o'chiriladi), GET ?room=<id> — chat/avatar/ ostida (o'chmaydi).
// Fayllar chat/voice/ va chat/img/ ostida; 30 kundan keyin kunlik cron o'chiradi (xabarlar ham 30 kunda o'chadi).
// Fayl (hujjat, arxiv, kod): kind = "file" — o'quvchi 2 MB, Premium 5 MB, ustoz 10 MB; chat/file/ ostida, 30 kunda o'chadi;
// yuklab olinadi (brauzerda ochilmaydi — HTML/SVG sayt nomidan ishga tushmasin).
export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

const VOICE_MAX_BYTES = 3 * 1024 * 1024;
const VOICE_MAX_SECONDS = 120;
const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
/** Guruh rasmi brauzerda 256 px ga kichraytirib yuboriladi */
const AVATAR_MAX_BYTES = 1024 * 1024;
const VOICE_TYPES: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/aac": "aac", "audio/mpeg": "mp3", "audio/x-m4a": "m4a" };
const NOTE_MAX_BYTES = 12 * 1024 * 1024;
const NOTE_MAX_SECONDS = 60;
const NOTE_TYPES: Record<string, string> = { "video/webm": "webm", "video/mp4": "mp4" };
const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif" };

const err = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });

/** Fayl haqiqatan rasmmi — birinchi baytlar bo'yicha (brauzer yuborgan turga ishonilmaydi) */
function sniffImage(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (b.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  return null;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return err("Qayta kiring", 401);
  const rate = checkRateLimit(`chat_media_${user.userId}`, 12, 60_000);
  if (!rate.allowed) return err(`Juda tez. ${rate.resetInSeconds} soniyadan keyin`, 429);
  try {
    if (req.headers.get("content-type")?.includes("application/json")) return videoNote(req, user);
    const form = await req.formData();
    const roomId = String(form.get("room") ?? "");
    const kind = String(form.get("kind") ?? "voice");
    const file = form.get("file");
    if (!mongoose.isValidObjectId(roomId)) return err("Suhbat topilmadi", 404);
    if (kind === "avatar") return setAvatar(roomId, file, user);
    if (!(file instanceof Blob) || file.size === 0) return err("Fayl bo'sh");
    // Fayl hajmi yuklashdan oldin tekshiriladi (o'quvchi — 2 MB, Premium — 5 MB, ustoz — 10 MB)
    let fileLimit = 0;
    if (kind === "file") {
      await connectToDatabase();
      const me = user.role === "student" ? await User.findById(user.userId).select("premiumUntil").lean() : null;
      fileLimit = chatFileLimit(user.role, isPremium(me?.premiumUntil));
      if (file.size > fileLimit)
        return err(
          user.role === "student" && fileLimit < chatFileLimit("student", true)
            ? `Fayl juda katta: ${formatFileSize(fileLimit)} gacha (Premium bilan ${formatFileSize(chatFileLimit("student", true))} gacha)`
            : `Fayl juda katta: ${formatFileSize(fileLimit)} gacha`
        );
    }
    const v = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).select("kind groupId members onlyAdmins ownerId admins hiddenAt hiddenBy").lean();
    if (!room || !canRead(room, v)) return err("Suhbat topilmadi", 404);
    // Yozish huquqi yuklashdan OLDIN tekshiriladi (omborga keraksiz fayl tushmasin)
    if (!canWrite(room, v)) return err("Bu suhbatga yoza olmaysiz", 403);
    const body = Buffer.from(await file.arrayBuffer());
    const replyToId = String(form.get("replyTo") ?? "") || null;

    if (kind === "file") {
      const name = cleanFileName(file instanceof File ? file.name : String(form.get("name") ?? "fayl"));
      if (isBlockedFile(name)) return err("Bu turdagi faylni (dastur, o'rnatuvchi) yuborib bo'lmaydi");
      const ext = fileExt(name);
      const mime = (file.type || "application/octet-stream").split(";")[0].trim().toLowerCase().slice(0, 100);
      const caption = String(form.get("caption") ?? "").trim().slice(0, 1000);
      const key = `chat/file/${roomId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}${ext ? `.${ext}` : ""}`;
      // Omborda brauzer ochmaydigan tur bilan saqlanadi (asl turi — xabarda)
      await uploadBuffer({ key, body, contentType: "application/octet-stream" });
      const r = await postChatMessage(roomId, v, { text: caption, file: { key, name, mime, size: file.size }, replyToId });
      if (!r.ok) return err(r.error, 403);
      return NextResponse.json({ success: true, data: r.item }, { headers: NO_STORE });
    }

    if (kind === "image") {
      if (file.size > IMAGE_MAX_BYTES) return err("Rasm juda katta (4 MB gacha)");
      const mime = sniffImage(body);
      if (!mime) return err("Faqat JPG, PNG, WEBP yoki GIF rasm yuborish mumkin");
      const width = Math.min(10_000, Math.max(1, Math.round(Number(form.get("width")) || 1)));
      const height = Math.min(10_000, Math.max(1, Math.round(Number(form.get("height")) || 1)));
      const caption = String(form.get("caption") ?? "").trim().slice(0, 1000);
      const key = `chat/img/${roomId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${IMAGE_TYPES[mime]}`;
      await uploadBuffer({ key, body, contentType: mime });
      const r = await postChatMessage(roomId, v, { text: caption, image: { key, mime, width, height, size: file.size }, replyToId });
      if (!r.ok) return err(r.error, 403);
      return NextResponse.json({ success: true, data: r.item }, { headers: NO_STORE });
    }

    const duration = Math.round(Number(form.get("duration")) || 0);
    if (file.size > VOICE_MAX_BYTES) return err("Ovozli xabar juda katta (3 MB gacha)");
    if (duration < 1 || duration > VOICE_MAX_SECONDS) return err("Ovozli xabar 1 soniyadan 2 daqiqagacha bo'lsin");
    const mime = (file.type || "").split(";")[0].trim().toLowerCase();
    const ext = VOICE_TYPES[mime];
    if (!ext) return err("Bu audio turi qo'llanmaydi");
    const key = `chat/voice/${roomId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${ext}`;
    await uploadBuffer({ key, body, contentType: mime });
    const r = await postChatMessage(roomId, v, { voice: { key, mime, duration, size: file.size }, replyToId });
    if (!r.ok) return err(r.error, 403);
    return NextResponse.json({ success: true, data: r.item }, { headers: NO_STORE });
  } catch (e) {
    console.error("Chat media upload error:", e);
    return err("Faylni yuborib bo'lmadi", 500);
  }
}

type Viewer = { userId: string; role: "mentor" | "student"; groupId?: string | null; fullName: string };

/** Dumaloq video xabar: avval imzolangan havola, keyin (yuklangach) xabar */
async function videoNote(req: NextRequest, user: Viewer) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const roomId = String(body.room ?? "");
  if (!mongoose.isValidObjectId(roomId)) return err("Suhbat topilmadi", 404);
  const mime = String(body.mime ?? "").split(";")[0].trim().toLowerCase();
  const ext = NOTE_TYPES[mime];
  if (!ext) return err("Bu video turi qo'llanmaydi");
  const duration = Math.round(Number(body.duration) || 0);
  if (duration < 1 || duration > NOTE_MAX_SECONDS) return err("Video xabar 1 soniyadan 1 daqiqagacha bo'lsin");
  const size = Number(body.size);
  if (!Number.isInteger(size) || size <= 0) return err("Fayl bo'sh");
  if (size > NOTE_MAX_BYTES) return err("Video juda katta (12 MB gacha)");
  const v = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
  await connectToDatabase();
  const room = await ChatRoom.findById(roomId).select("kind groupId members onlyAdmins ownerId admins hiddenAt hiddenBy").lean();
  if (!room || !canRead(room, v)) return err("Suhbat topilmadi", 404);
  if (!canWrite(room, v)) return err("Bu suhbatga yoza olmaysiz", 403);
  const prefix = `chat/note/${roomId}/${user.userId}-`;
  if (body.action === "note-sign") {
    const key = `${prefix}${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${ext}`;
    const { uploadUrl } = await getUploadPresignedUrl({ key, contentType: mime, contentLength: size, skipTypeCheck: true });
    return NextResponse.json({ success: true, data: { uploadUrl, key } }, { headers: NO_STORE });
  }
  if (body.action !== "note") return err("Noto'g'ri so'rov");
  const key = String(body.key ?? "");
  // Kalit faqat shu odam shu suhbat uchun imzolagan bo'lishi mumkin
  if (!key.startsWith(prefix) || key.includes("..") || !key.endsWith(`.${ext}`)) return err("Fayl topilmadi");
  const replyToId = typeof body.replyTo === "string" && body.replyTo ? body.replyTo : null;
  const r = await postChatMessage(roomId, v, { videoNote: { key, mime, duration, size }, replyToId });
  if (!r.ok) return err(r.error, 403);
  return NextResponse.json({ success: true, data: r.item }, { headers: NO_STORE });
}

/** Guruh rasmini qo'yish yoki (fayl bo'lmasa) olib tashlash */
async function setAvatar(roomId: string, file: FormDataEntryValue | null, user: { userId: string; role: "mentor" | "student"; groupId?: string | null; fullName: string }) {
  await connectToDatabase();
  const room = await ChatRoom.findById(roomId).select("kind groupId members ownerId admins").lean();
  const v = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
  if (!room || !canRead(room, v)) return err("Suhbat topilmadi", 404);
  if (!canEditRoomAvatar(room, v)) return err("Guruh rasmini faqat egasi, admini yoki ustoz o'zgartiradi", 403);
  if (!(file instanceof Blob) || file.size === 0) {
    await ChatRoom.updateOne({ _id: room._id }, { $set: { avatar: null } });
    return NextResponse.json({ success: true, data: { avatar: null } }, { headers: NO_STORE });
  }
  if (file.size > AVATAR_MAX_BYTES) return err("Rasm juda katta (1 MB gacha)");
  const body = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(body);
  if (!mime || mime === "image/gif") return err("Faqat JPG, PNG yoki WEBP rasm");
  const key = `chat/avatar/${roomId}/${Date.now()}-${crypto.randomBytes(6).toString("base64url")}.${IMAGE_TYPES[mime]}`;
  await uploadBuffer({ key, body, contentType: mime });
  const at = Date.now();
  await ChatRoom.updateOne({ _id: room._id }, { $set: { avatar: { key, v: at } } });
  return NextResponse.json({ success: true, data: { avatar: `/api/chat/media?room=${roomId}&v=${at}` } }, { headers: NO_STORE });
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return err("Qayta kiring", 401);
  const roomParam = req.nextUrl.searchParams.get("room");
  if (roomParam) {
    if (!mongoose.isValidObjectId(roomParam)) return err("Topilmadi", 404);
    await connectToDatabase();
    const room = await ChatRoom.findById(roomParam).select("kind groupId members avatar hiddenAt").lean();
    const v = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
    if (!room?.avatar?.key || !canRead(room, v)) return err("Topilmadi", 404);
    const url = await getDownloadPresignedUrl({ key: room.avatar.key, expiresInSeconds: 3600 });
    // Manzilda versiya (v) bor — rasm o'zgarsa manzil ham o'zgaradi, shuning uchun uzoqroq keshlanadi
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, max-age=1800" } });
  }
  const id = req.nextUrl.searchParams.get("m") ?? "";
  if (!mongoose.isValidObjectId(id)) return err("Topilmadi", 404);
  await connectToDatabase();
  const msg = await ChatMessage.findById(id).select("roomId voice videoNote image file deletedAt").lean();
  const key = msg?.image?.key ?? msg?.voice?.key ?? msg?.videoNote?.key ?? msg?.file?.key;
  if (!msg || !key) return err("Topilmadi", 404);
  const room = await ChatRoom.findById(msg.roomId).select("kind groupId members hiddenAt hiddenBy").lean();
  const v = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
  if (!room || !canRead(room, v)) return err("Topilmadi", 404);
  // O'chirilgan xabar fayli — faqat ustoz kuzatuvida
  if (msg.deletedAt && !revealsDeleted(room, v)) return err("Topilmadi", 404);
  // Fayl — asl nomi bilan yuklab olinadi (brauzerda ochilmaydi)
  const url = await getDownloadPresignedUrl({ key, expiresInSeconds: 600, ...(msg.file?.key ? { downloadName: msg.file.name } : {}) });
  // Brauzer bir xil xabarni 5 daqiqa qayta so'ramasin (havola 10 daqiqa amal qiladi)
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, max-age=300" } });
}
