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
import { ALL_ITEM_KEYS, MAX_POWER, MENTOR_LEVEL, cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";
import { groupShortName } from "@/lib/group-name";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import { titleOf, type UserTitle } from "@/lib/titles";
import { hidesOnline } from "@/lib/chat/privacy";
import { isOnline } from "@/lib/chat/presence";
import { Gift, GiftStock } from "@/lib/db/models/gift.model";
import { GIFTS, MARKET_HOLD_MS, TREASURE_IDS, giftOf, isSellable } from "@/lib/gifts";
import { Follow } from "@/lib/db/models/follow.model";
import { Story } from "@/lib/db/models/story.model";
import { levelProgress } from "@/lib/gamification/levels";
import { effectiveStreak } from "@/lib/gamification/streak";
import { dayKey } from "@/lib/gamification/periods";
import { cleanAbout, cleanPrivacy, fieldsFor, type ProfileField, type ProfilePrivacy } from "@/lib/profile-privacy";
import { courseForGrade } from "@/lib/practice/courses";
import { getPracticeSettings } from "@/lib/practice/settings";

// Ommaviy profil: o'quvchilar bir-birining profilini ko'radi — faqat kerakli ma'lumotlar (login, coin, baholar,
// davomat va shaxsiy ma'lumotlar ko'rinmaydi). Onlaynlikni yashirgan Premium egasi — faqat ustozga ko'rinadi.

/** Profildagi bitta sovg'a (bosilganda batafsil oyna) */
export interface ProfileGift {
  id: string;
  gift: string;
  from: string;
  fromId: string;
  anonymous: boolean;
  emoji: string;
  title: string;
  no: number | null;
  limit: number | null;
  message: string | null;
  hidden: boolean;
  at: string;
  price: number;
  /** «Sovg'a bozori»da sotuvda */
  listed: boolean;
  /** Bozordan sotib olingan (from — sotuvchi) */
  viaMarket: boolean;
  resales: number;
  /** Faqat egasiga: sotsa bo'ladimi va 3 kunlik kutish qachon tugaydi */
  sellable: boolean;
  availableAt: string | null;
}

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
  /** Olingan sovg'alar: turi bo'yicha soni (ko'pidan) va oxirgilari (tilak — faqat egasiga va ustozga) */
  gifts: {
    total: number;
    counts: { id: string; emoji: string; title: string; n: number }[];
    recent: ProfileGift[];
  };
  /** Profil tepasidagi «Noyob kolleksiya»: sanoqli afsonaviy va noyob sovg'alar (qimmatidan) */
  treasures: ProfileGift[];
  /** Unvonli sovg'alardan (profilda yashirilmagan): yaltiroq unvonlar, qimmatidan */
  honors: { text: string; rarity: string }[];
  /** Sanoqli sovg'alardan qolgani: id → soni */
  giftStock: Record<string, number>;
  /** Obunachilar va obunalar soni; ko'ruvchi obuna bo'lganmi */
  followers: number;
  following: number;
  viewerFollows: boolean;
  /** Hozir storisi bormi (24 soat ichida) */
  hasStory: boolean;
  /** Ko'ruvchi o'quvchi bo'lsa — uning coin balansi (sovg'a yuborish uchun) */
  viewerBalance: number | null;
  /** «O'zim haqimda» */
  about: string;
  /** Keyingi darajagacha: foiz va qolgan XP */
  progress: { percent: number; toNext: number; nextName: string | null; xp: number } | null;
  /** Kirish seriyasi (kun) */
  streak: { current: number; best: number } | null;
  /** Guruh reytingidagi o'rni (XP yoki coin bo'yicha) */
  rank: { place: number; of: number } | null;
  /** «Testlar» bo'limidagi tayyorlik (%) */
  readiness: number | null;
  /** Egasiga: sozlamalar; egasi va ustozga: boshqalardan yashirilgan bo'limlar */
  privacy: ProfilePrivacy | null;
  hiddenFields: ProfileField[];
  /** Ko'ruvchi ustozmi (yashirilganlarni ham ko'radi) */
  viewerIsMentor: boolean;
}

const TIER_RANK: Record<BadgeTier, number> = { bronze: 1, silver: 2, gold: 3 };

export async function getPublicProfile(id: string, viewer: { userId: string; role: string }): Promise<PublicProfile | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectToDatabase();
  const u = await User.findById(id).select("fullName role groupId xp level premiumUntil premiumStyle character createdAt lastActiveAt chatHideOnline profilePrivacy about photoKey streak streakShields isHiddenFromLeaderboard totalCoins").lean();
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
  const photoKey = student ? profile?.photoKey : u.photoKey;
  if (photoKey) photoUrl = await getDownloadPresignedUrl({ key: photoKey }).catch(() => null);
  const best = new Map<BadgeId, BadgeTier>();
  for (const b of badgeRows) {
    const prev = best.get(b.badge as BadgeId);
    if (!prev || TIER_RANK[b.tier] > TIER_RANK[prev]) best.set(b.badge as BadgeId, b.tier);
  }
  const owner = viewer.userId === String(u._id);
  // Yashirilgan sovg'alarni faqat egasi ko'radi
  const giftFilter = owner ? { toId: u._id } : { toId: u._id, hidden: { $ne: true } };
  const [giftCounts, recentGifts, treasureGifts, viewerUser, stock, followers, following, viewerFollows, hasStory] = await Promise.all([
    Gift.aggregate<{ _id: string; n: number }>([{ $match: giftFilter }, { $group: { _id: "$gift", n: { $sum: 1 } } }]),
    Gift.find(giftFilter).sort({ createdAt: -1 }).limit(owner ? 60 : 24).lean(),
    Gift.find({ ...giftFilter, gift: { $in: TREASURE_IDS } }).sort({ createdAt: -1 }).limit(24).lean(),
    viewer.role === "student" ? User.findById(viewer.userId).select("spendableBalance").lean() : null,
    GiftStock.find({ _id: { $in: GIFTS.filter((g) => g.limit).map((g) => g.id) } }).lean(),
    Follow.countDocuments({ followeeId: u._id }),
    Follow.countDocuments({ followerId: u._id }),
    owner ? null : Follow.exists({ followerId: viewer.userId, followeeId: u._id }),
    Story.exists({ userId: u._id, kind: "story", audience: "all", expiresAt: { $gt: new Date() } }),
  ]);
  const sold = new Map(stock.map((x) => [x._id, x.sold]));
  const giftStock = Object.fromEntries(GIFTS.filter((g) => g.limit).map((g) => [g.id, Math.max(0, g.limit! - (sold.get(g.id) ?? 0))]));
  const senders = new Map(
    (await User.find({ _id: { $in: [...recentGifts, ...treasureGifts].map((g) => g.fromId) } }).select("fullName").lean()).map((s) => [String(s._id), s.fullName])
  );
  const seesMessages = viewer.role === "mentor" || viewer.userId === String(u._id);
  const counts = giftCounts
    .map((c) => ({ def: giftOf(c._id), n: c.n }))
    .filter((c): c is { def: NonNullable<ReturnType<typeof giftOf>>; n: number } => Boolean(c.def))
    .sort((a, b) => b.def.price - a.def.price)
    .map((c) => ({ id: c.def.id, emoji: c.def.emoji, title: c.def.title, n: c.n }));
  const nowMs = Date.now();
  const toItem = (g: (typeof recentGifts)[number]): ProfileGift[] => {
    const def = giftOf(g.gift);
    if (!def) return [];
    const sellable = owner && isSellable(def);
    const free = new Date(g.ownedSince ?? g.createdAt).getTime() + MARKET_HOLD_MS;
    return [
      {
        id: String(g._id),
        gift: def.id,
        // Anonim: ismi faqat ustozga ko'rinadi
        from: g.anonymous && viewer.role !== "mentor" ? "Anonim" : `${senders.get(String(g.fromId)) ?? "—"}${g.anonymous ? " (anonim)" : ""}`,
        fromId: g.anonymous && viewer.role !== "mentor" ? "" : String(g.fromId),
        anonymous: Boolean(g.anonymous),
        emoji: def.emoji,
        title: def.title,
        no: g.no ?? null,
        limit: def.limit ?? null,
        message: seesMessages && g.message ? g.message : null,
        hidden: Boolean(g.hidden),
        at: new Date(g.ownedSince ?? g.createdAt).toISOString(),
        price: def.price,
        listed: Boolean(g.listedAt),
        viaMarket: Boolean(g.viaMarket),
        resales: g.resales ?? 0,
        sellable,
        availableAt: sellable && free > nowMs ? new Date(free).toISOString() : null,
      },
    ];
  };
  const recent = recentGifts.flatMap(toItem);
  const treasures = treasureGifts
    .flatMap(toItem)
    .sort((a, b) => b.price - a.price)
    .slice(0, 8);

  const owner2 = viewer.userId === String(u._id);
  const privacy = cleanPrivacy(u.profilePrivacy);
  // Egasi va ustoz hammasini ko'radi; boshqalar — egasi ruxsat berganini (ustoz profilida ham)
  const seesAll = owner2 || viewer.role === "mentor";
  const show = (k: ProfileField) => seesAll || privacy[k];
  const hiddenFields = owner2 || viewer.role === "mentor" ? fieldsFor(student ? "student" : "mentor").filter((k) => !privacy[k]) : [];
  const xpOn2 = settings.gamification.enabled;
  const levels = buildLevels(settings.gamification.levelThresholds);
  const prog = student && xpOn2 && show("level") ? levelProgress(u.xp ?? 0, levels) : null;
  const streak = student && xpOn2 && show("streak") ? { current: effectiveStreak(u.streak, dayKey(), u.streakShields ?? 0), best: u.streak?.best ?? 0 } : null;
  let rank: PublicProfile["rank"] = null;
  if (student && group && show("rank") && !u.isHiddenFromLeaderboard) {
    const field = xpOn2 ? "xp" : "totalCoins";
    const mine = Math.round((xpOn2 ? u.xp : u.totalCoins) ?? 0);
    const base = { groupId: u.groupId, role: "student" as const, isHiddenFromLeaderboard: { $ne: true } };
    const [above, of] = await Promise.all([User.countDocuments({ ...base, [field]: { $gt: mine } }), User.countDocuments(base)]);
    rank = { place: above + 1, of };
  }
  let readiness: number | null = null;
  if (student && group && show("readiness")) {
    const course = courseForGrade(group.grade);
    if (course && (await getPracticeSettings().catch(() => null))?.enabled) {
      const { readinessOf } = await import("@/lib/practice/ready-bonus");
      readiness = (await readinessOf([u._id], course.id).catch(() => new Map<string, number>())).get(String(u._id)) ?? null;
    }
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
    photoUrl: show("photo") ? photoUrl : null,
    group: group && show("group") ? groupShortName(group) : null,
    grade: show("group") ? group?.grade ?? null : null,
    level: student && xpOn && show("level") ? (({ level, name }) => ({ level, name }))(levelForXp(u.xp ?? 0, buildLevels(settings.gamification.levelThresholds))) : null,
    style: isPremium(u.premiumUntil, now) ? nameStyleOf(cleanStyle(u.premiumStyle)) : null,
    title,
    look: !show("character")
      ? null
      : student
        ? gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl)
        : u.character?.updatedAt
          ? gameLook(cleanLook(raw, ALL_ITEM_KEYS, MENTOR_LEVEL, MAX_POWER, raw?.color), MENTOR_LEVEL)
          : null,
    badges: !show("badges") ? [] : BADGES.filter((b) => best.has(b.id)).map((b) => ({ id: b.id, title: b.title, tier: best.get(b.id)! })),
    joinedAt: show("joined") && u.createdAt ? new Date(u.createdAt).toISOString() : null,
    online: showOnline && isOnline(u.lastActiveAt, now),
    lastActiveAt: showOnline && u.lastActiveAt ? new Date(u.lastActiveAt).toISOString() : null,
    isMe: viewer.userId === String(u._id),
    gifts: show("gifts") ? { total: counts.reduce((n, c) => n + c.n, 0), counts, recent } : { total: 0, counts: [], recent: [] },
    treasures: show("gifts") ? treasures : [],
    honors: show("gifts") ? honorsOf(counts.map((c) => c.id), owner ? await visibleGiftIds(String(u._id)) : null) : [],
    viewerBalance: viewerUser ? viewerUser.spendableBalance ?? 0 : null,
    followers: show("follows") ? followers : -1,
    following: show("follows") ? following : -1,
    viewerFollows: Boolean(viewerFollows),
    about: show("about") ? cleanAbout(u.about) : "",
    progress: prog ? { percent: prog.percent, toNext: prog.toNext, nextName: prog.next?.name ?? null, xp: prog.xp } : null,
    streak,
    rank,
    readiness,
    privacy: owner2 ? privacy : null,
    hiddenFields,
    viewerIsMentor: viewer.role === "mentor",
    hasStory: Boolean(hasStory),
    giftStock,
  };
}

/** Unvonlar: faqat profilda ko'rinadigan (yashirilmagan) sovg'alardan; egasi uchun hisob alohida (u yashirilganlarini ham ko'radi) */
function honorsOf(ids: string[], visible: Set<string> | null) {
  return GIFTS.filter((g) => g.honor && ids.includes(g.id) && (!visible || visible.has(g.id)))
    .sort((a, b) => b.price - a.price)
    .map((g) => ({ text: g.honor!, rarity: g.rarity ?? "epic" }));
}
async function visibleGiftIds(userId: string): Promise<Set<string>> {
  const ids = GIFTS.filter((g) => g.honor).map((g) => g.id);
  return new Set((await Gift.distinct("gift", { toId: userId, gift: { $in: ids }, hidden: { $ne: true } })) as string[]);
}
