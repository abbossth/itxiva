import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

// Imtihonga tayyorgarlik: vazifasiz darslarga vazifa, hamma vazifa ochiq va muddati 28-dekabr, yopiq testlar ochiq, e'lon.

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { examPrepApplyAction, examPrepPreviewAction } = await import("@/actions/exam-prep.actions");
const { EXAM_PREP_DUE } = await import("@/lib/exam-prep");
const { planFor } = await import("@/lib/curriculum");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { User } = await import("@/lib/db/models/user.model");
const { Announcement } = await import("@/lib/db/models/announcement.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("imtihonga tayyorgarlik", () => {
  it("vazifa qo'shiladi/ochiladi, muddat 28-dekabr, testlar ochiladi, e'lon chiqadi; qoralama va nofaol guruhga tegmaydi", async () => {
    await AppSettings.create({ key: "global", quarter: 2 }); // faol chorak — 2 (3-chorak darslari olinmaydi)
    const g = await Group.create({ name: "XSH-25I0801", grade: 8 });
    const old = await Group.create({ name: "XSH-24I0801", grade: 8, isActive: false });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const student = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id });
    const p = planFor("cs8").lessons[1];
    const hw = (isEnabled: boolean, dueAt: Date | null) => ({ isEnabled, instructions: "Mening vazifam", attachments: [], dueAt, coinsReward: 40 });
    const fromPlan = await Lesson.create({ groupId: g._id, quarter: 1, order: 1, title: p.title, planKey: p.key, isPublished: true });
    const q2 = await Lesson.create({ groupId: g._id, quarter: 2, order: 1, title: "Massivlar", isPublished: true });
    const closed = await Lesson.create({ groupId: g._id, quarter: 2, order: 2, title: "Funksiyalar", isPublished: true, homework: hw(false, null) });
    const open = await Lesson.create({ groupId: g._id, quarter: 2, order: 3, title: "Sikllar", isPublished: true, homework: hw(true, new Date("2026-11-01")) });
    const draft = await Lesson.create({ groupId: g._id, quarter: 2, order: 4, title: "Qoralama", isPublished: false });
    const inactive = await Lesson.create({ groupId: old._id, quarter: 2, order: 1, title: "Eski", isPublished: true });
    const question = [{ type: "single_choice" as const, prompt: "2+2?", options: ["4", "5"], correctAnswers: ["4"], points: 1 }];
    await Quiz.create({ lessonId: q2._id, title: "T1", questions: question, isPublished: false });
    await Quiz.create({ lessonId: draft._id, title: "T2", questions: question, isPublished: false });

    actAs(sessionFor(student));
    await expect(examPrepApplyAction()).rejects.toThrow();
    actAs(sessionFor(mentor));
    const pre = await examPrepPreviewAction();
    expect(pre).toMatchObject({ success: true, data: { groups: 1, lessons: 4, added: 2, opened: 1, moved: 2, quizzes: 1 } });
    expect(await Lesson.countDocuments({ "homework.instructions": { $exists: true } })).toBe(2); // ko'rib chiqish hech narsa yozmaydi

    const r = await examPrepApplyAction();
    expect(r).toMatchObject({ success: true, data: { added: 2, opened: 1, moved: 2, quizzes: 1 } });
    const get = async (id: unknown) => (await Lesson.findById(id).lean())!.homework!;
    expect((await get(fromPlan._id)).instructions).toBe(p.homework);
    expect((await get(q2._id)).instructions).toContain("«Massivlar»");
    for (const id of [fromPlan._id, q2._id, closed._id, open._id]) {
      const h = await get(id);
      expect(h.isEnabled).toBe(true);
      expect(new Date(h.dueAt!).toISOString()).toBe(EXAM_PREP_DUE.toISOString());
    }
    expect((await get(closed._id)).instructions).toBe("Mening vazifam");
    expect((await Lesson.findById(draft._id).lean())!.homework ?? null).toBeNull();
    expect((await Lesson.findById(inactive._id).lean())!.homework ?? null).toBeNull();
    expect((await Quiz.findOne({ lessonId: q2._id }).lean())!.isPublished).toBe(true);
    expect((await Quiz.findOne({ lessonId: draft._id }).lean())!.isPublished).toBe(false);
    const a = await Announcement.findOne().lean();
    expect(a).toMatchObject({ status: "published", audience: "groups", theme: "important" });
    expect(a!.groupIds.map(String)).toEqual([String(g._id)]);
    expect(EXAM_PREP_DUE.toISOString()).toBe("2026-12-28T18:59:00.000Z");

    // Ikkinchi marta — o'zgaradigan narsa yo'q
    expect(await examPrepPreviewAction()).toMatchObject({ success: true, data: { added: 0, opened: 0, moved: 0, quizzes: 0 } });
  });
});
