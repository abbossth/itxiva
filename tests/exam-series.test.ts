import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Exam } = await import("@/lib/db/models/exam.model");
const { ExamSubmission } = await import("@/lib/db/models/exam-submission.model");
const { ChatMessage } = await import("@/lib/db/models/chat.model");
const { MaintenanceRun } = await import("@/lib/db/models/maintenance-run.model");
const { Q1_EXAMS } = await import("@/lib/exams/q1-exams");
const { q1ExamQuestions } = await import("@/lib/exams/q1-create");
const { SERIES_EXAMS, seriesExamTitle } = await import("@/lib/exams/series");
const { answerLengthBias } = await import("@/lib/quiz-quality");
const { examQuestionSchema } = await import("@/lib/validations/exam.schema");
const { pendingExamCount, pendingExamsByStudent, remindPendingExams, examReminderText } = await import("@/lib/exams/pending");
const actions = await import("@/actions/exam-prep.actions");
const { SYSTEM_SENDER_ID } = await import("@/lib/chat/system");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("har sinf uchun 4 ta imtihon", () => {
  it("8–11-sinflar × 4: har biri 25 test × 3 + 5 yozma × 5 = 100 ball; adolatli variantlar; savollar takrorlanmaydi", () => {
    expect(SERIES_EXAMS.map((d) => `${d.grade}.${d.no}`)).toEqual(["8.1", "8.2", "8.3", "8.4", "9.1", "9.2", "9.3", "9.4", "10.1", "10.2", "10.3", "10.4", "11.1", "11.2", "11.3", "11.4"]);
    const biased: string[] = [];
    const bad: string[] = [];
    for (const grade of [8, 9, 10, 11]) {
      // Bir sinfning barcha imtihonlarida (asosiy 1-chorak imtihoni ham) bir xil savol yo'q
      const seen = new Set(q1ExamQuestions(Q1_EXAMS.find((d) => d.grade === grade)!).map((q) => q.prompt));
      for (const d of SERIES_EXAMS.filter((x) => x.grade === grade)) {
        const qs = q1ExamQuestions(d);
        expect(qs.filter((q) => q.type === "single_choice")).toHaveLength(25);
        expect(qs.filter((q) => q.type === "open_ended")).toHaveLength(5);
        expect(qs.reduce((s, q) => s + q.points, 0)).toBe(100);
        for (const t of d.tasks) if (t.rubric.reduce((s, [, p]) => s + p, 0) !== 5) bad.push(`${grade}.${d.no} rubric: ${t.prompt.slice(0, 40)}`);
        for (const q of qs) {
          if (seen.has(q.prompt)) bad.push(`${grade}.${d.no} takror: ${q.prompt.slice(0, 50)}`);
          seen.add(q.prompt);
          expect(() => examQuestionSchema.parse(q)).not.toThrow();
          if (q.type !== "single_choice") continue;
          if (new Set(q.options).size !== 4) bad.push(`${grade}.${d.no} variant: ${q.prompt.slice(0, 50)}`);
          if (answerLengthBias({ type: q.type, options: q.options!, correctAnswers: q.correctAnswers! }).biased) biased.push(`${grade}.${d.no}: ${q.prompt}`);
        }
        expect(new Set(qs.filter((q) => q.type === "single_choice").map((q) => q.options!.indexOf(q.correctAnswers![0]))).size).toBe(4);
      }
    }
    expect(bad).toEqual([]);
    expect(biased).toEqual([]);
    expect(new Set(SERIES_EXAMS.map((d) => seriesExamTitle(d))).size).toBe(16);
  });

  it("mentor: ko'rib chiqish yozmaydi; yaratish — tanlangan vaqt, qoralama, bir marta", async () => {
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    await Group.create({ name: "9-A", grade: 9 });
    actAs(sessionFor(mentor));

    const pre = await actions.seriesExamsPreviewAction();
    expect(pre.success && pre.data.rows.map((r) => [r.grade, r.no, r.questions, r.maxScore, r.exists])).toEqual([
      [9, 1, 30, 100, false],
      [9, 2, 30, 100, false],
      [9, 3, 30, 100, false],
      [9, 4, 30, 100, false],
    ]);
    expect(await Exam.countDocuments()).toBe(0);

    const bad = await actions.seriesExamsCreateAction({ startTime: "2026-12-20T10:00:00Z", endTime: "2026-12-19T10:00:00Z", publish: false });
    expect(bad.success).toBe(false);

    const res = await actions.seriesExamsCreateAction({ startTime: "2026-12-18T03:00:00Z", endTime: "2026-12-28T17:00:00Z", publish: false });
    expect(res.success && res.data.created).toBe(4);
    const e = await Exam.findOne({ title: /2-imtihon — 9-sinf/ }).lean();
    expect(e).toMatchObject({ quarter: 1, passingScore: 60, durationMinutes: 90, maxAttempts: 1, isPublished: false });
    expect(new Date(e!.startTime).toISOString()).toBe("2026-12-18T03:00:00.000Z");

    const again = await actions.seriesExamsCreateAction({ startTime: "2026-12-18T03:00:00Z", endTime: "2026-12-28T17:00:00Z", publish: true });
    expect(again.success && again.data.created).toBe(0);
    expect(await Exam.countDocuments()).toBe(4);
  });
});

describe("topshirilmagan imtihonlar: nishon va eslatma", () => {
  async function setup() {
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const g = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: g._id });
    const now = new Date("2026-12-20T03:10:00Z"); // 08:10 Toshkent
    const base = { groupIds: [g._id], quarter: 1, durationMinutes: 90, maxAttempts: 1, passingScore: 60, isResultsPublished: false, questions: q1ExamQuestions(SERIES_EXAMS[0]) };
    const open1 = await Exam.create({ ...base, title: "A", startTime: new Date("2026-12-18T00:00:00Z"), endTime: new Date("2026-12-28T00:00:00Z"), isPublished: true });
    const open2 = await Exam.create({ ...base, title: "B", startTime: new Date("2026-12-18T00:00:00Z"), endTime: new Date("2026-12-28T00:00:00Z"), isPublished: true });
    await Exam.create({ ...base, title: "Qoralama", startTime: new Date("2026-12-18T00:00:00Z"), endTime: new Date("2026-12-28T00:00:00Z"), isPublished: false });
    await Exam.create({ ...base, title: "Kelajakda", startTime: new Date("2026-12-25T00:00:00Z"), endTime: new Date("2026-12-28T00:00:00Z"), isPublished: true });
    return { mentor, g, ali, vali, now, open1, open2 };
  }

  it("faqat ochiq va topshirilmagan imtihonlar sanaladi; ishlayotgan o'quvchi bezovta qilinmaydi", async () => {
    const { g, ali, vali, now, open1, open2 } = await setup();
    expect(await pendingExamCount(String(ali._id), String(g._id), now)).toBe(2);
    await ExamSubmission.create({ examId: open1._id, studentId: ali._id, attemptNumber: 1, groupId: g._id, status: "submitted", startedAt: now, answers: [] });
    expect(await pendingExamCount(String(ali._id), String(g._id), now)).toBe(1);
    await ExamSubmission.create({ examId: open2._id, studentId: vali._id, attemptNumber: 1, groupId: g._id, status: "in_progress", startedAt: now, answers: [] });
    const map = await pendingExamsByStudent(now);
    expect(map.get(String(ali._id))?.map((e) => e.title)).toEqual(["B"]);
    expect(map.has(String(vali._id))).toBe(false);
    expect(examReminderText(map.get(String(ali._id))!)).toMatch(/1 ta imtihon[\s\S]*B —/);
  });

  it("profil: imtihonga tayyorgarlik — topshirilgani, ochig'i, natija faqat e'lon qilinganda (ustozga — doim); tayyorlik «Testlar»dan", async () => {
    const { g, ali, now, open1, open2 } = await setup();
    await ExamSubmission.create({ examId: open1._id, studentId: ali._id, attemptNumber: 1, groupId: g._id, status: "graded", startedAt: now, answers: [], totalScore: 80, maxScore: 100 });
    const { examPrepSummary } = await import("@/lib/exam-prep-summary");
    const mine = (await examPrepSummary(String(ali._id), String(g._id), { now }))!;
    expect(mine.quarter).toBe(1);
    expect(mine.exams).toMatchObject({ total: 2, done: 1, open: 1, avg: null }); // qoralama va kelajakdagisi kirmaydi
    expect(mine.exams.list.find((x) => x.title === "A")).toMatchObject({ status: "done", score: null });
    expect(mine.exams.list.find((x) => x.title === "B")?.status).toBe("open");
    expect(mine.practice).toMatchObject({ readiness: 0, examTitle: expect.any(String) }); // 8-sinf — «Testlar» kursi bor
    const forMentor = (await examPrepSummary(String(ali._id), String(g._id), { now, revealScores: true }))!;
    expect(forMentor.exams.list.find((x) => x.title === "A")).toMatchObject({ score: 80, max: 100 });
    expect(forMentor.exams.avg).toBe(80);
    await Exam.updateOne({ _id: open1._id }, { $set: { isResultsPublished: true } });
    expect((await examPrepSummary(String(ali._id), String(g._id), { now }))!.exams.list.find((x) => x.title === "A")?.score).toBe(80);
    // Muddat o'tgach topshirilmagani — «o'tkazib yuborilgan»
    const late = (await examPrepSummary(String(ali._id), String(g._id), { now: new Date("2026-12-29T00:00:00Z"), practice: false }))!;
    expect(late.exams.list.find((x) => x.title === "B")?.status).toBe("missed");
    expect(late.practice).toBeNull();
    void open2;
  });

  it("o'quvchining o'z hisoboti: e'lon qilinmagan imtihon balli va o'tdi/o'tmadi yashiriladi (ustozga — ko'rinadi)", async () => {
    const { g, ali, now, open1 } = await setup();
    await ExamSubmission.create({ examId: open1._id, studentId: ali._id, attemptNumber: 1, groupId: g._id, status: "graded", startedAt: now, submittedAt: now, answers: [], totalScore: 80, maxScore: 100, isPassed: true });
    const { getMyReport, getStudentReport } = await import("@/actions/report.actions");
    actAs(sessionFor(ali));
    const mine = (await getMyReport())!.exams[0];
    expect(mine).toMatchObject({ hidden: true, totalScore: 0, maxScore: 0, isPassed: false, status: "submitted" });
    const { mentor } = { mentor: await User.findOne({ role: "mentor" }) };
    actAs(sessionFor(mentor!));
    expect((await getStudentReport(String(ali._id)))!.exams[0]).toMatchObject({ hidden: true, totalScore: 80, isPassed: true });
    await Exam.updateOne({ _id: open1._id }, { $set: { isResultsPublished: true } });
    actAs(sessionFor(ali));
    expect((await getMyReport())!.exams[0]).toMatchObject({ hidden: false, totalScore: 80, isPassed: true });
  });

  it("ustoz bosh sahifasi: ochiq imtihonlar — nechta o'quvchi topshirdi", async () => {
    const { g, ali, now, open1 } = await setup();
    await ExamSubmission.create({ examId: open1._id, studentId: ali._id, attemptNumber: 1, groupId: g._id, status: "submitted", startedAt: now, answers: [], totalScore: 0, maxScore: 100 });
    const { openExamProgress } = await import("@/lib/exams/pending");
    const rows = await openExamProgress(now);
    expect(rows.map((r) => [r.title, r.done, r.total]).sort()).toEqual([
      ["A", 1, 2],
      ["B", 0, 2],
    ]);
  });

  it("natijalar e'lon qilinganda: har topshirganga «ITXiva» chatidan o'z natijasi — bir marta (o'chirib-yoqsa qayta emas)", async () => {
    const { g, ali, vali, now, open1 } = await setup();
    await ExamSubmission.create({ examId: open1._id, studentId: ali._id, attemptNumber: 1, groupId: g._id, status: "graded", startedAt: now, answers: [], totalScore: 80, maxScore: 100, isPassed: true });
    await ExamSubmission.create({ examId: open1._id, studentId: vali._id, attemptNumber: 1, groupId: g._id, status: "graded", startedAt: now, answers: [], totalScore: 30, maxScore: 100, isPassed: false });
    const { notifyExamResults } = await import("@/lib/exams/results-notify");
    expect(await notifyExamResults(String(open1._id))).toBe(0); // hali e'lon qilinmagan
    await Exam.updateOne({ _id: open1._id }, { $set: { isResultsPublished: true } });
    expect(await notifyExamResults(String(open1._id))).toBe(2);
    const texts = (await ChatMessage.find({ senderName: "ITXiva" }).lean()).map((m) => m.text);
    expect(texts.some((t) => /80 \/ 100 \(80%\) — o'tdingiz/.test(t))).toBe(true);
    expect(texts.some((t) => /30 \/ 100 \(30%\) — bu safar/.test(t))).toBe(true);
    expect(await notifyExamResults(String(open1._id))).toBe(0); // qayta yuborilmaydi
  });

  it("eslatma: 08:00 oralig'ida chatga bir marta; boshqa vaqtda yuborilmaydi; hammasini topshirgan — olmaydi", async () => {
    const { g, ali, vali, now, open1, open2 } = await setup();
    await ExamSubmission.create({ examId: open1._id, studentId: vali._id, attemptNumber: 1, groupId: g._id, status: "graded", startedAt: now, answers: [] });
    await ExamSubmission.create({ examId: open2._id, studentId: vali._id, attemptNumber: 1, groupId: g._id, status: "submitted", startedAt: now, answers: [] });

    expect(await remindPendingExams(new Date("2026-12-20T05:00:00Z"))).toBeNull(); // 10:00 — vaqti emas
    const r = await remindPendingExams(now);
    expect(r).toMatchObject({ students: 1, chat: 1 });
    expect(await remindPendingExams(new Date(now.getTime() + 5 * 60_000))).toBeNull(); // shu oraliqda qayta yo'q
    const msgs = await ChatMessage.find({}).lean();
    expect(msgs).toHaveLength(1);
    expect(String(msgs[0].text)).toMatch(/2 ta imtihon topshirilmagan/);
    expect(await MaintenanceRun.countDocuments({ key: /exam-remind/ })).toBe(1);
    // Ustozning shaxsiy chatidan emas — «ITXiva» tizim suhbatidan, ko'k galochka bilan; javob yozib bo'lmaydi
    expect(msgs[0]).toMatchObject({ senderName: "ITXiva" });
    expect(String(msgs[0].senderId)).toBe(SYSTEM_SENDER_ID);
    const { listRooms, canWrite } = await import("@/lib/chat/core");
    const { ChatRoom } = await import("@/lib/db/models/chat.model");
    const viewer = { userId: String(ali._id), role: "student" as const, groupId: String(g._id), fullName: "Ali" };
    const dm = (await listRooms(viewer)).find((x) => x.kind === "dm");
    expect(dm).toMatchObject({ title: "ITXiva", subtitle: "Tizim xabarlari", peer: { system: true, style: { badge: "v:blue" } } });
    expect(canWrite((await ChatRoom.findById(dm!.id).lean())!, viewer)).toBe(false);
  });
});
