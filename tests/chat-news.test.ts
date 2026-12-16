import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, guardsMock, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
const notifyMock = vi.hoisted(() => ({ notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn(), notifyAllStudents: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => notifyMock);
vi.mock("@/lib/push", () => ({ sendPush: vi.fn(async () => 1), pushPublicKey: () => null }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { ChatMessage, ChatNewsPost } = await import("@/lib/db/models/chat.model");
const core = await import("@/lib/chat/core");
const feed = await import("@/lib/chat/news-feed");
const { NEWS } = await import("@/lib/whats-new");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  feed.resetNewsSync();
});

async function viewer() {
  const g = await Group.create({ name: "XSH-25I0802", grade: 8 });
  const u = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", groupId: g._id });
  return { userId: String(u._id), role: "student" as const, groupId: String(g._id), fullName: u.fullName };
}

describe("yangiliklar chatga post qilinadi", () => {
  it("faqat o'quvchilar uchun, sanasi yetganlari, eng eskisidan; har biri bir marta", async () => {
    const due = feed.newsForChat();
    expect(due.length).toBeGreaterThan(0);
    expect(due.every((n) => n.audience === "student" && n.date >= feed.NEWS_CHAT_SINCE)).toBe(true);
    expect(NEWS.some((n) => n.date < feed.NEWS_CHAT_SINCE && due.includes(n))).toBe(false);

    const v = await viewer();
    const rooms = await core.listRooms(v);
    const general = rooms.find((r) => r.kind === "general")!;
    expect(general.lastText).toContain("📢");
    const msgs = await core.loadMessages(general.id, { limit: 100 });
    const posts = msgs.filter((m) => m.news);
    // Oxirgi sahifa (100 tagacha) — eng yangi yangiliklar, eskisidan yangisiga tartibda
    expect(posts.map((m) => m.news!.id)).toEqual(due.slice(-posts.length).map((n) => n.id));
    expect(await ChatMessage.countDocuments({ news: { $ne: null } })).toBe(due.length);
    const first = due[due.length - posts.length];
    expect(posts[0]).toMatchObject({ senderName: "IT Xiva", news: { title: first.title, slides: first.slides } });

    // Yangi jarayon (deploy) — qayta post qilinmaydi; xabarlar o'chib ketgan bo'lsa ham
    await ChatMessage.deleteMany({});
    feed.resetNewsSync();
    expect(await feed.syncNewsToChat()).toBe(0);
    expect(await ChatMessage.countDocuments({ news: { $ne: null } })).toBe(0);
    expect(await ChatNewsPost.countDocuments({ newsId: { $not: /^tg:/ } })).toBe(due.length);
  });

  it("kartada yangilik topilmasa — null; previewda sarlavha", () => {
    expect(feed.newsCard("yoq-narsa")).toBeNull();
    const n = feed.newsForChat()[0];
    expect(core.previewOf({ news: n.id })).toBe(`📢 ${n.title}`);
  });

  it("yangi yangiliklar Telegram'ga bitta xabarda boradi (o'quvchilarga va mentorlarga), qayta yuborilmaydi", async () => {
    notifyMock.notifyAllStudents.mockClear();
    notifyMock.notifyMentors.mockClear();
    await feed.syncNewsToChat();
    const fresh = NEWS.filter((n) => n.audience === "student" && n.date >= feed.NEWS_TELEGRAM_SINCE);
    const freshMentor = NEWS.filter((n) => n.audience === "mentor" && n.date >= feed.NEWS_TELEGRAM_SINCE);
    expect(notifyMock.notifyAllStudents).toHaveBeenCalledTimes(fresh.length ? 1 : 0);
    if (fresh.length) expect(notifyMock.notifyAllStudents.mock.calls[0][0]).toBe("platform_news");
    if (fresh.length) expect(notifyMock.notifyAllStudents.mock.calls[0][1].items.length).toBe(fresh.length);
    expect(notifyMock.notifyMentors).toHaveBeenCalledTimes(freshMentor.length ? 1 : 0);
    feed.resetNewsSync();
    await feed.syncNewsToChat();
    expect(notifyMock.notifyAllStudents).toHaveBeenCalledTimes(fresh.length ? 1 : 0);
    expect(notifyMock.notifyMentors).toHaveBeenCalledTimes(freshMentor.length ? 1 : 0);
  });
});
