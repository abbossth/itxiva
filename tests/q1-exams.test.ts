import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Exam } = await import("@/lib/db/models/exam.model");
const { Q1_EXAMS } = await import("@/lib/exams/q1-exams");
const { q1ExamQuestions } = await import("@/lib/exams/q1-create");
const { answerLengthBias } = await import("@/lib/quiz-quality");
const { examQuestionSchema } = await import("@/lib/validations/exam.schema");
const { autoGradeExam, isPassingScore } = await import("@/lib/grading");
const actions = await import("@/actions/exam-prep.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("1-chorak imtihonlari", () => {
  it("har sinf (8, 9, 10, 11): 25 test × 3 + 5 yozma × 5 = 100 ball; variantlar to'g'ri va adolatli", () => {
    expect(Q1_EXAMS.map((d) => d.grade)).toEqual([8, 9, 10, 11]);
    const biased: string[] = [];
    for (const d of Q1_EXAMS) {
      const qs = q1ExamQuestions(d);
      expect(qs.filter((q) => q.type === "single_choice")).toHaveLength(25);
      expect(qs.filter((q) => q.type === "open_ended")).toHaveLength(5);
      expect(qs.reduce((s, q) => s + q.points, 0)).toBe(100);
      expect(new Set(qs.map((q) => q.prompt)).size).toBe(30);
      for (const t of d.tasks) expect(t.rubric.reduce((s, [, p]) => s + p, 0)).toBe(5);
      for (const q of qs) {
        expect(() => examQuestionSchema.parse(q)).not.toThrow();
        if (q.type !== "single_choice") continue;
        expect(q.options).toHaveLength(4);
        if (answerLengthBias({ type: q.type, options: q.options!, correctAnswers: q.correctAnswers! }).biased) biased.push(`${d.grade}: ${q.prompt}`);
      }
      // To'g'ri javob har doim bir joyda emas
      expect(new Set(qs.filter((q) => q.type === "single_choice").map((q) => q.options!.indexOf(q.correctAnswers![0]))).size).toBe(4);
    }
    // To'g'ri javob uzunligidan bilinib qolmaydi
    expect(biased).toEqual([]);
  });

  it("60 ball — o'tdi, 57 — o'tmadi", () => {
    const qs = q1ExamQuestions(Q1_EXAMS[0]).map((q, i) => ({ ...q, _id: `q${i}` }));
    const choice = qs.filter((q) => q.type === "single_choice");
    const answers = (n: number) => choice.map((q, i) => ({ questionId: String(q._id), type: "single_choice", value: i < n ? q.correctAnswers![0] : "x" }));
    const graded20 = autoGradeExam({ questions: qs, submittedAnswers: answers(20) } as never);
    const graded19 = autoGradeExam({ questions: qs, submittedAnswers: answers(19) } as never);
    expect([graded20.autoScore, graded20.maxScore]).toEqual([60, 100]);
    expect(isPassingScore(graded20.autoScore, graded20.maxScore, 60)).toBe(true);
    expect(isPassingScore(graded19.autoScore, graded19.maxScore, 60)).toBe(false);
  });

  it("mentor: ko'rib chiqish hech narsa yozmaydi; yaratish — sinf guruhlariga qoralama, bir marta", async () => {
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const g8a = await Group.create({ name: "8-A", grade: 8 });
    const g8b = await Group.create({ name: "8-B", grade: 8 });
    const g11 = await Group.create({ name: "11-A", grade: 11 });
    actAs(sessionFor(mentor));

    const pre = await actions.q1ExamsPreviewAction();
    expect(pre.success && pre.data.rows.map((r) => [r.grade, r.groups, r.questions, r.maxScore, r.exists])).toEqual([
      [8, ["8-A", "8-B"], 30, 100, false],
      [11, ["11-A"], 30, 100, false],
    ]);
    expect(await Exam.countDocuments()).toBe(0);

    const res = await actions.q1ExamsCreateAction();
    expect(res.success && res.data.created).toBe(2);
    const e8 = await Exam.findOne({ title: /8-sinf/ }).lean();
    expect(e8).toMatchObject({ quarter: 1, passingScore: 60, durationMinutes: 90, maxAttempts: 1, isPublished: false });
    expect(e8!.groupIds.map(String).sort()).toEqual([String(g8a._id), String(g8b._id)].sort());
    expect((await Exam.findOne({ title: /11-sinf/ }).lean())!.groupIds.map(String)).toEqual([String(g11._id)]);
    expect(e8!.questions.find((q) => q.type === "open_ended")!.correctAnswers![0]).toMatch(/Namunaviy javob[\s\S]*Baholash mezoni/);

    const again = await actions.q1ExamsCreateAction();
    expect(again.success && again.data.created).toBe(0);
    expect(await Exam.countDocuments()).toBe(2);
  });
});
