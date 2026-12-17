import mongoose from "mongoose";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Quiz } from "@/lib/db/models/quiz.model";
import type { ILiveQuestion, LiveGameSource, LiveQuestionType } from "@/lib/db/models/live-game.model";
import { addDaysToKey, dateFromKey, toDateKey } from "@/lib/schedule";
import { questionTimeLimit } from "@/lib/quiz-game";
import { getAppSettings } from "@/lib/settings";

// Jonli o'yin savollari: guruhning bugungi dars testidan yoki barcha dars testlaridan (faol chorakgacha) tasodifiy.
// Ochiq savollar olinmaydi — jonli o'yinda ularni darhol baholab bo'lmaydi. Bu fayl "use server" emas.

const LIVE_TYPES: LiveQuestionType[] = ["single_choice", "multiple_choice", "short_answer"];

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Guruhning manbadagi testlari (bugungi — Toshkent sanasi bo'yicha) */
async function sourceQuizzes(groupId: mongoose.Types.ObjectId | string, source: LiveGameSource, now: Date) {
  const todayKey = toDateKey(now);
  // Faqat faol chorakgacha bo'lgan darslar testlari (keyingi chorak oldindan ochilgan bo'lsa ham olinmaydi)
  const { quarter } = await getAppSettings();
  const lessons = await Lesson.find({
    groupId,
    isPublished: true,
    quarter: { $lte: quarter },
    ...(source === "today" ? { date: { $gte: dateFromKey(todayKey), $lt: dateFromKey(addDaysToKey(todayKey, 1)) } } : {}),
  })
    .select("_id")
    .lean();
  if (lessons.length === 0) return [];
  return Quiz.find({ lessonId: { $in: lessons.map((l) => l._id) }, isPublished: true }).select("questions").lean();
}

/** Manbada jonli o'yinga yaroqli savollar soni (yaratish oynasida ko'rsatiladi) */
export async function countLiveQuestions(groupId: mongoose.Types.ObjectId | string, source: LiveGameSource, now = new Date()): Promise<number> {
  const quizzes = await sourceQuizzes(groupId, source, now);
  return quizzes.reduce((n, q) => n + q.questions.filter((x) => LIVE_TYPES.includes(x.type as LiveQuestionType)).length, 0);
}

export async function pickQuestions(
  groupId: mongoose.Types.ObjectId | string,
  source: LiveGameSource,
  count: number,
  now = new Date()
): Promise<ILiveQuestion[]> {
  const quizzes = await sourceQuizzes(groupId, source, now);
  const pool: ILiveQuestion[] = [];
  const seen = new Set<string>();
  for (const quiz of quizzes) {
    for (const q of quiz.questions) {
      if (!LIVE_TYPES.includes(q.type as LiveQuestionType)) continue;
      // Bog'langan darslardagi bir xil savol ikki marta tushmasin
      const key = `${q.type}|${q.prompt.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      pool.push({
        prompt: q.prompt,
        type: q.type as LiveQuestionType,
        options: q.type === "short_answer" ? [] : shuffle(q.options ?? []),
        correctAnswers: q.correctAnswers ?? [],
        timeLimit: questionTimeLimit(q),
        sourceQuizId: quiz._id,
        sourceQuestionId: q._id ? String(q._id) : null,
      });
    }
  }
  return shuffle(pool).slice(0, Math.max(1, count));
}

/**
 * Barcha sinflar o'yini: har bir boshqa faol sinf uchun o'z savollari (shu sinfning eng ko'p savolli guruhi
 * darslaridan). Asosiy to'plam bilan tekislanadi: uzunligi va har savol vaqti bir xil — o'yin bitta ritmda boradi.
 * Savoli yo'q sinf o'quvchilari asosiy to'plamni oladi.
 */
export async function pickGradeQuestionSets(
  base: ILiveQuestion[],
  baseGrade: number | null,
  count: number,
  now = new Date(),
  source: LiveGameSource = "all"
): Promise<{ grade: number; questions: ILiveQuestion[] }[]> {
  const { Group } = await import("@/lib/db/models/group.model");
  const groups = await Group.find({ isActive: { $ne: false }, grade: { $ne: null } }).select("_id grade").lean();
  const byGrade = new Map<number, mongoose.Types.ObjectId[]>();
  for (const g of groups) {
    if (typeof g.grade !== "number" || g.grade === baseGrade) continue;
    byGrade.set(g.grade, [...(byGrade.get(g.grade) ?? []), g._id]);
  }
  const sets = await Promise.all(
    [...byGrade].map(async ([grade, ids]) => {
      // Bugungi dars savoli bo'lmasa — shu sinfning barcha darslaridan
      let src = source;
      let counts = await Promise.all(ids.map((id) => countLiveQuestions(id, src, now)));
      if (Math.max(0, ...counts) === 0 && src === "today") {
        src = "all";
        counts = await Promise.all(ids.map((id) => countLiveQuestions(id, src, now)));
      }
      const best = counts.indexOf(Math.max(...counts));
      if (best < 0 || counts[best] === 0) return null;
      const qs = await pickQuestions(ids[best], src, count, now);
      if (qs.length === 0) return null;
      return { grade, questions: base.map((b, i) => ({ ...qs[i % qs.length], timeLimit: b.timeLimit })) };
    })
  );
  return sets.filter((x): x is { grade: number; questions: ILiveQuestion[] } => x !== null).sort((a, b) => a.grade - b.grade);
}

/** O'yinchining savoli: barcha sinflar o'yinida — o'z sinfiniki, aks holda umumiy */
export function questionForGrade(
  game: { questions: ILiveQuestion[]; gradeQuestions?: { grade: number; questions: ILiveQuestion[] }[] | null },
  grade: number | null | undefined,
  index: number
): ILiveQuestion | undefined {
  const set = typeof grade === "number" ? game.gradeQuestions?.find((s) => s.grade === grade) : undefined;
  return set?.questions[index] ?? game.questions[index];
}
