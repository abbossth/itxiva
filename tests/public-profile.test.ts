import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

const { getPublicProfile } = await import("@/lib/public-profile");
const { forgetTitles } = await import("@/lib/titles");
const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { StudentBadge } = await import("@/lib/db/models/student-badge.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  forgetTitles();
});

describe("ommaviy profil", () => {
  it("faqat kerakli ma'lumotlar; onlaynni yashirgan Premium — o'quvchiga ko'rinmaydi, ustozga ko'rinadi", async () => {
    const g = await Group.create({ name: "XSH-25I0801", grade: 8 });
    const ali = await User.create({
      login: "ali_login", fullName: "Ali Valiyev", role: "student", passwordHash: "x", groupId: g._id, spendableBalance: 500, xp: 120,
      lastActiveAt: new Date(), premiumUntil: new Date(Date.now() + 86_400_000), chatHideOnline: true,
    });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: g._id });
    await StudentBadge.create([
      { studentId: ali._id, badge: "tests", tier: "bronze", coins: 1 },
      { studentId: ali._id, badge: "tests", tier: "silver", coins: 1 },
    ]);
    const p = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "student" }))!;
    expect(p).toMatchObject({ name: "Ali Valiyev", group: expect.any(String), grade: 8, online: false, lastActiveAt: null, isMe: false, title: { coin: 1, xp: true } });
    expect(p.badges).toEqual([{ id: "tests", title: "Zukko", tier: "silver" }]);
    const json = JSON.stringify(p);
    expect(json).not.toContain("ali_login");
    expect(json).not.toContain("500");
    const asMentor = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "mentor" }))!;
    expect(asMentor.online).toBe(true);
    expect(await getPublicProfile("nope", { userId: String(vali._id), role: "student" })).toBeNull();
  });

  it("o'quvchi tanlagani: boshqalarga yashirin bo'limlar yo'q; egasi va ustoz ko'radi (yashirilganlar ro'yxati bilan); seriya, o'rin, «O'zim haqimda»", async () => {
    const g = await Group.create({ name: "XSH-25I0802", grade: 8 });
    const ali = await User.create({
      login: "ali2", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id, xp: 300, totalCoins: 300, about: "Python yaxshi ko'raman",
      streak: { current: 4, best: 9, lastDayKey: new Date().toISOString().slice(0, 10) },
      profilePrivacy: { group: false, rank: false, about: true, junk: true },
    });
    const vali = await User.create({ login: "vali2", fullName: "Vali", role: "student", passwordHash: "x", groupId: g._id, xp: 500, totalCoins: 500 });
    const other = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "student" }))!;
    expect(other).toMatchObject({ group: null, grade: null, rank: null, about: "Python yaxshi ko'raman", privacy: null, hiddenFields: [] });

    const me = (await getPublicProfile(String(ali._id), { userId: String(ali._id), role: "student" }))!;
    expect(me.group).not.toBeNull();
    expect(me.rank).toEqual({ place: 2, of: 2 });
    expect(me.hiddenFields).toEqual(["group", "rank", "readiness"]);
    expect(me.privacy).toMatchObject({ group: false, rank: false, readiness: false, photo: true });
    expect(me.privacy).not.toHaveProperty("junk");

    const mentor = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "mentor" }))!;
    expect(mentor.group).not.toBeNull();
    expect(mentor.hiddenFields).toContain("group");
  });

  it("hammasi yashirilsa: sovg'alar, nishonlar, obunachilar, personaj, daraja ham yo'q", async () => {
    const { PROFILE_FIELDS } = await import("@/lib/profile-privacy");
    const ali = await User.create({
      login: "ali3", fullName: "Ali", role: "student", passwordHash: "x", xp: 50, about: "salom",
      profilePrivacy: Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, false])),
    });
    const vali = await User.create({ login: "vali3", fullName: "Vali", role: "student", passwordHash: "x" });
    const p = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "student" }))!;
    expect(p).toMatchObject({ level: null, look: null, progress: null, streak: null, about: "", followers: -1, following: -1, badges: [], joinedAt: null, photoUrl: null });
    expect(p.gifts.total).toBe(0);
    expect(p.name).toBe("Ali");
  });
});

describe("profil sozlamalari: tozalash", () => {
  it("cleanAbout — boshqaruv belgilari, ortiqcha bo'shliq va uzunlik", async () => {
    const { cleanAbout, ABOUT_MAX, cleanPrivacy } = await import("@/lib/profile-privacy");
    expect(cleanAbout("  salom\u0007   dunyo\n\n\nyana  ")).toBe("salom dunyo\nyana");
    expect(cleanAbout("a".repeat(500))).toHaveLength(ABOUT_MAX);
    expect(cleanAbout(42)).toBe("");
    expect(cleanPrivacy({ photo: "yes", group: false })).toMatchObject({ photo: true, group: false, readiness: false });
  });
});

describe("ustoz profili", () => {
  it("ustoz ham tanlaydi: o'quvchiga yashirilgani ko'rinmaydi, ustozning o'ziga «yashirilganlar» ro'yxati (faqat ustoz bandlari)", async () => {
    const m = await User.create({ login: "ustoz_p", fullName: "Ustoz", role: "mentor", passwordHash: "x", about: "Python ustozi", profilePrivacy: { about: false, follows: false, group: false } });
    const s = await User.create({ login: "oq_p", fullName: "O'quvchi", role: "student", passwordHash: "x" });
    const asStudent = (await getPublicProfile(String(m._id), { userId: String(s._id), role: "student" }))!;
    expect(asStudent).toMatchObject({ role: "mentor", about: "", followers: -1, look: null, privacy: null, hiddenFields: [] });
    expect(asStudent.joinedAt).not.toBeNull();
    const own = (await getPublicProfile(String(m._id), { userId: String(m._id), role: "mentor" }))!;
    expect(own.about).toBe("Python ustozi");
    expect(own.hiddenFields).toEqual(["about", "follows"]);
  });
});

describe("noyob kolleksiya", () => {
  it("sanoqli afsonaviy/noyob sovg'alar tepada (qimmatidan), yashirilgani boshqaga yo'q; sotuvdagisi belgilanadi", async () => {
    const { Gift } = await import("@/lib/db/models/gift.model");
    const ali = await User.create({ login: "ali_t", fullName: "Ali", role: "student", passwordHash: "x" });
    const vali = await User.create({ login: "vali_t", fullName: "Vali", role: "student", passwordHash: "x" });
    await Gift.create([
      { fromId: vali._id, toId: ali._id, gift: "u-dragon", coins: 2600, no: 1 },
      { fromId: vali._id, toId: ali._id, gift: "a-astrolabe", coins: 6000, no: 1, listedAt: new Date() },
      { fromId: vali._id, toId: ali._id, gift: "a-minaret", coins: 4200, no: 2, hidden: true },
      { fromId: vali._id, toId: ali._id, gift: "rose", coins: 15 },
    ]);
    const p = (await getPublicProfile(String(ali._id), { userId: String(vali._id), role: "student" }))!;
    expect(p.treasures.map((t) => t.gift)).toEqual(["a-astrolabe", "u-dragon"]);
    expect(p.treasures[0]).toMatchObject({ listed: true, sellable: false, no: 1, limit: 1 });
    const own = (await getPublicProfile(String(ali._id), { userId: String(ali._id), role: "student" }))!;
    expect(own.treasures.map((t) => t.gift)).toEqual(["a-astrolabe", "a-minaret", "u-dragon"]);
    expect(own.treasures.find((t) => t.gift === "u-dragon")).toMatchObject({ sellable: true, availableAt: expect.any(String) });
  });
});
