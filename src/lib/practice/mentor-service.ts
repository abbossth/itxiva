import mongoose from "mongoose";
import { activeQuestionIds } from "./active-questions";
import { z } from "zod";
import { PracticeAttempt, PracticeProgress, PracticeQuestion, type IPracticeAttempt, type IPracticeQuestion } from "@/lib/db/models/practice.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { compareUz } from "@/lib/sort-uz";
import { dateFromKey, toDateKey } from "@/lib/schedule";
import { courseForGrade, findTopic, getPracticeCourse, isPracticeCourseId, topicsByChapter } from "./courses";
import { readiness, topicScore, accuracyPct, type TopicStat } from "./engine";
import { PracticeError, bestStars, buildView, forgetQuestionCounts, questionCounts, ready, summarize, topicStats } from "./service";
import type { PracticeCourseId, PracticeLevel } from "./types";
import type { HubTopic, MentorGroupStats, MentorQuestionRow, MentorStudentDetail, MentorStudentRow, RunnerView } from "./views";

// "Testlar" bo'limining mentor tomoni: guruh statistikasi, o'quvchi tafsiloti va savollar bankini tahrirlash.

const oid = (id: string | mongoose.Types.ObjectId) => new mongoose.Types.ObjectId(String(id));

type GroupLite = { _id: mongoose.Types.ObjectId; name: string; grade: number };

export async function practiceGroups(): Promise<{ id: string; name: string; grade: number; course: PracticeCourseId | null }[]> {
  await ready();
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<GroupLite[]>();
  return groups
    .map((g) => ({ id: String(g._id), name: g.name, grade: g.grade, course: courseForGrade(g.grade)?.id ?? null }))
    .sort((a, b) => a.grade - b.grade || compareUz(a.name, b.name));
}

// ---------- Guruh statistikasi ----------

export async function groupStats(groupId: string, now = new Date()): Promise<MentorGroupStats> {
  await ready();
  if (!mongoose.isValidObjectId(groupId)) throw new PracticeError("Guruh topilmadi");
  const group = await Group.findById(groupId).select("name grade").lean<GroupLite | null>();
  if (!group) throw new PracticeError("Guruh topilmadi");
  const course = courseForGrade(group.grade);
  if (!course) throw new PracticeError("Bu sinf uchun testlar hali yo'q");

  const students = await User.find({ role: "student", groupId: group._id }).select("fullName").lean<{ _id: mongoose.Types.ObjectId; fullName: string }[]>();
  const ids = students.map((s) => s._id);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const todayStart = dateFromKey(toDateKey(now));

  const active = await activeQuestionIds(course.id);
  const [progress, attempts, answersAgg, starsAgg] = await Promise.all([
    PracticeProgress.aggregate<{ _id: { s: mongoose.Types.ObjectId; t: string }; answered: number; correct: number; seenSum: number; wrongSum: number; lastAt: Date }>([
      { $match: { studentId: { $in: ids }, course: course.id, questionId: { $in: active } } },
      {
        $group: {
          _id: { s: "$studentId", t: "$topic" },
          answered: { $sum: 1 },
          correct: { $sum: { $cond: ["$lastCorrect", 1, 0] } },
          seenSum: { $sum: "$seen" },
          wrongSum: { $sum: "$wrong" },
          lastAt: { $max: "$lastAt" },
        },
      },
    ]),
    PracticeAttempt.find({ studentId: { $in: ids }, course: course.id, kind: "exam", status: "finished" })
      .select("studentId score finishedAt")
      .sort({ finishedAt: -1 })
      .lean<{ studentId: mongoose.Types.ObjectId; score: number; finishedAt: Date }[]>(),
    PracticeAttempt.aggregate<{ _id: mongoose.Types.ObjectId; week: number; today: number }>([
      { $match: { studentId: { $in: ids }, course: course.id, updatedAt: { $gte: weekAgo } } },
      { $unwind: "$items" },
      { $match: { "items.answeredAt": { $gte: weekAgo } } },
      { $group: { _id: "$studentId", week: { $sum: 1 }, today: { $sum: { $cond: [{ $gte: ["$items.answeredAt", todayStart] }, 1, 0] } } } },
    ]),
    PracticeAttempt.aggregate<{ _id: mongoose.Types.ObjectId; stars: number }>([
      { $match: { studentId: { $in: ids }, course: course.id, kind: "stage", status: "finished", abandoned: { $ne: true } } },
      { $group: { _id: { s: "$studentId", t: "$topic", l: "$level" }, best: { $max: "$stars" } } },
      { $group: { _id: "$_id.s", stars: { $sum: "$best" } } },
    ]),
  ]);

  const answers = new Map(answersAgg.map((r) => [String(r._id), r]));
  const starsBy = new Map(starsAgg.map((r) => [String(r._id), r.stars]));
  const examsBy = new Map<string, number[]>();
  for (const e of attempts) {
    const k = String(e.studentId);
    examsBy.set(k, [...(examsBy.get(k) ?? []), e.score]);
  }
  const progBy = new Map<string, Map<string, (typeof progress)[number]>>();
  for (const p of progress) {
    const k = String(p._id.s);
    const m = progBy.get(k) ?? new Map();
    m.set(p._id.t, p);
    progBy.set(k, m);
  }

  const topicIds = course.topics.map((t) => t.id);
  const rows: MentorStudentRow[] = students.map((s) => {
    const k = String(s._id);
    const m = progBy.get(k) ?? new Map();
    const stats: TopicStat[] = [...m.values()].map((p) => ({ topic: p._id.t, answered: p.answered, correct: p.correct }));
    const seen = stats.reduce((x, t) => x + t.answered, 0);
    const correct = stats.reduce((x, t) => x + t.correct, 0);
    const lastAt = [...m.values()].reduce<Date | null>((x, p) => (!x || p.lastAt > x ? p.lastAt : x), null);
    const exams = examsBy.get(k) ?? [];
    const topics: Record<string, number | null> = {};
    for (const id of topicIds) {
      const p = m.get(id);
      topics[id] = p ? topicScore({ topic: id, answered: p.answered, correct: p.correct }) : null;
    }
    return {
      id: k,
      name: s.fullName,
      readiness: readiness(topicIds, stats),
      seen,
      accuracy: accuracyPct(correct, seen),
      stars: starsBy.get(k) ?? 0,
      today: answers.get(k)?.today ?? 0,
      week: answers.get(k)?.week ?? 0,
      lastAt: lastAt ? lastAt.toISOString() : null,
      bestExam: exams.length ? Math.max(...exams) : null,
      lastExam: exams.length ? exams[0] : null,
      topics,
    };
  });
  rows.sort((a, b) => b.readiness - a.readiness || compareUz(a.name, b.name));

  const topicStatsOut = course.topics.map((t) => {
    const list = progress.filter((p) => p._id.t === t.id);
    const seenSum = list.reduce((x, p) => x + p.seenSum, 0);
    const wrongSum = list.reduce((x, p) => x + p.wrongSum, 0);
    return {
      id: t.id,
      title: t.title,
      emoji: t.emoji,
      accuracy: seenSum > 0 ? Math.round(((seenSum - wrongSum) / seenSum) * 100) : null,
      students: list.length,
      answers: seenSum,
    };
  });

  // Ko'p xato qilinayotgan savollar: kamida 3 marta ishlangan
  const hardAgg = await PracticeProgress.aggregate<{ _id: mongoose.Types.ObjectId; seen: number; wrong: number }>([
    { $match: { studentId: { $in: ids }, course: course.id, questionId: { $in: active } } },
    { $group: { _id: "$questionId", seen: { $sum: "$seen" }, wrong: { $sum: "$wrong" } } },
    { $match: { seen: { $gte: 3 }, wrong: { $gte: 2 } } },
    { $addFields: { pct: { $divide: ["$wrong", "$seen"] } } },
    { $sort: { pct: -1, seen: -1 } },
    { $limit: 12 },
  ]);
  const hardQs = await PracticeQuestion.find({ _id: { $in: hardAgg.map((h) => h._id) } }).select("topic prompt").lean<{ _id: mongoose.Types.ObjectId; topic: string; prompt: string }[]>();
  const hq = new Map(hardQs.map((q) => [String(q._id), q]));
  const hardQuestions = hardAgg
    .filter((h) => hq.has(String(h._id)))
    .map((h) => ({ id: String(h._id), topic: hq.get(String(h._id))!.topic, prompt: hq.get(String(h._id))!.prompt, wrong: h.wrong, seen: h.seen, pct: Math.round((h.wrong / h.seen) * 100) }));

  const examScores = attempts.map((a) => a.score);
  return {
    group: { id: String(group._id), name: group.name, grade: group.grade },
    course: { id: course.id, title: course.title, examTitle: course.examTitle },
    topics: course.topics.map((t) => ({ id: t.id, short: t.short, title: t.title, emoji: t.emoji, chapter: t.chapter })),
    students: rows,
    summary: {
      students: rows.length,
      activeWeek: rows.filter((r) => r.week > 0).length,
      avgReadiness: rows.length ? Math.round(rows.reduce((x, r) => x + r.readiness, 0) / rows.length) : 0,
      answersWeek: rows.reduce((x, r) => x + r.week, 0),
      examsTaken: examScores.length,
      avgExam: examScores.length ? Math.round(examScores.reduce((x, s) => x + s, 0) / examScores.length) : null,
    },
    topicStats: topicStatsOut,
    hardQuestions,
  };
}

// ---------- O'quvchi tafsiloti ----------

export async function studentDetail(studentId: string, now = new Date()): Promise<MentorStudentDetail> {
  await ready();
  if (!mongoose.isValidObjectId(studentId)) throw new PracticeError("O'quvchi topilmadi");
  const s = await User.findOne({ _id: oid(studentId), role: "student" })
    .select("fullName groupId")
    .lean<{ _id: mongoose.Types.ObjectId; fullName: string; groupId?: mongoose.Types.ObjectId | null } | null>();
  if (!s) throw new PracticeError("O'quvchi topilmadi");
  const group = s.groupId ? await Group.findById(s.groupId).select("name grade").lean<GroupLite | null>() : null;
  const course = courseForGrade(group?.grade);
  if (!course) throw new PracticeError("O'quvchi guruhi uchun testlar yo'q");

  const [stats, best, counts, attempts, mistakesRaw] = await Promise.all([
    topicStats(s._id, course.id, now),
    bestStars(s._id, course.id),
    questionCounts(course.id),
    PracticeAttempt.find({ studentId: s._id, course: course.id, abandoned: { $ne: true } }).sort({ startedAt: -1 }).limit(40).lean<IPracticeAttempt[]>(),
    activeQuestionIds(course.id).then((active) => PracticeProgress.find({ studentId: s._id, course: course.id, lastCorrect: false, questionId: { $in: active } })
      .sort({ wrong: -1, lastAt: -1 })
      .limit(30)
      .select("questionId topic seen wrong")
      .lean<{ questionId: mongoose.Types.ObjectId; topic: string; seen: number; wrong: number }[]>()),
  ]);
  const qs = await PracticeQuestion.find({ _id: { $in: mistakesRaw.map((m) => m.questionId) } }).select("prompt").lean<{ _id: mongoose.Types.ObjectId; prompt: string }[]>();
  const qp = new Map(qs.map((q) => [String(q._id), q.prompt]));
  const topics = topicsByChapter(course).flatMap((ch) =>
    ch.topics.map<HubTopic & { chapter: string }>((t) => {
      const st = stats.get(t.id);
      return {
        id: t.id,
        title: t.title,
        short: t.short,
        emoji: t.emoji,
        summary: [],
        chapter: ch.chapter,
        counts: counts.map.get(t.id) ?? { 1: 0, 2: 0, 3: 0 },
        stars: { 1: best.get(`${t.id}:1`) ?? 0, 2: best.get(`${t.id}:2`) ?? 0, 3: best.get(`${t.id}:3`) ?? 0 },
        answered: st?.answered ?? 0,
        correct: st?.correct ?? 0,
        score: topicScore(st ? { topic: t.id, answered: st.answered, correct: st.correct } : undefined),
        due: st?.due ?? 0,
      };
    })
  );
  return {
    student: { id: String(s._id), name: s.fullName, groupName: group?.name ?? "" },
    course: { id: course.id, title: course.title, examTitle: course.examTitle },
    readiness: readiness(
      course.topics.map((t) => t.id),
      [...stats.values()].map((x) => ({ topic: x._id, answered: x.answered, correct: x.correct }))
    ),
    topics,
    attempts: attempts.map((a) => summarize(course.id, a)),
    mistakes: mistakesRaw
      .filter((m) => qp.has(String(m.questionId)))
      .map((m) => ({ id: String(m.questionId), topic: m.topic, prompt: qp.get(String(m.questionId))!, wrong: m.wrong, seen: m.seen })),
  };
}

export async function attemptForMentor(attemptId: string, now = new Date()): Promise<RunnerView> {
  await ready();
  if (!mongoose.isValidObjectId(attemptId)) throw new PracticeError("Urinish topilmadi");
  const a = await PracticeAttempt.findById(attemptId).lean<IPracticeAttempt | null>();
  if (!a) throw new PracticeError("Urinish topilmadi");
  const qs = await PracticeQuestion.find({ _id: { $in: a.items.map((i) => i.questionId) } })
    .select("_id topic level type prompt options correctIndex answers explanation tip")
    .lean<IPracticeQuestion[]>();
  const st = await User.findById(a.studentId).select("fullName").lean<{ fullName: string } | null>();
  // Mentor har doim javob va izohlarni ko'radi (tugallanmagan bo'lsa ham)
  const view = buildView(a.course, { ...a, status: "finished" }, new Map(qs.map((q) => [String(q._id), q])), now);
  return { ...view, status: a.status, result: a.status === "finished" ? view.result : null, studentName: st?.fullName ?? "" };
}

// ---------- Savollar banki ----------

export interface QuestionFilter {
  course: PracticeCourseId;
  topic?: string;
  level?: number;
  type?: "choice" | "text";
  source?: "bank" | "mentor" | "edited";
  active?: "active" | "inactive" | "all";
  q?: string;
  sort?: "default" | "hard";
  page?: number;
  /** Bitta savolni ochish (masalan, statistikadagi "qiyin savol" havolasidan) */
  id?: string;
}

const PAGE = 40;

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listQuestions(f: QuestionFilter): Promise<{ rows: MentorQuestionRow[]; total: number; page: number; pages: number }> {
  await ready();
  if (!isPracticeCourseId(f.course)) throw new PracticeError("Kurs topilmadi");
  const match: Record<string, unknown> = { course: f.course };
  if (f.topic && findTopic(f.course, f.topic)) match.topic = f.topic;
  if ([1, 2, 3].includes(Number(f.level))) match.level = Number(f.level);
  if (f.type === "choice" || f.type === "text") match.type = f.type;
  if (f.source === "bank") match.source = "bank";
  if (f.source === "mentor") match.source = "mentor";
  if (f.source === "edited") match.edited = true;
  if (f.active !== "all") match.active = f.active !== "inactive";
  const q = (f.q ?? "").trim().slice(0, 100);
  if (q) match.$or = [{ prompt: { $regex: escapeRegex(q), $options: "i" } }, { options: { $regex: escapeRegex(q), $options: "i" } }];
  if (f.id && mongoose.isValidObjectId(f.id)) {
    for (const k of Object.keys(match)) if (k !== "course") delete match[k];
    match._id = new mongoose.Types.ObjectId(f.id);
  }
  const page = Math.max(1, Math.round(Number(f.page) || 1));

  let total = await PracticeQuestion.countDocuments(match);
  let docs: IPracticeQuestion[];
  const statsFor = async (ids: mongoose.Types.ObjectId[]) =>
    PracticeProgress.aggregate<{ _id: mongoose.Types.ObjectId; seen: number; correct: number }>([
      { $match: { questionId: { $in: ids } } },
      { $group: { _id: "$questionId", seen: { $sum: "$seen" }, correct: { $sum: "$correct" } } },
    ]);
  let stats: { _id: mongoose.Types.ObjectId; seen: number; correct: number }[];
  if (f.sort === "hard") {
    // Eng qiyin savollar: avval statistikasi borlar, xato ulushi bo'yicha
    const all = await PracticeQuestion.find(match).select("_id").lean<{ _id: mongoose.Types.ObjectId }[]>();
    const st = await statsFor(all.map((d) => d._id));
    const withStats = st.filter((s) => s.seen >= 2).sort((a, b) => a.correct / a.seen - b.correct / b.seen || b.seen - a.seen);
    total = withStats.length;
    const ordered = withStats.slice((page - 1) * PAGE, page * PAGE);
    const found = await PracticeQuestion.find({ _id: { $in: ordered.map((o) => o._id) } }).lean<IPracticeQuestion[]>();
    const by = new Map(found.map((d) => [String(d._id), d]));
    docs = ordered.map((o) => by.get(String(o._id))!).filter(Boolean);
    stats = ordered;
  } else {
    // Mavzular dars tartibida (alifbo emas): sahifalar orasida ham tartib saqlanadi
    const topicIds = getPracticeCourse(f.course).topics.map((t) => t.id);
    docs = await PracticeQuestion.aggregate<IPracticeQuestion>([
      { $match: match },
      { $addFields: { _order: { $indexOfArray: [topicIds, "$topic"] } } },
      { $sort: { _order: 1, level: 1, createdAt: 1, _id: 1 } },
      { $skip: (page - 1) * PAGE },
      { $limit: PAGE },
      { $project: { _order: 0 } },
    ]);
    stats = await statsFor(docs.map((d) => d._id));
  }
  const sm = new Map(stats.map((s) => [String(s._id), s]));
  return {
    rows: docs.map((d) => {
      const s = sm.get(String(d._id));
      return {
        id: String(d._id),
        course: d.course,
        topic: d.topic,
        level: d.level,
        type: d.type,
        prompt: d.prompt,
        options: d.options,
        correctIndex: d.correctIndex,
        answers: d.answers,
        explanation: d.explanation,
        tip: d.tip ?? "",
        source: d.source,
        edited: d.edited,
        active: d.active,
        seen: s?.seen ?? 0,
        correctPct: s && s.seen > 0 ? Math.round((s.correct / s.seen) * 100) : null,
      };
    }),
    total: f.sort === "hard" ? Math.min(total, sm.size) : total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE)),
  };
}

export const questionInputSchema = z
  .object({
    course: z.enum(["cs8", "py9", "ux10"]),
    topic: z.string().min(1).max(40),
    level: z.coerce.number().int().min(1).max(3),
    type: z.enum(["choice", "text"]),
    prompt: z.string().trim().min(3, "Savol matnini yozing").max(4000),
    options: z.array(z.string().trim().max(500)).max(6).default([]),
    correctIndex: z.coerce.number().int().min(0).max(5).default(0),
    answers: z.array(z.string().trim().max(200)).max(12).default([]),
    explanation: z.string().trim().max(4000).default(""),
    tip: z.string().trim().max(1000).default(""),
  })
  .superRefine((v, ctx) => {
    if (!findTopic(v.course, v.topic)) ctx.addIssue({ code: "custom", path: ["topic"], message: "Mavzu topilmadi" });
    if (v.type === "choice") {
      const opts = v.options.filter((o) => o.length > 0);
      if (opts.length < 2) ctx.addIssue({ code: "custom", path: ["options"], message: "Kamida 2 ta variant kerak" });
      if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) ctx.addIssue({ code: "custom", path: ["options"], message: "Variantlar takrorlanmasin" });
      if (v.correctIndex >= opts.length) ctx.addIssue({ code: "custom", path: ["correctIndex"], message: "To'g'ri variantni belgilang" });
    } else if (!v.answers.some((a) => a.length > 0)) {
      ctx.addIssue({ code: "custom", path: ["answers"], message: "Kamida bitta to'g'ri javob yozing" });
    }
  });
export type QuestionInput = z.input<typeof questionInputSchema>;

function cleanInput(v: z.output<typeof questionInputSchema>) {
  return {
    course: v.course,
    topic: v.topic,
    level: v.level as PracticeLevel,
    type: v.type,
    prompt: v.prompt,
    options: v.type === "choice" ? v.options.filter((o) => o.length > 0) : [],
    correctIndex: v.type === "choice" ? v.correctIndex : 0,
    answers: v.type === "text" ? v.answers.filter((a) => a.length > 0) : [],
    explanation: v.explanation,
    tip: v.tip,
  };
}

export async function createQuestion(input: QuestionInput): Promise<string> {
  await ready();
  const v = questionInputSchema.parse(input);
  const doc = await PracticeQuestion.create({ ...cleanInput(v), source: "mentor", edited: false, active: true, key: null });
  forgetQuestionCounts();
  return String(doc._id);
}

export async function updateQuestion(id: string, input: QuestionInput): Promise<void> {
  await ready();
  if (!mongoose.isValidObjectId(id)) throw new PracticeError("Savol topilmadi");
  const v = questionInputSchema.parse(input);
  const existing = await PracticeQuestion.findById(id).select("_id").lean<{ _id: mongoose.Types.ObjectId } | null>();
  if (!existing) throw new PracticeError("Savol topilmadi");
  // Variantlar soni o'zgarsa, tugallanmagan mashqlarda ular asl tartibda ko'rsatiladi (service.orderOf)
  await PracticeQuestion.updateOne({ _id: existing._id }, { $set: { ...cleanInput(v), edited: true } });
  forgetQuestionCounts();
}

export async function setQuestionActive(id: string, active: boolean): Promise<void> {
  await ready();
  if (!mongoose.isValidObjectId(id)) throw new PracticeError("Savol topilmadi");
  // Bank savolini nofaol qilish ham «tahrir»: bank yangilanganda qayta yoqilib ketmasin
  const r = await PracticeQuestion.updateOne({ _id: oid(id) }, { $set: { active, edited: true } });
  if (!r.matchedCount) throw new PracticeError("Savol topilmadi");
  forgetQuestionCounts();
}

/** Faqat mentor qo'shgan savolni butunlay o'chirish mumkin; bank savoli nofaol qilinadi */
export async function deleteQuestion(id: string): Promise<"deleted" | "deactivated"> {
  await ready();
  if (!mongoose.isValidObjectId(id)) throw new PracticeError("Savol topilmadi");
  const q = await PracticeQuestion.findById(id).select("source").lean<{ source: string } | null>();
  if (!q) throw new PracticeError("Savol topilmadi");
  if (q.source === "bank") {
    await setQuestionActive(id, false);
    return "deactivated";
  }
  await PracticeQuestion.deleteOne({ _id: oid(id) });
  await PracticeProgress.deleteMany({ questionId: oid(id) });
  forgetQuestionCounts();
  return "deleted";
}

export async function bankOverview(course: PracticeCourseId) {
  await ready();
  const counts = await questionCounts(course);
  const extra = await PracticeQuestion.aggregate<{ _id: null; mentor: number; edited: number; inactive: number }>([
    { $match: { course } },
    {
      $group: {
        _id: null,
        mentor: { $sum: { $cond: [{ $eq: ["$source", "mentor"] }, 1, 0] } },
        edited: { $sum: { $cond: ["$edited", 1, 0] } },
        inactive: { $sum: { $cond: ["$active", 0, 1] } },
      },
    },
  ]);
  return {
    total: counts.total,
    byTopic: getPracticeCourse(course).topics.map((t) => ({ id: t.id, title: t.title, emoji: t.emoji, counts: counts.map.get(t.id) ?? { 1: 0, 2: 0, 3: 0 } })),
    mentor: extra[0]?.mentor ?? 0,
    edited: extra[0]?.edited ?? 0,
    inactive: extra[0]?.inactive ?? 0,
  };
}
