import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { PracticeSampleAttempt, type IPracticeSampleAttempt } from "@/lib/db/models/practice-sample.model";
import {
  SAMPLE_PASS,
  getSample,
  gradeChoices,
  gradeTasks,
  isSampleId,
  samplesForGrade,
  sampleMaxScore,
  sampleView,
  type SampleId,
  type SampleTest,
  type SampleView,
} from "./samples";

// Namuna (mashq) testlari: o'quvchi o'z sinfining namunasini yechadi. Nazariy qism server tomonida tekshiriladi,
// amaliy topshiriqlarni o'quvchi baholash mezoni bo'yicha o'zi belgilaydi (mashq — ball reytingga ta'sir qilmaydi).

export class SampleError extends Error {}

const TEXT_MAX = 3000;
const oid = (id: string) => new mongoose.Types.ObjectId(id);

export async function gradeOfGroup(groupId: string | null | undefined): Promise<number | null> {
  if (!groupId || !mongoose.isValidObjectId(groupId)) return null;
  await connectToDatabase();
  const g = await Group.findById(groupId).select("grade").lean<{ grade?: number } | null>();
  return g?.grade ?? null;
}

export interface SampleHome {
  sample: SampleView;
  max: number;
  pass: number;
  attempts: number;
  best: number | null;
  last: { id: string; score: number; status: "review" | "done"; at: string } | null;
}

/** O'quvchining barcha namunalari (11-sinfda ikkita) */
export async function sampleHomes(studentId: string, groupId: string | null): Promise<SampleHome[]> {
  const list = samplesForGrade(await gradeOfGroup(groupId));
  return Promise.all(list.map((s) => homeOf(studentId, s)));
}

/** Bitta namuna (id berilmasa — sinfning asosiysi) */
export async function sampleHome(studentId: string, groupId: string | null, sampleId?: string | null): Promise<SampleHome | null> {
  const sample = await studentSample(groupId, sampleId);
  return sample ? homeOf(studentId, sample) : null;
}

async function homeOf(studentId: string, sample: SampleTest): Promise<SampleHome> {
  const list = await PracticeSampleAttempt.find({ studentId: oid(studentId), sampleId: sample.id })
    .sort({ createdAt: -1 })
    .select("score status createdAt")
    .lean();
  const done = list.filter((a) => a.status === "done");
  const last = list[0];
  return {
    sample: sampleView(sample),
    max: sampleMaxScore(sample),
    pass: SAMPLE_PASS,
    attempts: done.length,
    best: done.length ? Math.max(...done.map((a) => a.score)) : null,
    last: last ? { id: String(last._id), score: last.score, status: last.status, at: new Date(last.createdAt).toISOString() } : null,
  };
}

/** O'quvchining sinfiga mos namuna (boshqa sinfnikini yechib bo'lmaydi); id berilmasa — asosiysi */
export async function studentSample(groupId: string | null, sampleId?: string | null): Promise<SampleTest | null> {
  const list = samplesForGrade(await gradeOfGroup(groupId));
  return sampleId ? (list.find((s) => s.id === sampleId) ?? null) : (list[0] ?? null);
}

export interface SampleReview {
  attemptId: string;
  sample: SampleView;
  status: "review" | "done";
  picks: (number | null)[];
  texts: string[];
  /** To'g'ri variantlar (0 — A) */
  answers: number[];
  correct: boolean[];
  choiceScore: number;
  rubrics: { text: string; points: number }[][];
  checks: boolean[][];
  taskScore: number;
  score: number;
  max: number;
  pass: number;
  seconds: number;
  at: string;
}

function toReview(a: Pick<IPracticeSampleAttempt, "_id" | "status" | "picks" | "texts" | "checks" | "choiceScore" | "taskScore" | "score" | "seconds" | "createdAt">, s: SampleTest): SampleReview {
  const picks = s.choice.map((_, i) => (typeof a.picks[i] === "number" ? (a.picks[i] as number) : null));
  return {
    attemptId: String(a._id),
    sample: sampleView(s),
    status: a.status,
    picks,
    texts: s.tasks.map((_, i) => a.texts[i] ?? ""),
    answers: s.choice.map((q) => q.answer),
    correct: gradeChoices(s, picks).correct,
    choiceScore: a.choiceScore,
    rubrics: s.tasks.map((t) => t.rubric),
    checks: s.tasks.map((t, i) => t.rubric.map((_, j) => Boolean(a.checks[i]?.[j]))),
    taskScore: a.taskScore,
    score: a.score,
    max: sampleMaxScore(s),
    pass: SAMPLE_PASS,
    seconds: a.seconds,
    at: new Date(a.createdAt).toISOString(),
  };
}

/** Javoblarni topshirish: nazariy qism darhol tekshiriladi, kalit va mezonlar ochiladi */
export async function submitSample(
  student: { userId: string; groupId: string | null },
  sampleId: unknown,
  picks: unknown,
  texts: unknown,
  seconds: unknown
): Promise<SampleReview> {
  const sample = isSampleId(sampleId) ? await studentSample(student.groupId, sampleId) : null;
  if (!sample) throw new SampleError("Bu namuna test sizning sinfingiz uchun emas");
  if (!Array.isArray(picks) || picks.length !== sample.choice.length) throw new SampleError("Javoblar noto'g'ri yuborildi");
  if (!Array.isArray(texts) || texts.length !== sample.tasks.length) throw new SampleError("Javoblar noto'g'ri yuborildi");
  const cleanPicks = picks.map((p) => (Number.isInteger(p) && (p as number) >= 0 && (p as number) <= 3 ? (p as number) : null));
  const cleanTexts = texts.map((t) => (typeof t === "string" ? t.slice(0, TEXT_MAX) : ""));
  const { score } = gradeChoices(sample, cleanPicks);
  const secs = typeof seconds === "number" && Number.isFinite(seconds) ? Math.max(0, Math.min(Math.round(seconds), 6 * 3600)) : 0;
  // Qayta yechish: amaliy qismi baholanmay qolgan oldingi urinish faqat test bali bilan yakunlanadi
  await PracticeSampleAttempt.updateMany(
    { studentId: oid(student.userId), sampleId: sample.id, status: "review" },
    { $set: { status: "done", finishedAt: new Date() } }
  );
  const a = await PracticeSampleAttempt.create({
    studentId: oid(student.userId),
    groupId: student.groupId && mongoose.isValidObjectId(student.groupId) ? oid(student.groupId) : null,
    sampleId: sample.id,
    status: "review",
    picks: cleanPicks,
    texts: cleanTexts,
    checks: sample.tasks.map((t) => t.rubric.map(() => false)),
    choiceScore: score,
    taskScore: 0,
    score,
    seconds: secs,
  });
  return toReview(a.toObject(), sample);
}

export async function loadSampleAttempt(studentId: string, attemptId: string): Promise<SampleReview | null> {
  if (!mongoose.isValidObjectId(attemptId)) return null;
  await connectToDatabase();
  const a = await PracticeSampleAttempt.findOne({ _id: oid(attemptId), studentId: oid(studentId) }).lean();
  if (!a || !isSampleId(a.sampleId)) return null;
  return toReview(a, getSample(a.sampleId));
}

/** Amaliy qismni mezon bo'yicha o'zi baholab yakunlash (bir marta) */
export async function finishSample(studentId: string, attemptId: string, checks: unknown): Promise<SampleReview> {
  if (!mongoose.isValidObjectId(attemptId)) throw new SampleError("Urinish topilmadi");
  await connectToDatabase();
  const a = await PracticeSampleAttempt.findOne({ _id: oid(attemptId), studentId: oid(studentId) }).lean();
  if (!a || !isSampleId(a.sampleId)) throw new SampleError("Urinish topilmadi");
  const sample = getSample(a.sampleId);
  if (a.status === "done") return toReview(a, sample);
  const clean = sample.tasks.map((t, i) => t.rubric.map((_, j) => Array.isArray(checks) && Array.isArray(checks[i]) && checks[i][j] === true));
  const { score: taskScore } = gradeTasks(sample, clean);
  const next = await PracticeSampleAttempt.findOneAndUpdate(
    { _id: a._id, status: "review" },
    { $set: { status: "done", checks: clean, taskScore, score: a.choiceScore + taskScore, finishedAt: new Date() } },
    { returnDocument: "after" }
  ).lean();
  // Ikki marta bosilsa — birinchisi saqlangan holat qaytadi
  return toReview(next ?? (await PracticeSampleAttempt.findById(a._id).lean())!, sample);
}

export interface SampleGroupResult {
  sample: { id: SampleId; title: string; emoji: string; max: number; pass: number } | null;
  rows: { id: string; name: string; attempts: number; best: number | null; last: number | null; lastAt: string | null }[];
}

/** Ustoz: guruhning har bir namunasi bo'yicha natijalar (11-sinfda ikkita) */
export async function sampleResultsForGroupAll(groupId: string): Promise<SampleGroupResult[]> {
  if (!mongoose.isValidObjectId(groupId)) return [];
  const list = samplesForGrade(await gradeOfGroup(groupId));
  return Promise.all(list.map((s) => resultsOf(groupId, s)));
}

/** Ustoz: guruh o'quvchilarining asosiy namuna test natijalari (yakunlanganlari) */
export async function sampleResultsForGroup(groupId: string): Promise<SampleGroupResult> {
  if (!mongoose.isValidObjectId(groupId)) return { sample: null, rows: [] };
  const [sample] = samplesForGrade(await gradeOfGroup(groupId));
  if (!sample) return { sample: null, rows: [] };
  return resultsOf(groupId, sample);
}

async function resultsOf(groupId: string, sample: SampleTest): Promise<SampleGroupResult> {
  const students = await User.find({ groupId: oid(groupId), role: "student" }).select("fullName").sort({ fullName: 1 }).lean();
  const attempts = await PracticeSampleAttempt.find({ studentId: { $in: students.map((s) => s._id) }, sampleId: sample.id, status: "done" })
    .sort({ createdAt: 1 })
    .select("studentId score createdAt")
    .lean();
  const by = new Map<string, { score: number; at: Date }[]>();
  for (const a of attempts) by.set(String(a.studentId), [...(by.get(String(a.studentId)) ?? []), { score: a.score, at: a.createdAt }]);
  const rows = students.map((s) => {
    const list = by.get(String(s._id)) ?? [];
    const last = list[list.length - 1];
    return {
      id: String(s._id),
      name: s.fullName,
      attempts: list.length,
      best: list.length ? Math.max(...list.map((x) => x.score)) : null,
      last: last?.score ?? null,
      lastAt: last ? new Date(last.at).toISOString() : null,
    };
  });
  rows.sort((a, b) => (b.best ?? -1) - (a.best ?? -1) || a.name.localeCompare(b.name));
  return { sample: { id: sample.id, title: `${sample.grade}-sinf · ${sample.subject}`, emoji: sample.emoji, max: sampleMaxScore(sample), pass: SAMPLE_PASS }, rows };
}
