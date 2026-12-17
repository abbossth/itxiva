import mongoose from "mongoose";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { getAppSettings } from "@/lib/settings";
import { dateFromKey } from "@/lib/schedule";
import { awardCoins } from "./award";
import { dayKey } from "./periods";
import { evaluateAutoQuests, recordActivity } from "./quests";
import { evaluateBadges } from "./achievements";

// Testdan coin (gamifikatsiya), kunlik chegara bilan:
//  - dars testi: har to'g'ri javobga emas — test yakunlanganda natija ulushiga qarab coin va XP, test uchun bir marta;
//  - jonli o'yin: to'g'ri javob uchun coin (XP'siz).

export interface AnsweredQuestion {
  questionId: string;
  isCorrect?: boolean;
}

/** Bugun (Toshkent) testlardan olingan coin */
export async function quizCoinsToday(studentId: mongoose.Types.ObjectId): Promise<number> {
  const since = dateFromKey(dayKey());
  const [row] = await CoinLedger.aggregate<{ sum: number }>([
    { $match: { studentId, type: "quiz", createdAt: { $gte: since }, amount: { $gt: 0 } } },
    { $group: { _id: null, sum: { $sum: "$amount" } } },
  ]);
  return row?.sum ?? 0;
}

/** Dars testini yakunlash mukofoti: 100% uchun `max`, qolganida natija ulushi (yaxlitlangan) */
export function quizFinishReward(max: number, correct: number, total: number): number {
  if (max <= 0 || total <= 0 || correct <= 0) return 0;
  return Math.round((max * Math.min(correct, total)) / total);
}

export const quizFinishKey = (studentId: unknown, quizId: unknown) => `quiz-done:${studentId}:${quizId}`;

/**
 * Dars testi yakunlandi: javoblar kunlik topshiriqlarga sanaladi, natijaga qarab bir marta coin va XP beriladi.
 * Natija: berilgan coin. Gamifikatsiya o'chiq bo'lsa hech narsa qilmaydi.
 */
export async function rewardQuizFinish(
  studentIdRaw: string | mongoose.Types.ObjectId,
  quizId: string | mongoose.Types.ObjectId,
  answers: AnsweredQuestion[],
  total: number
): Promise<number> {
  const { gamification: s } = await getAppSettings();
  if (!s.enabled) return 0;
  const studentId = new mongoose.Types.ObjectId(String(studentIdRaw));
  for (const a of answers) await recordActivity(studentId, "quiz_answer", a.questionId, Boolean(a.isCorrect));

  const correct = answers.filter((a) => a.isCorrect).length;
  const coins = Math.min(quizFinishReward(s.quizFinishCoins, correct, total), Math.max(0, s.quizDailyCap - (await quizCoinsToday(studentId))));
  let given = 0;
  if (coins > 0) {
    const res = await awardCoins({
      studentId,
      coin: coins,
      type: "quiz",
      description: `Test yakunlandi: ${correct}/${total} to'g'ri`,
      idempotencyKey: quizFinishKey(studentId, quizId),
    });
    if (res.ok && res.applied) given = coins;
  }
  await evaluateAutoQuests(studentId, s);
  await evaluateBadges(studentId);
  return given;
}

/**
 * Jonli o'yin: javob berilgan savollarni faollik sifatida yozadi va to'g'ri javoblar uchun coin beradi.
 * Natija: berilgan coin. Gamifikatsiya o'chiq bo'lsa hech narsa qilmaydi.
 */
export async function rewardQuizAnswers(
  studentIdRaw: string | mongoose.Types.ObjectId,
  answers: AnsweredQuestion[],
  /** Jonli o'yinda: false — faqat coin (XP berilmaydi) */
  opts: { xp?: boolean } = {}
): Promise<number> {
  const { gamification: s } = await getAppSettings();
  if (!s.enabled) return 0;
  const studentId = new mongoose.Types.ObjectId(String(studentIdRaw));

  for (const a of answers) await recordActivity(studentId, "quiz_answer", a.questionId, Boolean(a.isCorrect));

  let given = 0;
  const per = s.quizCoinPerQuestion;
  if (per > 0) {
    let remaining = s.quizDailyCap - (await quizCoinsToday(studentId));
    for (const a of answers) {
      if (!a.isCorrect) continue;
      if (remaining < per) break;
      const res = await awardCoins({
        studentId,
        coin: per,
        ...(opts.xp === false ? { xp: 0 } : {}),
        type: "quiz",
        description: "Test savoliga to'g'ri javob",
        // Savol uchun mukofot bir marta: qayta to'g'ri javob coin bermaydi
        idempotencyKey: `quiz:${studentId}:${a.questionId}`,
      });
      if (res.ok && res.applied) {
        given += per;
        remaining -= per;
      }
    }
  }

  await evaluateAutoQuests(studentId, s);
  await evaluateBadges(studentId);
  return given;
}
