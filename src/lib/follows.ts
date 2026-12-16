import mongoose from "mongoose";
import { FOLLOW_MAX, Follow } from "@/lib/db/models/follow.model";

/** Shu odam obuna bo'lganlar (id'lar) — bitta indeksli so'rov */
export async function followingIds(userId: string): Promise<Set<string>> {
  const rows = await Follow.find({ followerId: new mongoose.Types.ObjectId(userId) }).select("followeeId").limit(FOLLOW_MAX).lean();
  return new Set(rows.map((r) => String(r.followeeId)));
}
