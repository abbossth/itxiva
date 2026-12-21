"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { applyReadyBonus, type ReadyBonusResult } from "@/lib/practice/ready-bonus";
import { readyPenaltyView, type ReadyPenaltyView } from "@/lib/practice/ready-penalty";
import { requireMentor } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { cachedAi, aiCacheKey } from "@/lib/ai/cache";
import { isAiConfigured } from "@/lib/ai/claude";
import { aiGroupAdvice, ruleGroupAdvice, type GroupAdviceInput } from "@/lib/practice/advice";
import { PracticeError } from "@/lib/practice/service";
import {
  attemptForMentor,
  bankOverview,
  createQuestion,
  deleteQuestion,
  groupStats,
  listQuestions,
  practiceGroups,
  setQuestionActive,
  studentDetail,
  updateQuestion,
  type QuestionFilter,
  type QuestionInput,
} from "@/lib/practice/mentor-service";
import { getPracticeSettings, savePracticeSettings } from "@/lib/practice/settings";
import { isPracticeCourseId } from "@/lib/practice/courses";
import { toDateKey } from "@/lib/schedule";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import type { AdviceView, MentorGroupStats, MentorQuestionRow, MentorStudentDetail, PracticeSettings, RunnerView } from "@/lib/practice/views";
import type { PracticeCourseId } from "@/lib/practice/types";
import type { ActionResult } from "./auth.actions";

// "Testlar" bo'limi — mentor amallari: statistika, savollar banki, AI tahlil va sozlamalar.

function fail<T>(error: unknown): ActionResult<T> {
  if (error instanceof PracticeError) return { success: false, message: error.message };
  if (error instanceof z.ZodError) return { success: false, message: error.issues[0]?.message ?? "Ma'lumot noto'g'ri" };
  console.error("Practice mentor action error:", error);
  return { success: false, message: "Kutilmagan xatolik. Qayta urinib ko'ring" };
}

export async function loadPracticeGroups() {
  await requireMentor();
  return practiceGroups();
}

export async function loadPracticeGroupStats(groupId: string): Promise<ActionResult<MentorGroupStats>> {
  try {
    await requireMentor();
    return { success: true, data: await groupStats(String(groupId)) };
  } catch (error) {
    return fail(error);
  }
}

export async function loadPracticeStudent(studentId: string): Promise<ActionResult<MentorStudentDetail>> {
  try {
    await requireMentor();
    return { success: true, data: await studentDetail(String(studentId)) };
  } catch (error) {
    return fail(error);
  }
}

export async function loadPracticeAttemptForMentor(attemptId: string): Promise<ActionResult<RunnerView>> {
  try {
    await requireMentor();
    return { success: true, data: await attemptForMentor(String(attemptId)) };
  } catch (error) {
    return fail(error);
  }
}

/** Guruh bo'yicha AI tahlil: faqat mavzu statistikasi yuboriladi (ismlarsiz); kun davomida keshlanadi */
export async function practiceGroupAdviceAction(groupId: string, fresh = false): Promise<ActionResult<AdviceView>> {
  try {
    const mentor = await requireMentor();
    const stats = await groupStats(String(groupId));
    const input: GroupAdviceInput = {
      course: stats.course.id,
      students: stats.summary.students,
      activeWeek: stats.summary.activeWeek,
      avgReadiness: stats.summary.avgReadiness,
      topics: stats.topicStats.map((t) => ({ topic: t.id, accuracy: t.accuracy, students: t.students, answers: t.answers })),
      hardQuestions: stats.hardQuestions.slice(0, 8).map((q) => ({ topic: q.topic, prompt: q.prompt.replace(/```/g, "").replace(/\s+/g, " ").slice(0, 200), pct: q.pct })),
    };
    const fallback = ruleGroupAdvice(input);
    if (input.topics.every((t) => t.answers === 0)) {
      return { success: true, data: { ...fallback, summary: "Guruh hali mashq qilmagan — tahlil uchun ma'lumot yo'q." } };
    }
    if (!isAiConfigured()) return { success: true, data: fallback };
    const r = checkRateLimit(`practice_group_ai_${mentor.userId}`, 15, 10 * 60_000);
    if (!r.allowed) return { success: false, message: `Juda ko'p so'rov. ${r.resetInSeconds} soniyadan keyin urinib ko'ring`, data: fallback };
    try {
      const key = aiCacheKey("practice-group", [String(groupId), toDateKey(), input]);
      return { success: true, data: await cachedAi(key, () => aiGroupAdvice(input), { fresh }) };
    } catch (error) {
      console.error("Practice group AI failed:", error instanceof Error ? error.message : error);
      return { success: false, message: "AI hozir javob bera olmadi — qoidaviy tahlil ko'rsatildi", data: fallback };
    }
  } catch (error) {
    return fail(error);
  }
}

// ---------- Savollar banki ----------

export async function listPracticeQuestions(
  filter: QuestionFilter
): Promise<ActionResult<{ rows: MentorQuestionRow[]; total: number; page: number; pages: number }>> {
  try {
    await requireMentor();
    if (!isPracticeCourseId(filter?.course)) return { success: false, message: "Kurs topilmadi" };
    return { success: true, data: await listQuestions(filter) };
  } catch (error) {
    return fail(error);
  }
}

export async function loadBankOverview(course: PracticeCourseId) {
  await requireMentor();
  if (!isPracticeCourseId(course)) throw new Error("Kurs topilmadi");
  return bankOverview(course);
}

async function audit(userId: string, action: string, details: Record<string, unknown>) {
  try {
    await AuditLog.create({ actorId: userId, action, details });
  } catch {
    // Audit yozuvi asosiy amalni to'xtatmaydi
  }
}

export async function savePracticeQuestionAction(id: string | null, input: QuestionInput): Promise<ActionResult<{ id: string }>> {
  try {
    const mentor = await requireMentor();
    if (id) {
      await updateQuestion(String(id), input);
      await audit(mentor.userId, "PRACTICE_QUESTION_UPDATE", { id });
      return { success: true, data: { id: String(id) } };
    }
    const newId = await createQuestion(input);
    await audit(mentor.userId, "PRACTICE_QUESTION_CREATE", { id: newId });
    return { success: true, data: { id: newId } };
  } catch (error) {
    return fail(error);
  }
}

export async function setPracticeQuestionActiveAction(id: string, active: boolean): Promise<ActionResult> {
  try {
    const mentor = await requireMentor();
    await setQuestionActive(String(id), Boolean(active));
    await audit(mentor.userId, active ? "PRACTICE_QUESTION_ENABLE" : "PRACTICE_QUESTION_DISABLE", { id });
    return { success: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deletePracticeQuestionAction(id: string): Promise<ActionResult<{ result: "deleted" | "deactivated" }>> {
  try {
    const mentor = await requireMentor();
    const result = await deleteQuestion(String(id));
    await audit(mentor.userId, "PRACTICE_QUESTION_DELETE", { id, result });
    return { success: true, data: { result } };
  } catch (error) {
    return fail(error);
  }
}

// ---------- Sozlamalar ----------

export async function loadPracticeSettings(): Promise<PracticeSettings> {
  await requireMentor();
  return getPracticeSettings();
}

export async function savePracticeSettingsAction(input: Partial<PracticeSettings>): Promise<ActionResult<PracticeSettings>> {
  try {
    const mentor = await requireMentor();
    const value = await savePracticeSettings(input ?? {});
    await audit(mentor.userId, "PRACTICE_SETTINGS", { ...value });
    return { success: true, data: value };
  } catch (error) {
    return fail(error);
  }
}

// ---------- 1-chorak imtihoniga tayyorlik bonusi (30/50/70/100%) ----------

export async function readyBonusPreviewAction(): Promise<ActionResult<ReadyBonusResult>> {
  const mentor = await requireMentor();
  try {
    return { success: true, data: await applyReadyBonus(mentor.userId, { dryRun: true }) };
  } catch (error) {
    return fail(error);
  }
}

export async function readyBonusApplyAction(): Promise<ActionResult<ReadyBonusResult>> {
  const mentor = await requireMentor();
  try {
    const data = await applyReadyBonus(mentor.userId, { dryRun: false });
    revalidatePath("/mentor/practice");
    return { success: true, data };
  } catch (error) {
    return fail(error);
  }
}

// ---------- 22-dekabr 23:59: tayyorligi 70% dan past bo'lganlarga −300 coin (avtomatik; bu yerda — oldindan ko'rish) ----------

export async function readyPenaltyPreviewAction(): Promise<ActionResult<ReadyPenaltyView>> {
  await requireMentor();
  try {
    return { success: true, data: await readyPenaltyView() };
  } catch (error) {
    return fail(error);
  }
}
