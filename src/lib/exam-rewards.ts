import mongoose from "mongoose";
import { Exam } from "@/lib/db/models/exam.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { awardCoins } from "@/lib/gamification/award";
import { isPassingScore } from "@/lib/grading";

// Imtihon mukofoti: o'tgan o'quvchiga +100 coin, 90 va undan yuqori ball (foiz) olganga — jami +200 coin.
// Natijalar o'quvchilarga ochilganda beriladi (oldin emas — coin xabari natijani oshkor qilmasin).
// Mentor qayta baholab ball oshsa — farqi qo'shiladi; kamaysa — berilgani qaytarib olinmaydi. Ikki marta berilmaydi.

export const EXAM_PASS_COINS = 100;
export const EXAM_TOP_COINS = 200;
export const EXAM_TOP_PERCENT = 90;

export function examRewardFor(totalScore: number, maxScore: number, passingScore: number): number {
  if (maxScore <= 0) return 0;
  if ((totalScore / maxScore) * 100 >= EXAM_TOP_PERCENT) return EXAM_TOP_COINS;
  return isPassingScore(totalScore, maxScore, passingScore) ? EXAM_PASS_COINS : 0;
}

const keyPrefix = (examId: unknown, studentId: unknown) => `exam-pass:${examId}:${studentId}:`;

/** Imtihonning baholangan urinishlari uchun mukofot (natijalar ochiq bo'lsa). Natija: shu safar berilgan coin */
export async function settleExamRewards(examIdRaw: string | mongoose.Types.ObjectId): Promise<number> {
  const exam = await Exam.findById(examIdRaw).select("title passingScore isResultsPublished").lean();
  if (!exam?.isResultsPublished) return 0;
  const subs = await ExamSubmission.find({ examId: exam._id, status: "graded" }).select("studentId totalScore maxScore").lean();
  if (subs.length === 0) return 0;

  // Bir nechta urinish bo'lsa — eng yaxshisi
  const best = new Map<string, number>();
  for (const s of subs) {
    const k = String(s.studentId);
    best.set(k, Math.max(best.get(k) ?? 0, examRewardFor(s.totalScore ?? 0, s.maxScore ?? 0, exam.passingScore)));
  }
  const ledger = await CoinLedger.find({ idempotencyKey: { $regex: `^exam-pass:${exam._id}:` } })
    .select("idempotencyKey amount")
    .lean();
  const given = new Map<string, number>();
  for (const l of ledger) {
    const sid = String(l.idempotencyKey).split(":")[2];
    given.set(sid, (given.get(sid) ?? 0) + (l.amount ?? 0));
  }

  let total = 0;
  for (const [studentId, target] of best) {
    const add = target - (given.get(studentId) ?? 0);
    if (add <= 0) continue;
    const top = target >= EXAM_TOP_COINS;
    const reason = top ? `«${exam.title}»: ${EXAM_TOP_PERCENT}+ ball 🏆` : `«${exam.title}» imtihonidan o'tdingiz 🎓`;
    const r = await awardCoins({
      studentId,
      coin: add,
      type: "exam",
      description: reason,
      referenceId: exam._id,
      // Bosqich (100 / 200) bo'yicha kalit: qayta chaqirilsa ham bir marta
      idempotencyKey: `${keyPrefix(exam._id, studentId)}${target}`,
      notifyReason: reason,
    });
    if (r.ok && r.applied) total += add;
  }
  return total;
}

/** Xatoni yutib yuboradi: mukofot berilmasa ham asosiy amal (topshirish, baholash) buzilmasin; kunlik cron qayta urinadi */
export async function settleExamRewardsSafe(examId: string | mongoose.Types.ObjectId): Promise<void> {
  await settleExamRewards(examId).catch((error) => console.error("Exam reward error:", error));
}

/** Natijalari ochiq, `since` dan keyin o'zgargan yoki baholangan imtihonlar (cron — 2 kun, server ishga tushganda — bugun) */
export async function settleRecentExamRewards(since: Date = new Date(Date.now() - 2 * 86_400_000)): Promise<number> {
  const exams = await Exam.find({ isResultsPublished: true, updatedAt: { $gte: since } }).select("_id").lean();
  const graded = await ExamSubmission.distinct("examId", { status: "graded", updatedAt: { $gte: since } });
  const ids = new Set([...exams.map((e) => String(e._id)), ...graded.map(String)]);
  let n = 0;
  for (const id of ids) n += await settleExamRewards(id).catch(() => 0);
  return n;
}
