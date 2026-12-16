import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { StudentProfile } from "@/lib/db/models/student-profile.model";
import { StudentBadge } from "@/lib/db/models/student-badge.model";
import { getAppSettings } from "@/lib/settings";
import { buildLevels, levelForXp } from "@/lib/gamification/levels";
import { BADGES, type BadgeId, type BadgeTier } from "@/lib/gamification/badges";
import { cleanStyle, isPremium, nameStyleOf, type NameStyle } from "@/lib/premium";
import { cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";
import { groupShortName } from "@/lib/group-name";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import { titleOf, type UserTitle } from "@/lib/titles";
import { hidesOnline } from "@/lib/chat/privacy";
import { isOnline } from "@/lib/chat/presence";

// Ommaviy profil: o'quvchilar bir-birining profilini ko'radi — faqat kerakli ma'lumotlar (login, coin, baholar,
// davomat va shaxsiy ma'lumotlar ko'rinmaydi). Onlaynlikni yashirgan Premium egasi — faqat ustozga ko'rinadi.

export interface PublicProfile {
  id: string;
  name: string;
  role: "mentor" | "student";
  photoUrl: string | null;
  group: string | null;
  grade: number | null;
  level: { level: number; name: string } | null;
  style: NameStyle | null;
  title: UserTitle | null;
  look: GameLook | null;
  /** Eng yuqori bosqichdagi nishonlar */
  badges: { id: BadgeId; title: string; tier: BadgeTier }[];
  joinedAt: string | null;
  online: boolean;
  lastActiveAt: string | null;
  isMe: boolean;
}

const TIER_RANK: Record<BadgeTier, number> = { bronze: 1, silver: 2, gold: 3 };

export async function getPublicProfile(id: string, viewer: { userId: string; role: string }): Promise<PublicProfile | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectToDatabase();
  const u = await User.findById(id).select("fullName role groupId xp level premiumUntil premiumStyle character createdAt lastActiveAt chatHideOnline").lean();
  if (!u) return null;
  const student = u.role === "student";
  const [group, profile, badgeRows, settings, title] = await Promise.all([
    student && u.groupId ? Group.findById(u.groupId).select("name shortName grade").lean() : null,
    student ? StudentProfile.findOne({ studentId: u._id }).select("photoKey").lean() : null,
    student ? StudentBadge.find({ studentId: u._id }).select("badge tier").lean() : [],
    getAppSettings(),
    student ? titleOf(String(u._id)) : null,
  ]);
  let photoUrl: string | null = null;
  if (profile?.photoKey) photoUrl = await getDownloadPresignedUrl({ key: profile.photoKey }).catch(() => null);
  const best = new Map<BadgeId, BadgeTier>();
  for (const b of badgeRows) {
    const prev = best.get(b.badge as BadgeId);
    if (!prev || TIER_RANK[b.tier] > TIER_RANK[prev]) best.set(b.badge as BadgeId, b.tier);
  }
  const now = Date.now();
  const showOnline = viewer.role === "mentor" || viewer.userId === String(u._id) || !hidesOnline(u, now);
  const lvl = Math.max(1, u.level ?? 1);
  const raw = (u.character?.look ?? null) as Record<string, unknown> | null;
  const xpOn = settings.gamification.enabled;
  return {
    id: String(u._id),
    name: u.fullName,
    role: student ? "student" : "mentor",
    photoUrl,
    group: group ? groupShortName(group) : null,
    grade: group?.grade ?? null,
    level: student && xpOn ? (({ level, name }) => ({ level, name }))(levelForXp(u.xp ?? 0, buildLevels(settings.gamification.levelThresholds))) : null,
    style: isPremium(u.premiumUntil, now) ? nameStyleOf(cleanStyle(u.premiumStyle)) : null,
    title,
    look: student ? gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl) : null,
    badges: BADGES.filter((b) => best.has(b.id)).map((b) => ({ id: b.id, title: b.title, tier: best.get(b.id)! })),
    joinedAt: student && u.createdAt ? new Date(u.createdAt).toISOString() : null,
    online: showOnline && isOnline(u.lastActiveAt, now),
    lastActiveAt: showOnline && u.lastActiveAt ? new Date(u.lastActiveAt).toISOString() : null,
    isMe: viewer.userId === String(u._id),
  };
}
