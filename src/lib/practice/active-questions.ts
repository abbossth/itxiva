import mongoose from "mongoose";
import { PracticeQuestion } from "@/lib/db/models/practice.model";
import type { PracticeCourseId } from "./types";

// Faol savollar: tayyorlik, mavzu natijalari, «Xatolar ustida ishlash» va mentor statistikasi faqat shularga qaraydi.
// Bankdan olib tashlangan (nofaol qilingan) yoki mentor o'chirgan savoldagi eski xato javob endi qayta so'ralmaydi —
// u hisobda qolsa, o'quvchi hammasini to'g'ri ishlasa ham tayyorlik 100% ga yetmay qolardi.

const cache = new Map<PracticeCourseId, { at: number; ids: mongoose.Types.ObjectId[] }>();
const TTL = process.env.VITEST ? 0 : 60_000;

export async function activeQuestionIds(course: PracticeCourseId): Promise<mongoose.Types.ObjectId[]> {
  const c = cache.get(course);
  if (c && Date.now() - c.at < TTL) return c.ids;
  const ids = (await PracticeQuestion.find({ course, active: true }).select("_id").lean<{ _id: mongoose.Types.ObjectId }[]>()).map((d) => d._id);
  cache.set(course, { at: Date.now(), ids });
  return ids;
}

export function forgetActiveQuestions() {
  cache.clear();
}
