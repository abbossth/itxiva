import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const bg = vi.hoisted(() => ({ pending: [] as Promise<unknown>[] }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void bg.pending.push(Promise.resolve(fn())) }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/storage/r2", () => ({ getDownloadPresignedUrl: async () => "https://files.test/x" }));
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn() }));
vi.mock("@/lib/notifications/scheduled", () => ({ notifyFinishedExams: vi.fn(async () => undefined) }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Exam } = await import("@/lib/db/models/exam.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const exams = await import("@/actions/exam.actions");
const { examRewardFor, settleExamRewards, settleRecentExamRewards } = await import("@/lib/exam-rewards");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

/** 10 ta savol × 10 ball: n ta to'g'ri javob = n × 10 ball */
async function seed() {
  const group = await Group.create({ name: "8-A", grade: 8 });
  const mentor = await User.create({ login: "mentor", fullName: "Mentor", role: "mentor", passwordHash: "x" });
  const mk = (login: string) => User.create({ login, fullName: login, role: "student", groupId: group._id, passwordHash: "x" });
  const [a, b, c] = await Promise.all([mk("ali"), mk("vali"), mk("soli")]);
  const exam = await Exam.create({
    groupIds: [group._id],
    quarter: 1,
    title: "1-chorak imtihoni",
    startTime: new Date(Date.now() - 3_600_000),
    endTime: new Date(Date.now() + 3_600_000),
    durationMinutes: 30,
    maxAttempts: 1,
    passingScore: 60,
    isPublished: true,
    isResultsPublished: false,
    questions: Array.from({ length: 10 }, (_, i) => ({ type: "single_choice", prompt: `Savol ${i}`, options: ["ha", "yo'q"], correctAnswers: ["ha"], points: 10 })),
  });
  const examId = exam._id.toString();
  const submit = async (student: typeof a, correct: number) => {
    actAs(sessionFor(student));
    expect((await exams.startExamAttemptAction(examId)).success).toBe(true);
    const answers = exam.questions.map((q, i) => ({ questionId: String(q._id), type: "single_choice", value: i < correct ? "ha" : "yo'q" }));
    const r = await exams.submitExamAction({ examId, answers });
    expect(r.error ?? "ok").toBe("ok");
    await Promise.all(bg.pending.splice(0));
  };
  return { mentor, a, b, c, examId, submit };
}

const balance = async (id: unknown) => (await User.findById(id).lean())!.spendableBalance ?? 0;

describe("imtihon mukofoti", () => {
  it("o'tgan — +100, 90+ — +200, o'tmagan — 0; natijalar ochilganda, bir marta", async () => {
    expect([examRewardFor(59, 100, 60), examRewardFor(60, 100, 60), examRewardFor(89, 100, 60), examRewardFor(90, 100, 60), examRewardFor(100, 100, 60)]).toEqual([0, 100, 100, 200, 200]);

    const { mentor, a, b, c, examId, submit } = await seed();
    await submit(a, 6); // 60
    await submit(b, 9); // 90
    await submit(c, 5); // 50
    // Natijalar hali yopiq — coin yo'q
    expect(await CoinLedger.countDocuments()).toBe(0);

    actAs(sessionFor(mentor));
    expect((await exams.togglePublishResultsAction(examId)).success).toBe(true);
    expect([await balance(a._id), await balance(b._id), await balance(c._id)]).toEqual([100, 200, 0]);

    // Qayta chaqirilsa ham ikki marta berilmaydi
    expect(await settleExamRewards(examId)).toBe(0);
    await exams.togglePublishResultsAction(examId);
    await exams.togglePublishResultsAction(examId);
    expect(await CoinLedger.countDocuments({ type: "exam" })).toBe(2);
  });

  it("brauzerni yopib ketgan (vaqti tugagan) urinish e'lon qilishda yakunlanadi va mukofot oladi", async () => {
    const { mentor, a, examId } = await seed();
    actAs(sessionFor(a));
    expect((await exams.startExamAttemptAction(examId)).success).toBe(true);
    const exam = (await Exam.findById(examId).lean())!;
    const answers = exam.questions.map((q) => ({ questionId: String(q._id), type: "single_choice", value: "ha" }));
    expect((await exams.saveExamDraftAction({ examId, answers })).error ?? "ok").toBe("ok");
    const { ExamSubmission } = await import("@/lib/db/models/exam-submission.model");
    // 30 daqiqalik urinish 2 soat oldin boshlangan — vaqti tugagan, o'quvchi qaytmadi
    await ExamSubmission.updateOne({ examId, studentId: a._id }, { $set: { startedAt: new Date(Date.now() - 2 * 3_600_000) } });

    actAs(sessionFor(mentor));
    expect((await exams.togglePublishResultsAction(examId)).success).toBe(true);
    expect((await ExamSubmission.findOne({ examId, studentId: a._id }).lean())?.status).not.toBe("in_progress");
    expect(await balance(a._id)).toBe(200);
  });

  it("natijalar ochiq imtihonda tashlab ketilgan urinishni cron yakunlaydi (hech kim ochmasa ham)", async () => {
    const { a, examId } = await seed();
    await Exam.updateOne({ _id: examId }, { $set: { isResultsPublished: true } });
    actAs(sessionFor(a));
    expect((await exams.startExamAttemptAction(examId)).success).toBe(true);
    const exam = (await Exam.findById(examId).lean())!;
    const answers = exam.questions.map((q, i) => ({ questionId: String(q._id), type: "single_choice", value: i < 7 ? "ha" : "yo'q" }));
    expect((await exams.saveExamDraftAction({ examId, answers })).error ?? "ok").toBe("ok");
    const { ExamSubmission } = await import("@/lib/db/models/exam-submission.model");
    const { finalizeExpiredAttempts } = await import("@/lib/exams/finalize");
    const filter = { startedAt: { $lt: new Date(Date.now() - 60_000) } };
    expect(await finalizeExpiredAttempts(filter)).toBe(0); // hali vaqti bor
    await ExamSubmission.updateOne({ examId, studentId: a._id }, { $set: { startedAt: new Date(Date.now() - 2 * 3_600_000) } });
    expect(await finalizeExpiredAttempts({ startedAt: { $lt: new Date(Date.now() - 60_000) } })).toBe(1);
    expect((await ExamSubmission.findOne({ examId, studentId: a._id }).lean())).toMatchObject({ status: "graded", totalScore: 70 });
    expect(await balance(a._id)).toBe(100);
  });

  it("natijalar ochiq bo'lsa — topshirganda darhol; mentor ballni 90+ ga oshirsa — farqi (+100)", async () => {
    const { mentor, a, examId, submit } = await seed();
    await Exam.updateOne({ _id: examId }, { $set: { isResultsPublished: true } });
    await submit(a, 7); // 70
    expect(await balance(a._id)).toBe(100);

    // Ballni to'g'ridan-to'g'ri 95 ga ko'tarib, qayta hisoblaymiz (mentor qayta baholagandek)
    const { ExamSubmission } = await import("@/lib/db/models/exam-submission.model");
    await ExamSubmission.updateOne({ examId, studentId: a._id }, { $set: { totalScore: 95 } });
    actAs(sessionFor(mentor));
    expect(await settleExamRewards(examId)).toBe(100);
    expect(await balance(a._id)).toBe(200);
    expect(await settleExamRewards(examId)).toBe(0);
  });

  it("ilgari topshirganlar (natijalar ochiq) — keyin ham oladi: bugungilar, bir marta", async () => {
    const { a, b, examId, submit } = await seed();
    await submit(a, 10);
    await submit(b, 6);
    // Natijalar shu orada boshqa yo'l bilan (mukofotsiz) ochilgan
    await Exam.updateOne({ _id: examId }, { $set: { isResultsPublished: true } });
    expect(await CoinLedger.countDocuments()).toBe(0);
    expect(await settleRecentExamRewards(new Date(Date.now() - 3_600_000))).toBe(300);
    expect([await balance(a._id), await balance(b._id)]).toEqual([200, 100]);
    expect(await settleRecentExamRewards(new Date(Date.now() - 3_600_000))).toBe(0);
  });
});
