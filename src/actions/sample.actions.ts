"use server";

import { requireMentor, requireStudent } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { connectToDatabase } from "@/lib/db/connect";
import {
  SampleError,
  finishSample,
  loadSampleAttempt,
  sampleHome,
  sampleHomes,
  sampleResultsForGroupAll,
  submitSample,
  type SampleGroupResult,
  type SampleHome,
  type SampleReview,
} from "@/lib/practice/sample-service";
import type { ActionResult } from "./auth.actions";

// Namuna (mashq) testlari — o'quvchi va ustoz amallari. Mantiq: src/lib/practice/sample-service.ts

function fail<T>(error: unknown): ActionResult<T> {
  if (error instanceof SampleError) return { success: false, message: error.message };
  console.error("Sample action error:", error);
  return { success: false, message: "Kutilmagan xatolik. Qayta urinib ko'ring" };
}

export async function loadSampleHome(sampleId?: string | null): Promise<SampleHome | null> {
  const user = await requireStudent();
  await connectToDatabase();
  return sampleHome(user.userId, user.groupId, sampleId);
}

/** O'quvchining barcha namunalari (11-sinfda ikkita) */
export async function loadSampleHomes(): Promise<SampleHome[]> {
  const user = await requireStudent();
  await connectToDatabase();
  return sampleHomes(user.userId, user.groupId);
}

export async function loadSampleReview(attemptId: string): Promise<SampleReview | null> {
  const user = await requireStudent();
  return loadSampleAttempt(user.userId, attemptId);
}

export async function submitSampleAction(sampleId: string, picks: (number | null)[], texts: string[], seconds: number): Promise<ActionResult<SampleReview>> {
  const user = await requireStudent();
  const rate = checkRateLimit(`sample_${user.userId}`, 6, 60_000);
  if (!rate.allowed) return { success: false, message: `Juda tez! ${rate.resetInSeconds} soniyadan keyin urinib ko'ring` };
  try {
    await connectToDatabase();
    return { success: true, data: await submitSample(user, sampleId, picks, texts, seconds) };
  } catch (e) {
    return fail(e);
  }
}

export async function finishSampleAction(attemptId: string, checks: boolean[][]): Promise<ActionResult<SampleReview>> {
  const user = await requireStudent();
  try {
    return { success: true, data: await finishSample(user.userId, attemptId, checks) };
  } catch (e) {
    return fail(e);
  }
}

export async function loadSampleGroupResults(groupId: string): Promise<SampleGroupResult[]> {
  await requireMentor();
  await connectToDatabase();
  return sampleResultsForGroupAll(groupId);
}
