import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);

const { User } = await import("@/lib/db/models/user.model");
const { NEWS, pendingNews, pendingNewsList, NEWS_MAX_AGE_DAYS, NEWS_MAX_BATCH } = await import("@/lib/whats-new");
const news = await import("@/actions/news.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  // "Bugun" — eng yangi e'lon kuni: e'lonlar eskirgani (3 hafta) uchun testlar vaqt o'tib yiqilmasin
  vi.useFakeTimers({ now: Math.max(...NEWS.map((n) => Date.parse(n.date))) + 3_600_000, toFake: ["Date"] });
});
afterEach(() => vi.useRealTimers());

describe("Yangilik e'lonlari", () => {
  it("har bir yozuvning id si yagona, slaydlari bor; o'quvchi va mentor uchun alohida", () => {
    expect(new Set(NEWS.map((n) => n.id)).size).toBe(NEWS.length);
    for (const n of NEWS) expect(n.slides.length).toBeGreaterThan(0);
    expect(pendingNews([], "student")?.audience).toBe("student");
    expect(pendingNews([], "mentor")?.audience).toBe("mentor");
  });

  it("mentorga — mentor yangiligi, o'quvchiga — o'quvchiniki; ko'rilgani qayta chiqmaydi, boshqa rolniki belgilanmaydi", async () => {
    const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x" });
    actAs(sessionFor(mentor));
    const m = await news.getPendingNewsAction();
    expect(m?.item.audience).toBe("mentor");
    const studentItem = NEWS.find((n) => n.audience === "student")!;
    await news.markNewsSeenAction(studentItem.id);
    expect((await User.findById(mentor._id).lean())?.seenNews).toEqual([]);
    await news.markNewsSeenAction(m!.item.id);
    expect((await news.getPendingNewsAction())?.item.id).not.toBe(m!.item.id);

    actAs(sessionFor(ali));
    expect((await news.getPendingNewsAction())?.item.audience).toBe("student");
  });

  it("bir nechta ko'rilmagan e'lon — bitta oynada ro'yxat; eskilari (3 haftadan oshgan) chiqmaydi; hammasi birdan belgilanadi", async () => {
    const newest = Date.parse(NEWS.find((n) => n.audience === "student")!.date);
    const list = pendingNewsList([], "student", newest);
    expect(list.length).toBeGreaterThan(1);
    expect(list.length).toBeLessThanOrEqual(NEWS_MAX_BATCH);
    expect(list.every((n) => n.audience === "student" && Date.parse(n.date) >= newest - NEWS_MAX_AGE_DAYS * 86_400_000)).toBe(true);
    // juda keyin kirgan o'quvchiga eskilar chiqmaydi
    expect(pendingNewsList([], "student", newest + (NEWS_MAX_AGE_DAYS + 1) * 86_400_000)).toEqual([]);

    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x" });
    actAs(sessionFor(ali));
    const res = await news.getPendingNewsAction();
    expect(res?.items.length).toBeGreaterThan(1);
    expect(res?.item.id).toBe(res?.items[0].id);
    await news.markNewsSeenAction(res!.items.map((x) => x.id));
    const after = await news.getPendingNewsAction();
    expect(after === null || !res!.items.some((x) => x.id === after.item.id)).toBe(true);
    // boshqa rolning e'loni belgilanmaydi
    const mentorItem = NEWS.find((n) => n.audience === "mentor")!;
    await news.markNewsSeenAction([mentorItem.id]);
    expect((await User.findById(ali._id).lean())?.seenNews).not.toContain(mentorItem.id);
  });

  it("qurilma bo'yicha: kompyuterda ko'rilgani telefonda ham chiqadi; yangi qurilma akkauntdagi ro'yxatdan boshlaydi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x" });
    actAs(sessionFor(ali));
    // Kompyuter: ro'yxat yuritilmagan — akkauntdagidek, seed bo'sh
    const pc = await news.getDeviceNewsAction(null);
    expect(pc.items.length).toBeGreaterThan(0);
    expect(pc.seed).toEqual([]);
    await news.markNewsSeenAction(pc.items.map((x) => x.id));
    // Telefon (o'z ro'yxati bo'sh): kompyuterda ko'rilgan yangi e'lonlar shu yerda ham chiqadi
    const phone = await news.getDeviceNewsAction([]);
    expect(phone.items.map((x) => x.id)).toContain(pc.items[0].id);
    expect(phone.look).not.toBeNull();
    // Telefonda ham ko'rildi — endi chiqmaydi
    expect((await news.getDeviceNewsAction(phone.items.map((x) => x.id))).items.filter((x) => phone.items.some((y) => y.id === x.id))).toEqual([]);
    // Ro'yxat yuritmagan eski qurilma: akkauntda ko'rilganlar seed bo'lib qaytadi va qayta chiqmaydi
    const old = await news.getDeviceNewsAction(null);
    expect(old.seed).toEqual(expect.arrayContaining(pc.items.map((x) => x.id)));
    expect(old.items.some((x) => pc.items.some((y) => y.id === x.id))).toBe(false);
  });
});
