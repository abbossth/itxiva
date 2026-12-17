"use server";

import { revalidatePath } from "next/cache";
import { requireMentor } from "@/lib/auth/guards";
import { applyExamPrep, type ExamPrepResult } from "@/lib/exam-prep";
import { createQ1Exams, type Q1ExamsResult } from "@/lib/exams/q1-create";
import { createSeriesExams, type SeriesExamsResult } from "@/lib/exams/series/create";

type Result<T> = { success: true; data: T } | { success: false; error: string };

/** Nima o'zgarishini oldindan sanash (hech narsa yozilmaydi) */
export async function examPrepPreviewAction(): Promise<Result<ExamPrepResult>> {
  const mentor = await requireMentor();
  try {
    return { success: true, data: await applyExamPrep(mentor.userId, { dryRun: true }) };
  } catch (err) {
    console.error("Exam prep preview error:", err);
    return { success: false, error: "Ma'lumotni olib bo'lmadi" };
  }
}

/** Barcha vazifalarni ochish, muddatni 28-dekabrga qo'yish, testlarni ochish va o'quvchilarga e'lon */
export async function examPrepApplyAction(): Promise<Result<ExamPrepResult>> {
  const mentor = await requireMentor();
  try {
    const data = await applyExamPrep(mentor.userId);
    revalidatePath("/mentor/lessons");
    revalidatePath("/lessons");
    revalidatePath("/homework");
    revalidatePath("/mentor/announcements");
    return { success: true, data };
  } catch (err) {
    console.error("Exam prep apply error:", err);
    return { success: false, error: "Bajarib bo'lmadi, qayta urinib ko'ring" };
  }
}

/** 1-chorak imtihonlari (har sinf uchun): nima yaratilishi (hech narsa yozilmaydi) */
export async function q1ExamsPreviewAction(): Promise<Result<Q1ExamsResult>> {
  const mentor = await requireMentor();
  try {
    return { success: true, data: await createQ1Exams(mentor.userId, { dryRun: true }) };
  } catch (err) {
    console.error("Q1 exams preview error:", err);
    return { success: false, error: "Ma'lumotni olib bo'lmadi" };
  }
}

/** 1-chorak imtihonlarini qoralama sifatida yaratish */
export async function q1ExamsCreateAction(): Promise<Result<Q1ExamsResult>> {
  const mentor = await requireMentor();
  try {
    const data = await createQ1Exams(mentor.userId, { dryRun: false });
    revalidatePath("/mentor/exams");
    return { success: true, data };
  } catch (err) {
    console.error("Q1 exams create error:", err);
    return { success: false, error: "Yaratib bo'lmadi, qayta urinib ko'ring" };
  }
}

/** Har sinf uchun 4 ta imtihon: nima yaratilishi (hech narsa yozilmaydi) */
export async function seriesExamsPreviewAction(): Promise<Result<SeriesExamsResult>> {
  const mentor = await requireMentor();
  try {
    return { success: true, data: await createSeriesExams(mentor.userId, { dryRun: true }) };
  } catch (err) {
    console.error("Series exams preview error:", err);
    return { success: false, error: "Ma'lumotni olib bo'lmadi" };
  }
}

/** Har sinf uchun 4 ta imtihonni yaratish: tanlangan vaqt bilan, qoralama yoki darhol e'lon */
export async function seriesExamsCreateAction(input: { startTime: string; endTime: string; publish: boolean }): Promise<Result<SeriesExamsResult>> {
  const mentor = await requireMentor();
  const start = new Date(input?.startTime);
  const end = new Date(input?.endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return { success: false, error: "Sana noto'g'ri" };
  if (end.getTime() <= start.getTime()) return { success: false, error: "Tugash vaqti boshlanishdan keyin bo'lishi kerak" };
  try {
    const data = await createSeriesExams(mentor.userId, { dryRun: false, startTime: start, endTime: end, publish: input.publish === true });
    revalidatePath("/mentor/exams");
    revalidatePath("/exams");
    return { success: true, data };
  } catch (err) {
    console.error("Series exams create error:", err);
    return { success: false, error: "Yaratib bo'lmadi, qayta urinib ko'ring" };
  }
}
