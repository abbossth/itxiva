import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

// Qo'llanma bo'yicha 1-chorak: reja to'liqligi, dars testlari, mavjud darslar bilan solishtirish va qo'shish.

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ notifyGroup: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() }));

const { planFor, quizQuestionsFor, quizPool, matchPlan, mergeOrder, stems } = await import("@/lib/curriculum");
const { answerLengthBias } = await import("@/lib/quiz-quality");
const { getPracticeCourse } = await import("@/lib/practice/courses");
const { quizQuestionSchema } = await import("@/lib/validations/quiz.schema");
const { getPlanStatus } = await import("@/lib/curriculum/service");
const { applyLessonPlanAction } = await import("@/actions/curriculum.actions");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { User } = await import("@/lib/db/models/user.model");

const COURSES = ["cs8", "py9", "ux10"] as const;

describe("1-chorak rejasi", () => {
  it.each(COURSES)("%s: 36 ta mashg'ulot, kalitlar yagona, mazmun to'liq", (course) => {
    const plan = planFor(course);
    expect(plan.lessons).toHaveLength(36);
    expect(new Set(plan.lessons.map((l) => l.key)).size).toBe(36);
    const topicIds = new Set(getPracticeCourse(course).topics.map((t) => t.id));
    for (const l of plan.lessons) {
      expect(l.title.length).toBeGreaterThan(5);
      expect(l.konspekt).toContain("Asosiy fikrlar:");
      for (const p of l.practice) expect(topicIds.has(p)).toBe(true);
      // Nazorat darsidan boshqa hammasida uyga vazifa bor
      if (!/nazorat/i.test(l.title)) expect(l.homework.length).toBeGreaterThan(20);
      for (const link of l.links) expect(link.url).toMatch(/^https?:\/\//);
    }
  });

  it.each(COURSES)("%s: har dars testi to'g'ri tuzilgan, bir mavzudagi darslarda savollar takrorlanmaydi", (course) => {
    const plan = planFor(course);
    const seenByGroup = new Map<string, Set<string>>();
    for (const l of plan.lessons) {
      const qs = quizQuestionsFor(course, l.key);
      expect(qs.length).toBe(quizPool(course, l.practice, l.quizSize).size);
      expect(qs.length).toBeGreaterThanOrEqual(6);
      expect(new Set(qs.map((q) => q.prompt)).size).toBe(qs.length);
      for (const q of qs) {
        expect(quizQuestionSchema.safeParse(q).success).toBe(true);
        expect(q.options).toContain(q.correctAnswers[0]);
      }
      // Bank yetadigan mavzularda keyingi darsning savollari boshqacha
      const g = l.practice.join("+");
      const seen = seenByGroup.get(g) ?? new Set<string>();
      const fresh = qs.filter((q) => !seen.has(q.prompt)).length;
      const pool = quizPool(course, l.practice, l.quizSize).pool.length;
      if (seen.size + qs.length <= pool) expect(fresh).toBe(qs.length);
      for (const q of qs) seen.add(q.prompt);
      seenByGroup.set(g, seen);
    }
    // To'g'ri javobi uzunligidan bilinib qoladigan savollar deyarli yo'q (faqat bank juda kichik bo'lsa)
    const all = plan.lessons.flatMap((l) => quizQuestionsFor(course, l.key));
    expect(all.filter((q) => answerLengthBias(q).biased).length).toBeLessThanOrEqual(10);
    // Natija barqaror
    expect(quizQuestionsFor(course, plan.lessons[3].key)).toEqual(quizQuestionsFor(course, plan.lessons[3].key));
  });

  it("stems: tutuq belgilari va qo'shimchalar ta'sir qilmaydi", () => {
    expect(stems("Operatsion tizimlar")).toEqual(stems("operatsion tizim"));
    expect(stems("Bo‘lish va O'zgaruvchilar").has("ozgar")).toBe(true);
  });

  it("matchPlan: planKey — aniq, nomi o'xshash — taxminiy, begona dars — mos emas", () => {
    const plan = planFor("cs8").lessons;
    const m = matchPlan(plan, [
      { id: "a", title: "Istalgan nom", planKey: plan[0].key },
      { id: "b", title: "Operatsion tizimlar va Windows" },
      { id: "c", title: "Kompyuter xavfsizligi, antivirus" },
      { id: "d", title: "Sinf soati" },
    ]);
    expect(m.get(plan[0].key)).toEqual({ lessonId: "a", exact: true });
    expect(m.get(plan[1].key)).toEqual({ lessonId: "b", exact: false });
    expect(m.get(plan[5].key)?.lessonId).toBe("c");
    expect([...m.values()].some((v) => v.lessonId === "d")).toBe(false);
  });

  it("mergeOrder: yangi darslar reja tartibida mavjudlar orasiga tushadi", () => {
    const keys = ["k1", "k2", "k3", "k4", "k5"];
    const anchors = new Map([
      ["k2", "x2"],
      ["k4", "x4"],
    ]);
    expect(mergeOrder(keys, ["x2", "other", "x4"], anchors, new Set(["k1", "k3", "k5"]))).toEqual([
      "new:k1",
      "x2",
      "new:k3",
      "other",
      "x4",
      "new:k5",
    ]);
  });
});

describe("1-chorak rejasini guruhga qo'shish", () => {
  beforeAll(startDb);
  afterAll(stopDb);
  beforeEach(clearDb);

  async function seed() {
    const group = await Group.create({ name: "XSH-25I0801", grade: 8 });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(mentor));
    const plan = planFor("cs8").lessons;
    // Guruhda 2-mavzu (OT) konspektsiz bor, 5-mavzu (internet) to'liq bor, bitta begona dars
    const os = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "Operatsion tizimlar va Windows", date: new Date("2026-09-09") });
    const net = await Lesson.create({
      groupId: group._id,
      quarter: 1,
      order: 2,
      title: "Internet, brauzerlar va elektron pochta",
      description: "Mening konspektim",
      homework: { isEnabled: true, instructions: "Mening vazifam", attachments: [], coinsReward: 40 },
      date: new Date("2026-09-16"),
    });
    await Quiz.create({ lessonId: net._id, title: "Mening testim", questions: [{ type: "single_choice", prompt: "2+2?", options: ["4", "5"], correctAnswers: ["4"], points: 1 }] });
    const other = await Lesson.create({ groupId: group._id, quarter: 1, order: 3, title: "Sinf soati", date: new Date("2026-09-20") });
    return { group, plan, os, net, other };
  }

  it("holat: mos darslar topiladi, chala va yo'q darslar ajratiladi", async () => {
    const { group, plan, os, net } = await seed();
    const st = (await getPlanStatus(String(group._id)))!;
    expect(st.rows).toHaveLength(36);
    const osRow = st.rows.find((r) => r.key === plan[1].key)!;
    expect(osRow.match?.lessonId).toBe(String(os._id));
    expect(osRow.match?.missing).toEqual({ konspekt: true, homework: true, quiz: true });
    const netRow = st.rows.find((r) => r.key === plan[4].key)!;
    expect(netRow.match?.lessonId).toBe(String(net._id));
    expect(netRow.match?.missing).toEqual({ konspekt: false, homework: false, quiz: false });
    expect(st.rows.filter((r) => !r.match)).toHaveLength(34);
    expect(st.otherLessons).toBe(1);
  });

  it("qo'shish va to'ldirish: borini o'zgartirmaydi, tartib reja bo'yicha, qayta bosilsa takrorlanmaydi", async () => {
    const { group, plan, os, net, other } = await seed();
    const st = (await getPlanStatus(String(group._id)))!;
    const add = st.rows.filter((r) => !r.match).map((r) => r.key);
    const fill = st.rows.filter((r) => r.match).map((r) => ({ key: r.key, lessonId: r.match!.lessonId }));

    const res = await applyLessonPlanAction({ groupId: String(group._id), add, fill, publish: true, openQuiz: true, openHomework: false });
    expect(res.success).toBe(true);
    expect(res.data).toMatchObject({ added: 34, filled: 1 });

    // To'ldirilgan dars: konspekt, vazifa (yopiq, muddatsiz) va test qo'shildi
    const osAfter = (await Lesson.findById(os._id).lean())!;
    expect(osAfter.description).toContain("Asosiy fikrlar:");
    expect(osAfter.homework).toMatchObject({ isEnabled: false, dueAt: null });
    expect(osAfter.planKey).toBe(plan[1].key);
    expect(await Quiz.countDocuments({ lessonId: os._id })).toBe(1);

    // To'liq dars: o'zgarmadi, ikkinchi test yaratilmadi
    const netAfter = (await Lesson.findById(net._id).lean())!;
    expect(netAfter.description).toBe("Mening konspektim");
    expect(netAfter.homework?.instructions).toBe("Mening vazifam");
    expect(await Quiz.countDocuments({ lessonId: net._id })).toBe(1);

    // Hammasi: 37 dars, tartib 1..37 bo'shliqsiz, reja tartibida
    const all = await Lesson.find({ groupId: group._id, quarter: 1 }).sort({ order: 1 }).lean();
    expect(all).toHaveLength(37);
    expect(all.map((l) => l.order)).toEqual(Array.from({ length: 37 }, (_, i) => i + 1));
    expect(all[0].planKey).toBe(plan[0].key);
    expect(String(all[1]._id)).toBe(String(os._id));
    expect(all.findIndex((l) => String(l._id) === String(net._id))).toBeLessThan(all.findIndex((l) => String(l._id) === String(other._id)));
    const created = all.filter((l) => l.planKey && ![String(os._id), String(net._id)].includes(String(l._id)));
    expect(created).toHaveLength(34);
    expect(created.every((l) => l.isPublished && (!l.homework || l.homework.isEnabled === false))).toBe(true);
    // Mentorning to'liq darsi faqat reja kaliti bilan belgilanadi
    expect(netAfter.planKey).toBe(plan[4].key);
    expect(netAfter.materials).toHaveLength(0);
    expect(await Quiz.countDocuments({ isPublished: true })).toBe(36);

    // Qayta bosish: hech narsa qo'shilmaydi
    const again = await applyLessonPlanAction({ groupId: String(group._id), add, fill, publish: true, openQuiz: true, openHomework: false });
    expect(again.data).toMatchObject({ added: 0, quizzes: 0 });
    expect(await Lesson.countDocuments({ groupId: group._id })).toBe(37);

    const st2 = (await getPlanStatus(String(group._id)))!;
    expect(st2.rows.every((r) => r.match)).toBe(true);
  });

  it("darssiz guruh: sanalar jadval bo'yicha 1-chorakda, avtomatik ochilmaydi", async () => {
    const group = await Group.create({ name: "XSH-24I0901", grade: 9, academicYear: "2026-2027", schedule: { days: [2, 4], startTime: "14:00", endTime: "15:20" } });
    const mentor = await User.create({ login: "ustoz2", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(mentor));
    const keys = planFor("py9").lessons.map((l) => l.key);
    const res = await applyLessonPlanAction({ groupId: String(group._id), add: keys, fill: [], publish: false, openQuiz: false, openHomework: false });
    expect(res.data).toMatchObject({ added: 36, quizzes: 36 });
    const all = await Lesson.find({ groupId: group._id }).sort({ order: 1 }).lean();
    // 2-sentabr 2026 — chorshanba: birinchi dars kuni 3-sentabr (payshanba), keyin seshanba/payshanba
    const t = all.map((l) => new Date(l.date!));
    expect(t[0].toISOString()).toBe("2026-09-03T09:00:00.000Z");
    expect(t[1].toISOString()).toBe("2026-09-08T09:00:00.000Z");
    for (let i = 1; i < t.length; i++) expect(t[i].getTime()).toBeGreaterThan(t[i - 1].getTime());
    expect(all.every((l) => !l.isPublished && l.autoPublishedAt)).toBe(true);
    expect(await Quiz.countDocuments({ isPublished: true })).toBe(0);
  });

  it("noto'g'ri so'rov va bo'sh tanlov rad etiladi", async () => {
    const { group } = await seed();
    expect((await applyLessonPlanAction({ groupId: "x", add: [], fill: [], publish: true, openQuiz: true, openHomework: false })).success).toBe(false);
    expect((await applyLessonPlanAction({ groupId: String(group._id), add: [], fill: [], publish: true, openQuiz: true, openHomework: false })).success).toBe(false);
  });
});
