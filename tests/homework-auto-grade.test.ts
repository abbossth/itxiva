import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const afterJobs: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (job: () => unknown) => void afterJobs.push(Promise.resolve(job())) }));
const flushAfter = async () => {
  await Promise.all(afterJobs.splice(0));
};
vi.mock("@/lib/ai/detect-ai", () => ({ estimateAiWriting: async () => ({ score: 10, signals: [] }) }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
const notify = vi.fn();
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify, notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyGroup: vi.fn(), notifyAllStudents: vi.fn() }));

type Review = {
  checks: { task: string; student: string; expected: string; verdict: "correct" | "partial" | "wrong" | "missing" | "unchecked"; comment: string }[];
  score: number;
  feedback: string;
  confidence: "high" | "medium" | "low";
  relevant?: boolean;
  originality: { aiSignals: string[]; aiLikelihood: "low" | "medium" | "high"; copySignals: string[]; copyLikelihood: "low" | "medium" | "high"; verifyQuestions: string[] };
};
const good: Review = {
  checks: [{ task: "1)", student: "<h1>", expected: "<h1>", verdict: "correct", comment: "" }],
  score: 85,
  feedback: "Yaxshi ish! Sarlavha to'g'ri.",
  confidence: "high",
  originality: { aiSignals: [], aiLikelihood: "low", copySignals: [], copyLikelihood: "low", verifyQuestions: ["h1 nima?"] },
};
let next: Review | Error = good;
const generate = vi.fn(async () => {
  if (next instanceof Error) throw next;
  return next;
});
vi.mock("@/lib/ai/claude", () => ({
  generateStructured: () => generate(),
  isAiConfigured: () => true,
  AiError: class extends Error {},
  AI_READABLE_TYPES: ["image/png", "application/pdf"],
}));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { HomeworkSubmission } = await import("@/lib/db/models/homework-submission.model");
const hw = await import("@/actions/homework.actions");
const { autoGradeBlockers } = await import("@/lib/homework-auto-grade");
const { retryFailedAiWork } = await import("@/lib/ai/retry");

async function seed() {
  const group = await Group.create({ name: "G-1", grade: 8, academicYear: "2026-2027" });
  const mk = (login: string, role: "mentor" | "student", groupId: mongoose.Types.ObjectId | null = null) =>
    User.create({ login, fullName: login, role, groupId, passwordHash: "x", totalCoins: 0, spendableBalance: 0 });
  const mentor = await mk("mentor", "mentor");
  const student = await mk("ali", "student", group._id);
  const lesson = await Lesson.create({
    groupId: group._id,
    quarter: 1,
    order: 1,
    title: "HTML",
    isPublished: true,
    homework: { isEnabled: true, instructions: "1) Sarlavha yozing", attachments: [], dueAt: null, coinsReward: 20 },
  });
  return { mentor, student, lessonId: lesson._id.toString() };
}

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  next = good;
  generate.mockClear();
  notify.mockClear();
});

describe("AI avtomatik baholash", () => {
  it("javob yuborilgach AI o'zi baholaydi: ball, izoh, coin (mentor formulasi), daftar va xabar", async () => {
    const { student, lessonId } = await seed();
    actAs(sessionFor(student));
    expect((await hw.submitHomeworkAction({ lessonId, text: "<h1>Salom</h1>", links: [], files: [] })).success).toBe(true);
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect(sub).toMatchObject({ status: "graded", score: 85, coinsAwarded: 17, autoGraded: true, gradedBy: null, aiGrade: { status: "done" } });
    expect(sub?.feedback).toContain("Yaxshi ish!");
    expect(sub?.feedback).toContain("IT Xiva AI");
    const u = await User.findById(student._id).lean();
    expect(u).toMatchObject({ totalCoins: 17, spendableBalance: 17 });
    expect(await CoinLedger.countDocuments({ studentId: student._id, type: "homework", amount: 17 })).toBe(1);
    expect(notify).toHaveBeenCalledWith(student._id, "homework_graded", expect.objectContaining({ score: 85, coins: 17 }));
  });

  it("mentor AI bahosini o'zgartirsa — faqat coin farqi yoziladi va bu endi mentor bahosi", async () => {
    const { student, mentor, lessonId } = await seed();
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "<h1>Salom</h1>", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    actAs(sessionFor(mentor));
    expect((await hw.gradeHomeworkAction({ submissionId: String(sub!._id), score: 100, coins: 20, feedback: "Zo'r" })).success).toBe(true);
    const after = await HomeworkSubmission.findById(sub!._id).lean();
    expect(after).toMatchObject({ score: 100, coinsAwarded: 20, autoGraded: false });
    expect((await User.findById(student._id).lean())?.totalCoins).toBe(20);
    expect(await CoinLedger.countDocuments({ studentId: student._id })).toBe(2);
  });

  it("AI ishonchi past yoki AI yozgan bo'lishi mumkin — baholamaydi, mentorga qoldiradi", async () => {
    const { student, lessonId } = await seed();
    next = { ...good, confidence: "low" };
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "<h1>Salom</h1>", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect(sub).toMatchObject({ status: "submitted", autoGraded: false, coinsAwarded: 0, aiGrade: { status: "done" } });
    expect(sub?.aiGrade?.note).toContain("Mentorga qoldirildi");
    expect(sub?.aiGrade?.note).toContain("85 ball");
  });

  it("AI ishlamasa — failed; keyin qayta urinishda baholanadi", async () => {
    const { student, lessonId } = await seed();
    next = new Error("AI xizmati hozir band");
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "<h1>Salom</h1>", links: [], files: [] });
    await flushAfter();
    let sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect(sub).toMatchObject({ status: "submitted", aiGrade: { status: "failed" } });
    expect(sub?.aiGrade?.note).toContain("band");
    // 30 daqiqa o'tdi, AI tuzaldi
    await HomeworkSubmission.updateOne({ _id: sub!._id }, { $set: { "aiGrade.at": new Date(Date.now() - 31 * 60_000) } });
    next = good;
    const r = await retryFailedAiWork({ useLock: false });
    expect(r.homework).toBe(1);
    sub = await HomeworkSubmission.findById(sub!._id).lean();
    expect(sub).toMatchObject({ status: "graded", score: 85, autoGraded: true });
  });

  it("matn ham, o'qiladigan fayl ham bo'lmasa — AI baholamaydi (skipped)", async () => {
    const { student, lessonId } = await seed();
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "", links: ["https://github.com/ali/loyiha"], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect(sub).toMatchObject({ status: "submitted", aiGrade: { status: "skipped" } });
    expect(generate).not.toHaveBeenCalled();
  });

  it("to'siqlar: ishonch, AI yozgan, ko'chirilgan, ko'rilmagan qismlar", () => {
    const base = { confidence: good.confidence, originality: good.originality, checks: good.checks };
    expect(autoGradeBlockers(base, 10)).toEqual([]);
    expect(autoGradeBlockers(base, 75)).toEqual(["boshqa javobga juda o'xshash"]);
    expect(autoGradeBlockers({ ...base, originality: { ...good.originality, aiLikelihood: "high" } }, 0)).toEqual(["AI yordamida yozilgan bo'lishi mumkin"]);
    expect(
      autoGradeBlockers({ ...base, checks: [{ ...good.checks[0], verdict: "unchecked" }, { ...good.checks[0], verdict: "unchecked" }, good.checks[0]] }, 0)
    ).toEqual(["javobning ko'p qismini ko'ra olmadi"]);
  });

  it("AI ehtimoli 60% va undan yuqori bo'lsa — ustozga qoldiriladi", () => {
    const base = { confidence: good.confidence, originality: good.originality, checks: good.checks };
    expect(autoGradeBlockers(base, 0, 59)).toEqual([]);
    expect(autoGradeBlockers(base, 0, 72)).toEqual(["AI bilan yozilgan bo'lishi ehtimoli 72%"]);
    expect(autoGradeBlockers(base, 0, null)).toEqual([]);
  });

  it("AI ishlamay qolgan javob: mentor vazifani ochganda fonda qayta tekshiriladi; \"Hozir qayta urinish\" ham ishlaydi", async () => {
    const { student, mentor, lessonId } = await seed();
    next = new Error("AI xizmati hozir band");
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "<h1>Salom</h1>", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect(sub?.aiGrade?.status).toBe("failed");

    // 1) qo'lda: darhol qayta urinish
    next = new Error("AI yana band");
    actAs(sessionFor(mentor));
    expect((await hw.retryHomeworkAiAction(String(sub!._id))).success).toBe(true);
    await flushAfter();
    expect((await HomeworkSubmission.findById(sub!._id).lean())?.aiGrade).toMatchObject({ status: "failed", note: expect.stringContaining("yana band") });

    // 2) avtomatik: yana ishlamay qoldi, 2 daqiqadan ko'p o'tdi — mentor vazifani ochganda o'zi baholanadi
    await HomeworkSubmission.updateOne({ _id: sub!._id }, { $set: { aiGrade: { status: "failed", at: new Date(Date.now() - 5 * 60_000), note: "band" } } });
    next = good;
    await hw.getHomeworkRoster(lessonId);
    await flushAfter();
    expect(await HomeworkSubmission.findById(sub!._id).lean()).toMatchObject({ status: "graded", autoGraded: true, score: 85 });
  });

  it("\"..\" kabi javob qabul qilinmaydi", async () => {
    const { student, lessonId } = await seed();
    actAs(sessionFor(student));
    const r = await hw.submitHomeworkAction({ lessonId, text: "<p>..</p>", links: [], files: [] });
    expect(r.success).toBe(false);
    expect(r.message).toContain("vazifa hisoblanmaydi");
  });

  it("vazifaga tegishli bo'lmagan javob: mentor belgilasa — topshirilmagan hisoblanadi, muddat o'tgan bo'lsa jarima −45", async () => {
    const { student, mentor, lessonId } = await seed();
    await User.updateOne({ _id: student._id }, { $set: { totalCoins: 100, spendableBalance: 100 } });
    next = { ...good, confidence: "low" };
    actAs(sessionFor(student));
    expect((await hw.submitHomeworkAction({ lessonId, text: "Salom dunyo bu mening javobim", links: [], files: [] })).success).toBe(true);
    await flushAfter();
    await Lesson.updateOne({ _id: lessonId }, { $set: { "homework.dueAt": new Date(Date.now() - 60_000) } });
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();

    actAs(sessionFor(mentor));
    const r = await hw.markHomeworkOffTopicAction(String(sub!._id));
    expect(r.success).toBe(true);
    expect(await HomeworkSubmission.findById(sub!._id).lean()).toMatchObject({ status: "returned", offTopic: true });
    expect((await User.findById(student._id).lean())?.spendableBalance).toBe(55);
    // takror bosilsa ikkinchi jarima yo'q
    await hw.markHomeworkOffTopicAction(String(sub!._id));
    expect((await User.findById(student._id).lean())?.spendableBalance).toBe(55);
  });

  it("muddatgacha tegishli emas deb belgilangan javob muddat o'tganda jarimaga tushadi; qayta topshirsa — yo'q", async () => {
    const { student, mentor, lessonId } = await seed();
    const { applyMissedHomeworkPenalties } = await import("@/lib/homework-penalties");
    await User.updateOne({ _id: student._id }, { $set: { totalCoins: 100, spendableBalance: 100 } });
    next = { ...good, confidence: "low" };
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "boshqa narsa yozdim", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    await Lesson.updateOne({ _id: lessonId }, { $set: { "homework.dueAt": new Date(Date.now() + 3_600_000) } });
    actAs(sessionFor(mentor));
    expect((await hw.markHomeworkOffTopicAction(String(sub!._id))).success).toBe(true);
    expect((await User.findById(student._id).lean())?.spendableBalance).toBe(100);

    await applyMissedHomeworkPenalties(new Date(Date.now() + 2 * 3_600_000));
    expect((await User.findById(student._id).lean())?.spendableBalance).toBe(55);
  });

  it("AI aniq tegishli emas desa (ishonch yuqori) — o'zi topshirilmagan deb belgilaydi", async () => {
    const { student, lessonId } = await seed();
    next = { ...good, score: 0, relevant: false } as Review;
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "asdfgh qwerty", links: [], files: [] });
    await flushAfter();
    expect(await HomeworkSubmission.findOne({ studentId: student._id }).lean()).toMatchObject({ status: "returned", offTopic: true });
  });

  it("o'qilmagan rasm bo'lsa avtomatik baholanmaydi", () => {
    expect(autoGradeBlockers({ ...good, unreadImages: ["a.png"] }, 0)).toContain("rasmlarni o'qiy olmadi");
  });

  it("uyga vazifa XP si — coinning yarmi; eski qoida bilan berilgan XP qayta baholashda to'g'ri qaytariladi", async () => {
    const { applyHomeworkGrade } = await import("@/lib/homework-grade");
    const { student, lessonId } = await seed();
    next = { ...good, confidence: "low" };
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "Salom dunyo javobim", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    expect((await applyHomeworkGrade({ submissionId: String(sub!._id), score: 100, feedback: "", coins: 20, gradedBy: null })).ok).toBe(true);
    expect(await User.findById(student._id).lean()).toMatchObject({ spendableBalance: 20, xp: 10 });

    // eski qoida: XP = coin (xpAwarded yo'q) — 20 coin / 20 XP berilgan deb, 10 coin ga tushirilsa 15 XP qaytariladi
    await HomeworkSubmission.updateOne({ _id: sub!._id }, { $set: { xpAwarded: null } });
    await User.updateOne({ _id: student._id }, { $set: { xp: 20 } });
    expect((await applyHomeworkGrade({ submissionId: String(sub!._id), score: 50, feedback: "", coins: 10, gradedBy: null })).ok).toBe(true);
    expect(await User.findById(student._id).lean()).toMatchObject({ spendableBalance: 10, xp: 5 });
  });

  it("kechikkan javob: 20% kam coin — undan ko'p berib bo'lmaydi", async () => {
    const { applyHomeworkGrade } = await import("@/lib/homework-grade");
    const { student, lessonId } = await seed();
    next = { ...good, confidence: "low" };
    actAs(sessionFor(student));
    await hw.submitHomeworkAction({ lessonId, text: "Salom dunyo javobim", links: [], files: [] });
    await flushAfter();
    const sub = await HomeworkSubmission.findOne({ studentId: student._id }).lean();
    await HomeworkSubmission.updateOne({ _id: sub!._id }, { $set: { isLate: true } });
    const lesson = await Lesson.findById(lessonId).select("homework").lean();
    const full = lesson?.homework?.coinsReward ?? 40;
    const late = Math.round(full * 0.8);
    expect((await applyHomeworkGrade({ submissionId: String(sub!._id), score: 100, feedback: "", coins: late + 1, gradedBy: null })).ok).toBe(false);
    expect((await applyHomeworkGrade({ submissionId: String(sub!._id), score: 100, feedback: "", coins: late, gradedBy: null })).ok).toBe(true);
    expect((await User.findById(student._id).lean())?.spendableBalance).toBe(late);
  });

  it("bajarilmagan vazifa: muddatdan har to'liq oy o'tganda yana −45 (bir marta); topshirsa — to'xtaydi", async () => {
    const { applyMonthlyHomeworkPenalties } = await import("@/lib/homework-penalties");
    const { student, lessonId } = await seed();
    // createdAt Mongoose orqali o'zgarmaydi (timestamps) — to'g'ridan-to'g'ri kolleksiyada
    await User.collection.updateOne({ _id: student._id }, { $set: { totalCoins: 500, spendableBalance: 500, createdAt: new Date("2026-11-01T00:00:00Z") } });
    await Lesson.updateOne({ _id: lessonId }, { $set: { "homework.dueAt": new Date("2026-11-20T12:00:00Z") } });
    const bal = async () => (await User.findById(student._id).lean())?.spendableBalance;

    // bir oy to'lmagan — oylik jarima yo'q (muddat jarimasi alohida)
    await applyMonthlyHomeworkPenalties(new Date("2026-12-19T10:00:00Z"));
    expect(await bal()).toBe(500);
    // 20-dekabr: −45, keyin yana ishlasa ham bir marta
    await applyMonthlyHomeworkPenalties(new Date("2026-12-20T13:00:00Z"));
    await applyMonthlyHomeworkPenalties(new Date("2027-01-05T03:00:00Z"));
    expect(await bal()).toBe(455);
    // 20-yanvar: yana −45
    await applyMonthlyHomeworkPenalties(new Date("2027-01-21T03:00:00Z"));
    expect(await bal()).toBe(410);
    // topshirdi — fevralda jarima yo'q
    await HomeworkSubmission.create({ lessonId, groupId: (await Lesson.findById(lessonId).lean())!.groupId, studentId: student._id, text: "javob", status: "submitted", submittedAt: new Date() });
    await applyMonthlyHomeworkPenalties(new Date("2027-02-22T03:00:00Z"));
    expect(await bal()).toBe(410);
  });
});
