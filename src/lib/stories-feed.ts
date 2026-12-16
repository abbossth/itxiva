import { Story, type IStory } from "@/lib/db/models/story.model";
import { User } from "@/lib/db/models/user.model";

// Bazaga yuk tushmasin: barcha joriy storislar (izoh matnisiz — faqat soni) va mualliflar ismi hamma uchun bitta
// so'rovda olinib, 15 soniya keshda turadi; har bir ko'ruvchi uchun saralash xotirada. O'zgartirganda kesh tashlanadi.
export type FeedRow = Pick<IStory, "_id" | "userId" | "kind" | "media" | "duration" | "caption" | "views" | "likes" | "audience" | "groupId" | "allowIds" | "hideIds" | "createdAt"> & { commentCount: number };
let feedCache: { at: number; rows: FeedRow[]; people: Map<string, { fullName: string; role: string; guard: boolean }> } | null = null;
const FEED_TTL_MS = 15_000;
export function dropFeed() {
  feedCache = null;
}
export async function feedRows() {
  if (feedCache && Date.now() - feedCache.at < FEED_TTL_MS) return feedCache;
  const rows = (await Story.find({ expiresAt: { $gt: new Date() } })
    .select({ userId: 1, kind: 1, media: 1, duration: 1, caption: 1, views: 1, likes: 1, audience: 1, groupId: 1, allowIds: 1, hideIds: 1, createdAt: 1, commentCount: { $size: { $ifNull: ["$comments", []] } } })
    .sort({ createdAt: 1 })
    .limit(500)
    .lean()) as unknown as FeedRow[];
  const users = await User.find({ _id: { $in: [...new Set(rows.map((x) => String(x.userId)))] } }).select("fullName role chatNoScreenshot").lean();
  feedCache = { at: Date.now(), rows, people: new Map(users.map((u) => [String(u._id), { fullName: u.fullName, role: u.role, guard: Boolean(u.chatNoScreenshot) }])) };
  return feedCache;
}

