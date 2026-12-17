import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Exam, type IExamQuestion } from "@/lib/db/models/exam.model";
import { Group } from "@/lib/db/models/group.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { compareUz } from "@/lib/sort-uz";
import { examQuestionSchema } from "@/lib/validations/exam.schema";
import {
  Q1_EXAMS,
  Q1_EXAM_CHOICE_POINTS,
  Q1_EXAM_MINUTES,
  Q1_EXAM_PASS,
  Q1_EXAM_TASK_POINTS,
  q1ExamTitle,
  type Q1ExamDef,
} from "./q1-exams";

// Mentor: har sinf uchun 1-chorak imtihonini yaratish (qoralama — mentor sana/vaqtni tekshirib, e'lon qiladi).
// Shu nomdagi 1-chorak imtihoni bor bo'lsa — qayta yaratilmaydi.

/** Taklif etilgan vaqt (mentor o'zgartiradi): 29-dekabr 08:30 — 30-dekabr 18:00 (Toshkent) */
export const Q1_EXAM_START = new Date("2026-12-29T08:30:00+05:00");
export const Q1_EXAM_END = new Date("2026-12-30T18:00:00+05:00");

/** Imtihon savollari: testlar 3 balldan (to'g'ri javob o'rni almashinib turadi), yozma topshiriqlar 5 balldan */
export function q1ExamQuestions(d: Q1ExamDef): IExamQuestion[] {
  const choice = d.choice.map<IExamQuestion>(([prompt, correct, ...wrong], i) => {
    const options = [...wrong];
    options.splice(i % (wrong.length + 1), 0, correct);
    return { type: "single_choice", prompt, options, correctAnswers: [correct], points: Q1_EXAM_CHOICE_POINTS };
  });
  const tasks = d.tasks.map<IExamQuestion>((t) => ({
    type: "open_ended",
    grading: "auto",
    prompt: t.code ? `${t.prompt}\n\n${t.code}` : t.prompt,
    correctAnswers: [`Namunaviy javob:\n${t.answer}\n\nBaholash mezoni (${Q1_EXAM_TASK_POINTS} ball):\n${t.rubric.map(([s, p]) => `— ${s}: ${p} ball`).join("\n")}`],
    points: Q1_EXAM_TASK_POINTS,
  }));
  return [...choice, ...tasks];
}

export interface Q1ExamRow {
  grade: number;
  title: string;
  groups: string[];
  questions: number;
  maxScore: number;
  /** Allaqachon yaratilgan (qayta yaratilmaydi) */
  exists: boolean;
}

export interface Q1ExamsResult {
  rows: Q1ExamRow[];
  created: number;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  passingScore: number;
}

export async function createQ1Exams(actorId: string, { dryRun }: { dryRun: boolean }): Promise<Q1ExamsResult> {
  await connectDB();
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: mongoose.Types.ObjectId; name: string; grade: number }[]>();
  const titles = Q1_EXAMS.map((d) => q1ExamTitle(d));
  const existing = new Set((await Exam.find({ quarter: 1, title: { $in: titles } }).select("title").lean()).map((e) => e.title));

  const rows: Q1ExamRow[] = [];
  let created = 0;
  for (const d of Q1_EXAMS) {
    const gs = groups.filter((g) => g.grade === d.grade).sort((a, b) => compareUz(a.name, b.name));
    if (gs.length === 0) continue;
    const title = q1ExamTitle(d);
    const questions = q1ExamQuestions(d);
    const exists = existing.has(title);
    rows.push({ grade: d.grade, title, groups: gs.map((g) => g.name), questions: questions.length, maxScore: questions.reduce((s, q) => s + q.points, 0), exists });
    if (dryRun || exists) continue;
    for (const q of questions) examQuestionSchema.parse(q);
    const exam = await Exam.create({
      groupIds: gs.map((g) => g._id),
      quarter: 1,
      title,
      description: `${d.subject}. ${d.choice.length} ta test (${Q1_EXAM_CHOICE_POINTS} balldan) va ${d.tasks.length} ta yozma topshiriq (${Q1_EXAM_TASK_POINTS} balldan) — jami 100 ball. ${Q1_EXAM_PASS} ball va undan yuqori — imtihondan o'tdi. Vaqt: ${Q1_EXAM_MINUTES} daqiqa.`,
      startTime: Q1_EXAM_START,
      endTime: Q1_EXAM_END,
      durationMinutes: Q1_EXAM_MINUTES,
      maxAttempts: 1,
      passingScore: Q1_EXAM_PASS,
      isPublished: false,
      isResultsPublished: false,
      questions,
    });
    created++;
    await AuditLog.create({ actorId, action: "CREATE_EXAM", details: { title: exam.title, quarter: 1, source: "q1-template" } });
  }
  return {
    rows,
    created,
    startTime: Q1_EXAM_START.toISOString(),
    endTime: Q1_EXAM_END.toISOString(),
    durationMinutes: Q1_EXAM_MINUTES,
    passingScore: Q1_EXAM_PASS,
  };
}
