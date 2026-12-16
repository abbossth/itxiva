"use server";

import { revalidatePath } from "next/cache";
import { requireMentor } from "@/lib/auth/guards";
import { applyLessonReorder, type ReorderResult } from "@/lib/lesson-reorder";

type Result<T> = { success: true; data: T } | { success: false; error: string };

/** Nima o'zgarishini oldindan ko'rsatish (hech narsa yozilmaydi) */
export async function lessonReorderPreviewAction(): Promise<Result<ReorderResult>> {
  const mentor = await requireMentor();
  try {
    return { success: true, data: await applyLessonReorder(mentor.userId, { dryRun: true }) };
  } catch (err) {
    console.error("Lesson reorder preview error:", err);
    return { success: false, error: "Ma'lumotni olib bo'lmadi" };
  }
}

/** Darslarni qo'llanma tartibida raqamlash, qolganlarini yashirish, sanalar va vazifa muddatlari */
export async function lessonReorderApplyAction(): Promise<Result<ReorderResult>> {
  const mentor = await requireMentor();
  try {
    const data = await applyLessonReorder(mentor.userId);
    revalidatePath("/mentor/lessons");
    revalidatePath("/lessons");
    revalidatePath("/homework");
    return { success: true, data };
  } catch (err) {
    console.error("Lesson reorder apply error:", err);
    return { success: false, error: "Bajarib bo'lmadi, qayta urinib ko'ring" };
  }
}
