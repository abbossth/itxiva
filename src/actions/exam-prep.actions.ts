"use server";

import { revalidatePath } from "next/cache";
import { requireMentor } from "@/lib/auth/guards";
import { applyExamPrep, type ExamPrepResult } from "@/lib/exam-prep";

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
