"use server";

import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Story, type StoryKind } from "@/lib/db/models/story.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { isPremium } from "@/lib/premium";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });
const valid = (id: unknown): id is string => typeof id === "string" && mongoose.isValidObjectId(id);

export interface StoryItem {
  id: string;
  kind: StoryKind;
  caption: string;
  at: string;
  seen: boolean;
  /** Egasi va ustozga: necha kishi ko'rgan */
  views: number | null;
}
export interface StoryUser {
  userId: string;
  name: string;
  role: "mentor" | "student";
  mine: boolean;
  unseen: boolean;
  items: StoryItem[];
}
export interface StoriesFeed {
  users: StoryUser[];
  /** Joylay oladimi (Premium yoki ustoz) */
  canPost: boolean;
  isMentor: boolean;
}

async function me() {
  const s = await getCurrentUser();
  return s && !s.mustChangePassword ? s : null;
}

/** Hozirgi storislar: o'zimniki birinchi, keyin ko'rilmaganlar, keyin eng yangilari. Ko'rilgan instantlar ko'rsatilmaydi */
export async function getStoriesAction(): Promise<Result<StoriesFeed>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  await connectToDatabase();
  const [list, user] = await Promise.all([
    Story.find({ expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).limit(500).lean(),
    User.findById(s.userId).select("premiumUntil").lean(),
  ]);
  const mentor = s.role === "mentor";
  const people = new Map(
    (await User.find({ _id: { $in: [...new Set(list.map((x) => String(x.userId)))] } }).select("fullName role").lean()).map((u) => [String(u._id), u])
  );
  const byUser = new Map<string, StoryUser>();
  for (const x of list) {
    const uid = String(x.userId);
    const u = people.get(uid);
    if (!u) continue;
    const mine = uid === s.userId;
    const seen = x.views.some((v) => String(v.userId) === s.userId);
    if (x.kind === "instant" && seen && !mine && !mentor) continue;
    const entry = byUser.get(uid) ?? { userId: uid, name: u.fullName, role: u.role === "mentor" ? "mentor" : "student", mine, unseen: false, items: [] };
    entry.items.push({ id: String(x._id), kind: x.kind, caption: x.caption, at: new Date(x.createdAt).toISOString(), seen: mine || seen, views: mine || mentor ? x.views.length : null });
    if (!mine && !seen) entry.unseen = true;
    byUser.set(uid, entry);
  }
  const last = (u: StoryUser) => u.items[u.items.length - 1]?.at ?? "";
  const users = [...byUser.values()].sort((a, b) => Number(b.mine) - Number(a.mine) || Number(b.unseen) - Number(a.unseen) || last(b).localeCompare(last(a)));
  return { success: true, data: { users, canPost: mentor || isPremium(user?.premiumUntil), isMentor: mentor } };
}

/** Ko'rildi (bir marta yoziladi) */
export async function markStorySeenAction(id: string): Promise<Result<{ ok: true }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  await Story.updateOne(
    { _id: id, userId: { $ne: new mongoose.Types.ObjectId(s.userId) }, "views.userId": { $ne: new mongoose.Types.ObjectId(s.userId) } },
    { $push: { views: { userId: new mongoose.Types.ObjectId(s.userId), at: new Date() } } }
  );
  return { success: true, data: { ok: true } };
}

/** Kim ko'rdi — egasi va ustoz uchun */
export async function storyViewersAction(id: string): Promise<Result<{ name: string; at: string }[]>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await Story.findById(id).select("userId views").lean();
  if (!st || (String(st.userId) !== s.userId && s.role !== "mentor")) return fail("Topilmadi");
  const names = new Map((await User.find({ _id: { $in: st.views.map((v) => v.userId) } }).select("fullName").lean()).map((u) => [String(u._id), u.fullName]));
  return {
    success: true,
    data: [...st.views].reverse().flatMap((v) => (names.has(String(v.userId)) ? [{ name: names.get(String(v.userId))!, at: new Date(v.at).toISOString() }] : [])),
  };
}

/** O'chirish: egasi yoki ustoz (ustoz o'chirgani qayd qilinadi) */
export async function deleteStoryAction(id: string): Promise<Result<{ deleted: true }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await Story.findById(id).select("userId").lean();
  if (!st || (String(st.userId) !== s.userId && s.role !== "mentor")) return fail("Topilmadi");
  await Story.deleteOne({ _id: st._id });
  // Fayl bazadan o'chgach hech kimga berilmaydi; omborni kunlik cron tozalaydi (stories/, 2 kundan eski)
  if (String(st.userId) !== s.userId) await AuditLog.create({ actorId: s.userId, targetUserId: st.userId, action: "STORY_DELETE", details: { storyId: st._id } });
  return { success: true, data: { deleted: true } };
}
