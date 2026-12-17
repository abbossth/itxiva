"use server";

import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { z } from "zod";
import { requireMentor } from "@/lib/auth/guards";
import { applyPlan, prepareQuarter, type ApplyPlanResult, type PrepareQuarterResult } from "@/lib/curriculum/service";
import { PLAN_QUARTERS } from "@/lib/curriculum";
import { getAppSettings } from "@/lib/settings";

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), "Noto'g'ri ID");

const applySchema = z.object({
  groupId: objectId,
  quarter: z.number().int().min(1).max(4).optional(),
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
    revalidatePath("/mentor/lessons/plan");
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

type Result<T> = { success: true; data: T } | { success: false; error: string };

/** Faol chorakdan keyingi, rejasi tayyor chorak (yo'q bo'lsa — null) */
async function nextPlannedQuarter(): Promise<number | null> {
  const next = (await getAppSettings()).quarter + 1;
  return (PLAN_QUARTERS as readonly number[]).includes(next) ? next : null;
}

/** Keyingi chorakni barcha guruhlarga tayyorlash: nima qo'shilishini oldindan ko'rsatish (hech narsa yozilmaydi) */
export async function prepareQuarterPreviewAction(): Promise<Result<PrepareQuarterResult | null>> {
  const mentor = await requireMentor();
  try {
    const quarter = await nextPlannedQuarter();
    return { success: true, data: quarter ? await prepareQuarter(mentor.userId, quarter, { dryRun: true }) : null };
  } catch (e) {
    console.error("Prepare quarter preview error:", e);
    return { success: false, error: "Ma'lumotni olib bo'lmadi" };
  }
}

/** Keyingi chorak darslarini barcha guruhlarga qoralama sifatida qo'shish (konspekt, vazifa, test — yopiq) */
export async function prepareQuarterApplyAction(): Promise<Result<PrepareQuarterResult>> {
  const mentor = await requireMentor();
  try {
    const quarter = await nextPlannedQuarter();
    if (!quarter) return { success: false, error: "Keyingi chorak rejasi hali tayyor emas" };
    const data = await prepareQuarter(mentor.userId, quarter);
    revalidatePath("/mentor/lessons");
    revalidatePath("/mentor/lessons/plan");
    return { success: true, data };
  } catch (e) {
    console.error("Prepare quarter apply error:", e);
    return { success: false, error: "Bajarib bo'lmadi, qayta urinib ko'ring" };
  }
}
