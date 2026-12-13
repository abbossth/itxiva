"use server";

import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { z } from "zod";
import { requireMentor } from "@/lib/auth/guards";
import { applyPlan, type ApplyPlanResult } from "@/lib/curriculum/service";

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), "Noto'g'ri ID");

const applySchema = z.object({
  groupId: objectId,
  add: z.array(z.string().max(40)).max(200),
  fill: z.array(z.object({ key: z.string().max(40), lessonId: objectId })).max(200),
  publish: z.boolean(),
  openQuiz: z.boolean(),
  openHomework: z.boolean(),
});

/** Qo'llanma rejasi bo'yicha guruhga yetishmagan darslarni qo'shadi va mavjudlarining bo'sh qismlarini to'ldiradi */
export async function applyLessonPlanAction(
  input: unknown
): Promise<{ success: boolean; message: string; data?: ApplyPlanResult }> {
  const mentor = await requireMentor();
  const parsed = applySchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "Ma'lumotlar noto'g'ri" };
  if (parsed.data.add.length === 0 && parsed.data.fill.length === 0) {
    return { success: false, message: "Hech narsa tanlanmagan" };
  }
  try {
    const data = await applyPlan(mentor.userId, parsed.data);
    revalidatePath("/mentor/lessons");
    revalidatePath("/lessons");
    const parts = [
      data.added ? `${data.added} ta dars qo'shildi` : "",
      data.filled ? `${data.filled} ta dars to'ldirildi` : "",
      data.quizzes ? `${data.quizzes} ta test yaratildi` : "",
    ].filter(Boolean);
    return { success: true, message: parts.length ? parts.join(", ") : "O'zgarish kerak bo'lmadi", data };
  } catch (e) {
    return { success: false, message: e instanceof Error ? e.message : "Xatolik yuz berdi" };
  }
}
