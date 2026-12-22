"use server";

import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { FOLLOW_MAX, Follow } from "@/lib/db/models/follow.model";
import { checkRateLimit } from "@/lib/rate-limit";
import { dropFollowing } from "@/lib/follows";
import { Group } from "@/lib/db/models/group.model";
import { groupShortName } from "@/lib/group-name";
import { cleanPrivacy } from "@/lib/profile-privacy";
import { ALL_ITEM_KEYS, MAX_POWER, MENTOR_LEVEL, cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";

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

export interface FollowPerson {
  id: string;
  name: string;
  role: "mentor" | "student";
  group: string | null;
  look: GameLook | null;
  /** Ko'ruvchi unga obuna bo'lganmi */
  viewerFollows: boolean;
  isMe: boolean;
}

const FOLLOW_PAGE = 40;

/**
 * Obunachilar yoki obunalar ro'yxati (yangilari birinchi). O'quvchi «Obunachilarim va obunalarim»ni yashirgan bo'lsa —
 * faqat o'zi va ustoz ko'radi. Ro'yxatdagilarning guruhi — har birining o'z sozlamasi bo'yicha.
 */
export async function getFollowListAction(
  userId: string,
  kind: "followers" | "following",
  offset = 0
): Promise<Result<{ people: FollowPerson[]; total: number; more: boolean }>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  if (!mongoose.isValidObjectId(userId) || (kind !== "followers" && kind !== "following")) return fail("Topilmadi");
  if (!checkRateLimit(`follow_list_${s.userId}`, 60, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const target = await User.findById(userId).select("role profilePrivacy").lean();
  if (!target) return fail("Topilmadi");
  const mentor = s.role === "mentor";
  if (!mentor && s.userId !== userId && !cleanPrivacy(target.profilePrivacy).follows) return fail(target.role === "mentor" ? "Ustoz obunalarini yashirgan" : "Bu o'quvchi obunalarini yashirgan");
  const uid = new mongoose.Types.ObjectId(userId);
  const filter = kind === "followers" ? { followeeId: uid } : { followerId: uid };
  const skip = Math.max(0, Math.min(5000, Math.floor(Number(offset) || 0)));
  const [rows, total] = await Promise.all([
    Follow.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(FOLLOW_PAGE).select("followerId followeeId").lean(),
    Follow.countDocuments(filter),
  ]);
  const ids = rows.map((r) => (kind === "followers" ? r.followerId : r.followeeId));
  const [users, mine] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("fullName role groupId level character profilePrivacy").lean(),
    Follow.find({ followerId: s.userId, followeeId: { $in: ids } }).select("followeeId").lean(),
  ]);
  const groups = new Map(
    (await Group.find({ _id: { $in: users.flatMap((u) => (u.groupId ? [String(u.groupId)] : [])) } }).select("name shortName").lean()).map((g) => [String(g._id), groupShortName(g)])
  );
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const following = new Set(mine.map((m) => String(m.followeeId)));
  const people = ids.flatMap((id): FollowPerson[] => {
    const u = byId.get(String(id));
    if (!u) return [];
    const p = cleanPrivacy(u.profilePrivacy);
    const student = u.role === "student";
    const lvl = Math.max(1, u.level ?? 1);
    const raw = (u.character?.look ?? null) as Record<string, unknown> | null;
    return [
      {
        id: String(u._id),
        name: u.fullName,
        role: student ? "student" : "mentor",
        group: student && u.groupId && (mentor || p.group) ? groups.get(String(u.groupId)) ?? null : null,
        look: !(mentor || p.character)
          ? null
          : student
            ? gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl)
            : u.character?.updatedAt
              ? gameLook(cleanLook(raw, ALL_ITEM_KEYS, MENTOR_LEVEL, MAX_POWER, raw?.color), MENTOR_LEVEL)
              : null,
        viewerFollows: following.has(String(u._id)),
        isMe: String(u._id) === s.userId,
      },
    ];
  });
  return { success: true, data: { people, total, more: skip + rows.length < total } };
}
