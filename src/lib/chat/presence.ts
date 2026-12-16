import mongoose from "mongoose";
import { User } from "@/lib/db/models/user.model";
import { ChatRead, type IChatRoom } from "@/lib/db/models/chat.model";
import { hidesOnline } from "./privacy";

// Onlayn holat: foydalanuvchi sayt ochiq turganda (chat paneli har ~20 s, ochiq suhbat har ~2,5 s so'raydi)
// `lastActiveAt` yangilanadi. Yozuv bazaga 45 soniyada ko'pi bilan bir marta tushadi.
// «Onlayn» — oxirgi 90 soniya ichida faol bo'lgan.

export const ONLINE_MS = 90_000;
const WRITE_GAP_MS = 45_000;

const oid = (v: string | mongoose.Types.ObjectId) => new mongoose.Types.ObjectId(String(v));
const writes = new Map<string, number>();

/** Foydalanuvchi hozir saytda (sahifa ko'rinib turibdi) */
export async function touchPresence(userId: string): Promise<void> {
  const now = Date.now();
  if (now - (writes.get(userId) ?? 0) < WRITE_GAP_MS) return;
  writes.set(userId, now);
  if (writes.size > 20_000) writes.clear();
  await User.updateOne({ _id: oid(userId) }, { $set: { lastActiveAt: new Date(now) } }).catch(() => {});
}

/** Test va yangi kirish uchun: keyingi touch darhol yozilsin */
export function resetPresenceThrottle(userId?: string) {
  if (userId) writes.delete(userId);
  else writes.clear();
}

export function isOnline(at: Date | string | null | undefined, now = Date.now()): boolean {
  if (!at) return false;
  return now - new Date(at).getTime() < ONLINE_MS;
}

export const iso = (d: Date | string | null | undefined): string | null => (d ? new Date(d).toISOString() : null);

/** Suhbat sarlavhasi uchun: shaxsiy xabarda — suhbatdosh, guruhlarda — nechta a'zo va nechtasi onlayn */
export type RoomPresence = { peerLastActive: string | null; online: number; total: number };

const cache = new Map<string, { at: number; data: RoomPresence }>();
const CACHE_MS = 15_000;

export async function roomPresence(room: Pick<IChatRoom, "_id" | "kind" | "members" | "groupId">, viewerId: string, viewerRole?: string): Promise<RoomPresence> {
  // Shaxsiy xabarda natija ko'ruvchiga bog'liq (suhbatdosh — ikkinchisi)
  const key = room.kind === "dm" ? `${room._id}:${viewerId}` : String(room._id);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const since = new Date(Date.now() - ONLINE_MS);
  let data: RoomPresence;
  if (room.kind === "dm") {
    const peer = room.members.map(String).find((m) => m !== viewerId);
    const u = peer ? await User.findById(peer).select("lastActiveAt role premiumUntil chatHideOnline").lean() : null;
    // Onlaynligini yashirgan Premium egasi — faqat ustozga ko'rinadi
    data = { peerLastActive: u && (viewerRole === "mentor" || !hidesOnline(u)) ? iso(u.lastActiveAt) : null, online: 0, total: 2 };
  } else if (room.kind === "custom") {
    const ids = room.members.map(oid);
    const online = await User.countDocuments({ _id: { $in: ids }, lastActiveAt: { $gt: since } });
    data = { peerLastActive: null, online, total: ids.length };
  } else if (room.kind === "group") {
    const filter = { role: "student" as const, groupId: room.groupId ?? null };
    const [total, online] = await Promise.all([User.countDocuments(filter), User.countDocuments({ ...filter, lastActiveAt: { $gt: since } })]);
    data = { peerLastActive: null, online, total };
  } else {
    const [total, online] = await Promise.all([User.estimatedDocumentCount(), User.countDocuments({ lastActiveAt: { $gt: since } })]);
    data = { peerLastActive: null, online, total };
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, { at: Date.now(), data });
  return data;
}

/** «O'zimdan o'chirish» vaqtlari: xabarlar so'rovida har safar bazaga bormaslik uchun (o'chirilganda yangilanadi) */
const cleared = new Map<string, { at: number; value: Date | null }>();
const CLEARED_MS = 60_000;

export async function clearedAtOf(roomId: string, userId: string): Promise<Date | null> {
  const key = `${roomId}:${userId}`;
  const hit = cleared.get(key);
  if (hit && Date.now() - hit.at < CLEARED_MS) return hit.value;
  const r = await ChatRead.findOne({ roomId: oid(roomId), userId: oid(userId) }).select("clearedAt").lean();
  const value = r?.clearedAt ? new Date(r.clearedAt) : null;
  if (cleared.size > 20_000) cleared.clear();
  cleared.set(key, { at: Date.now(), value });
  return value;
}

export function forgetClearedAt(roomId: string, userId?: string) {
  if (userId) cleared.delete(`${roomId}:${userId}`);
  else for (const k of cleared.keys()) if (k.startsWith(`${roomId}:`)) cleared.delete(k);
}
