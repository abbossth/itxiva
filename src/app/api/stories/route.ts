import crypto from "node:crypto";
import { dateFromKey, toDateKey } from "@/lib/schedule";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import type { SessionPayload } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import {
  INSTANTS_PER_DAY,
  INSTANT_REOPEN_MS,
  STORIES_PER_DAY,
  STORY_TTL_MS,
  STORY_VIDEO_MAX_BYTES,
  STORY_VIDEO_MAX_S,
  STORY_MENTIONS_MAX,
  STORY_VIDEO_TYPES,
  Story,
  canSeeStory,
  instantOpenedAt,
  isStoryThumb,
  type StoryKind,
} from "@/lib/db/models/story.model";
import { dropFeed } from "@/lib/stories-feed";
import { Follow } from "@/lib/db/models/follow.model";
import { isPremium } from "@/lib/premium";
import { checkRateLimit } from "@/lib/rate-limit";
import { getDownloadPresignedUrl, getUploadPresignedUrl, uploadBuffer } from "@/lib/storage/r2";
import { sendDirect } from "@/lib/chat/direct";

// Storis / instant: faqat Premium (ustoz — har doim). Kuniga storis — 5 ta, instant — 10 ta.
// Rasm: POST multipart (kind, file, caption, audience, allow, hide) — brauzerda siqilgan, server tekshirib omborga yozadi.
// Tezkor yo'l (sayt shuni ishlatadi): rasm ham, video ham (storis — 20 s, instant — 10 s gacha) server xotirasidan o'tmaydi —
// POST JSON {action:"sign"} imzolangan havola beradi, brauzer to'g'ridan-to'g'ri omborga yuklaydi, {action:"create"} yozuv yaratadi.
// GET ?s=<id> — ko'rishga ruxsat bo'lsa, vaqtinchalik havolaga yo'naltiriladi (sayt tasmadagi to'g'ridan-to'g'ri havolani ishlatadi). Fayllar stories/ ostida, kunlik cron o'chiradi.
export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const err = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });

function sniffImage(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

/** Premium va kunlik limit; xato bo'lsa — javob */
async function gate(user: SessionPayload, kind: StoryKind): Promise<NextResponse | null> {
  if (user.role !== "mentor") {
    const me = await User.findById(user.userId).select("premiumUntil").lean();
    if (!isPremium(me?.premiumUntil)) return err("Storis — IT Xiva Premium egalari uchun", 403);
  }
  // Sanoq — bugungi kun (Toshkent) boshidan: 23:59:59 dan keyin yana noldan
  const today = await Story.countDocuments({ userId: user.userId, kind, createdAt: { $gte: dateFromKey(toDateKey()) } });
  const cap = kind === "instant" ? INSTANTS_PER_DAY : STORIES_PER_DAY;
  if (today >= cap) return err(`Bir kunda ko'pi bilan ${cap} ta ${kind === "instant" ? "instant" : "storis"}`);
  return null;
}

type Get = (name: string) => unknown;
/** Auditoriya: hamma (sukut), o'z guruhim yoki tanlanganlar; hide — shulardan yashirish */
function audienceOf(get: Get, user: SessionPayload) {
  const ids = (name: string) => {
    const raw = get(name);
    const list = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(",");
    return [...new Set(list.map((x) => x.trim()).filter((x) => mongoose.isValidObjectId(x) && x !== user.userId))].slice(0, 300);
  };
  const raw = String(get("audience") ?? "all");
  let audience: "all" | "followers" | "group" | "custom" = raw === "followers" || raw === "group" || raw === "custom" ? raw : "all";
  if (audience === "group" && !user.groupId) audience = "all";
  const allowIds = audience === "custom" ? ids("allow") : [];
  if (audience === "custom" && allowIds.length === 0) return null;
  return { audience, groupId: audience === "group" ? user.groupId : null, allowIds, hideIds: audience === "custom" ? [] : ids("hide") };
}

/** Belgilanganlar (@): mavjud foydalanuvchilar, o'zi emas, ko'pi bilan 10 ta */
async function mentionsOf(raw: unknown, user: SessionPayload) {
  const list = Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(",");
  const ids = [...new Set(list.map((x) => x.trim()).filter((x) => mongoose.isValidObjectId(x) && x !== user.userId))].slice(0, STORY_MENTIONS_MAX);
  if (!ids.length) return [];
  const users = await User.find({ _id: { $in: ids } }).select("fullName").lean();
  return users.map((u) => ({ userId: u._id, name: u.fullName }));
}

/** Belgilanganlarga shaxsiy xabar (fonda; xatolar joylashga ta'sir qilmaydi) */
function tellMentioned(user: SessionPayload, kind: StoryKind, mentions: { userId: mongoose.Types.ObjectId }[]) {
  if (!mentions.length) return;
  const me = { userId: user.userId, role: user.role, groupId: user.groupId ?? null, fullName: user.fullName };
  const text = kind === "instant" ? "⚡ Sizni instantimda belgiladim — chatdagi o'ng o'rtadagi kvadratchada" : "📸 Sizni storisimda belgiladim — chat tepasidagi storislarda";
  void Promise.allSettled(mentions.map((m) => sendDirect(me, String(m.userId), text))).catch(() => {});
}

const kindOf = (v: unknown): StoryKind => (String(v ?? "story") === "instant" ? "instant" : "story");
const captionOf = (kind: StoryKind, v: unknown) => (kind === "instant" ? "" : String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 150));

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return err("Tizimga kiring", 401);
  const rate = checkRateLimit(`story_${user.userId}`, 10, 60_000);
  if (!rate.allowed) return err("Juda tez — birozdan keyin", 429);
  try {
    // Video: imzolash va yozuv yaratish (fayl serverdan o'tmaydi)
    if (req.headers.get("content-type")?.includes("application/json")) {
      const body = (await req.json()) as Record<string, unknown>;
      const kind = kindOf(body.kind);
      const type = String(body.contentType ?? "");
      const image = Boolean(IMAGE_TYPES[type]);
      const ext = image ? IMAGE_TYPES[type] : STORY_VIDEO_TYPES[type];
      if (!ext) return err("Faqat rasm (JPG, PNG, WEBP) yoki video (MP4, WEBM, MOV)");
      const duration = image ? 0 : Number(body.duration);
      if (!image && (!Number.isFinite(duration) || duration <= 0)) return err("Video uzunligi aniqlanmadi");
      if (!image && duration > STORY_VIDEO_MAX_S[kind] + 0.5) return err(`Video ${STORY_VIDEO_MAX_S[kind]} soniyadan oshmasin`);
      await connectToDatabase();
      const blocked = await gate(user, kind);
      if (blocked) return blocked;
      const aud = audienceOf((n) => body[n], user);
      if (!aud) return err("Kimga ko'rsatishni tanlang");

      if (body.action === "sign") {
        const size = Number(body.size);
        if (!Number.isInteger(size) || size <= 0) return err("Video hajmi noto'g'ri");
        if (image && size > IMAGE_MAX_BYTES) return err("Rasm juda katta (4 MB gacha)");
        if (!image && size > STORY_VIDEO_MAX_BYTES[kind]) return err(`Video juda katta (${STORY_VIDEO_MAX_BYTES[kind] / 1024 / 1024} MB gacha)`);
        const key = `stories/${user.userId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${ext}`;
        const { uploadUrl } = await getUploadPresignedUrl({ key, contentType: type, contentLength: size, skipTypeCheck: true });
        return NextResponse.json({ success: true, data: { uploadUrl, key } }, { headers: NO_STORE });
      }
      if (body.action === "create") {
        const key = String(body.key ?? "");
        if (!key.startsWith(`stories/${user.userId}/`) || key.includes("..") || !key.endsWith(`.${ext}`)) return err("Fayl topilmadi");
        const mentions = await mentionsOf(body.mentions, user);
        const tagged = new Set(mentions.map((m) => String(m.userId)));
        const s = await Story.create({
          userId: user.userId,
          kind,
          key,
          mime: type,
          media: image ? "image" : "video",
          duration: image ? null : Math.round(duration * 10) / 10,
          caption: captionOf(kind, body.caption),
          ...aud,
          // Belgilangan odamdan yashirib bo'lmaydi
          hideIds: aud.hideIds.filter((id) => !tagged.has(String(id))),
          thumb: isStoryThumb(body.thumb) ? body.thumb : "",
          mentions,
          expiresAt: new Date(Date.now() + STORY_TTL_MS),
        });
        dropFeed();
        tellMentioned(user, kind, mentions);
        return NextResponse.json({ success: true, data: { id: String(s._id) } }, { headers: NO_STORE });
      }
      return err("Noto'g'ri so'rov");
    }

    // Rasm
    const form = await req.formData();
    const kind = kindOf(form.get("kind"));
    const file = form.get("file");
    if (!(file instanceof File)) return err("Rasm tanlanmadi");
    if (file.size > IMAGE_MAX_BYTES) return err("Rasm juda katta (4 MB gacha)");
    await connectToDatabase();
    const blocked = await gate(user, kind);
    if (blocked) return blocked;
    // Auditoriya yuklashdan oldin tekshiriladi (omborga keraksiz fayl tushmasin)
    const aud = audienceOf((n) => form.get(n), user);
    if (!aud) return err("Kimga ko'rsatishni tanlang");
    const buf = Buffer.from(await file.arrayBuffer());
    const mime = sniffImage(buf);
    if (!mime) return err("Faqat JPG, PNG yoki WEBP rasm");
    const key = `stories/${user.userId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${IMAGE_TYPES[mime]}`;
    await uploadBuffer({ key, body: buf, contentType: mime });
    const s = await Story.create({ userId: user.userId, kind, key, mime, media: "image", caption: captionOf(kind, form.get("caption")), ...aud, expiresAt: new Date(Date.now() + STORY_TTL_MS) });
    dropFeed();
    return NextResponse.json({ success: true, data: { id: String(s._id) } }, { headers: NO_STORE });
  } catch (e) {
    console.error("Story upload error:", e);
    return err("Yuklab bo'lmadi", 500);
  }
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return err("Tizimga kiring", 401);
  const id = req.nextUrl.searchParams.get("s");
  if (!id || !mongoose.isValidObjectId(id)) return err("Topilmadi", 404);
  await connectToDatabase();
  // Faqat shu ko'ruvchining ko'rish yozuvi olinadi (butun ro'yxat emas)
  const s = await Story.findOne({ _id: id, expiresAt: { $gt: new Date() } })
    .select({ key: 1, kind: 1, userId: 1, audience: 1, groupId: 1, allowIds: 1, hideIds: 1, mentions: 1, views: { $elemMatch: { userId: new mongoose.Types.ObjectId(user.userId) } }, opened: { $elemMatch: { userId: new mongoose.Types.ObjectId(user.userId) } } })
    .lean();
  const following = s?.audience === "followers" && String(s.userId) !== user.userId && user.role !== "mentor" ? new Set((await Follow.exists({ followerId: user.userId, followeeId: s.userId })) ? [String(s.userId)] : []) : undefined;
  if (!s || !canSeeStory(s, user, following)) return err("Topilmadi", 404);
  // Instant — bir marta (ustozga ham): ochilganidan bir daqiqa o'tgach qayta ochilmaydi; egasi — har doim
  if (s.kind === "instant" && String(s.userId) !== user.userId) {
    const seen = instantOpenedAt(s, user.userId);
    if (seen && Date.now() - seen.getTime() > INSTANT_REOPEN_MS) return err("Instant faqat bir marta ko'riladi", 404);
  }
  const url = await getDownloadPresignedUrl({ key: s.key, expiresInSeconds: 600 });
  // Shu brauzer bir necha daqiqa qayta so'ramaydi (instant — 1 daqiqa)
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": `private, max-age=${s.kind === "instant" ? 60 : 540}` } });
}
