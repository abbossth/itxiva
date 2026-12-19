"use server";

import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { INSTANT_REOPEN_MS, STORY_COMMENTS_MAX, Story, canSeeStory, instantOpenedAt, type IStory, type StoryAudience, type StoryKind } from "@/lib/db/models/story.model";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { isPremium } from "@/lib/premium";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendDirect } from "@/lib/chat/direct";
import { isPremiumReaction, isReaction } from "@/lib/chat/reactions";
import { dropFeed, feedRows, mediaUrl, patchFeed } from "@/lib/stories-feed";
import { followingIds } from "@/lib/follows";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });
const valid = (id: unknown): id is string => typeof id === "string" && mongoose.isValidObjectId(id);
const oid = (id: string) => new mongoose.Types.ObjectId(id);
const clean = (t: unknown, max: number) => (typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, max) : "");

export interface StoryItem {
  id: string;
  kind: StoryKind;
  media: "image" | "video";
  duration: number | null;
  caption: string;
  at: string;
  seen: boolean;
  likes: number;
  liked: boolean;
  comments: number;
  /** Egasi va ustozga: necha kishi ko'rgan */
  views: number | null;
  /** Egasi va ustozga: kimga ko'rinadi */
  audience: StoryAudience | null;
  /** Media: to'g'ridan-to'g'ri ombordan (imzolangan, ~10 daqiqa o'zgarmaydi — brauzer keshlaydi) */
  src: string;
  /** Kichik xira oldindan ko'rinish (data:image) — media yuklanguncha */
  thumb: string;
  /** Belgilanganlar (@) */
  mentions: { id: string; name: string }[];
  /** Ustozga tegishli emas — faqat «Kuzatuv»da nazorat uchun ko'rinadi (ko'rish yozilmaydi) */
  watch: boolean;
}
export interface StoryUser {
  userId: string;
  name: string;
  /** Login (ommaviy profildagidek) — instant ostida ko'rinadi */
  login: string;
  role: "mentor" | "student";
  mine: boolean;
  unseen: boolean;
  /** Ko'ruvchi unga obuna bo'lgan */
  followed: boolean;
  /** Egasi skrinshotdan himoyani yoqqan */
  guard: boolean;
  items: StoryItem[];
}
export interface StoriesFeed {
  users: StoryUser[];
  /** Joylay oladimi (Premium yoki ustoz) */
  canPost: boolean;
  isMentor: boolean;
  /** O'quv guruhi bormi («Guruhimga» tanlovi uchun) */
  hasGroup: boolean;
  /** Sozlamada «Instantlarni yashirish» yoqilgan — boshqalarning instantlari kelmaydi */
  instantsHidden: boolean;
}

async function me() {
  const s = await getCurrentUser();
  return s && !s.mustChangePassword ? s : null;
}
type Me = NonNullable<Awaited<ReturnType<typeof me>>>;

/** Ko'ra oladigan, muddati o'tmagan storis (bo'lmasa — null) */
async function visible(id: string, s: Me, withComments = true) {
  const st = await Story.findOne({ _id: id, expiresAt: { $gt: new Date() } }).select(withComments ? {} : { comments: 0 }).lean();
  if (!st) return null;
  const following = st.audience === "followers" && String(st.userId) !== s.userId && s.role !== "mentor" ? await followingIds(s.userId) : undefined;
  return canSeeStory(st, s, following) ? st : null;
}

/** Ustozga «tegishli» storis: hammaga, guruhga (ustoz barcha guruhlarda), aynan unga (tanlangan/belgilangan) yoki obunasi bo'yicha — yashirilmagan bo'lsa */
function addressedToMentor(x: Parameters<typeof canSeeStory>[0], mentorId: string, following: Set<string>): boolean {
  if (String(x.userId) === mentorId) return true;
  if ((x.hideIds ?? []).some((id) => String(id) === mentorId)) return false;
  if ((x.mentions ?? []).some((m) => String(m.userId) === mentorId)) return true;
  const a = x.audience ?? "all";
  if (a === "custom") return (x.allowIds ?? []).some((id) => String(id) === mentorId);
  if (a === "followers") return following.has(String(x.userId));
  return true;
}

/**
 * Hozirgi storislar: o'zimniki birinchi, keyin ko'rilmaganlar, keyin eng yangilari. Ochilgan instantlar (ustozga ham) ko'rsatilmaydi;
 * boshqaning instanti havolasiz keladi — faqat openInstantAction bir marta beradi.
 * Ustoz: oddiy rejimda — o'ziga tegishlilari; «Kuzatuv» (watch) rejimida — nazorat uchun hammasi
 * (tegishli bo'lmaganlari watch: true belgisi bilan, ularni ko'rish «Ko'rganlar»ga yozilmaydi).
 */
export async function getStoriesAction(opts: { watch?: boolean } = {}): Promise<Result<StoriesFeed>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  await connectToDatabase();
  const [{ rows: list, people }, user] = await Promise.all([feedRows(), User.findById(s.userId).select("premiumUntil chatHideInstants").lean()]);
  const hideInstants = Boolean(user?.chatHideInstants);
  const mentor = s.role === "mentor";
  // Obunalar — bitta indeksli so'rov (tasma uchun ham: obuna bo'linganlar oldinroq)
  const following = await followingIds(s.userId);
  const watchMode = mentor && opts?.watch === true;
  const shown = list.filter((x) => (mentor ? watchMode || addressedToMentor(x, s.userId, following) : canSeeStory(x, s, following)));
  const byUser = new Map<string, StoryUser>();
  for (const x of shown) {
    const uid = String(x.userId);
    const u = people.get(uid);
    if (!u) continue;
    const mine = uid === s.userId;
    const seen = x.kind === "instant" ? Boolean(instantOpenedAt(x, s.userId)) : x.views.some((v) => String(v.userId) === s.userId);
    if (x.kind === "instant" && seen && !mine) continue;
    // «Instantlarni yashirish» — boshqalarniki ko'rinmaydi (ustozning «Kuzatuv» rejimidan tashqari)
    if (x.kind === "instant" && hideInstants && !mine && !watchMode) continue;
    const entry = byUser.get(uid) ?? { userId: uid, name: u.fullName, login: u.login, role: u.role === "mentor" ? "mentor" : "student", mine, unseen: false, followed: following.has(uid), guard: u.guard && !mine, items: [] } as StoryUser;
    entry.items.push({
      id: String(x._id),
      kind: x.kind,
      media: x.media ?? "image",
      duration: x.duration ?? null,
      caption: x.caption,
      at: new Date(x.createdAt).toISOString(),
      seen: mine || seen,
      likes: (x.likes ?? []).length,
      liked: (x.likes ?? []).some((l) => String(l.userId) === s.userId),
      comments: x.commentCount ?? 0,
      views: mine || mentor ? x.views.length : null,
      audience: mine || mentor ? x.audience ?? "all" : null,
      src: x.kind === "instant" && !mine ? "" : x.key ? await mediaUrl(x.key) : `/api/stories?s=${String(x._id)}`,
      thumb: x.thumb ?? "",
      mentions: (x.mentions ?? []).map((m) => ({ id: String(m.userId), name: m.name })),
      watch: watchMode && !addressedToMentor(x, s.userId, following),
    });
    if (!mine && !seen) entry.unseen = true;
    byUser.set(uid, entry);
  }
  const last = (u: StoryUser) => u.items[u.items.length - 1]?.at ?? "";
  const users = [...byUser.values()].sort((a, b) => Number(b.mine) - Number(a.mine) || Number(b.unseen) - Number(a.unseen) || Number(b.followed) - Number(a.followed) || last(b).localeCompare(last(a)));
  return { success: true, data: { users, canPost: mentor || isPremium(user?.premiumUntil), isMentor: mentor, hasGroup: Boolean(s.groupId), instantsHidden: hideInstants && !watchMode } };
}

/** Ko'rildi (bir marta yoziladi) */
export async function markStorySeenAction(id: string): Promise<Result<{ ok: true }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await visible(id, s, false);
  if (!st) return fail("Topilmadi");
  await recordView(st, s);
  return { success: true, data: { ok: true } };
}

/** Ko'rishni yozish (bir marta). Ustoz nazorat uchun ko'rganda (unga tegishli bo'lmagan) — «Ko'rganlar»ga yozilmaydi;
 *  instant bo'lsa — baribir «ochilgan» deb belgilanadi (bir martalik qoida ustozga ham) */
async function recordView(st: Pick<IStory, "_id" | "userId" | "kind" | "audience" | "hideIds" | "allowIds" | "mentions">, s: Me) {
  if (String(st.userId) === s.userId) return;
  const id = String(st._id);
  const view = { userId: oid(s.userId), at: new Date() };
  if (s.role === "mentor" && !addressedToMentor(st, s.userId, await followingIds(s.userId))) {
    if (st.kind !== "instant") return;
    const r = await Story.updateOne({ _id: st._id, "opened.userId": { $ne: view.userId }, "views.userId": { $ne: view.userId } }, { $push: { opened: view } });
    if (r.modifiedCount) patchFeed(id, (row) => void (row.opened = [...(row.opened ?? []), view] as never));
    return;
  }
  const r = await Story.updateOne({ _id: st._id, "views.userId": { $ne: view.userId }, ...(st.kind === "instant" ? { "opened.userId": { $ne: view.userId } } : {}) }, { $push: { views: view } });
  if (r.modifiedCount) patchFeed(id, (row) => void row.views.push(view as never));
}

/**
 * Instantni ochish — bir martalik: birinchi marta (yoki sahifa qayta yuklansa, birinchi ochilgandan 1 daqiqa ichida)
 * qisqa muddatli (2 daqiqa) havola beradi va ochilganini yozadi. Keyin — hech kimga (ustozga ham), egasidan tashqari.
 */
export async function openInstantAction(id: string): Promise<Result<{ src: string }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await visible(id, s, false);
  if (!st || st.kind !== "instant") return fail("Instant topilmadi yoki muddati tugagan");
  if (String(st.userId) !== s.userId) {
    const first = instantOpenedAt(st, s.userId);
    if (first && Date.now() - first.getTime() > INSTANT_REOPEN_MS) return fail("Bu instant allaqachon ko'rilgan — u faqat bir marta ochiladi");
    if (!first) await recordView(st, s);
  }
  return { success: true, data: { src: await getDownloadPresignedUrl({ key: st.key, expiresInSeconds: 120 }) } };
}

/** ❤️ qo'yish / olib tashlash */
export async function toggleStoryLikeAction(id: string): Promise<Result<{ liked: boolean; likes: number }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  if (!checkRateLimit(`story_like_${s.userId}`, 60, 60_000).allowed) return fail("Juda tez");
  await connectToDatabase();
  const st = await visible(id, s, false);
  if (!st) return fail("Topilmadi");
  const liked = (st.likes ?? []).some((l) => String(l.userId) === s.userId);
  const like = { userId: oid(s.userId), at: new Date() };
  await Story.updateOne({ _id: st._id }, liked ? { $pull: { likes: { userId: like.userId } } } : { $push: { likes: like } });
  patchFeed(id, (row) => {
    const rest = (row.likes ?? []).filter((l) => String(l.userId) !== s.userId);
    row.likes = (liked ? rest : [...rest, like]) as never;
  });
  return { success: true, data: { liked: !liked, likes: (st.likes ?? []).length + (liked ? -1 : 1) } };
}

export interface StoryComment {
  id: string;
  userId: string;
  name: string;
  text: string;
  at: string;
  canDelete: boolean;
}
export interface StoryDetails {
  comments: StoryComment[];
  /** Egasi va ustozga: kim ko'rdi va kim ❤️ bosdi */
  viewers: { name: string; at: string; liked: boolean; reaction: string | null }[] | null;
  likers: string[] | null;
}

function detailsOf(st: IStory, s: Me, names: Map<string, string>): StoryDetails {
  const owner = String(st.userId) === s.userId || s.role === "mentor";
  const likedBy = new Set((st.likes ?? []).map((l) => String(l.userId)));
  return {
    comments: (st.comments ?? []).map((c) => ({
      id: String(c._id),
      userId: String(c.userId),
      name: c.name,
      text: c.text,
      at: new Date(c.at).toISOString(),
      canDelete: owner || String(c.userId) === s.userId,
    })),
    viewers: owner
      ? (() => {
          // Ko'rganlar va (ochmasdan) reaksiya bildirganlar — eng yangisi tepada
          const react = new Map((st.reactions ?? []).map((r) => [String(r.userId), r]));
          const rows = st.views.map((v) => ({ id: String(v.userId), at: new Date(v.at) }));
          for (const r of st.reactions ?? []) if (!rows.some((x) => x.id === String(r.userId))) rows.push({ id: String(r.userId), at: new Date(r.at) });
          return rows
            .sort((a, b) => b.at.getTime() - a.at.getTime())
            .flatMap((v) => (names.has(v.id) ? [{ name: names.get(v.id)!, at: v.at.toISOString(), liked: likedBy.has(v.id), reaction: react.get(v.id)?.emoji ?? null }] : []));
        })()
      : null,
    likers: owner ? (st.likes ?? []).flatMap((l) => (names.has(String(l.userId)) ? [names.get(String(l.userId))!] : [])) : null,
  };
}

async function detailsFor(st: IStory, s: Me): Promise<StoryDetails> {
  const owner = String(st.userId) === s.userId || s.role === "mentor";
  const ids = owner ? [...st.views.map((v) => v.userId), ...(st.likes ?? []).map((l) => l.userId), ...(st.reactions ?? []).map((r) => r.userId)] : [];
  const names = new Map((ids.length ? await User.find({ _id: { $in: ids } }).select("fullName").lean() : []).map((u) => [String(u._id), u.fullName]));
  return detailsOf(st, s, names);
}

/** Izohlar; egasi va ustozga — kim ko'rdi va ❤️ bosdi */
export async function storyDetailsAction(id: string): Promise<Result<StoryDetails>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await visible(id, s);
  if (!st) return fail("Topilmadi");
  return { success: true, data: await detailsFor(st, s) };
}

/** Izoh yozish (storisni ko'ra oladiganlar ko'radi) */
export async function commentStoryAction(id: string, text: string): Promise<Result<StoryDetails>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  const body = clean(text, 300);
  if (!body) return fail("Izoh bo'sh");
  if (!checkRateLimit(`story_comment_${s.userId}`, 10, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const st = await visible(id, s);
  if (!st) return fail("Topilmadi");
  if ((st.comments ?? []).length >= STORY_COMMENTS_MAX) return fail("Izohlar soni chegarasiga yetdi");
  await Story.updateOne({ _id: st._id }, { $push: { comments: { _id: new mongoose.Types.ObjectId(), userId: oid(s.userId), name: s.fullName, text: body, at: new Date() } } });
  const fresh = await Story.findById(st._id).lean();
  if (fresh) patchFeed(id, (row) => void (row.commentCount = (fresh.comments ?? []).length));
  return fresh ? { success: true, data: await detailsFor(fresh, s) } : fail("Topilmadi");
}

/** Izohni o'chirish: muallifi, storis egasi yoki ustoz */
export async function deleteStoryCommentAction(id: string, commentId: string): Promise<Result<StoryDetails>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id) || !valid(commentId)) return fail("Topilmadi");
  await connectToDatabase();
  const st = await visible(id, s);
  const c = st?.comments?.find((x) => String(x._id) === commentId);
  if (!st || !c) return fail("Topilmadi");
  if (String(c.userId) !== s.userId && String(st.userId) !== s.userId && s.role !== "mentor") return fail("Topilmadi");
  await Story.updateOne({ _id: st._id }, { $pull: { comments: { _id: oid(commentId) } } });
  const fresh = await Story.findById(st._id).lean();
  if (fresh) patchFeed(id, (row) => void (row.commentCount = (fresh.comments ?? []).length));
  return fresh ? { success: true, data: await detailsFor(fresh, s) } : fail("Topilmadi");
}

/** Storis ostidagi javob — egasining shaxsiy xabariga tushadi */
export async function replyStoryAction(id: string, text: string): Promise<Result<{ roomId: string }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  const body = clean(text, 1000);
  if (!body) return fail("Xabar bo'sh");
  if (!checkRateLimit(`story_reply_${s.userId}`, 15, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const st = await visible(id, s);
  if (!st) return fail("Topilmadi");
  const ownerId = String(st.userId);
  if (ownerId === s.userId) return fail("O'z storisingizga javob yozib bo'lmaydi");
  const label = st.kind === "instant" ? "⚡ Instantingizga javob" : `📸 Storisingizga javob${st.caption ? ` («${st.caption.slice(0, 40)}»)` : ""}`;
  const sent = await sendDirect(s, ownerId, `${label}:\n${body}`);
  return sent.ok ? { success: true, data: { roomId: sent.roomId } } : fail(sent.error);
}

/** Tezkor reaksiya (instant kvadratchasi ostidan yoki ko'rishda): egasiga shaxsiy xabar bo'lib boradi, ko'rganlar ro'yxatida ko'rinadi */
export async function reactStoryAction(id: string, emoji: string): Promise<Result<{ emoji: string }>> {
  const s = await me();
  if (!s) return fail("Tizimga kiring");
  if (!valid(id)) return fail("Topilmadi");
  if (typeof emoji !== "string" || !isReaction(emoji) || isPremiumReaction(emoji)) return fail("Bu reaksiya yo'q");
  if (!checkRateLimit(`story_react_${s.userId}`, 20, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const st = await visible(id, s, false);
  if (!st) return fail("Topilmadi");
  const ownerId = String(st.userId);
  if (ownerId === s.userId) return fail("O'zingiznikiga reaksiya bo'lmaydi");
  const prev = (st.reactions ?? []).find((r) => String(r.userId) === s.userId);
  if (prev?.emoji === emoji) return { success: true, data: { emoji } };
  await Story.updateOne({ _id: st._id }, { $pull: { reactions: { userId: oid(s.userId) } } });
  await Story.updateOne({ _id: st._id }, { $push: { reactions: { userId: oid(s.userId), emoji, at: new Date() } } });
  // Reaksiya ko'rganlar ro'yxatida ko'rinadi. Instant reaksiyalari chatga yuborilmaydi (tez-tez bosiladi — chatni to'ldirmasin);
  // storis reaksiyasi — egasiga shaxsiy xabar (cheklagan bo'lsa ham reaksiya saqlanadi)
  if (st.kind !== "instant") await sendDirect(s, ownerId, `📸 Storisingizga reaksiya: ${emoji}`).catch(() => null);
  return { success: true, data: { emoji } };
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
  dropFeed();
  // Fayl bazadan o'chgach hech kimga berilmaydi; omborni kunlik cron tozalaydi (stories/, 2 kundan eski)
  if (String(st.userId) !== s.userId) await AuditLog.create({ actorId: s.userId, targetUserId: st.userId, action: "STORY_DELETE", details: { storyId: st._id } });
  return { success: true, data: { deleted: true } };
}
