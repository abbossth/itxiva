import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { Exam } from "@/lib/db/models/exam.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { PracticeAttempt } from "@/lib/db/models/practice.model";
import { getAppSettings } from "@/lib/settings";
import { courseForGrade } from "@/lib/practice/courses";
import { readiness } from "@/lib/practice/engine";
import { questionCounts, topicStats } from "@/lib/practice/service";
import { readyTiersFor } from "@/lib/practice/ready-bonus";

// Imtihonga tayyorgarlik — profil uchun bir joyda: «Testlar»dagi tayyorlik va sinov imtihonlari,
// «Imtihonlar» bo'limidagi joriy chorak imtihonlari (topshirilgani, natijasi — e'lon qilingan bo'lsa).

export type ExamPrepStatus = "done" | "open" | "missed";

export interface ExamPrepSummary {
  quarter: number;
  practice: {
    examTitle: string;
    readiness: number;
    seen: number;
    total: number;
    /** «Imtihon sinovi» (100 ballik) — eng yaxshisi va nechta ishlangan */
    bestTrial: number | null;
    trials: number;
    tiers: { pct: number; coin: number; got: boolean }[];
  } | null;
  exams: {
    total: number;
    done: number;
    open: number;
    /** E'lon qilingan natijalar o'rtachasi (%) */
    avg: number | null;
    list: { id: string; title: string; status: ExamPrepStatus; score: number | null; max: number | null; endTime: string }[];
  };
}

const oid = (id: string) => new mongoose.Types.ObjectId(id);

/** `revealScores` — ustoz uchun: natija o'quvchilarga hali e'lon qilinmagan bo'lsa ham ball ko'rinadi */
export async function examPrepSummary(
  studentId: string,
  groupId: string | null | undefined,
  opts: { now?: Date; revealScores?: boolean; practice?: boolean } = {}
): Promise<ExamPrepSummary | null> {
  const now = opts.now ?? new Date();
  if (!mongoose.isValidObjectId(studentId)) return null;
  await connectToDatabase();
  const [settings, group] = await Promise.all([
    getAppSettings(),
    groupId && mongoose.isValidObjectId(groupId) ? Group.findById(groupId).select("grade").lean<{ grade?: number } | null>() : null,
  ]);
  const course = courseForGrade(group?.grade);

  const practice = course && opts.practice !== false
    ? await (async () => {
        const [stats, counts, trials, tiers] = await Promise.all([
          topicStats(studentId, course.id, now),
          questionCounts(course.id),
          PracticeAttempt.find({ studentId: oid(studentId), course: course.id, kind: "exam", status: "finished", abandoned: { $ne: true } }).select("score").lean<{ score: number }[]>(),
          readyTiersFor(studentId).catch(() => []),
        ]);
        const list = [...stats.values()].map((s) => ({ topic: s._id, answered: s.answered, correct: s.correct }));
        return {
          examTitle: course.examTitle,
          readiness: readiness(course.topics.map((t) => t.id), list),
          seen: list.reduce((n, s) => n + s.answered, 0),
          total: counts.total,
          bestTrial: trials.length ? Math.max(...trials.map((t) => t.score ?? 0)) : null,
          trials: trials.length,
          tiers,
        };
      })()
    : null;

  const exams = groupId && mongoose.isValidObjectId(groupId)
    ? await Exam.find({ isPublished: true, quarter: settings.quarter, groupIds: oid(groupId), startTime: { $lte: now } })
        .select("title endTime isResultsPublished")
        .sort({ startTime: 1, title: 1 })
        .lean<{ _id: mongoose.Types.ObjectId; title: string; endTime: Date; isResultsPublished: boolean }[]>()
    : [];
  const subs = exams.length
    ? await ExamSubmission.find({ examId: { $in: exams.map((e) => e._id) }, studentId: oid(studentId), status: { $ne: "in_progress" } })
        .select("examId totalScore maxScore")
        .lean<{ examId: mongoose.Types.ObjectId; totalScore: number; maxScore: number }[]>()
    : [];
  // Bir nechta urinish bo'lsa — eng yaxshisi
  const best = new Map<string, { totalScore: number; maxScore: number }>();
  for (const s of subs) {
    const k = String(s.examId);
    const b = best.get(k);
    if (!b || s.totalScore > b.totalScore) best.set(k, s);
  }
  const list = exams.map((e) => {
    const s = best.get(String(e._id));
    const status: ExamPrepStatus = s ? "done" : new Date(e.endTime).getTime() > now.getTime() ? "open" : "missed";
    const visible = Boolean(s && (e.isResultsPublished || opts.revealScores));
    return {
      id: String(e._id),
      title: e.title,
      status,
      score: visible ? s!.totalScore : null,
      max: visible ? s!.maxScore : null,
      endTime: new Date(e.endTime).toISOString(),
    };
  });
  const scored = list.filter((x) => x.score !== null && x.max);
  return {
    quarter: settings.quarter,
    practice,
    exams: {
      total: list.length,
      done: list.filter((x) => x.status === "done").length,
      open: list.filter((x) => x.status === "open").length,
      avg: scored.length ? Math.round(scored.reduce((n, x) => n + (x.score! / x.max!) * 100, 0) / scored.length) : null,
      list,
    },
  };
}
