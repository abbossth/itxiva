import { Story, type IStory } from "@/lib/db/models/story.model";
import { User } from "@/lib/db/models/user.model";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";

// Bazaga yuk tushmasin: barcha joriy storislar (izoh matnisiz — faqat soni) va mualliflar ismi hamma uchun bitta
// so'rovda olinib, 30 soniya keshda turadi; har bir ko'ruvchi uchun saralash xotirada.
// Ko'rish, ❤️ va izoh keshni tashlamaydi — shu yerda joyida tuzatiladi (aks holda har ko'rishda baza qayta so'ralardi);
// yangi storis yoki o'chirishda kesh tashlanadi.
export type FeedRow = Pick<IStory, "_id" | "userId" | "kind" | "key" | "media" | "duration" | "caption" | "views" | "opened" | "likes" | "audience" | "groupId" | "allowIds" | "hideIds" | "createdAt" | "thumb" | "mentions"> & { commentCount: number };
let feedCache: { at: number; rows: FeedRow[]; people: Map<string, { fullName: string; login: string; role: string; guard: boolean }> } | null = null;
const FEED_TTL_MS = 30_000;
export function dropFeed() {
  feedCache = null;
}
/** Keshdagi bitta storisni joyida o'zgartirish (bo'lmasa — hech narsa) */
export function patchFeed(id: string, fn: (row: FeedRow) => void) {
  const row = feedCache?.rows.find((r) => String(r._id) === id);
  if (row) fn(row);
}
export async function feedRows() {
  if (feedCache && Date.now() - feedCache.at < FEED_TTL_MS) return feedCache;
  const rows = (await Story.find({ expiresAt: { $gt: new Date() } })
    .select({ userId: 1, kind: 1, key: 1, media: 1, duration: 1, caption: 1, views: 1, opened: 1, likes: 1, audience: 1, groupId: 1, allowIds: 1, hideIds: 1, createdAt: 1, thumb: 1, mentions: 1, commentCount: { $size: { $ifNull: ["$comments", []] } } })
    .sort({ createdAt: 1 })
    .limit(500)
    .lean()) as unknown as FeedRow[];
  const users = await User.find({ _id: { $in: [...new Set(rows.map((x) => String(x.userId)))] } }).select("fullName login role chatNoScreenshot").lean();
  feedCache = { at: Date.now(), rows, people: new Map(users.map((u) => [String(u._id), { fullName: u.fullName, login: u.login ?? "", role: u.role, guard: Boolean(u.chatNoScreenshot) }])) };
  return feedCache;
}

// Media havolasi: imzo vaqti 10 daqiqalik oraliqqa yaxlitlanadi (amal qilish — 20 daqiqa), shuning uchun bir oraliqda
// havola o'zgarmaydi — brauzer faylni keshdan oladi, ko'rish serverdan ham, bazadan ham o'tmaydi (to'g'ridan-to'g'ri ombordan).
const WINDOW_MS = 10 * 60_000;
let signed: { window: number; urls: Map<string, string> } = { window: 0, urls: new Map() };
export async function mediaUrl(key: string): Promise<string> {
  const window = Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS;
  if (signed.window !== window) signed = { window, urls: new Map() };
  const hit = signed.urls.get(key);
  if (hit) return hit;
  const url = await getDownloadPresignedUrl({ key, expiresInSeconds: (2 * WINDOW_MS) / 1000, signingDate: new Date(window) });
  signed.urls.set(key, url);
  return url;
}
