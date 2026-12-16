"use server";

import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { FOLLOW_MAX, Follow } from "@/lib/db/models/follow.model";
import { checkRateLimit } from "@/lib/rate-limit";
import { dropFollowing } from "@/lib/follows";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });

/** Obuna bo'lish / bekor qilish */
export async function setFollowAction(userId: string, follow: boolean): Promise<Result<{ following: boolean; followers: number }>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  if (!mongoose.isValidObjectId(userId) || userId === s.userId) return fail("Topilmadi");
  if (typeof follow !== "boolean") return fail("Noto'g'ri qiymat");
  if (!checkRateLimit(`follow_${s.userId}`, 30, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  if (!(await User.exists({ _id: userId }))) return fail("Topilmadi");
  const pair = { followerId: new mongoose.Types.ObjectId(s.userId), followeeId: new mongoose.Types.ObjectId(userId) };
  if (follow) {
    if ((await Follow.countDocuments({ followerId: pair.followerId })) >= FOLLOW_MAX) return fail(`Ko'pi bilan ${FOLLOW_MAX} ta obuna`);
    await Follow.updateOne(pair, { $setOnInsert: pair }, { upsert: true });
  } else await Follow.deleteOne(pair);
  dropFollowing(s.userId);
  return { success: true, data: { following: follow, followers: await Follow.countDocuments({ followeeId: pair.followeeId }) } };
}
