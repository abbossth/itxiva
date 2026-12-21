import { after } from "next/server";
import { Exam, type IExam } from "@/lib/db/models/exam.model";
import { ExamSubmission, type IExamSubmission } from "@/lib/db/models/exam-submission.model";
import { autoGradeExam, isPassingScore } from "@/lib/grading";
import { aiGradeExamSubmission, pendingAiAnswers } from "@/lib/auto-grade";
import { settleExamRewardsSafe } from "@/lib/exam-rewards";

// Imtihon urinishini yakunlash: o'quvchi topshirganda, vaqti tugaganda (brauzer yopilgan bo'lsa) va kunlik cron'da

export type SubmittedExamAnswers = Parameters<typeof autoGradeExam>[0]["submittedAnswers"];

// Vaqt tugaganidan keyin tarmoq kechikishi uchun beriladigan qo'shimcha muddat
export const SUBMIT_GRACE_MS = 60 * 1000;

/**
 * Urinish uchun yakuniy muddat: boshlangan vaqt + davomiylik, lekin imtihon oynasi yopilishidan kech emas
 */
export function getAttemptDeadline(
  startedAt: Date | string,
  exam: { durationMinutes: number; endTime: Date | string }
): number {
  return Math.min(
    new Date(startedAt).getTime() + exam.durationMinutes * 60 * 1000,
    new Date(exam.endTime).getTime()
  );
}

/**
 * Javoblarni avtomatik baholab, urinishni yakunlaydi (saqlamaydi)
 */
export function finalizeSubmission(
  submission: IExamSubmission,
  exam: IExam,
  submittedAnswers: SubmittedExamAnswers,
  submittedAt: Date
) {
  const { answers, autoScore, maxScore, requiresManualGrading } = autoGradeExam({
    questions: exam.questions,
    submittedAnswers,
  });

  submission.answers = answers;
  submission.totalScore = autoScore;
  submission.maxScore = maxScore;
  submission.status = requiresManualGrading ? "submitted" : "graded";
  submission.submittedAt = submittedAt;
  submission.isPassed = requiresManualGrading
    ? false
    : isPassingScore(autoScore, maxScore, exam.passingScore);

  return { autoScore, maxScore, requiresManualGrading };
}

/**
 * Topshirilgan urinishda AI tekshiradigan ochiq javob bo'lsa, tekshiruvni javob qaytarilgandan keyin ishga tushiradi.
 * Natija: AI tekshiruvi rejalashtirildimi
 */
export function scheduleAiGrading(submission: IExamSubmission, exam: IExam): boolean {
  if (submission.status !== "submitted") return false;
  if (pendingAiAnswers(exam.questions, submission.toObject().answers).length === 0) return false;
  const id = submission._id.toString();
  after(() => aiGradeExamSubmission(id).catch((error) => console.error("Exam AI grading error:", error)));
  return true;
}

/**
 * Vaqti tugagan, lekin topshirilmagan urinishlarni oxirgi saqlangan javoblar bilan yakunlaydi
 * (masalan, o'quvchi brauzerni yopib qo'ygan bo'lsa)
 */
export async function finalizeExpiredAttempts(filter: Record<string, unknown>): Promise<number> {
  let done = 0;
  const stale = await ExamSubmission.find({ ...filter, status: "in_progress" });
  if (stale.length === 0) return 0;

  const examCache = new Map<string, IExam | null>();
  for (const submission of stale) {
    const examKey = submission.examId.toString();
    if (!examCache.has(examKey)) {
      examCache.set(examKey, await Exam.findById(submission.examId));
    }
    const exam = examCache.get(examKey);
    if (!exam) continue;

    const deadline = getAttemptDeadline(submission.startedAt, exam);
    if (Date.now() <= deadline + SUBMIT_GRACE_MS) continue;

    const savedAnswers = submission.toObject().answers as SubmittedExamAnswers;
    finalizeSubmission(submission, exam, savedAnswers, new Date(deadline));
    await submission.save();
    scheduleAiGrading(submission, exam);
    if (submission.status === "graded") await settleExamRewardsSafe(exam._id);
    done++;
  }
  return done;
}
