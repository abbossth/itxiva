import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

// 2-chorak: reja to'liqligi, barcha guruhlarga qoralama sifatida tayyorlash, faol chorak 1 bo'lganda o'quvchilarga
// hech narsa ochilmasligi (avtomatik ochilish, jonli o'yin savollari) va chorak almashtirilgach o'z kunida ochilishi.

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ notifyGroup: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() }));

const { planFor, planForQuarter, quizQuestionsFor } = await import("@/lib/curriculum");
const { answerLengthBias } = await import("@/lib/quiz-quality");
const { quizQuestionSchema } = await import("@/lib/validations/quiz.schema");
const { prepareQuarterApplyAction, prepareQuarterPreviewAction, applyLessonPlanAction } = await import("@/actions/curriculum.actions");
const { autoPublishTodayLessons } = await import("@/lib/auto-publish");
const { pickQuestions } = await import("@/lib/live-game/questions");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { User } = await import("@/lib/db/models/user.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const COURSES = ["cs8", "py9", "ux10"] as const;

describe("2-chorak rejasi", () => {
  it.each(COURSES)("%s: 21 ta mashg'ulot, konspekt, vazifa va adolatli test", (course) => {
    const plan = planForQuarter(course, 2)!;
    expect(plan.quarter).toBe(2);
    expect(plan.lessons).toHaveLength(21);
    expect(new Set(plan.lessons.map((l) => l.key)).size).toBe(21);
    for (const l of plan.lessons) {
      expect(l.key).toMatch(new RegExp(`^${course}-q2-\\d{2}$`));
      expect(l.konspekt).toContain("Asosiy fikrlar:");
      // Vazifasiz faqat nazorat ishi
      if (!l.homework) expect(l.title).toMatch(/nazorat/i);
      const qs = quizQuestionsFor(course, l.key);
      expect(qs.length).toBeGreaterThanOrEqual(6);
      for (const q of qs) {
        expect(quizQuestionSchema.safeParse(q).success).toBe(true);
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.correctAnswers![0]);
        expect(answerLengthBias(q).biased, `${l.key}: ${q.prompt}`).toBe(false);
      }
      // Har safar bir xil (qayta yaratilganda ham)
      expect(quizQuestionsFor(course, l.key)).toEqual(qs);
    }
  });

  it("1-chorak rejasi o'zgarmagan", () => {
    for (const c of COURSES) {
      expect(planFor(c).quarter).toBe(1);
      expect(planFor(c).lessons).toHaveLength(36);
      expect(planFor(c).lessons[0].key).toBe(`${c}-q1-01`);
    }
  });
});

describe("2-chorakni tayyorlash", () => {
  async function seed() {
    // Toq kunlar (Du-Chor-Ju), 14:00 — 11-yanvar 2027 dushanba
    const group = await Group.create({
      name: "XSH-25I0901",
      grade: 9,
      academicYear: "2026-2027",
      schedule: { days: [1, 3, 5], startTime: "14:00", endTime: "15:20" },
    });
    const student = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: group._id });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const q1 = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "Python", isPublished: true, date: new Date("2026-09-02") });
    await Quiz.create({ lessonId: q1._id, title: "T", isPublished: true, questions: [{ type: "single_choice", prompt: "1-chorak savoli", options: ["a", "b"], correctAnswers: ["a"], points: 1 }] });
    return { group, student, mentor, q1 };
  }

  it("barcha guruhlarga qoralama: yopiq test va vazifa, 11-yanvardan jadval bo'yicha; 1-chorakka tegilmaydi; qayta qo'shilmaydi", async () => {
    const { group, student, mentor, q1 } = await seed();
    actAs(sessionFor(student));
    await expect(prepareQuarterApplyAction()).rejects.toThrow();
    actAs(sessionFor(mentor));

    const pre = await prepareQuarterPreviewAction();
    expect(pre).toMatchObject({ success: true, data: { quarter: 2, groups: [{ add: 21, total: 21, firstKey: "2027-01-11", lastKey: "2027-02-26" }] } });
    expect(await Lesson.countDocuments({ quarter: 2 })).toBe(0); // ko'rib chiqish yozmaydi

    const r = await prepareQuarterApplyAction();
    expect(r).toMatchObject({ success: true, data: { added: 21, quizzes: 21 } });
    const q2 = await Lesson.find({ groupId: group._id, quarter: 2 }).sort({ order: 1 }).lean();
    expect(q2).toHaveLength(21);
    expect(q2.map((l) => l.order)).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
    expect(q2[0].planKey).toBe("py9-q2-01");
    expect(new Date(q2[0].date!).toISOString()).toBe("2027-01-11T09:00:00.000Z");
    expect(q2.every((l) => !l.isPublished && l.autoPublishedAt === null && (!l.homework || l.homework.isEnabled === false))).toBe(true);
    expect(await Quiz.countDocuments({ lessonId: { $in: q2.map((l) => l._id) }, isPublished: false })).toBe(21);
    expect(await Lesson.findById(q1._id).lean()).toMatchObject({ order: 1, isPublished: true, quarter: 1 });

    const again = await prepareQuarterPreviewAction();
    expect(again).toMatchObject({ success: true, data: { groups: [{ add: 0 }] } });
    expect(await prepareQuarterApplyAction()).toMatchObject({ success: true, data: { added: 0 } });
    expect(await Lesson.countDocuments({ quarter: 2 })).toBe(21);
  });

  it("faol chorak 1: kelajak chorak darsi qo'lda «ko'rsatish» bilan ham qoralama bo'ladi; keyingi chorak rejasi yo'q bo'lsa karta yo'q", async () => {
    const { group, mentor } = await seed();
    actAs(sessionFor(mentor));
    const res = await applyLessonPlanAction({ groupId: String(group._id), quarter: 2, add: ["py9-q2-01"], fill: [], publish: true, openQuiz: true, openHomework: true });
    expect(res).toMatchObject({ success: true, data: { added: 1 } });
    const l = (await Lesson.findOne({ quarter: 2 }).lean())!;
    expect(l).toMatchObject({ isPublished: false, autoPublishedAt: null });
    expect(await Quiz.findOne({ lessonId: l._id }).lean()).toMatchObject({ isPublished: false });

    await AppSettings.create({ key: "global", quarter: 2 });
    expect(await prepareQuarterPreviewAction()).toMatchObject({ success: true, data: null });
  });

  it("avtomatik ochilish va jonli o'yin faqat faol chorakgacha; chorak 2 ga o'tkazilgach dars o'z kunida ochiladi", async () => {
    const { group, mentor } = await seed();
    actAs(sessionFor(mentor));
    await prepareQuarterApplyAction();
    const first = (await Lesson.findOne({ groupId: group._id, planKey: "py9-q2-01" }).lean())!;

    // Faol chorak — 1: dars kuni kelsa ham ochilmaydi
    const lessonTime = new Date("2027-01-11T09:30:00.000Z");
    expect(await autoPublishTodayLessons(lessonTime)).toEqual({ published: 0 });
    expect((await Lesson.findById(first._id).lean())!.isPublished).toBe(false);

    // Mentor 2-chorak darsini qo'lda ochib qo'ysa ham jonli o'yinga faqat 1-chorak testlari tushadi
    await Lesson.updateOne({ _id: first._id }, { $set: { isPublished: true } });
    await Quiz.updateMany({ lessonId: first._id }, { $set: { isPublished: true } });
    const qs = await pickQuestions(group._id, "all", 50, lessonTime);
    expect(qs.map((q) => q.prompt)).toEqual(["1-chorak savoli"]);
    await Lesson.updateOne({ _id: first._id }, { $set: { isPublished: false } });

    // Chorak 2 ga o'tkazildi: dars kuni dars boshlanishida ochiladi (testi va vazifasi bilan)
    await AppSettings.create({ key: "global", quarter: 2 });
    expect(await autoPublishTodayLessons(lessonTime)).toEqual({ published: 1 });
    const opened = (await Lesson.findById(first._id).lean())!;
    expect(opened.isPublished).toBe(true);
    expect(opened.homework).toMatchObject({ isEnabled: true });
    expect(opened.homework!.dueAt).toBeTruthy();
    expect((await pickQuestions(group._id, "all", 50, lessonTime)).length).toBeGreaterThan(1);
  });
});
