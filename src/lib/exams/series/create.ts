import mongoose from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Exam } from "@/lib/db/models/exam.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { compareUz } from "@/lib/sort-uz";
import { formatDateTimeUz } from "@/lib/utils";
import { notifyMany } from "@/lib/notifications/notify";
import { examQuestionSchema } from "@/lib/validations/exam.schema";
import { Q1_EXAM_CHOICE_POINTS, Q1_EXAM_MINUTES, Q1_EXAM_PASS, Q1_EXAM_TASK_POINTS } from "../q1-exams";
import { q1ExamQuestions } from "../q1-create";
import { SERIES_EXAMS, SERIES_PER_GRADE, seriesExamTitle } from "./index";

// Mentor: har sinf uchun 4 ta imtihon. Ko'rib chiqish hech narsa yozmaydi; yaratish — shu nomdagilar qayta yaratilmaydi.

/** Taklif etilgan vaqt (mentor o'zgartiradi): 18-dekabr 08:00 — 28-dekabr 22:00 (Toshkent) */
export const SERIES_START = new Date("2026-12-18T08:00:00+05:00");
export const SERIES_END = new Date("2026-12-28T22:00:00+05:00");

export interface SeriesExamRow {
  grade: number;
  no: number;
  title: string;
  groups: string[];
  questions: number;
  maxScore: number;
  exists: boolean;
}

export interface SeriesExamsResult {
  rows: SeriesExamRow[];
  created: number;
  published: boolean;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  passingScore: number;
}

export interface SeriesOptions {
  dryRun: boolean;
  startTime?: Date;
  endTime?: Date;
  /** Yaratilgach darhol e'lon qilinsin (o'quvchilarga har sinf uchun bitta xabar) */
  publish?: boolean;
}

export async function createSeriesExams(actorId: string, opts: SeriesOptions): Promise<SeriesExamsResult> {
  const start = opts.startTime ?? SERIES_START;
  const end = opts.endTime ?? SERIES_END;
  if (!(end.getTime() > start.getTime())) throw new Error("Tugash vaqti boshlanishdan keyin bo'lishi kerak");
  await connectDB();
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: mongoose.Types.ObjectId; name: string; grade: number }[]>();
  const titles = SERIES_EXAMS.map((d) => seriesExamTitle(d));
  const existing = new Set((await Exam.find({ title: { $in: titles } }).select("title").lean()).map((e) => e.title));

  const rows: SeriesExamRow[] = [];
  const publishedGrades = new Map<number, mongoose.Types.ObjectId[]>();
  let created = 0;
  for (const d of SERIES_EXAMS) {
    const gs = groups.filter((g) => g.grade === d.grade).sort((a, b) => compareUz(a.name, b.name));
    if (gs.length === 0) continue;
    const title = seriesExamTitle(d);
    const questions = q1ExamQuestions(d);
    const exists = existing.has(title);
    rows.push({ grade: d.grade, no: d.no, title, groups: gs.map((g) => g.name), questions: questions.length, maxScore: questions.reduce((s, q) => s + q.points, 0), exists });
    if (opts.dryRun || exists) continue;
    for (const q of questions) examQuestionSchema.parse(q);
    const exam = await Exam.create({
      groupIds: gs.map((g) => g._id),
      quarter: 1,
      title,
      description: `${d.subject} — ${SERIES_PER_GRADE} ta imtihondan ${d.no}-si. ${d.choice.length} ta test (${Q1_EXAM_CHOICE_POINTS} balldan) va ${d.tasks.length} ta yozma topshiriq (${Q1_EXAM_TASK_POINTS} balldan) — jami 100 ball. ${Q1_EXAM_PASS} ball va undan yuqori — o'tdi. Vaqt: ${Q1_EXAM_MINUTES} daqiqa.`,
      startTime: start,
      endTime: end,
      durationMinutes: Q1_EXAM_MINUTES,
      maxAttempts: 1,
      passingScore: Q1_EXAM_PASS,
      isPublished: Boolean(opts.publish),
      isResultsPublished: false,
      questions,
    });
    created++;
    if (opts.publish) publishedGrades.set(d.grade, gs.map((g) => g._id));
    await AuditLog.create({ actorId, action: "CREATE_EXAM", details: { title: exam.title, quarter: 1, source: "q1-series", published: Boolean(opts.publish) } });
  }
  // E'lon: har sinf o'quvchisiga bitta xabar (4 ta alohida emas)
  for (const [grade, groupIds] of publishedGrades) {
    const students = await User.find({ role: "student", groupId: { $in: groupIds } }).select("_id").lean();
    notifyMany(
      students.map((s) => s._id),
      "exam_new",
      { kind: "exam", title: `1-chorak: ${SERIES_PER_GRADE} ta imtihon — ${grade}-sinf`, href: "/exams", startsAt: formatDateTimeUz(start) }
    );
  }
  return {
    rows,
    created,
    published: Boolean(opts.publish),
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    durationMinutes: Q1_EXAM_MINUTES,
    passingScore: Q1_EXAM_PASS,
  };
}
