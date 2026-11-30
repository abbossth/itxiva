import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyGroup: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { StudentProfile } = await import("@/lib/db/models/student-profile.model");
const { ChatMessage } = await import("@/lib/db/models/chat.model");
const bday = await import("@/lib/birthdays");
const actions = await import("@/actions/birthday.actions");

// 2026-12-02 — chorshanba. Guruh darsi: Du-Chor-Ju 16:30
const at = (time: string) => new Date(`2026-12-02T${time}:00+05:00`);

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(() => vi.useRealTimers());

async function seed() {
  const g = await Group.create({ name: "8-A", grade: 8, schedule: { days: [1, 3, 5], startTime: "16:30", endTime: "18:00" } });
  const free = await Group.create({ name: "8-B", grade: 8 }); // jadvalsiz — dars yo'q
  const mk = (login: string, groupId: import("mongoose").Types.ObjectId) => User.create({ login, fullName: `${login} Aliyev`, role: "student", passwordHash: "x", groupId, spendableBalance: 0, totalCoins: 0 });
  const ali = await mk("Ali", g._id);
  const vali = await mk("Vali", g._id);
  const olim = await mk("Olim", free._id);
  const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  await StudentProfile.create({ studentId: ali._id, birthDate: new Date("2012-12-02T00:00:00Z") });
  await StudentProfile.create({ studentId: olim._id, birthDate: new Date("2011-12-02T00:00:00Z") });
  await StudentProfile.create({ studentId: vali._id, birthDate: new Date("2012-05-10T00:00:00Z") });
  return { ali, vali, olim, mentor };
}

describe("tug'ilgan kun", () => {
  it("sana: 29-fevral kibisa bo'lmagan yilda 28-fevralda", () => {
    expect(bday.isBirthdayOn(new Date("2012-02-29T00:00:00Z"), "2027-02-28")).toBe(true);
    expect(bday.isBirthdayOn(new Date("2012-02-29T00:00:00Z"), "2028-02-28")).toBe(false);
    expect(bday.isBirthdayOn(new Date("2012-02-29T00:00:00Z"), "2028-02-29")).toBe(true);
  });

  it("dars bor guruhda — dars boshlanganda, darsi yo'q guruhda — ertalabdan; +10 coin va chatga e'lon yiliga bir marta", async () => {
    const { ali, olim } = await seed();
    vi.setSystemTime(at("09:00"));
    const list = await bday.todaysBirthdays();
    expect(list.map((p) => [p.name, p.open]).sort()).toEqual([["Ali Aliyev", false], ["Olim Aliyev", true]]);
    expect(await bday.celebrateBirthdays()).toBe(1); // faqat Olim
    expect((await User.findById(olim._id).lean())?.spendableBalance).toBe(10);
    expect((await User.findById(ali._id).lean())?.spendableBalance).toBe(0);

    vi.setSystemTime(at("16:20")); // darsdan 10 daqiqa oldin
    expect(await bday.celebrateBirthdays()).toBe(1);
    expect(await bday.celebrateBirthdays()).toBe(0); // takror yo'q
    expect((await User.findById(ali._id).lean())?.spendableBalance).toBe(10);
    expect(await ChatMessage.countDocuments({ system: true, text: /tug'ilgan kuni/ })).toBe(2);
  });

  it("guruhdosh va ustoz tabriklay oladi (kuniga bir marta), boshqa guruh o'quvchisi — yo'q", async () => {
    const { ali, vali, olim, mentor } = await seed();
    vi.setSystemTime(at("17:00"));
    actAs(sessionFor(vali));
    expect(await actions.congratulateBirthdayAction(String(ali._id))).toMatchObject({ success: true });
    expect(await actions.congratulateBirthdayAction(String(ali._id))).toMatchObject({ success: true, message: expect.stringContaining("allaqachon") });
    actAs(sessionFor(olim));
    expect((await actions.congratulateBirthdayAction(String(ali._id))).success).toBe(false);
    actAs(sessionFor(mentor));
    expect((await actions.congratulateBirthdayAction(String(olim._id))).success).toBe(true);
    expect(await ChatMessage.countDocuments({ text: /Tug'ilgan kuning bilan/ })).toBe(2);
  });
});
