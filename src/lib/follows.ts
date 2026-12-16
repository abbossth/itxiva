import mongoose from "mongoose";
import { FOLLOW_MAX, Follow } from "@/lib/db/models/follow.model";

// Obunalar ro'yxati tasma har yangilanganda kerak — 60 s xotirada turadi (o'zi obuna bo'lsa/bekor qilsa darhol tashlanadi)
const TTL_MS = 60_000;
const MAX = 5000;
const cache = new Map<string, { at: number; ids: Set<string> }>();

/** Shu odam obuna bo'lganlar (id'lar) — bitta indeksli so'rov */
export async function followingIds(userId: string): Promise<Set<string>> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.ids;
  const rows = await Follow.find({ followerId: new mongoose.Types.ObjectId(userId) }).select("followeeId").limit(FOLLOW_MAX).lean();
  const ids = new Set(rows.map((r) => String(r.followeeId)));
  if (cache.size >= MAX) cache.delete(cache.keys().next().value!);
  cache.set(userId, { at: Date.now(), ids });
  return ids;
}

export function dropFollowing(userId: string) {
  cache.delete(userId);
}
