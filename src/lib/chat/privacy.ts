import mongoose from "mongoose";
import { User } from "@/lib/db/models/user.model";
import { isPremium } from "@/lib/premium";

// Chat maxfiyligi: o'quvchi o'zi boshqaradi, lekin ustozga ta'sir qilmaydi — ustoz o'qiganini, onlaynligini va
// «yozmoqda»ni har doim ko'radi, shaxsiy yoza oladi va guruhga qo'sha oladi.

export type ChatAllow = "all" | "group" | "none";
export const CHAT_ALLOW: ChatAllow[] = ["all", "group", "none"];
export const isChatAllow = (v: unknown): v is ChatAllow => typeof v === "string" && (CHAT_ALLOW as string[]).includes(v);

type PremiumLike = { role?: string; premiumUntil?: Date | string | null };
const premiumOn = (u: PremiumLike, now: number) => u.role === "mentor" || isPremium(u.premiumUntil, now);

/** Onlayn holatini yashirgan (sozlama yoqilgan va Premium faol) */
export const hidesOnline = (u: PremiumLike & { chatHideOnline?: boolean }, now = Date.now()) => Boolean(u.chatHideOnline) && premiumOn(u, now);

/** «Yozmoqda»ni yashirgan — har 3 soniyada so'ralmasligi uchun bir daqiqa keshda */
const typingCache = new Map<string, { at: number; hidden: boolean }>();
export async function hidesTyping(userId: string, now = Date.now()): Promise<boolean> {
  const hit = typingCache.get(userId);
  if (hit && now - hit.at < 60_000) return hit.hidden;
  const u = await User.findById(userId).select("role premiumUntil chatHideTyping").lean();
  const hidden = Boolean(u?.chatHideTyping) && premiumOn(u ?? {}, now);
  if (typingCache.size > 5000) typingCache.clear();
  typingCache.set(userId, { at: now, hidden });
  return hidden;
}
export function forgetPrivacy(userId?: string) {
  if (userId) typingCache.delete(userId);
  else typingCache.clear();
}

/**
 * Shu odam (`from`) bilan yangi shaxsiy suhbat (dm) boshlashni yoki chat guruhiga qo'shishni (add) rad etadiganlar:
 * uni bloklagan yoki sozlamasi ruxsat bermaydiganlar. Ustoz uchun — hech kim (bloklash ham ustozga ta'sir qilmaydi).
 */
export async function refusing(targetIds: string[], from: { userId: string; role: string; groupId: string | null }, kind: "dm" | "add"): Promise<Set<string>> {
  if (from.role === "mentor" || targetIds.length === 0) return new Set();
  const users = await User.find({ _id: { $in: targetIds.map((id) => new mongoose.Types.ObjectId(id)) } })
    .select("role groupId chatBlocked chatDmFrom chatAddFrom")
    .lean();
  const out = new Set<string>();
  for (const u of users) {
    const id = String(u._id);
    if ((u.chatBlocked ?? []).some((b) => String(b) === from.userId)) {
      out.add(id);
      continue;
    }
    if (u.role === "mentor") continue;
    const allow: ChatAllow = (kind === "dm" ? u.chatDmFrom : u.chatAddFrom) ?? "all";
    if (allow === "none" || (allow === "group" && (!from.groupId || String(u.groupId ?? "") !== from.groupId))) out.add(id);
  }
  return out;
}
