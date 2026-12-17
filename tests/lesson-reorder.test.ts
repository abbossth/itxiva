import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

// Darslarni qo'llanma bo'yicha tartiblash: raqamlar, qo'llanmadan tashqarilarini yashirish, sanalar, vazifa muddatlari.

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { lessonReorderApplyAction, lessonReorderPreviewAction } = await import("@/actions/lesson-reorder.actions");
const { DUE_FAR, DUE_NEAR } = await import("@/lib/lesson-reorder");
const { applyExamPrep } = await import("@/lib/exam-prep");
const { planFor } = await import("@/lib/curriculum");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { User } = await import("@/lib/db/models/user.model");
const { Announcement } = await import("@/lib/db/models/announcement.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);
const hw = (dueAt: Date | null, isEnabled = true) => ({ isEnabled, instructions: "Vazifa", attachments: [], dueAt, coinsReward: 40 });

describe("darslarni tartiblash", () => {
  it("qo'llanma tartibi 1..N, qolganlari yashirin va oxirida, sanalar jadval bo'yicha, vazifalar 29-dek / 10-yan; bir marta", async () => {
    // Toq kunlar: Du-Chor-Ju
    const g = await Group.create({ name: "XSH-25I0801", grade: 8, schedule: { days: [1, 3, 5], startTime: "14:00", endTime: "15:30" } });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const student = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id });
    const [p1, p2, p3] = planFor("cs8").lessons;
    // Aralash tartib: qo'llanmadan tashqari dars o'rtada, qo'llanma darslari teskari
    const extra = await Lesson.create({ groupId: g._id, quarter: 1, order: 1, title: "Tanishuv o'yini", isPublished: true, date: day("2026-09-07"), homework: hw(new Date("2026-12-28T18:59:00Z")) });
    const l3 = await Lesson.create({ groupId: g._id, quarter: 1, order: 2, title: p3.title, planKey: p3.key, isPublished: true, date: day("2026-09-09"), homework: hw(new Date("2026-12-28T18:59:00Z")) });
    const l1 = await Lesson.create({ groupId: g._id, quarter: 1, order: 2, title: p1.title, planKey: p1.key, isPublished: true, date: day("2026-09-11"), homework: hw(new Date("2026-12-28T18:59:00Z")) });
    const l2 = await Lesson.create({ groupId: g._id, quarter: 1, order: 5, title: p2.title, planKey: p2.key, isPublished: true, date: day("2026-09-21"), homework: hw(new Date("2026-12-20T18:59:00Z")) });
    const q2a = await Lesson.create({ groupId: g._id, quarter: 2, order: 1, title: "Massivlar", isPublished: true, homework: hw(new Date("2027-02-01T18:59:00Z")) });
    const past = await Lesson.create({ groupId: g._id, quarter: 2, order: 2, title: "O'tgan", isPublished: true, homework: hw(new Date("2026-11-01T18:59:00Z")) });

    actAs(sessionFor(student));
    await expect(lessonReorderApplyAction()).rejects.toThrow();
    actAs(sessionFor(mentor));
    const now = new Date("2026-12-17T10:00:00Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(now);
    try {
      const pre = await lessonReorderPreviewAction();
      expect(pre).toMatchObject({ success: true, data: { done: false, groups: [{ guide: 3, hidden: 1, firstKey: "2026-09-07", lastKey: "2026-09-11", near: 2, far: 2 }] } });
      expect((await Lesson.findById(extra._id).lean())!.isPublished).toBe(true); // ko'rib chiqish yozmaydi

      expect(await lessonReorderApplyAction()).toMatchObject({ success: true, data: { done: true } });
    } finally {
      vi.useRealTimers();
    }
    const get = async (id: unknown) => (await Lesson.findById(id).lean())!;
    expect([(await get(l1._id)).order, (await get(l2._id)).order, (await get(l3._id)).order, (await get(extra._id)).order]).toEqual([1, 2, 3, 4]);
    expect(await get(extra._id)).toMatchObject({ isPublished: false });
    expect((await get(extra._id)).autoPublishedAt).toBeTruthy(); // dars kuni o'zi qayta ochilmaydi
    // Du 7, Chor 9, Ju 11, Du 14 — sentabr
    expect([(await get(l1._id)).date, (await get(l2._id)).date, (await get(l3._id)).date, (await get(extra._id)).date]).toEqual(
      ["2026-09-07", "2026-09-09", "2026-09-11", "2026-09-14"].map(day)
    );
    // Oldindagi 4 ta vazifa (yashirilgani va muddati o'tgani kirmaydi): eng yaqin 2 tasi — 29-dek, qolgan 2 tasi — 10-yan
    expect((await get(l2._id)).homework!.dueAt).toEqual(DUE_NEAR); // eng yaqin (20-dek)
    expect((await get(l1._id)).homework!.dueAt).toEqual(DUE_NEAR);
    expect((await get(l3._id)).homework!.dueAt).toEqual(DUE_FAR);
    expect((await get(q2a._id)).homework!.dueAt).toEqual(DUE_FAR);
    expect((await get(extra._id)).homework!.dueAt).toEqual(new Date("2026-12-28T18:59:00Z")); // yashirilgan — tegilmaydi
    expect((await get(past._id)).homework!.dueAt).toEqual(new Date("2026-11-01T18:59:00Z"));
    // Imtihon tayyorgarligi keyin muddatlarni 28-dekabrga qaytarmaydi (2-chorak darslari faol chorakdan keyin — kirmaydi)
    expect((await applyExamPrep(String(mentor._id), { dryRun: true })).moved).toBe(0);
    // E'lon: yangi muddatlar
    expect(await Announcement.findOne({ title: /muddatlari yangilandi/ }).lean()).toMatchObject({ status: "published", groupIds: [g._id], endsAt: DUE_FAR });
    // Ikkinchi marta — karta ko'rinmaydi
    expect(await lessonReorderPreviewAction()).toMatchObject({ success: true, data: { done: true } });
  });
});
