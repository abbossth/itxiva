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
});
