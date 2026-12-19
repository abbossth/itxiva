"use server";

import { practiceBoard, type PracticeBoard } from "@/lib/practice/leaderboard";
import { requireStudent } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { cachedAi, aiCacheKey } from "@/lib/ai/cache";
import { isAiConfigured } from "@/lib/ai/claude";
import { aiAdvice, ruleAdvice } from "@/lib/practice/advice";
import {
  PracticeError,
  adviceInputFor,
  answerQuestion,
  courseOfGroup,
  finishAttempt,
  getAttemptView,
  getHub,
  ready,
  saveAdvice,
  startAttempt,
  topicStats,
  type StartInput,
} from "@/lib/practice/service";
import { getPracticeSettings } from "@/lib/practice/settings";
import { readiness, topicScore } from "@/lib/practice/engine";
import { toDateKey } from "@/lib/schedule";
import type { AdviceView, AnswerResult, PracticeHub, RunnerView } from "@/lib/practice/views";
import type { ActionResult } from "./auth.actions";

// "Testlar" bo'limi — o'quvchi amallari. Mantiq: src/lib/practice/service.ts

function fail<T>(error: unknown): ActionResult<T> {
  if (error instanceof PracticeError) return { success: false, message: error.message };
  console.error("Practice action error:", error);
  return { success: false, message: "Kutilmagan xatolik. Qayta urinib ko'ring" };
}

function limited(key: string, max: number, windowMs: number): string | null {
  const r = checkRateLimit(key, max, windowMs);
  return r.allowed ? null : `Juda tez! ${r.resetInSeconds} soniyadan keyin urinib ko'ring`;
}

async function studentScope() {
  const user = await requireStudent();
  const course = await courseOfGroup(user.groupId);
  return { user, course };
}

export type HubResult = { state: "ok"; hub: PracticeHub } | { state: "no-course" } | { state: "closed" };

/** Bo'limning bosh sahifasi uchun ma'lumot (server komponentdan chaqiriladi) */
export async function loadPracticeHub(): Promise<HubResult> {
  const { user, course } = await studentScope();
  if (!course) return { state: "no-course" };
  await ready();
  const settings = await getPracticeSettings();
  if (!settings.enabled) return { state: "closed" };
  return { state: "ok", hub: await getHub(user.userId, course) };
}

export type PracticeBoardResult = { board: PracticeBoard; meId: string; myGroupId: string | null; grade: number | null } | null;

/** «Testlar» reytingi: guruhim va butun sinf bo'yicha (bo'lim yopiq yoki kurs yo'q bo'lsa — null) */
export async function loadPracticeBoard(): Promise<PracticeBoardResult> {
  const { user, course } = await studentScope();
  if (!course) return null;
  await ready();
  if (!(await getPracticeSettings()).enabled) return null;
  const board = await practiceBoard(course);
  const mine = board.rows.find((r) => r.id === user.userId);
  return { board, meId: user.userId, myGroupId: mine?.groupId ?? (user.groupId ? String(user.groupId) : null), grade: course.grades.length === 1 ? course.grades[0] : null };
}

export type PracticeHomeSummary = { examTitle: string; readiness: number; seen: number; due: number };

/** Bosh sahifa kartochkasi uchun yengil xulosa (bitta so'rov); bo'lim yopiq yoki kurs yo'q bo'lsa — null */
export async function loadPracticeHomeSummary(): Promise<PracticeHomeSummary | null> {
  const { user, course } = await studentScope();
  if (!course) return null;
  await ready();
  if (!(await getPracticeSettings()).enabled) return null;
  const stats = await topicStats(user.userId, course.id);
  const list = [...stats.entries()].map(([topic, s]) => ({ topic, answered: s.answered, correct: s.correct }));
  return {
    examTitle: course.examTitle,
    readiness: readiness(course.topics.map((t) => t.id), list),
    seen: list.reduce((n, s) => n + s.answered, 0),
    due: [...stats.values()].reduce((n, s) => n + s.due, 0),
  };
}

export async function loadPracticeAttempt(attemptId: string): Promise<RunnerView | null> {
  const user = await requireStudent();
  try {
    return await getAttemptView(user.userId, attemptId);
  } catch (error) {
    if (error instanceof PracticeError) return null;
    throw error;
  }
}

export async function startPracticeAction(input: StartInput): Promise<ActionResult<{ id: string }>> {
  try {
    const { user, course } = await studentScope();
    if (!course) return { success: false, message: "Guruhingiz sinfi uchun testlar hali tayyorlanmagan" };
    const blocked = limited(`practice_start_${user.userId}`, 30, 10 * 60_000);
    if (blocked) return { success: false, message: blocked };
    return { success: true, data: await startAttempt(user.userId, user.groupId, course, input) };
  } catch (error) {
    return fail(error);
  }
}

export async function answerPracticeAction(attemptId: string, index: number, answer: number | string): Promise<ActionResult<AnswerResult>> {
  try {
    const user = await requireStudent();
    const blocked = limited(`practice_answer_${user.userId}`, 240, 10 * 60_000);
    if (blocked) return { success: false, message: blocked };
    return { success: true, data: await answerQuestion(user.userId, String(attemptId), Number(index), answer) };
  } catch (error) {
    return fail(error);
  }
}

export async function finishPracticeAction(attemptId: string): Promise<ActionResult<RunnerView>> {
  try {
    const user = await requireStudent();
    return { success: true, data: await finishAttempt(user.userId, String(attemptId)) };
  } catch (error) {
    return fail(error);
  }
}

/** Natija bo'yicha AI maslahati (urinishda saqlanadi — qayta so'ralmaydi) */
export async function practiceAdviceAction(attemptId: string): Promise<ActionResult<AdviceView>> {
  try {
    const user = await requireStudent();
    const { attempt, input } = await adviceInputFor(user.userId, String(attemptId));
    const stored = attempt.advice as AdviceView | null;
    if (stored?.source === "ai") return { success: true, data: stored };
    const fallback = ruleAdvice(input.course, input.kind, input.byTopic, input.score);
    if (!isAiConfigured()) return { success: true, data: fallback };
    const blocked = limited(`practice_ai_${user.userId}`, 12, 30 * 60_000);
    if (blocked) return { success: false, message: blocked };
    try {
      const advice = await aiAdvice(input);
      await saveAdvice(attempt._id, advice);
      return { success: true, data: advice };
    } catch (error) {
      console.error("Practice AI advice failed:", error instanceof Error ? error.message : error);
      return { success: false, message: "AI hozir javob bera olmadi — pastdagi tavsiyalardan foydalaning", data: fallback };
    }
  } catch (error) {
    return fail(error);
  }
}

/** Umumiy AI tahlili: barcha mavzular bo'yicha nimani o'qish kerak (kuniga bir marta yangilanadi) */
export async function practiceCoachAction(): Promise<ActionResult<AdviceView>> {
  try {
    const { user, course } = await studentScope();
    if (!course) return { success: false, message: "Testlar topilmadi" };
    await ready();
    const stats = await topicStats(user.userId, course.id);
    const overall = course.topics.map((t) => {
      const s = stats.get(t.id);
      return { topic: t.id, score: topicScore(s ? { topic: t.id, answered: s.answered, correct: s.correct } : undefined), answered: s?.answered ?? 0 };
    });
    const touched = overall.filter((t) => t.answered > 0);
    const byTopic = touched.map((t) => ({ topic: t.topic, correct: stats.get(t.topic)!.correct, total: stats.get(t.topic)!.answered }));
    const fallback = ruleAdvice(course.id, "mix", byTopic, 0);
    if (touched.length < 2) {
      return {
        success: true,
        data: { source: "rules", summary: "Tahlil uchun kamida 2 ta mavzuda mashq qiling — keyin AI sizga shaxsiy reja tuzib beradi.", focus: [] },
      };
    }
    if (!isAiConfigured()) return { success: true, data: fallback };
    const blocked = limited(`practice_ai_${user.userId}`, 12, 30 * 60_000);
    if (blocked) return { success: false, message: blocked };
    const key = aiCacheKey("practice-coach", [user.userId, toDateKey(), overall]);
    try {
      const advice = await cachedAi(key, () => aiAdvice({ course: course.id, kind: "mix", score: 0, byTopic, overall: touched, mistakes: [] }));
      return { success: true, data: advice };
    } catch (error) {
      console.error("Practice coach failed:", error instanceof Error ? error.message : error);
      return { success: false, message: "AI hozir javob bera olmadi — pastdagi tavsiyalardan foydalaning", data: fallback };
    }
  } catch (error) {
    return fail(error);
  }
}
