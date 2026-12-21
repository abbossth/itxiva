"use server";

import { notifyExamResults } from "@/lib/exams/results-notify";
import { seededShuffle } from "@/lib/quiz-quality";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Exam, IExam, IExamData, IExamQuestion } from "@/lib/db/models/exam.model";
import {
  ExamSubmission,
  IExamSubmission,
  IExamAnswer,
  IExamSubmissionData,
  ExamSubmissionStatus,
} from "@/lib/db/models/exam-submission.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { archiveEntity } from "@/lib/archive";
import { latestAttempts } from "@/lib/exam-attempts";
import { requireMentor, requireStudent } from "@/lib/auth/guards";
import {
  examUpsertSchema,
  examSubmitSchema,
  examSaveDraftSchema,
  examGradeSchema,
} from "@/lib/validations/exam.schema";
import { autoGradeExam, isPassingScore } from "@/lib/grading";
import { aiGradeExamSubmission, aiGradePending, pendingAiAnswers } from "@/lib/auto-grade";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { formatDateTimeUz } from "@/lib/utils";
import { notifyMany } from "@/lib/notifications/notify";
import { User } from "@/lib/db/models/user.model";
import { after } from "next/server";
import { notifyFinishedExams } from "@/lib/notifications/scheduled";
import { MAX_EXAM_VIOLATIONS, shiftedStartForUnlock } from "@/lib/exam-proctoring";
import { compareUz } from "@/lib/sort-uz";
import { settleExamRewardsSafe } from "@/lib/exam-rewards";

export type ActionState<T = unknown> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
};


const isObjectId = (id: unknown): id is string => typeof id === "string" && mongoose.isValidObjectId(id);

// Vaqt tugaganidan keyin tarmoq kechikishi uchun beriladigan qo'shimcha muddat
const SUBMIT_GRACE_MS = 60 * 1000;

/**
 * Urinish uchun yakuniy muddat: boshlangan vaqt + davomiylik, lekin imtihon oynasi yopilishidan kech emas
 */
function getAttemptDeadline(
  startedAt: Date | string,
  exam: { durationMinutes: number; endTime: Date | string }
): number {
  return Math.min(
    new Date(startedAt).getTime() + exam.durationMinutes * 60 * 1000,
    new Date(exam.endTime).getTime()
  );
}

/**
 * passingScore foizda saqlanadi, shuning uchun ball foizga o'girib solishtiriladi
 */

type SubmittedExamAnswers = Parameters<typeof autoGradeExam>[0]["submittedAnswers"];

/**
 * O'quvchi faqat o'zi shu imtihon uchun yuklagan fayl kalitini biriktira oladi
 */
function dropForeignFileKeys(
  answers: SubmittedExamAnswers,
  examId: string,
  userId: string
): SubmittedExamAnswers {
  const ownPrefix = `exams/${examId}/${userId}/`;
  return answers.map((a) =>
    a.fileKey && (!a.fileKey.startsWith(ownPrefix) || a.fileKey.includes(".."))
      ? { ...a, fileKey: undefined, fileName: undefined, fileSize: undefined }
      : a
  );
}

/**
 * Javoblarni avtomatik baholab, urinishni yakunlaydi (saqlamaydi)
 */
function finalizeSubmission(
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
function scheduleAiGrading(submission: IExamSubmission, exam: IExam): boolean {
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
async function finalizeExpiredAttempts(filter: Record<string, unknown>): Promise<void> {
  const stale = await ExamSubmission.find({ ...filter, status: "in_progress" });
  if (stale.length === 0) return;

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
  }
}

/**
 * O'quvchiga yuboriladigan urinish ma'lumoti: natijalar e'lon qilinmaguncha ball va to'g'ri/noto'g'ri belgilari yashiriladi
 */
function toStudentSubmission(
  sub: {
    _id: unknown;
    examId: unknown;
    studentId: unknown;
    groupId: unknown;
    attemptNumber: number;
    startedAt: Date | string;
    submittedAt?: Date | string;
    status: ExamSubmissionStatus;
    answers?: IExamAnswer[];
    totalScore: number;
    maxScore: number;
    isPassed: boolean;
    mentorGeneralFeedback?: string;
    violations?: number;
    lockedForViolations?: boolean;
  },
  isResultsPublished: boolean
): IExamSubmissionData {
  const canSeeResults = isResultsPublished && sub.status !== "in_progress";
  const answers: IExamAnswer[] =
    sub.status === "in_progress"
      ? (sub.answers || []).map((a) => ({
          questionId: a.questionId,
          type: a.type,
          value: a.value,
          fileKey: a.fileKey,
          fileName: a.fileName,
          fileSize: a.fileSize,
          repoUrl: a.repoUrl,
          pointsAwarded: 0,
        }))
      : canSeeResults
      ? (sub.answers || []).map((a) => ({
          questionId: a.questionId,
          type: a.type,
          value: a.value,
          fileKey: a.fileKey,
          fileName: a.fileName,
          fileSize: a.fileSize,
          repoUrl: a.repoUrl,
          isCorrect: a.isCorrect,
          pointsAwarded: a.pointsAwarded,
          mentorFeedback: a.mentorFeedback,
          aiGraded: a.aiGraded,
          correctAnswer: a.correctAnswer,
        }))
      : [];

  return {
    _id: String(sub._id),
    examId: String(sub.examId),
    studentId: String(sub.studentId),
    groupId: String(sub.groupId),
    attemptNumber: sub.attemptNumber,
    startedAt: new Date(sub.startedAt).toISOString(),
    submittedAt: sub.submittedAt ? new Date(sub.submittedAt).toISOString() : undefined,
    status: sub.status,
    answers,
    totalScore: canSeeResults ? sub.totalScore : 0,
    maxScore: sub.maxScore,
    isPassed: canSeeResults ? sub.isPassed : false,
    mentorGeneralFeedback: canSeeResults ? sub.mentorGeneralFeedback : undefined,
    violations: sub.violations ?? 0,
    lockedForViolations: Boolean(sub.lockedForViolations),
  };
}

export interface ExamAttemptSummary {
  attemptNumber: number;
  totalScore: number;
  maxScore: number;
  status: string;
  isPassed: boolean;
  submittedAt: string | null;
  /** Asosiy natija — oxirgi topshirilgan urinish */
  isMain: boolean;
}

/**
 * Get all exams relevant to the logged-in student
 */
export async function getExamsForStudent(): Promise<
  ActionState<{
    active: Array<{ exam: IExamData; submission: IExamSubmissionData | null; canRetake: boolean }>;
    upcoming: Array<{ exam: IExamData }>;
    past: Array<{ exam: IExamData; submission: IExamSubmissionData | null }>;
  }>
> {
  try {
    const user = await requireStudent();
    if (!user.groupId) {
      return { success: false, error: "Guruh biriktirilmagan" };
    }

    await connectDB();
    const now = new Date();

    const exams = await Exam.find({
      groupIds: user.groupId,
      isPublished: true,
    })
      .sort({ startTime: 1 })
      .lean();

    const examIds = exams.map((e) => e._id);
    await finalizeExpiredAttempts({ examId: { $in: examIds }, studentId: user.userId });

    // Eng oxirgi urinish ko'rsatiladi
    const submissions = await ExamSubmission.find({
      examId: { $in: examIds },
      studentId: user.userId,
    })
      .sort({ attemptNumber: 1 })
      .lean();

    const subMap = new Map<string, (typeof submissions)[number]>();
    for (const s of submissions) {
      subMap.set(s.examId.toString(), s);
    }

    const active: Array<{ exam: IExamData; submission: IExamSubmissionData | null; canRetake: boolean }> = [];
    const upcoming: Array<{ exam: IExamData }> = [];
    const past: Array<{ exam: IExamData; submission: IExamSubmissionData | null }> = [];

    for (const exam of exams) {
      const eId = exam._id.toString();
      const sub = subMap.get(eId);
      const startTime = new Date(exam.startTime);
      const endTime = new Date(exam.endTime);

      const examData: IExamData = {
        _id: eId,
        groupIds: exam.groupIds.map((g: unknown) => String(g)),
        quarter: exam.quarter,
        title: exam.title,
        description: exam.description,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationMinutes: exam.durationMinutes,
        maxAttempts: exam.maxAttempts,
        passingScore: exam.passingScore,
        isPublished: exam.isPublished,
        isResultsPublished: exam.isResultsPublished,
        questions: [], // questions list hidden in overview
        createdAt: exam.createdAt?.toString(),
        updatedAt: exam.updatedAt?.toString(),
      };

      const submissionData: IExamSubmissionData | null = sub
        ? toStudentSubmission(sub, exam.isResultsPublished)
        : null;

      if (now < startTime) {
        upcoming.push({ exam: examData });
      } else if (now > endTime) {
        past.push({ exam: examData, submission: submissionData });
      } else {
        // active window
        active.push({
          exam: examData,
          submission: submissionData,
          // Oxirgi urinish topshirilgan va urinish qolgan bo'lsa, qayta ishlash mumkin
          canRetake: !!sub && sub.status !== "in_progress" && sub.attemptNumber < exam.maxAttempts,
        });
      }
    }

    return {
      success: true,
      data: { active, upcoming, past },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonlarni yuklashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Get exam details for student before or during taking
 */
export async function getExamForStudent(examId: string): Promise<
  ActionState<{
    exam: IExamData;
    submission: IExamSubmissionData | null;
    isLocked: boolean;
    lockReason?: string;
    canRetake: boolean;
    serverTime: string;
  }>
> {
  try {
    const user = await requireStudent();
    if (!isObjectId(examId)) {
      return { success: false, error: "Imtihon topilmadi yoki e'lon qilinmagan" };
    }
    await connectDB();

    const exam = await Exam.findById(examId).lean();
    if (!exam || !exam.isPublished) {
      return { success: false, error: "Imtihon topilmadi yoki e'lon qilinmagan" };
    }

    const isMember = exam.groupIds.some((g: unknown) => String(g) === user.groupId);
    if (!isMember) {
      return { success: false, error: "Ushbu imtihon sizning guruhingiz uchun emas" };
    }

    const now = new Date();
    const startTime = new Date(exam.startTime);
    const endTime = new Date(exam.endTime);

    await finalizeExpiredAttempts({ examId: exam._id, studentId: user.userId });

    const latestSubmission = await ExamSubmission.findOne({
      examId: exam._id,
      studentId: user.userId,
    })
      .sort({ attemptNumber: -1 })
      .lean();

    let isLocked = false;
    let lockReason = "";

    if (now < startTime) {
      isLocked = true;
      lockReason = `Imtihon hali boshlanmagan. Boshlanish vaqti: ${formatDateTimeUz(startTime)}`;
    } else if (now > endTime && (!latestSubmission || latestSubmission.status === "in_progress")) {
      isLocked = true;
      lockReason = "Imtihon topshirish vaqti tugagan.";
    }

    // Sanitize questions: strip correct answers
    const sanitizedQuestions: IExamQuestion[] = exam.questions.map((q) => ({
      _id: q._id?.toString(),
      type: q.type,
      prompt: q.prompt,
      // Variantlar har o'quvchiga o'z tartibida
      options: seededShuffle(q.options || [], `${user.userId}:${q._id?.toString() ?? q.prompt}`),
      correctAnswers: [],
      points: q.points,
      allowedFileTypes: q.allowedFileTypes,
      maxFileSizeMb: q.maxFileSizeMb,
    }));

    const examData: IExamData = {
      _id: exam._id.toString(),
      groupIds: exam.groupIds.map((g: unknown) => String(g)),
      quarter: exam.quarter,
      title: exam.title,
      description: exam.description,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationMinutes: exam.durationMinutes,
      maxAttempts: exam.maxAttempts,
      passingScore: exam.passingScore,
      isPublished: exam.isPublished,
      isResultsPublished: exam.isResultsPublished,
      questions: sanitizedQuestions,
      createdAt: exam.createdAt?.toString(),
      updatedAt: exam.updatedAt?.toString(),
    };

    const submissionData: IExamSubmissionData | null = latestSubmission
      ? toStudentSubmission(latestSubmission, exam.isResultsPublished)
      : null;

    return {
      success: true,
      data: {
        exam: examData,
        submission: submissionData,
        isLocked,
        lockReason,
        canRetake:
          !!latestSubmission &&
          latestSubmission.status !== "in_progress" &&
          !latestSubmission.lockedForViolations &&
          latestSubmission.attemptNumber < exam.maxAttempts &&
          now <= endTime,
        serverTime: now.toISOString(),
      },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return { success: false, error: message };
  }
}

/**
 * Start an exam attempt for student (server records startedAt)
 */
export async function startExamAttemptAction(
  examId: string
): Promise<ActionState<{ submissionId: string; startedAt: string; durationMinutes: number }>> {
  try {
    const user = await requireStudent();
    if (!isObjectId(examId)) {
      return { success: false, error: "Imtihon topilmadi yoki e'lon qilinmagan" };
    }
    await connectDB();

    const exam = await Exam.findById(examId);
    if (!exam || !exam.isPublished) {
      return { success: false, error: "Imtihon topilmadi yoki e'lon qilinmagan" };
    }

    const isMember = exam.groupIds.some((g: unknown) => String(g) === user.groupId);
    if (!isMember) {
      return { success: false, error: "Sizning guruhingiz uchun ruxsat berilmagan" };
    }

    const now = new Date();
    if (now < exam.startTime) {
      return { success: false, error: "Imtihon hali boshlanmagan" };
    }
    if (now > exam.endTime) {
      return { success: false, error: "Imtihon muddati tugagan" };
    }

    await finalizeExpiredAttempts({ examId: exam._id, studentId: user.userId });

    // Check existing submissions
    const existing = await ExamSubmission.find({
      examId: exam._id,
      studentId: user.userId,
    }).sort({ attemptNumber: -1 });

    if (!user.groupId) {
      return { success: false, error: "O'quvchiga guruh biriktirilmagan" };
    }

    const activeSub = existing.find((s) => s.status === "in_progress");
    if (activeSub) {
      return {
        success: true,
        data: {
          submissionId: activeSub._id.toString(),
          startedAt: new Date(activeSub.startedAt).toISOString(),
          durationMinutes: exam.durationMinutes,
        },
      };
    }

    if (existing.some((s) => s.lockedForViolations)) {
      return {
        success: false,
        error: "Imtihon qoidabuzarlik sababli yopilgan. Qayta topshirish uchun mentorga murojaat qiling",
      };
    }

    if (existing.length >= exam.maxAttempts) {
      return {
        success: false,
        error: `Siz barcha ruxsat etilgan (${exam.maxAttempts} ta) urinishdan foydalangansiz`,
      };
    }

    const newSub = await ExamSubmission.create({
      examId: exam._id,
      studentId: user.userId,
      groupId: user.groupId,
      attemptNumber: existing.length + 1,
      startedAt: now,
      status: "in_progress",
      answers: [],
    });

    revalidatePath(`/exams/${examId}`);

    return {
      success: true,
      data: {
        submissionId: newSub._id.toString(),
        startedAt: new Date(newSub.startedAt).toISOString(),
        durationMinutes: exam.durationMinutes,
      },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonni boshlashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Auto-save student draft answers during exam
 */
export async function saveExamDraftAction(data: unknown): Promise<ActionState> {
  try {
    const user = await requireStudent();
    const parsed = examSaveDraftSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    await connectDB();
    const submission = await ExamSubmission.findOne({
      examId: parsed.data.examId,
      studentId: user.userId,
      status: "in_progress",
    });

    if (!submission) {
      return { success: false, error: "Faol imtihon topshirig'i topilmadi" };
    }

    const exam = await Exam.findById(submission.examId);
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    // Server-side time check (deadline + grace buffer)
    if (Date.now() > getAttemptDeadline(submission.startedAt, exam) + SUBMIT_GRACE_MS) {
      return { success: false, error: "Imtihon vaqti tugagan" };
    }

    // Atomik: shu payt "Topshirish" yoki qoidabuzarlik bilan yopilgan bo'lsa — qoralama topshirilgan javoblarni bosib ketmaydi
    const saved = await ExamSubmission.updateOne(
      { _id: submission._id, status: "in_progress" },
      { $set: { answers: dropForeignFileKeys(parsed.data.answers, exam._id.toString(), user.userId) as unknown as IExamAnswer[] } }
    );
    if (saved.matchedCount === 0) {
      return { success: false, error: "Imtihon allaqachon topshirilgan" };
    }

    return { success: true };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Javoblarni saqlashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Submit final exam answers
 */
export async function submitExamAction(
  data: unknown
): Promise<ActionState<{ totalScore: number; maxScore: number; status: string }>> {
  try {
    const user = await requireStudent();
    const parsed = examSubmitSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    await connectDB();
    const submission = await ExamSubmission.findOne({
      examId: parsed.data.examId,
      studentId: user.userId,
      status: "in_progress",
    });

    if (!submission) {
      return { success: false, error: "Topshirilayotgan faol imtihon topilmadi" };
    }

    const exam = await Exam.findById(submission.examId);
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    // Vaqt tugaganidan keyin kelgan javoblar qabul qilinmaydi: oxirgi saqlangan qoralama baholanadi
    const deadline = getAttemptDeadline(submission.startedAt, exam);
    const isLate = Date.now() > deadline + SUBMIT_GRACE_MS;
    const sourceAnswers: SubmittedExamAnswers = isLate
      ? (submission.toObject().answers as SubmittedExamAnswers)
      : dropForeignFileKeys(parsed.data.answers, exam._id.toString(), user.userId);

    // Auto-grade objective questions
    const { autoScore, maxScore, requiresManualGrading } = finalizeSubmission(
      submission,
      exam,
      sourceAnswers,
      isLate ? new Date(deadline) : new Date()
    );
    const finalStatus = submission.status;

    // Atomik: shu orada qoidabuzarlik bilan yopilgan (0 ball) yoki boshqa oynadan topshirilgan bo'lsa — ustidan yozilmaydi
    const saved = await ExamSubmission.updateOne({ _id: submission._id, status: "in_progress" }, submission.$getChanges());
    if (saved.matchedCount === 0) {
      return { success: false, error: "Imtihon allaqachon yakunlangan" };
    }
    const aiPending = scheduleAiGrading(submission, exam);
    // Natijalar ochiq bo'lsa — o'tganlik mukofoti (100 / 90+ ball — 200 coin)
    if (finalStatus === "graded") after(() => settleExamRewardsSafe(exam._id));

    // Hamma topshirib bo'lgan bo'lsa, mentorga statistika darhol ketadi (aks holda — vaqt tugagach, kunlik tekshiruvda)
    after(() => notifyFinishedExams(exam._id.toString()).catch((error) => console.error("Exam notify error:", error)));

    revalidatePath(`/exams/${exam._id}`);
    revalidatePath(`/exams`);

    return {
      success: true,
      message: isLate
        ? "Imtihon vaqti tugagani uchun oxirgi saqlangan javoblaringiz qabul qilindi."
        : aiPending
        ? "Imtihon muvaffaqiyatli topshirildi! Ochiq savollar avtomatik tekshirilmoqda."
        : requiresManualGrading
        ? "Imtihon muvaffaqiyatli topshirildi! Ochiq va amaliy savollar mentor tomonidan tekshiriladi."
        : "Imtihon muvaffaqiyatli topshirildi! Natijalar mentor e'lon qilgach ko'rinadi.",
      data: {
        totalScore: exam.isResultsPublished ? autoScore : 0,
        maxScore,
        status: finalStatus,
      },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonni topshirishda xatolik";
    return { success: false, error: message };
  }
}

/**
 * O'quvchi to'liq ekrandan chiqdi yoki boshqa oynaga o'tdi. Ogohlantirishlarni server sanaydi:
 * chegaraga yetganda urinish yopiladi va 0 ball qo'yiladi (javoblar mentor ko'rishi uchun saqlanadi)
 */
export async function recordExamViolationAction(
  data: unknown
): Promise<ActionState<{ violations: number; locked: boolean }>> {
  try {
    const user = await requireStudent();
    const parsed = examSaveDraftSchema.safeParse(data);
    const kind = (data as { kind?: unknown } | null)?.kind;
    if (!parsed.success || (kind !== "fullscreen_exit" && kind !== "tab_hidden")) {
      return { success: false, error: "Noto'g'ri so'rov" };
    }

    await connectDB();
    const exam = await Exam.findById(parsed.data.examId);
    if (!exam) return { success: false, error: "Imtihon topilmadi" };
    const now = new Date();
    // Vaqt tugagach kelgan javoblar saqlanmaydi (aks holda kech topshirishda shu javoblar baholanardi)
    const current = await ExamSubmission.findOne({ examId: exam._id, studentId: user.userId, status: "in_progress" }).select("startedAt").lean();
    if (!current) return { success: false, error: "Faol imtihon topilmadi" };
    const inTime = now.getTime() <= getAttemptDeadline(current.startedAt, exam) + SUBMIT_GRACE_MS;

    // $inc bilan: bir vaqtda kelgan ikki hodisa ham alohida sanaladi
    const submission = await ExamSubmission.findOneAndUpdate(
      { examId: exam._id, studentId: user.userId, status: "in_progress" },
      {
        $inc: { violations: 1 },
        $push: { violationLog: { kind, at: now } },
        ...(inTime ? { $set: { answers: dropForeignFileKeys(parsed.data.answers, exam._id.toString(), user.userId) } } : {}),
      },
      { returnDocument: "after" }
    );
    if (!submission) return { success: false, error: "Faol imtihon topilmadi" };

    const violations = submission.violations ?? 0;
    if (violations < MAX_EXAM_VIOLATIONS) {
      return { success: true, data: { violations, locked: false } };
    }

    const maxScore = exam.questions.reduce((sum, q) => sum + (q.points || 0), 0);
    const locked = await ExamSubmission.findOneAndUpdate(
      { _id: submission._id, status: "in_progress" },
      {
        $set: {
          status: "graded",
          totalScore: 0,
          maxScore,
          isPassed: false,
          submittedAt: now,
          lockedForViolations: true,
          lockedAt: now,
          "answers.$[].pointsAwarded": 0,
        },
      },
      { returnDocument: "after" }
    );
    if (locked) {
      await AuditLog.create({
        actorId: user.userId,
        targetUserId: user.userId,
        action: "EXAM_LOCKED",
        details: { examId: exam._id, submissionId: submission._id, examTitle: exam.title, violations },
      });
      after(() => notifyFinishedExams(exam._id.toString()).catch((error) => console.error("Exam notify error:", error)));
      revalidatePath(`/exams/${exam._id}`);
      revalidatePath(`/mentor/exams/${exam._id}`);
    }
    return { success: true, data: { violations, locked: true } };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return { success: false, error: message };
  }
}

/**
 * Mentor qoidabuzarlik sababli yopilgan urinishni ochib beradi: o'quvchi yopilgan joyidan, qolgan vaqti bilan davom etadi
 */
export async function unlockExamSubmissionAction(submissionId: string): Promise<ActionState> {
  try {
    const mentor = await requireMentor();
    if (!isObjectId(submissionId)) return { success: false, error: "Urinish topilmadi" };
    await connectDB();

    const submission = await ExamSubmission.findOne({ _id: submissionId, lockedForViolations: true });
    if (!submission) return { success: false, error: "Bloklangan urinish topilmadi" };
    const exam = await Exam.findById(submission.examId);
    if (!exam) return { success: false, error: "Imtihon topilmadi" };

    const now = new Date();
    const startedAt = shiftedStartForUnlock(submission.startedAt, submission.lockedAt, now);
    if (getAttemptDeadline(startedAt, exam) <= now.getTime()) {
      return {
        success: false,
        error: "Imtihon vaqti tugagan. Ochib berish uchun avval imtihonning tugash vaqtini uzaytiring",
      };
    }

    await ExamSubmission.updateOne(
      { _id: submission._id, lockedForViolations: true },
      {
        $set: {
          status: "in_progress",
          startedAt,
          totalScore: 0,
          isPassed: false,
          violations: 0,
          lockedForViolations: false,
          lockedAt: null,
        },
        $unset: { submittedAt: 1 },
        $push: { violationLog: { kind: "unlocked", at: now } },
      }
    );

    await AuditLog.create({
      actorId: mentor.userId,
      targetUserId: submission.studentId,
      action: "EXAM_UNLOCKED",
      details: { examId: exam._id, submissionId: submission._id, examTitle: exam.title },
    });

    revalidatePath(`/exams/${exam._id}`);
    revalidatePath(`/mentor/exams/${exam._id}`);
    return { success: true, message: "Imtihon ochildi: o'quvchi qolgan vaqti bilan davom etishi mumkin" };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return { success: false, error: message };
  }
}

/**
 * Get student exam result (only when results are published)
 */
export async function getExamResultForStudent(examId: string): Promise<
  ActionState<{
    exam: IExamData;
    submission: IExamSubmissionData;
    attempts: ExamAttemptSummary[];
  }>
> {
  try {
    const user = await requireStudent();
    if (!isObjectId(examId)) {
      return { success: false, error: "Imtihon topilmadi" };
    }
    await connectDB();

    const exam = await Exam.findById(examId).lean();
    if (!exam || !exam.isPublished) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    if (!exam.isResultsPublished) {
      return {
        success: false,
        error: "Ushbu imtihon natijalari mentor tomonidan hali e'lon qilinmagan",
      };
    }

    const isMember = exam.groupIds.some((g: unknown) => String(g) === user.groupId);
    if (!isMember) {
      return { success: false, error: "Ushbu imtihon sizning guruhingiz uchun emas" };
    }

    await finalizeExpiredAttempts({ examId: exam._id, studentId: user.userId });

    // Barcha urinishlar saqlanadi; asosiy natija — oxirgi topshirilgani
    const finished = await ExamSubmission.find({
      examId: exam._id,
      studentId: user.userId,
      status: { $in: ["submitted", "graded"] },
    })
      .sort({ attemptNumber: -1 })
      .lean();
    const submission = finished[0];

    if (!submission) {
      return { success: false, error: "Sizning imtihon topshirig'ingiz topilmadi" };
    }
    const attempts: ExamAttemptSummary[] = finished.map((s, i) => ({
      attemptNumber: s.attemptNumber,
      totalScore: s.totalScore,
      maxScore: s.maxScore,
      status: s.status,
      isPassed: s.isPassed,
      submittedAt: s.submittedAt ? new Date(s.submittedAt).toISOString() : null,
      isMain: i === 0,
    }));

    const examData: IExamData = {
      _id: exam._id.toString(),
      groupIds: exam.groupIds.map((g: unknown) => String(g)),
      quarter: exam.quarter,
      title: exam.title,
      description: exam.description,
      startTime: new Date(exam.startTime).toISOString(),
      endTime: new Date(exam.endTime).toISOString(),
      durationMinutes: exam.durationMinutes,
      maxAttempts: exam.maxAttempts,
      passingScore: exam.passingScore,
      isPublished: exam.isPublished,
      isResultsPublished: exam.isResultsPublished,
      questions: exam.questions.map((q) => ({
        _id: q._id?.toString(),
        type: q.type,
        prompt: q.prompt,
        options: q.options || [],
        correctAnswers: q.correctAnswers || [],
        points: q.points,
        allowedFileTypes: q.allowedFileTypes,
        maxFileSizeMb: q.maxFileSizeMb,
      })),
      createdAt: exam.createdAt?.toString(),
      updatedAt: exam.updatedAt?.toString(),
    };

    const submissionData = toStudentSubmission(submission, exam.isResultsPublished);

    return {
      success: true,
      data: { exam: examData, submission: submissionData, attempts },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Natijalarni yuklashda xatolik";
    return { success: false, error: message };
  }
}

// ======================== MENTOR ACTIONS ========================

/**
 * Get all exams for mentor with group names and stats
 */
export async function getExamsForMentor(): Promise<
  ActionState<
    Array<{
      exam: IExamData;
      groupNames: string[];
      submissionsCount: number;
      /** Imtihon guruhlaridagi o'quvchilar soni */
      studentsTotal: number;
      /** Hozirgi holat: boshlanmagan, ochiq, tugagan */
      phase: "upcoming" | "open" | "ended";
    }>
  >
> {
  try {
    await requireMentor();
    await connectDB();

    // Ro'yxatga savollarning faqat soni kerak: savollar va to'g'ri javoblar sahifaga yuborilmaydi
    const [exams, questionCounts, submissionsCounts, groupSizes] = await Promise.all([
      Exam.find().select("-questions").sort({ createdAt: -1 }).populate("groupIds", "name").lean(),
      Exam.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([{ $project: { n: { $size: { $ifNull: ["$questions", []] } } } }]),
      ExamSubmission.aggregate([
        { $match: { status: { $in: ["submitted", "graded"] } } },
        // Bir o'quvchining bir necha urinishi bitta topshirgan o'quvchi sifatida sanaladi
        { $group: { _id: { examId: "$examId", studentId: "$studentId" } } },
        { $group: { _id: "$_id.examId", count: { $sum: 1 } } },
      ]),
      User.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
        { $match: { role: "student", groupId: { $ne: null }, isActive: { $ne: false } } },
        { $group: { _id: "$groupId", n: { $sum: 1 } } },
      ]),
    ]);
    const groupSize = new Map(groupSizes.map((g) => [String(g._id), g.n]));
    const nowMs = Date.now();
    const questionCount = new Map(questionCounts.map((q) => [q._id.toString(), q.n]));

    const countMap = new Map<string, number>();
    submissionsCounts.forEach((c) => countMap.set(c._id.toString(), c.count));

    const result = exams.map((exam) => {
      const eId = exam._id.toString();
      const groups = exam.groupIds as unknown as Array<{ _id?: unknown; name?: string }>;
      const groupNames = groups.map((g) => g?.name || "Guruh");

      const examData: IExamData = {
        _id: eId,
        groupIds: groups.map((g) => (g?._id ? String(g._id) : String(g))),
        quarter: exam.quarter,
        title: exam.title,
        description: exam.description,
        startTime: new Date(exam.startTime).toISOString(),
        endTime: new Date(exam.endTime).toISOString(),
        durationMinutes: exam.durationMinutes,
        maxAttempts: exam.maxAttempts,
        passingScore: exam.passingScore,
        isPublished: exam.isPublished,
        isResultsPublished: exam.isResultsPublished,
        questions: [],
        questionCount: questionCount.get(eId) ?? 0,
        createdAt: exam.createdAt?.toString(),
        updatedAt: exam.updatedAt?.toString(),
      };

      return {
        exam: examData,
        groupNames,
        submissionsCount: countMap.get(eId) || 0,
        studentsTotal: examData.groupIds.reduce((s, g) => s + (groupSize.get(String(g)) ?? 0), 0),
        phase: (nowMs < new Date(exam.startTime).getTime() ? "upcoming" : nowMs < new Date(exam.endTime).getTime() ? "open" : "ended") as "upcoming" | "open" | "ended",
      };
    });

    return { success: true, data: result };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonlarni yuklashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Get exam by ID for mentor
 */
export async function getExamByIdForMentor(
  examId: string
): Promise<ActionState<IExamData>> {
  try {
    await requireMentor();
    await connectDB();

    const exam = await Exam.findById(examId).lean();
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    const examData: IExamData = {
      _id: exam._id.toString(),
      groupIds: exam.groupIds.map((g: unknown) => String(g)),
      quarter: exam.quarter,
      title: exam.title,
      description: exam.description,
      startTime: new Date(exam.startTime).toISOString(),
      endTime: new Date(exam.endTime).toISOString(),
      durationMinutes: exam.durationMinutes,
      maxAttempts: exam.maxAttempts,
      passingScore: exam.passingScore,
      isPublished: exam.isPublished,
      isResultsPublished: exam.isResultsPublished,
      questions: exam.questions.map((q) => ({
        _id: q._id?.toString(),
        type: q.type,
        prompt: q.prompt,
        options: q.options || [],
        correctAnswers: q.correctAnswers || [],
        points: q.points,
        allowedFileTypes: q.allowedFileTypes,
        maxFileSizeMb: q.maxFileSizeMb,
      })),
      createdAt: exam.createdAt?.toString(),
      updatedAt: exam.updatedAt?.toString(),
    };

    return { success: true, data: examData };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonni yuklashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Create exam action
 */
export async function createExamAction(data: unknown): Promise<ActionState<string>> {
  try {
    const user = await requireMentor();
    const parsed = examUpsertSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    await connectDB();
    const exam = await Exam.create({
      ...parsed.data,
      startTime: new Date(parsed.data.startTime),
      endTime: new Date(parsed.data.endTime),
    });

    await AuditLog.create({
      actorId: user.userId,
      action: "CREATE_EXAM",
      details: { title: exam.title, quarter: exam.quarter },
    });

    revalidatePath("/mentor/exams");
    return { success: true, message: "Imtihon yaratildi", data: exam._id.toString() };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihon yaratishda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Update exam action
 */
export async function updateExamAction(
  examId: string,
  data: unknown
): Promise<ActionState> {
  try {
    const user = await requireMentor();
    const parsed = examUpsertSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    await connectDB();
    const exam = await Exam.findByIdAndUpdate(
      examId,
      {
        ...parsed.data,
        startTime: new Date(parsed.data.startTime),
        endTime: new Date(parsed.data.endTime),
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    await AuditLog.create({
      actorId: user.userId,
      action: "UPDATE_EXAM",
      details: { title: exam.title },
    });
    if (exam.isResultsPublished) await settleExamRewardsSafe(exam._id);

    revalidatePath("/mentor/exams");
    revalidatePath(`/mentor/exams/${examId}`);
    return { success: true, message: "Imtihon yangilandi" };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonni yangilashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Delete exam action
 */
export async function deleteExamAction(examId: string): Promise<ActionState> {
  try {
    const user = await requireMentor();
    await connectDB();

    // Imtihon barcha urinishlari bilan arxivga ko'chadi
    const archived = await archiveEntity("exam", examId, user.userId);
    if (!archived) {
      return { success: false, error: "Imtihon topilmadi" };
    }
    const exam = archived.root as { title?: string };

    await AuditLog.create({
      actorId: user.userId,
      action: "DELETE_EXAM",
      details: { title: exam.title },
    });

    revalidatePath("/mentor/exams");
    return { success: true, message: "Imtihon arxivga o'tkazildi" };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Imtihonni o'chirishda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Toggle exam publish state
 */
export async function togglePublishExamAction(examId: string): Promise<ActionState> {
  try {
    await requireMentor();
    await connectDB();

    const exam = await Exam.findById(examId);
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    exam.isPublished = !exam.isPublished;
    await exam.save();

    if (exam.isPublished) {
      const students = await User.find({ role: "student", groupId: { $in: exam.groupIds } }).select("_id").lean();
      notifyMany(
        students.map((s) => s._id),
        "exam_new",
        { kind: "exam", title: exam.title, href: `/exams/${exam._id}`, startsAt: formatDateTimeUz(exam.startTime) }
      );
    }

    revalidatePath("/mentor/exams");
    revalidatePath("/exams");

    return {
      success: true,
      message: exam.isPublished ? "Imtihon e'lon qilindi" : "Imtihon qoralamaga olindi",
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return { success: false, error: message };
  }
}

/**
 * Toggle publish results state for students
 */
export async function togglePublishResultsAction(examId: string): Promise<ActionState> {
  try {
    await requireMentor();
    await connectDB();

    const exam = await Exam.findById(examId);
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    exam.isResultsPublished = !exam.isResultsPublished;
    await exam.save();
    // Natijalar ochilganda — o'tganlarga mukofot va har bir topshirganga «ITXiva» chatidan natijasi (bir marta)
    if (exam.isResultsPublished) {
      // Brauzerni yopib ketganlarning vaqti tugagan urinishlari avval yakunlanadi — ular ham mukofot va natija xabarini olsin
      await finalizeExpiredAttempts({ examId: exam._id });
      await settleExamRewardsSafe(exam._id);
      after(() => notifyExamResults(examId).catch((error) => console.error("Exam results notify error:", error)));
    }

    revalidatePath("/mentor/exams");
    revalidatePath(`/mentor/exams/${examId}`);
    revalidatePath("/exams");

    return {
      success: true,
      message: exam.isResultsPublished
        ? "Natijalar o'quvchilarga ko'rinadigan bo'ldi"
        : "Natijalar yashirildi",
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Xatolik yuz berdi";
    return { success: false, error: message };
  }
}

/**
 * Get student submissions for a specific exam for mentor
 */
export async function getExamSubmissionsForMentor(examId: string): Promise<
  ActionState<
    Array<{
      _id: string;
      studentName: string;
      studentLogin: string;
      groupName: string;
      groupId: string;
      /** Guruh sinfi (filtr uchun) */
      grade: number | null;
      attemptNumber: number;
      /** O'quvchining asosiy (oxirgi topshirilgan) urinishi */
      isMain: boolean;
      startedAt: string;
      submittedAt?: string;
      status: string;
      totalScore: number;
      maxScore: number;
      isPassed: boolean;
      violations: number;
      lockedForViolations: boolean;
    }>
  >
> {
  try {
    await requireMentor();
    await connectDB();

    await finalizeExpiredAttempts({ examId });

    const submissions = await ExamSubmission.find({ examId })
      .populate("studentId", "fullName login")
      .populate("groupId", "name grade")
      .sort({ submittedAt: -1 })
      .lean();

    interface PopulatedSubmissionItem {
      _id: unknown;
      studentId?: { _id?: unknown; fullName?: string; login?: string };
      groupId?: { _id?: unknown; name?: string; grade?: number };
      attemptNumber: number;
      startedAt: Date;
      submittedAt?: Date;
      status: ExamSubmissionStatus;
      totalScore: number;
      maxScore: number;
      isPassed: boolean;
      violations?: number;
      lockedForViolations?: boolean;
    }

    const rows = submissions as unknown as PopulatedSubmissionItem[];
    const mainIds = new Set(
      latestAttempts(
        rows.map((s) => ({ _id: String(s._id), examId, studentId: String(s.studentId?._id ?? s._id), attemptNumber: s.attemptNumber, status: s.status }))
      ).map((s) => s._id)
    );
    // Bir o'quvchining urinishlari yonma-yon, yangisi tepada
    rows.sort(
      (a, b) =>
        compareUz(a.studentId?.fullName || "", b.studentId?.fullName || "") ||
        String(a.studentId?._id ?? "").localeCompare(String(b.studentId?._id ?? "")) ||
        b.attemptNumber - a.attemptNumber
    );

    const data = rows.map((s) => ({
      _id: String(s._id),
      isMain: mainIds.has(String(s._id)),
      studentName: s.studentId?.fullName || "Noma'lum",
      studentLogin: s.studentId?.login || "-",
      groupName: s.groupId?.name || "Guruh",
      groupId: s.groupId?._id ? String(s.groupId._id) : "",
      grade: typeof s.groupId?.grade === "number" ? s.groupId.grade : null,
      attemptNumber: s.attemptNumber,
      startedAt: new Date(s.startedAt).toISOString(),
      submittedAt: s.submittedAt ? new Date(s.submittedAt).toISOString() : undefined,
      status: s.status,
      totalScore: s.totalScore,
      maxScore: s.maxScore,
      isPassed: s.isPassed,
      violations: s.violations ?? 0,
      lockedForViolations: Boolean(s.lockedForViolations),
    }));

    return { success: true, data };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Topshiriqlarni yuklashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Get detailed submission for grading by mentor (including presigned URLs for project files)
 */
export async function getExamSubmissionDetailsForMentor(
  submissionId: string
): Promise<
  ActionState<{
    submission: IExamSubmissionData;
    studentName: string;
    studentLogin: string;
    groupName: string;
    exam: IExamData;
    fileDownloadUrls: Record<string, string>;
  }>
> {
  try {
    await requireMentor();
    await connectDB();

    await finalizeExpiredAttempts({ _id: submissionId });

    const submission = await ExamSubmission.findById(submissionId)
      .populate("studentId", "fullName login")
      .populate("groupId", "name")
      .lean();

    if (!submission) {
      return { success: false, error: "Topshiriq topilmadi" };
    }

    const exam = await Exam.findById(submission.examId).lean();
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    // Generate presigned GET URLs for uploaded files
    const fileDownloadUrls: Record<string, string> = {};
    for (const ans of submission.answers || []) {
      if (ans.fileKey) {
        try {
          const url = await getDownloadPresignedUrl({ key: ans.fileKey });
          fileDownloadUrls[ans.questionId] = url;
        } catch {
          // If R2 credentials missing locally, handle gracefully
        }
      }
    }

    const examData: IExamData = {
      _id: exam._id.toString(),
      groupIds: exam.groupIds.map((g: unknown) => String(g)),
      quarter: exam.quarter,
      title: exam.title,
      description: exam.description,
      startTime: new Date(exam.startTime).toISOString(),
      endTime: new Date(exam.endTime).toISOString(),
      durationMinutes: exam.durationMinutes,
      maxAttempts: exam.maxAttempts,
      passingScore: exam.passingScore,
      isPublished: exam.isPublished,
      isResultsPublished: exam.isResultsPublished,
      questions: exam.questions.map((q) => ({
        _id: q._id?.toString(),
        type: q.type,
        prompt: q.prompt,
        options: q.options || [],
        correctAnswers: q.correctAnswers || [],
        points: q.points,
        allowedFileTypes: q.allowedFileTypes,
        maxFileSizeMb: q.maxFileSizeMb,
      })),
      createdAt: exam.createdAt?.toString(),
      updatedAt: exam.updatedAt?.toString(),
    };

    const student = submission.studentId as unknown as { _id?: unknown; fullName?: string; login?: string } | null;
    const group = submission.groupId as unknown as { _id?: unknown; name?: string } | null;

    const submissionData: IExamSubmissionData = {
      _id: submission._id.toString(),
      examId: submission.examId.toString(),
      studentId: student?._id ? String(student._id) : submission.studentId.toString(),
      groupId: group?._id ? String(group._id) : submission.groupId.toString(),
      attemptNumber: submission.attemptNumber,
      startedAt: new Date(submission.startedAt).toISOString(),
      submittedAt: submission.submittedAt
        ? new Date(submission.submittedAt).toISOString()
        : undefined,
      status: submission.status,
      answers: submission.answers || [],
      totalScore: submission.totalScore,
      maxScore: submission.maxScore,
      isPassed: submission.isPassed,
      mentorGeneralFeedback: submission.mentorGeneralFeedback,
    };

    return {
      success: true,
      data: {
        submission: submissionData,
        studentName: student?.fullName || "Noma'lum",
        studentLogin: student?.login || "-",
        groupName: group?.name || "Guruh",
        exam: examData,
        fileDownloadUrls,
      },
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Topshiriqni yuklashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Grade exam submission by mentor
 */
export async function gradeExamSubmissionAction(data: unknown): Promise<ActionState> {
  try {
    const user = await requireMentor();
    const parsed = examGradeSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0].message };
    }

    await connectDB();
    await finalizeExpiredAttempts({ _id: parsed.data.submissionId });

    const submission = await ExamSubmission.findById(parsed.data.submissionId);
    if (!submission) {
      return { success: false, error: "Topshiriq topilmadi" };
    }
    if (submission.status === "in_progress") {
      return { success: false, error: "O'quvchi imtihonni hali topshirmagan" };
    }

    const exam = await Exam.findById(submission.examId);
    if (!exam) {
      return { success: false, error: "Imtihon topilmadi" };
    }

    const gradeMap = new Map(
      parsed.data.grades.map((g) => [g.questionId, { points: g.pointsAwarded, feedback: g.mentorFeedback, correctAnswer: g.correctAnswer }])
    );
    const questionPoints = new Map(
      exam.questions.map((q) => [q._id ? q._id.toString() : "", q.points])
    );

    let totalScore = 0;
    for (const ans of submission.answers) {
      const maxPoints = questionPoints.get(ans.questionId);
      const g = gradeMap.get(ans.questionId);
      if (g && maxPoints !== undefined) {
        if (g.points > maxPoints) {
          return {
            success: false,
            error: `Ball savolning maksimal balidan (${maxPoints}) oshmasligi kerak`,
          };
        }
        ans.pointsAwarded = g.points;
        // Mentor ko'rib chiqdi — endi bu AI bahosi emas
        ans.aiGraded = false;
        if (g.feedback !== undefined) {
          ans.mentorFeedback = g.feedback;
        }
        if (g.correctAnswer !== undefined) {
          ans.correctAnswer = g.correctAnswer.trim() || undefined;
        }
      }
      // Imtihondan o'chirilgan savollar umumiy ballga qo'shilmaydi
      if (maxPoints !== undefined) {
        totalScore += ans.pointsAwarded;
      }
    }

    const maxScore = exam.questions.reduce((sum, q) => sum + q.points, 0);

    submission.totalScore = totalScore;
    submission.maxScore = maxScore;
    submission.mentorGeneralFeedback = parsed.data.mentorGeneralFeedback;
    submission.status = "graded";
    submission.isPassed = isPassingScore(totalScore, maxScore, exam.passingScore);

    await submission.save();
    await settleExamRewardsSafe(submission.examId);

    await AuditLog.create({
      actorId: user.userId,
      targetUserId: submission.studentId,
      action: "GRADE_EXAM",
      details: { submissionId: submission._id, totalScore, isPassed: submission.isPassed },
    });

    revalidatePath(`/mentor/exams/${submission.examId}`);
    revalidatePath("/exams");
    return { success: true, message: "Imtihon muvaffaqiyatli baholandi" };
  } catch (err: unknown) {
    unstable_rethrow(err);
    const message = err instanceof Error ? err.message : "Baholashda xatolik";
    return { success: false, error: message };
  }
}

/**
 * Imtihonning hali tekshirilmagan urinishlaridagi ochiq javoblarni AI bilan qayta tekshiradi
 * (masalan, topshirish paytida AI band bo'lgan bo'lsa)
 */
export async function runExamAiGradingAction(examId: string): Promise<ActionState<{ checked: number; graded: number }>> {
  try {
    await requireMentor();
    if (!isObjectId(examId)) return { success: false, error: "Imtihon topilmadi" };
    await connectDB();
    const data = await aiGradePending("exam", examId);
    revalidatePath(`/mentor/exams/${examId}`);
    return {
      success: true,
      data,
      message:
        data.checked === 0
          ? "Tekshirilmagan urinish yo'q"
          : `${data.checked} ta urinishdan ${data.graded} tasi to'liq baholandi${data.graded < data.checked ? " — qolganlarini o'zingiz ko'rib chiqing" : ""}`,
    };
  } catch (err: unknown) {
    unstable_rethrow(err);
    return { success: false, error: err instanceof Error ? err.message : "AI tekshiruvida xatolik" };
  }
}
