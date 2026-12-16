import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
vi.mock("@/lib/storage/r2", () => ({ uploadBuffer: vi.fn(async () => {}), getDownloadPresignedUrl: vi.fn(async () => "https://r2.example/x.webp") }));

const { POST, GET } = await import("@/app/api/stories/route");
const { getStoriesAction, markStorySeenAction, deleteStoryAction, storyViewersAction } = await import("@/actions/story.actions");
const { User } = await import("@/lib/db/models/user.model");
const { Story } = await import("@/lib/db/models/story.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0]);
function post(kind: string, caption = "") {
  const fd = new FormData();
  fd.set("kind", kind);
  fd.set("caption", caption);
  fd.set("file", new File([PNG], "a.png", { type: "image/png" }));
  return POST(new NextRequest("http://localhost/api/stories", { method: "POST", body: fd }));
}

describe("storis va instant", () => {
  it("faqat Premium joylaydi; instant bir marta; egasi/ustoz ko'rganlarni ko'radi va o'chiradi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x" });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x" });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });

    actAs(sessionFor(ali));
    expect((await post("story")).status).toBe(403);
    await User.updateOne({ _id: ali._id }, { $set: { premiumUntil: new Date(Date.now() + 86_400_000) } });
    expect((await post("story", "Salom!")).status).toBe(200);
    expect((await post("instant", "e'tiborsiz")).status).toBe(200);
    const [story, instant] = await Story.find().sort({ createdAt: 1 }).lean();
    expect(instant.caption).toBe("");

    actAs(sessionFor(vali));
    let feed = await getStoriesAction();
    expect(feed).toMatchObject({ success: true, data: { canPost: false, users: [{ name: "Ali Valiyev", unseen: true, items: [{ kind: "story", caption: "Salom!", views: null }, { kind: "instant" }] }] } });
    await markStorySeenAction(String(story._id));
    await markStorySeenAction(String(instant._id));
    await markStorySeenAction(String(instant._id)); // ikki marta yozilmaydi
    feed = await getStoriesAction();
    expect(feed.success && feed.data.users[0].items.map((i) => i.kind)).toEqual(["story"]); // ko'rilgan instant yo'qoladi
    await Story.updateOne({ _id: instant._id }, { $set: { "views.0.at": new Date(Date.now() - 120_000) } });
    const later = await GET(new NextRequest(`http://localhost/api/stories?s=${instant._id}`));
    expect(later.status).toBe(404);
    expect(await deleteStoryAction(String(story._id))).toMatchObject({ success: false });
    expect(await storyViewersAction(String(story._id))).toMatchObject({ success: false });

    actAs(sessionFor(ali));
    expect(await storyViewersAction(String(instant._id))).toMatchObject({ success: true, data: [{ name: "Vali Karimov" }] });

    actAs(sessionFor(mentor));
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${instant._id}`))).status).toBe(302);
    expect(await deleteStoryAction(String(story._id))).toEqual({ success: true, data: { deleted: true } });
    expect(await Story.countDocuments()).toBe(1);
  });
});
