import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
vi.mock("@/lib/storage/r2", () => ({
  uploadBuffer: vi.fn(async () => {}),
  getDownloadPresignedUrl: vi.fn(async () => "https://r2.example/x.webp"),
  getUploadPresignedUrl: vi.fn(async ({ key }: { key: string }) => ({ uploadUrl: `https://r2.example/put/${key}`, key })),
}));

const { POST, GET } = await import("@/app/api/stories/route");
const { getStoriesAction, openInstantAction, markStorySeenAction, deleteStoryAction, storyDetailsAction, toggleStoryLikeAction, commentStoryAction, deleteStoryCommentAction, replyStoryAction, reactStoryAction } = await import(
  "@/actions/story.actions"
);
const { setFollowAction } = await import("@/actions/follow.actions");
const { ChatMessage } = await import("@/lib/db/models/chat.model");
const { dropFeed } = await import("@/lib/stories-feed");
const { User } = await import("@/lib/db/models/user.model");
const { Story } = await import("@/lib/db/models/story.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  dropFeed();
});

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0]);
function post(kind: string, caption = "", extra: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("kind", kind);
  fd.set("caption", caption);
  for (const [k, v] of Object.entries(extra)) fd.set(k, v);
  fd.set("file", new File([PNG], "a.png", { type: "image/png" }));
  return POST(new NextRequest("http://localhost/api/stories", { method: "POST", body: fd }));
}

describe("storis va instant", () => {
  it("tasma: media to'g'ridan-to'g'ri ombordan; ko'rish va ❤️ keshni tashlamaydi (bazaga qayta so'rov yo'q)", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x" });
    actAs(sessionFor(ali));
    expect((await post("instant")).status).toBe(200);
    const st = await Story.findOne().lean();

    actAs(sessionFor(vali));
    const a = await getStoriesAction();
    const item = a.success ? a.data.users[0].items[0] : null;
    expect(item?.src).toBe(""); // boshqaning instanti — havolasiz (faqat bir marta ochilganda beriladi)
    const find = vi.spyOn(Story, "find");
    await toggleStoryLikeAction(String(st!._id));
    const b = await getStoriesAction();
    expect(b.success && b.data.users[0].items[0]).toMatchObject({ liked: true, likes: 1, src: item?.src });
    await markStorySeenAction(String(st!._id));
    const c = await getStoriesAction();
    expect(c.success && c.data.users).toEqual([]); // ko'rilgan instant darhol yo'qoladi
    expect(find).not.toHaveBeenCalled();
    find.mockRestore();
  });

  it("instant bir martalik — hamma uchun (ustoz ham): havola faqat ochilganda, 1 daqiqadan keyin qayta ochilmaydi; egasi — har doim", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x" });
    const sami = await User.create({ login: "sami", fullName: "Sami Olimov", role: "student", passwordHash: "x" });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(ali));
    expect((await post("instant")).status).toBe(200);
    expect((await post("instant", "", { audience: "custom", allow: String(sami._id) })).status).toBe(200);
    const [pub, priv] = await Story.find().sort({ createdAt: 1 }).lean();
    const age = (id: unknown, who: unknown) => Story.collection.updateOne({ _id: id as never }, { $set: { "views.$[v].at": new Date(Date.now() - 120_000), "opened.$[v].at": new Date(Date.now() - 120_000) } }, { arrayFilters: [{ "v.userId": who }] });

    // Egasi — o'zinikini har doim ochadi, ko'rganlarga yozilmaydi
    const own = await getStoriesAction();
    expect(own.success && own.data.users[0].items[0].src).toBe("https://r2.example/x.webp");
    expect(await openInstantAction(String(pub._id))).toMatchObject({ success: true });

    actAs(sessionFor(vali));
    expect(await openInstantAction(String(pub._id))).toEqual({ success: true, data: { src: "https://r2.example/x.webp" } });
    expect(await openInstantAction(String(pub._id))).toMatchObject({ success: true }); // sahifa qayta yuklansa — 1 daqiqa ichida
    expect((await Story.findById(pub._id).lean())!.views).toHaveLength(1);
    const vf = await getStoriesAction();
    expect(vf.success && vf.data.users).toEqual([]); // ochilgan instant tasmadan darhol yo'qoladi
    await age(pub._id, vali._id);
    expect(await openInstantAction(String(pub._id))).toMatchObject({ success: false, error: expect.stringContaining("bir marta") });
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${pub._id}`))).status).toBe(404);
    expect(await openInstantAction(String(priv._id))).toMatchObject({ success: false }); // unga emas

    // Ustoz ham bir marta: unga tegishlisi — «Ko'rganlar»ga, nazorat uchun ochgani — faqat «ochilgan»
    actAs(sessionFor(mentor));
    const watch = await getStoriesAction({ watch: true });
    expect(watch.success && watch.data.users[0].items.map((i) => i.src)).toEqual(["", ""]);
    expect(await openInstantAction(String(pub._id))).toMatchObject({ success: true });
    expect(await openInstantAction(String(priv._id))).toMatchObject({ success: true });
    const [p2, v2] = [(await Story.findById(pub._id).lean())!, (await Story.findById(priv._id).lean())!];
    expect(p2.views.map((v) => String(v.userId))).toEqual([String(vali._id), String(mentor._id)]);
    expect([v2.views.length, v2.opened?.map((v) => String(v.userId))]).toEqual([0, [String(mentor._id)]]);
    const after = await getStoriesAction({ watch: true });
    expect(after.success && after.data.users).toEqual([]);
    await age(pub._id, mentor._id);
    await age(priv._id, mentor._id);
    expect(await openInstantAction(String(pub._id))).toMatchObject({ success: false });
    expect(await openInstantAction(String(priv._id))).toMatchObject({ success: false });
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${pub._id}`))).status).toBe(404);
  });

  it("«Instantlarni yashirish»: boshqalarniki kelmaydi, storislar va o'zinikilar qoladi; sozlama chat sozlamalaridan", async () => {
    const { setChatSettingsAction } = await import("@/actions/chat.actions");
    const premium = { premiumUntil: new Date(Date.now() + 86_400_000) };
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", ...premium });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x", ...premium });
    actAs(sessionFor(ali));
    expect((await post("instant")).status).toBe(200);
    expect((await post("story", "Salom")).status).toBe(200);
    actAs(sessionFor(vali));
    expect((await post("instant")).status).toBe(200);
    const kinds = async () => {
      dropFeed();
      const f = await getStoriesAction();
      return f.success ? { hidden: f.data.instantsHidden, items: f.data.users.flatMap((u) => u.items.map((i) => `${u.mine ? "men" : "ali"}:${i.kind}`)).sort() } : null;
    };
    expect(await kinds()).toEqual({ hidden: false, items: ["ali:instant", "ali:story", "men:instant"] });
    expect(await setChatSettingsAction({ hideInstants: true })).toMatchObject({ success: true, data: { hideInstants: true } });
    expect(await kinds()).toEqual({ hidden: true, items: ["ali:story", "men:instant"] });
    expect(await openInstantAction(String((await Story.findOne({ userId: ali._id, kind: "instant" }).lean())!._id))).toMatchObject({ success: true }); // havola bilan — baribir ochiladi
    await setChatSettingsAction({ hideInstants: false });
    expect((await kinds())?.hidden).toBe(false);
  });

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
    expect(await storyDetailsAction(String(story._id))).toMatchObject({ success: true, data: { viewers: null, likers: null } });

    actAs(sessionFor(ali));
    expect(await storyDetailsAction(String(instant._id))).toMatchObject({ success: true, data: { viewers: [{ name: "Vali Karimov" }] } });

    actAs(sessionFor(mentor));
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${instant._id}`))).status).toBe(302);
    expect(await deleteStoryAction(String(story._id))).toEqual({ success: true, data: { deleted: true } });
    expect(await Story.countDocuments()).toBe(1);
  });

  it("javob shaxsiy chatga, ❤️, izoh, kim ko'rdi; auditoriya: guruh, tanlanganlar, yashirish, obunachilar", async () => {
    const premium = { premiumUntil: new Date(Date.now() + 86_400_000) };
    const g1 = new (await import("mongoose")).default.Types.ObjectId();
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", groupId: g1, ...premium });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x", groupId: g1 });
    const sami = await User.create({ login: "sami", fullName: "Sami Olimov", role: "student", passwordHash: "x" });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });

    actAs(sessionFor(ali));
    expect((await post("story", "Hammaga")).status).toBe(200);
    expect((await post("story", "Guruhga", { audience: "group" })).status).toBe(200);
    expect((await post("story", "Faqat Sami", { audience: "custom", allow: String(sami._id) })).status).toBe(200);
    expect((await post("story", "Validan yashirin", { hide: String(vali._id) })).status).toBe(200);
    expect((await post("story", "Obunachilarga", { audience: "followers" })).status).toBe(200);
    expect((await post("story", "x", { audience: "custom" })).status).toBe(400); // hech kim tanlanmagan
    const all = await Story.find().sort({ createdAt: 1 }).lean();
    const id = (cap: string) => String(all.find((s) => s.caption === cap)!._id);
    const captions = async () => {
      dropFeed();
      const f = await getStoriesAction();
      return f.success ? f.data.users.flatMap((u) => u.items.map((i) => i.caption)) : [];
    };

    actAs(sessionFor(vali));
    expect(await captions()).toEqual(["Hammaga", "Guruhga"]);
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${id("Faqat Sami")}`))).status).toBe(404);
    expect(await setFollowAction(String(ali._id), true)).toMatchObject({ success: true, data: { following: true, followers: 1 } });
    expect(await captions()).toEqual(["Hammaga", "Guruhga", "Obunachilarga"]);
    expect((await GET(new NextRequest(`http://localhost/api/stories?s=${id("Obunachilarga")}`))).status).toBe(302);

    actAs(sessionFor(sami));
    expect(await captions()).toEqual(["Hammaga", "Faqat Sami", "Validan yashirin"]);

    actAs(sessionFor(mentor));
    expect(await captions()).toEqual(["Hammaga", "Guruhga", "Validan yashirin"]); // o'ziga tegishlilari
    const watched = await getStoriesAction({ watch: true });
    expect(watched.success && watched.data.users[0].items.length).toBe(5); // «Kuzatuv»da — hammasi

    // Javob — egasining shaxsiy chatiga
    actAs(sessionFor(vali));
    const sid = id("Hammaga");
    const reply = await replyStoryAction(sid, "Zo'r!");
    expect(reply.success).toBe(true);
    const dm = await ChatMessage.findOne({ senderId: vali._id }).lean();
    expect(dm?.text).toContain("Storisingizga javob");
    expect(dm?.text).toContain("Zo'r!");
    // ❤️ va izoh
    expect(await toggleStoryLikeAction(sid)).toEqual({ success: true, data: { liked: true, likes: 1 } });
    const c = await commentStoryAction(sid, "  Ajoyib   surat ");
    expect(c).toMatchObject({ success: true, data: { comments: [{ name: "Vali Karimov", text: "Ajoyib surat", canDelete: true }], viewers: null } });
    await markStorySeenAction(sid);

    actAs(sessionFor(sami));
    const det = await storyDetailsAction(sid);
    expect(det).toMatchObject({ success: true, data: { comments: [{ canDelete: false }] } });
    expect(await deleteStoryCommentAction(sid, det.success ? det.data.comments[0].id : "")).toMatchObject({ success: false });
    expect(await replyStoryAction(id("Guruhga"), "salom")).toMatchObject({ success: false }); // ko'ra olmaydi

    actAs(sessionFor(ali));
    expect(await storyDetailsAction(sid)).toMatchObject({ success: true, data: { viewers: [{ name: "Vali Karimov", liked: true }], likers: ["Vali Karimov"] } });
    dropFeed();
    const mine = await getStoriesAction();
    expect(mine.success && mine.data.users[0].items[0]).toMatchObject({ likes: 1, comments: 1, views: 1, audience: "all" });
  });

  it("video: imzolangan havola, uzunlik chegarasi (storis 20 s, instant 10 s) va kunlik limit", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    actAs(sessionFor(ali));
    const json = (body: object) => POST(new NextRequest("http://localhost/api/stories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const base = { kind: "story", contentType: "video/mp4", size: 1000, duration: 19 };
    expect((await json({ ...base, action: "sign", duration: 21 })).status).toBe(400);
    expect((await json({ ...base, kind: "instant", action: "sign", duration: 11 })).status).toBe(400);
    expect((await json({ ...base, action: "sign", size: 40 * 1024 * 1024 })).status).toBe(400);
    const signed = await (await json({ ...base, action: "sign" })).json();
    expect(signed.data.key).toMatch(new RegExp(`^stories/${ali._id}/.+\\.mp4$`));
    expect((await json({ ...base, action: "create", key: "stories/boshqa/x.mp4" })).status).toBe(400);
    expect((await json({ ...base, action: "create", key: signed.data.key })).status).toBe(200);
    expect(await Story.findOne().lean()).toMatchObject({ media: "video", duration: 19, mime: "video/mp4" });
    // Rasm ham to'g'ridan-to'g'ri omborga (server xotirasidan o'tmaydi)
    const img = { kind: "story", contentType: "image/webp", size: 200_000 };
    expect((await json({ ...img, action: "sign", size: 5 * 1024 * 1024 })).status).toBe(400);
    const si = await (await json({ ...img, action: "sign" })).json();
    expect((await json({ ...img, action: "create", key: si.data.key })).status).toBe(200);
    expect(await Story.findOne({ key: si.data.key }).lean()).toMatchObject({ media: "image", duration: null });
    for (let i = 0; i < 8; i++) expect((await post("story")).status).toBe(200);
    expect((await post("story")).status).toBe(400); // kuniga 10 ta storis
    expect((await post("instant")).status).toBe(200); // instant — alohida (10 ta)
  });
  it("belgilash (@): belgilanganga xabar boradi va u yashirin auditoriyada ham ko'radi; oldindan ko'rinish saqlanadi; reaksiya egasiga boradi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x" });
    const soli = await User.create({ login: "soli", fullName: "Soli", role: "student", passwordHash: "x" });
    actAs(sessionFor(ali));
    const json = (body: object) => POST(new NextRequest("http://localhost/api/stories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const thumb = "data:image/webp;base64,UklGRhIAAABXRUJQVlA4IAYAAAAwAQCdASo=";
    const base = { kind: "instant", contentType: "image/webp", size: 1000, audience: "custom", allow: [String(soli._id)], hide: [String(vali._id)], mentions: [String(vali._id), "yomon", String(ali._id)], thumb };
    const si = await (await json({ ...base, action: "sign" })).json();
    expect((await json({ ...base, action: "create", key: si.data.key })).status).toBe(200);
    const st = await Story.findOne().lean();
    expect(st).toMatchObject({ thumb, mentions: [{ name: "Vali Karimov" }], hideIds: [] });
    await new Promise((r) => setTimeout(r, 50)); // xabar fonda yuboriladi
    expect(await ChatMessage.findOne({ senderId: ali._id }).lean()).toMatchObject({ text: expect.stringContaining("belgiladim") });

    actAs(sessionFor(vali));
    const feed = await getStoriesAction();
    expect(feed.success && feed.data.users[0].items[0]).toMatchObject({ thumb, mentions: [{ name: "Vali Karimov" }] });
    expect(await reactStoryAction(String(st!._id), "nimadir")).toMatchObject({ success: false });
    expect(await reactStoryAction(String(st!._id), "🔥")).toEqual({ success: true, data: { emoji: "🔥" } });
    expect(await reactStoryAction(String(st!._id), "😂")).toEqual({ success: true, data: { emoji: "😂" } });
    expect((await Story.findById(st!._id).lean())!.reactions).toMatchObject([{ emoji: "😂" }]);
    expect(await ChatMessage.findOne({ senderId: vali._id, text: /reaksiya/ }).lean()).toBeNull(); // instant reaksiyasi chatga kelmaydi

    actAs(sessionFor(ali));
    expect(await reactStoryAction(String(st!._id), "🔥")).toMatchObject({ success: false }); // o'zinikiga emas
    expect(await storyDetailsAction(String(st!._id))).toMatchObject({ success: true, data: { viewers: [{ name: "Vali Karimov", reaction: "😂" }] } });
  });
  it("ustoz: oddiy rejimda o'ziga tegishlilari, «Kuzatuv»da hammasi; nazorat uchun ko'rish yozilmaydi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x" });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(ali));
    expect((await post("story", "Hammaga")).status).toBe(200);
    expect((await post("instant", "", { audience: "custom", allow: String(vali._id) })).status).toBe(200);
    expect((await post("story", "Yashirin", { hide: String(mentor._id) })).status).toBe(200);
    const secret = await Story.findOne({ caption: "Yashirin" }).lean();

    actAs(sessionFor(mentor));
    const main = await getStoriesAction();
    expect(main.success && main.data.users[0].items.map((i) => i.caption)).toEqual(["Hammaga"]);
    const watch = await getStoriesAction({ watch: true });
    expect(watch.success && watch.data.users[0].items.map((i) => [i.kind, i.watch])).toEqual([["story", false], ["instant", true], ["story", true]]);
    await markStorySeenAction(String(secret!._id));
    expect((await Story.findById(secret!._id).lean())!.views).toEqual([]);
  });
});

describe("kunlik limit", () => {
  it("storis ham, instant ham — kuniga 10 tadan (alohida); kechagilar sanalmaydi (Toshkent yarim tunidan noldan)", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", premiumUntil: new Date(Date.now() + 86_400_000) });
    actAs(sessionFor(ali));
    const { dateFromKey, toDateKey } = await import("@/lib/schedule");
    const dayStart = dateFromKey(toDateKey());
    const mk = (kind: "story" | "instant", at: Date, i: number) => ({
      userId: ali._id,
      kind,
      key: `stories/${ali._id}/${kind}-${i}-${at.getTime()}.png`,
      mime: "image/png",
      media: "image",
      expiresAt: new Date(Date.now() + 86_400_000),
      createdAt: at,
      updatedAt: at,
    });
    // Kecha (bugun yarim tundan 1 soniya oldin) — 10 ta storis: bugungi sanoqqa kirmaydi
    await Story.collection.insertMany(Array.from({ length: 10 }, (_, i) => mk("story", new Date(dayStart.getTime() - 1000), i)) as never[]);
    expect((await post("story")).status).toBe(200);
    // Bugun yana 9 ta (jami 10) — keyingisi rad etiladi; instant esa alohida sanaladi
    await Story.collection.insertMany(Array.from({ length: 9 }, (_, i) => mk("story", new Date(dayStart.getTime() + 1000), i)) as never[]);
    const over = await post("story");
    expect(over.status).toBe(400);
    expect((await over.json()).error).toMatch(/10 ta storis/);
    expect((await post("instant")).status).toBe(200);
  });
});
