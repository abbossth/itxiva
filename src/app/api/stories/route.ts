import crypto from "node:crypto";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { STORIES_PER_DAY, STORY_TTL_MS, Story } from "@/lib/db/models/story.model";
import { isPremium } from "@/lib/premium";
import { checkRateLimit } from "@/lib/rate-limit";
import { getDownloadPresignedUrl, uploadBuffer } from "@/lib/storage/r2";

// Storis/instant rasmi. POST (multipart): kind = "story" | "instant", file, caption — faqat Premium (ustoz — har doim).
// GET ?s=<id> — muddati o'tmagan bo'lsa, vaqtinchalik havolaga yo'naltiriladi. Fayllar stories/ ostida, kunlik cron o'chiradi.
export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const err = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });

function sniffImage(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return err("Tizimga kiring", 401);
  const rate = checkRateLimit(`story_${user.userId}`, 6, 60_000);
  if (!rate.allowed) return err("Juda tez — birozdan keyin", 429);
  try {
    const form = await req.formData();
    const kind = String(form.get("kind") ?? "story") === "instant" ? "instant" : "story";
    const file = form.get("file");
    if (!(file instanceof File)) return err("Rasm tanlanmadi");
    if (file.size > MAX_BYTES) return err("Rasm juda katta (4 MB gacha)");
    await connectToDatabase();
    if (user.role !== "mentor") {
      const me = await User.findById(user.userId).select("premiumUntil").lean();
      if (!isPremium(me?.premiumUntil)) return err("Storis — IT Xiva Premium egalari uchun", 403);
    }
    const today = await Story.countDocuments({ userId: user.userId, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
    if (today >= STORIES_PER_DAY) return err(`Bir kunda ko'pi bilan ${STORIES_PER_DAY} ta storis`);
    const body = Buffer.from(await file.arrayBuffer());
    const mime = sniffImage(body);
    if (!mime) return err("Faqat JPG, PNG yoki WEBP rasm");
    const caption = String(form.get("caption") ?? "").replace(/\s+/g, " ").trim().slice(0, 150);
    const key = `stories/${user.userId}/${Date.now()}-${crypto.randomBytes(9).toString("base64url")}.${TYPES[mime]}`;
    await uploadBuffer({ key, body, contentType: mime });
    const s = await Story.create({ userId: user.userId, kind, key, mime, caption: kind === "instant" ? "" : caption, expiresAt: new Date(Date.now() + STORY_TTL_MS) });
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
  const s = await Story.findOne({ _id: id, expiresAt: { $gt: new Date() } }).select("key kind userId views").lean();
  if (!s) return err("Topilmadi", 404);
  // Instant — bir marta: ko'rilganidan bir daqiqa o'tgach qayta ochilmaydi (egasi va ustoz — har doim)
  if (s.kind === "instant" && user.role !== "mentor" && String(s.userId) !== user.userId) {
    const seen = s.views.find((x) => String(x.userId) === user.userId);
    if (seen && Date.now() - new Date(seen.at).getTime() > 60_000) return err("Instant faqat bir marta ko'riladi", 404);
  }
  const url = await getDownloadPresignedUrl({ key: s.key });
  return NextResponse.redirect(url, { status: 302, headers: NO_STORE });
}
