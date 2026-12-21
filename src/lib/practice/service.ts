import mongoose from "mongoose";
import { activeQuestionIds, forgetActiveQuestions } from "./active-questions";
import { connectToDatabase } from "@/lib/db/connect";
import { ensureInit } from "@/lib/db/ensure-init";
import {
  PracticeAttempt,
  PracticeProgress,
  PracticeQuestion,
  type IPracticeAttempt,
  type IPracticeItem,
  type IPracticeQuestion,
} from "@/lib/db/models/practice.model";
import { Group } from "@/lib/db/models/group.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { awardCoins } from "@/lib/gamification/award";
import { maybeAwardReadyBonus, READY_TIERS, readyTiersFor, readyTiersOpen } from "./ready-bonus";
import { READY_PENALTY, readyPenaltyPending } from "./ready-tiers";
import { dateFromKey, toDateKey, addDaysToKey } from "@/lib/schedule";
import { courseForGrade, findTopic, getPracticeCourse, LEVEL_LABELS, topicsByChapter } from "./courses";
import {
  DAILY_GOAL,
  EXAM_CHOICE,
  EXAM_MINUTES,
  EXAM_PASS,
  EXAM_TEXT,
  MIX_SIZE,
  REVIEW_SIZE,
  STAGE_SIZE,
  accuracyPct,
  examScore,
  isLevelUnlocked,
  isTextAnswerCorrect,
  nextBox,
  optionOrder,
  pickForStage,
  pickSpread,
  readiness,
  shuffled,
  starsFor,
  topicScore,
  type Candidate,
  type TopicStat,
} from "./engine";
import { seededShuffle } from "@/lib/quiz-quality";
import { ensurePracticeBank } from "./seed";
import { getPracticeSettings } from "./settings";
import { ruleAdvice, type TopicResult } from "./advice";
import type { PracticeAttemptKind, PracticeCourse, PracticeCourseId, PracticeFeedback, PracticeLevel } from "./types";
import type { AnswerResult, AttemptSummary, HubTopic, LevelMap, PracticeHub, ResultView, RunnerQuestion, RunnerView } from "./views";

// "Testlar" bo'limining o'quvchi tomonidagi mantig'i (server). Amallar (actions) faqat ruxsatni tekshirib, shu yerni chaqiradi.

type Id = string | mongoose.Types.ObjectId;
const oid = (id: Id) => new mongoose.Types.ObjectId(String(id));

export class PracticeError extends Error {}

/** Imtihon vaqti tugagach javob qabul qilinadigan qo'shimcha soniyalar (tarmoq kechikishi uchun) */
const EXAM_GRACE_MS = 60_000;
const LEVELS: PracticeLevel[] = [1, 2, 3];

export async function ready() {
  await connectToDatabase();
  await ensureInit(PracticeQuestion, PracticeAttempt, PracticeProgress);
  await ensurePracticeBank();
}

/** O'quvchi guruhining sinfiga mos kurs */
export async function courseOfGroup(groupId: Id | null | undefined): Promise<PracticeCourse | null> {
  if (!groupId || !mongoose.isValidObjectId(String(groupId))) return null;
  const g = await Group.findById(groupId).select("grade").lean<{ grade?: number } | null>();
  return courseForGrade(g?.grade);
}

// ---------- Yordamchi hisoblar ----------

const emptyLevels = (): LevelMap => ({ 1: 0, 2: 0, 3: 0 });

const countCache = new Map<PracticeCourseId, { at: number; map: Map<string, LevelMap>; total: number }>();
const COUNT_TTL = process.env.VITEST ? 0 : 60_000;

/** Mavzu × daraja bo'yicha faol savollar soni (qisqa keshlanadi) */
export async function questionCounts(course: PracticeCourseId): Promise<{ map: Map<string, LevelMap>; total: number }> {
  const c = countCache.get(course);
  if (c && Date.now() - c.at < COUNT_TTL) return c;
  const rows = await PracticeQuestion.aggregate<{ _id: { topic: string; level: PracticeLevel }; n: number }>([
    { $match: { course, active: true } },
    { $group: { _id: { topic: "$topic", level: "$level" }, n: { $sum: 1 } } },
  ]);
  const map = new Map<string, LevelMap>();
  let total = 0;
  for (const r of rows) {
    const m = map.get(r._id.topic) ?? emptyLevels();
    m[r._id.level] = r.n;
    map.set(r._id.topic, m);
    total += r.n;
  }
  const value = { at: Date.now(), map, total };
  countCache.set(course, value);
  return value;
}

export function forgetQuestionCounts() {
  countCache.clear();
  forgetActiveQuestions();
}

/** O'quvchining mavzular bo'yicha holati (turli savollar: ko'rilgan, hozir to'g'ri bilinadigan, takrorlash vaqti kelgan) */
export async function topicStats(studentId: Id, course: PracticeCourseId, now = new Date()) {
  const active = await activeQuestionIds(course);
  const rows = await PracticeProgress.aggregate<{ _id: string; answered: number; correct: number; due: number; lastAt: Date }>([
    // Faqat hozirgi bankdagi faol savollar (olib tashlangan savoldagi eski xato tayyorlikni pasaytirmaydi)
    { $match: { studentId: oid(studentId), course, questionId: { $in: active } } },
    {
      $group: {
        _id: "$topic",
        answered: { $sum: 1 },
        correct: { $sum: { $cond: ["$lastCorrect", 1, 0] } },
        due: { $sum: { $cond: [{ $lte: ["$dueAt", now] }, 1, 0] } },
        lastAt: { $max: "$lastAt" },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id, r]));
}

/** Bosqichlar bo'yicha eng yaxshi yulduzlar: "topic:level" → yulduz */
export async function bestStars(studentId: Id, course: PracticeCourseId, excludeAttempt?: Id) {
  const rows = await PracticeAttempt.aggregate<{ _id: { topic: string; level: number }; stars: number }>([
    {
      $match: {
        studentId: oid(studentId),
        course,
        kind: "stage",
        status: "finished",
        abandoned: { $ne: true },
        ...(excludeAttempt ? { _id: { $ne: oid(excludeAttempt) } } : {}),
      },
    },
    { $group: { _id: { topic: "$topic", level: "$level" }, stars: { $max: "$stars" } } },
  ]);
  return new Map(rows.map((r) => [`${r._id.topic}:${r._id.level}`, r.stars]));
}

function starsOf(best: Map<string, number>, topic: string): LevelMap {
  return { 1: best.get(`${topic}:1`) ?? 0, 2: best.get(`${topic}:2`) ?? 0, 3: best.get(`${topic}:3`) ?? 0 };
}

/** Kunlar bo'yicha javoblar soni (Toshkent vaqti) — bugungi son va ketma-ket kunlar seriyasi */
async function activityDays(studentId: Id, course: PracticeCourseId, now = new Date()) {
  const since = new Date(now.getTime() - 60 * 86_400_000);
  const rows = await PracticeAttempt.aggregate<{ _id: string; n: number }>([
    { $match: { studentId: oid(studentId), course, updatedAt: { $gte: since } } },
    { $unwind: "$items" },
    { $match: { "items.answeredAt": { $gte: since } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$items.answeredAt", timezone: "Asia/Tashkent" } }, n: { $sum: 1 } } },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r.n]));
  const todayKey = toDateKey(now);
  let streak = 0;
  // Bugun hali ishlamagan bo'lsa, seriya kechagidan hisoblanadi (bugun uzilmagan)
  let key = byDay.has(todayKey) ? todayKey : addDaysToKey(todayKey, -1);
  while (byDay.has(key)) {
    streak++;
    key = addDaysToKey(key, -1);
  }
  return { today: byDay.get(todayKey) ?? 0, streak };
}

function attemptTitle(course: PracticeCourseId, a: Pick<IPracticeAttempt, "kind" | "topic" | "level">): string {
  if (a.kind === "stage" && a.topic) {
    const t = findTopic(course, a.topic);
    return `${t ? `${t.emoji} ${t.title}` : a.topic} · ${a.level ? LEVEL_LABELS[a.level as PracticeLevel] : ""}`;
  }
  if (a.kind === "review") return "🔁 Xatolar ustida ishlash";
  if (a.kind === "mix") return "🎲 Aralash mashq";
  return "🎓 Imtihon sinovi";
}

export function summarize(course: PracticeCourseId, a: IPracticeAttempt): AttemptSummary {
  const answered = a.items.filter((i) => i.given !== null).length;
  return {
    id: String(a._id),
    kind: a.kind,
    title: attemptTitle(course, a),
    status: a.status,
    correct: a.status === "finished" ? a.correctCount : a.kind === "exam" ? 0 : a.items.filter((i) => i.correct).length,
    answered,
    total: a.items.length,
    score: a.score,
    stars: a.stars,
    coins: a.coins,
    at: (a.finishedAt ?? a.startedAt).toISOString(),
  };
}

// ---------- Bosh sahifa (hub) ----------

export async function getHub(studentId: Id, course: PracticeCourse, now = new Date()): Promise<PracticeHub> {
  await ready();
  await finishExpiredExams(studentId, now);
  const [settings, counts, stats, best, activity, attempts, dueCount] = await Promise.all([
    getPracticeSettings(),
    questionCounts(course.id),
    topicStats(studentId, course.id, now),
    bestStars(studentId, course.id),
    activityDays(studentId, course.id, now),
    PracticeAttempt.find({ studentId: oid(studentId), course: course.id, abandoned: { $ne: true } })
      .sort({ startedAt: -1 })
      .limit(40)
      .lean<IPracticeAttempt[]>(),
    activeQuestionIds(course.id).then((active) => PracticeProgress.countDocuments({ studentId: oid(studentId), course: course.id, dueAt: { $lte: now }, questionId: { $in: active } })),
  ]);

  const topicStatList: TopicStat[] = [...stats.values()].map((s) => ({ topic: s._id, answered: s.answered, correct: s.correct }));
  const chapters = topicsByChapter(course).map((ch) => ({
    chapter: ch.chapter,
    topics: ch.topics.map<HubTopic>((t) => {
      const s = stats.get(t.id);
      return {
        id: t.id,
        title: t.title,
        short: t.short,
        emoji: t.emoji,
        summary: t.summary,
        counts: counts.map.get(t.id) ?? emptyLevels(),
        stars: starsOf(best, t.id),
        answered: s?.answered ?? 0,
        correct: s?.correct ?? 0,
        score: topicScore(s ? { topic: t.id, answered: s.answered, correct: s.correct } : undefined),
        due: s?.due ?? 0,
      };
    }),
  }));

  // Keyingi tavsiya: tartib bo'yicha birinchi hali o'tilmagan (yulduzsiz) ochiq bosqich
  let next: PracticeHub["next"] = null;
  outer: for (const t of course.topics) {
    const st = starsOf(best, t.id);
    for (const level of LEVELS) {
      if (st[level] < 1 && isLevelUnlocked(level, st) && (counts.map.get(t.id)?.[level] ?? 0) > 0) {
        next = { topic: t.id, level };
        break outer;
      }
    }
  }

  const seen = topicStatList.reduce((s, t) => s + t.answered, 0);
  const correct = topicStatList.reduce((s, t) => s + t.correct, 0);
  const finishedExams = attempts.filter((a) => a.kind === "exam" && a.status === "finished");
  const weakTopics = topicStatList
    .filter((t) => t.answered >= 3)
    .map((t) => ({ id: t.topic, acc: t.correct / t.answered }))
    .filter((t) => t.acc < 0.75)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3)
    .map((t) => t.id);

  const ready100 = readiness(
    course.topics.map((t) => t.id),
    topicStatList
  );
  // Tayyorlik bosqichlari (30/50/70/100%): allaqachon yetganlar ham oladi (har biri bir marta) — «Testlar» ochilganda
  if (ready100 >= READY_TIERS[0].pct) await maybeAwardReadyBonus(studentId, course.id).catch((error) => console.error("Ready bonus error:", error));
  const readyTiers = await readyTiersFor(studentId).catch(() => READY_TIERS.map((t) => ({ pct: t.pct, coin: t.coin, got: false })));

  return {
    course: { id: course.id, title: course.title, examTitle: course.examTitle },
    settings,
    chapters,
    readiness: ready100,
    readyTiers,
    readyOpen: readyTiersOpen(),
    readyPenalty: readyPenaltyPending() && ready100 < READY_PENALTY.pct ? { pct: READY_PENALTY.pct, coin: READY_PENALTY.coin, deadline: READY_PENALTY.deadline.toISOString() } : null,
    totalQuestions: counts.total,
    seenQuestions: seen,
    accuracy: accuracyPct(correct, seen),
    today: activity.today,
    dailyGoal: DAILY_GOAL,
    streak: activity.streak,
    dueCount,
    active: attempts.filter((a) => a.status === "active").map((a) => summarize(course.id, a)),
    recent: attempts
      .filter((a) => a.status === "finished")
      .slice(0, 8)
      .map((a) => summarize(course.id, a)),
    exams: finishedExams.slice(0, 6).map((a) => ({ id: String(a._id), score: a.score, at: (a.finishedAt ?? a.startedAt).toISOString() })),
    bestExam: finishedExams.length ? Math.max(...finishedExams.map((a) => a.score)) : null,
    next,
    weakTopics,
    doneToday: [...new Set(attempts.filter((a) => a.status === "finished" && a.finishedAt && toDateKey(a.finishedAt) === toDateKey(now)).map((a) => a.kind))],
    examDaysLeft: daysUntil(settings.examDate, now),
    examThisWeek: finishedExams.some((a) => now.getTime() - (a.finishedAt ?? a.startedAt).getTime() < 7 * 86_400_000),
  };
}

/** Imtihongacha qolgan kunlar (Toshkent sanasi bo'yicha); sana yo'q yoki o'tgan bo'lsa — null */
export function daysUntil(examDate: string, now = new Date()): number | null {
  if (!examDate) return null;
  const d = Math.round((dateFromKey(examDate).getTime() - dateFromKey(toDateKey(now)).getTime()) / 86_400_000);
  return Number.isFinite(d) && d >= 0 ? d : null;
}

// ---------- Mashqni boshlash ----------

export interface StartInput {
  kind: PracticeAttemptKind;
  topic?: string | null;
  level?: number | null;
}

type QDoc = Pick<IPracticeQuestion, "_id" | "topic" | "level" | "type"> & { options: string[] };

async function candidatesFor(studentId: Id, filter: Record<string, unknown>) {
  const qs = await PracticeQuestion.find({ ...filter, active: true }).select("_id topic level type options").lean<QDoc[]>();
  const prog = await PracticeProgress.find({ studentId: oid(studentId), questionId: { $in: qs.map((q) => q._id) } })
    .select("questionId lastCorrect")
    .lean<{ questionId: mongoose.Types.ObjectId; lastCorrect: boolean }[]>();
  const p = new Map(prog.map((x) => [String(x.questionId), x.lastCorrect]));
  const byId = new Map(qs.map((q) => [String(q._id), q]));
  const cands = qs.map<Candidate & { level: PracticeLevel; type: string }>((q) => ({
    id: String(q._id),
    topic: q.topic,
    fresh: !p.has(String(q._id)),
    weak: p.get(String(q._id)) === false,
    level: q.level,
    type: q.type,
  }));
  return { cands, byId };
}

function itemFor(q: QDoc): IPracticeItem {
  return {
    questionId: q._id,
    topic: q.topic,
    order: q.type === "choice" ? optionOrder(q.options.length) : [],
    given: null,
    correct: null,
    answeredAt: null,
  };
}

/** Yangi mashq boshlanganda eski (imtihondan boshqa) tugallanmaganlari yopiladi */
async function closeOtherActive(studentId: Id, course: PracticeCourseId) {
  const actives = await PracticeAttempt.find({ studentId: oid(studentId), course, status: "active", kind: { $ne: "exam" } })
    .select("_id items.given")
    .lean<{ _id: mongoose.Types.ObjectId; items: { given: string | null }[] }[]>();
  const empty = actives.filter((a) => a.items.every((i) => i.given === null)).map((a) => a._id);
  const started = actives.filter((a) => a.items.some((i) => i.given !== null)).map((a) => a._id);
  if (empty.length) await PracticeAttempt.deleteMany({ _id: { $in: empty }, status: "active" });
  if (started.length)
    await PracticeAttempt.updateMany({ _id: { $in: started }, status: "active" }, { $set: { status: "finished", abandoned: true, finishedAt: new Date() } });
}

export async function startAttempt(studentId: Id, groupId: Id | null, course: PracticeCourse, input: StartInput): Promise<{ id: string }> {
  await ready();
  const settings = await getPracticeSettings();
  if (!settings.enabled) throw new PracticeError("Testlar bo'limi hozircha yopiq");
  const sid = oid(studentId);
  const kind = input.kind;
  if (!["stage", "review", "mix", "exam"].includes(kind)) throw new PracticeError("Noto'g'ri mashq turi");

  let topic: string | null = null;
  let level: PracticeLevel | null = null;
  if (kind === "stage") {
    topic = typeof input.topic === "string" ? input.topic : null;
    level = [1, 2, 3].includes(Number(input.level)) ? (Number(input.level) as PracticeLevel) : null;
    if (!topic || !findTopic(course.id, topic) || !level) throw new PracticeError("Mavzu topilmadi");
    const best = await bestStars(sid, course.id);
    if (!isLevelUnlocked(level, starsOf(best, topic))) throw new PracticeError("Bu daraja hali yopiq: avval oldingi darajadan kamida 1 yulduz oling");
  }

  // Xuddi shu mashq tugallanmagan bo'lsa — davom ettiriladi
  const same = await PracticeAttempt.findOne({ studentId: sid, course: course.id, status: "active", kind, topic, level }).select("_id deadline").lean();
  if (same && (kind !== "exam" || !same.deadline || same.deadline.getTime() + EXAM_GRACE_MS > Date.now())) return { id: String(same._id) };
  if (kind === "exam") await finishExpiredExams(sid);
  else await closeOtherActive(sid, course.id);

  let picked: string[] = [];
  let byId: Map<string, QDoc>;
  if (kind === "stage") {
    const r = await candidatesFor(sid, { course: course.id, topic });
    byId = r.byId;
    const primary = r.cands.filter((c) => c.level === level);
    picked = pickForStage(primary, STAGE_SIZE);
    if (picked.length < STAGE_SIZE) {
      // Darajada savol kam bo'lsa — qo'shni darajadan to'ldiriladi
      const others = r.cands.filter((c) => c.level !== level).sort((a, b) => Math.abs(a.level - level!) - Math.abs(b.level - level!));
      const near = others.filter((c) => Math.abs(c.level - level!) === 1);
      picked.push(...pickForStage(near.length ? near : others, STAGE_SIZE - picked.length));
    }
  } else if (kind === "review") {
    const due = await PracticeProgress.find({ studentId: sid, course: course.id, dueAt: { $lte: new Date() }, questionId: { $in: await activeQuestionIds(course.id) } })
      .sort({ box: 1, dueAt: 1 })
      .limit(60)
      .select("questionId box")
      .lean<{ questionId: mongoose.Types.ObjectId; box: number }[]>();
    const qs = await PracticeQuestion.find({ _id: { $in: due.map((d) => d.questionId) }, active: true })
      .select("_id topic level type options")
      .lean<QDoc[]>();
    byId = new Map(qs.map((q) => [String(q._id), q]));
    // Avval xato qilinganlar (0-quti), keyin vaqti kelganlar
    const box0 = shuffled(due.filter((d) => d.box === 0 && byId.has(String(d.questionId))));
    const rest = shuffled(due.filter((d) => d.box > 0 && byId.has(String(d.questionId))));
    picked = [...box0, ...rest].slice(0, REVIEW_SIZE).map((d) => String(d.questionId));
    if (!picked.length) throw new PracticeError("Takrorlash uchun savol yo'q — barcha xatolar tuzatilgan! 🎉");
  } else if (kind === "mix") {
    const stats = await topicStats(sid, course.id);
    const touched = course.topics
      .map((t) => ({ id: t.id, s: stats.get(t.id) }))
      .filter((t) => t.s && t.s.answered > 0)
      .sort((a, b) => a.s!.correct / a.s!.answered - b.s!.correct / b.s!.answered);
    const topics = touched.length >= 3 ? touched.slice(0, 4).map((t) => t.id) : course.topics.map((t) => t.id);
    const r = await candidatesFor(sid, { course: course.id, topic: { $in: topics } });
    byId = r.byId;
    picked = pickSpread(r.cands, MIX_SIZE);
  } else {
    const r = await candidatesFor(sid, { course: course.id });
    byId = r.byId;
    const choice = r.cands.filter((c) => c.type === "choice");
    const strong = choice.filter((c) => c.level >= 2);
    picked = pickSpread(strong.length >= EXAM_CHOICE ? strong : choice, EXAM_CHOICE);
    picked.push(...pickSpread(r.cands.filter((c) => c.type === "text"), EXAM_TEXT));
  }
  if (!picked.length) throw new PracticeError("Bu bo'limda hali savollar yo'q");

  const items = picked.map((id) => itemFor(byId.get(id)!));
  const now = new Date();
  const doc = await PracticeAttempt.create({
    studentId: sid,
    groupId: groupId ? oid(groupId) : null,
    course: course.id,
    kind,
    topic,
    level,
    status: "active",
    items,
    startedAt: now,
    deadline: kind === "exam" ? new Date(now.getTime() + EXAM_MINUTES * 60_000) : null,
    total: items.length,
  });
  return { id: String(doc._id) };
}

// ---------- Ko'rinish ----------

type QFull = Pick<IPracticeQuestion, "_id" | "topic" | "level" | "type" | "prompt" | "options" | "correctIndex" | "answers" | "explanation" | "tip">;

async function questionsOf(a: IPracticeAttempt): Promise<Map<string, QFull>> {
  const qs = await PracticeQuestion.find({ _id: { $in: a.items.map((i) => i.questionId) } })
    .select("_id topic level type prompt options correctIndex answers explanation tip")
    .lean<QFull[]>();
  return new Map(qs.map((q) => [String(q._id), q]));
}

/**
 * Variantlar ko'rsatilish tartibi. Variantlar soni o'zgargan bo'lsa (bank yangilangan yoki mentor tahrirlagan) — saqlangan
 * tartib yaroqsiz: savolga bog'liq barqaror aralash tartib beriladi (asl tartibda to'g'ri javob doim birinchi turardi).
 */
function orderOf(q: Pick<QFull, "options">, item: IPracticeItem): number[] {
  const n = q.options.length;
  const o = item.order;
  if (o.length === n && new Set(o).size === n && o.every((x) => x >= 0 && x < n)) return o;
  return seededShuffle(Array.from({ length: n }, (_, i) => i), `order:${String(item.questionId)}`);
}

function feedbackFor(q: QFull, item: IPracticeItem): PracticeFeedback {
  if (q.type === "choice") {
    const shown = orderOf(q, item).indexOf(q.correctIndex);
    return {
      correct: Boolean(item.correct),
      correctIndex: shown >= 0 ? shown : undefined,
      correctText: q.options[q.correctIndex] ?? "",
      explanation: q.explanation,
      ...(q.tip ? { tip: q.tip } : {}),
    };
  }
  return { correct: Boolean(item.correct), correctText: q.answers[0] ?? "", explanation: q.explanation, ...(q.tip ? { tip: q.tip } : {}) };
}

function displayGiven(q: QFull | undefined, item: IPracticeItem): number | string | null {
  if (item.given === null) return null;
  if (q?.type === "choice") {
    const shown = orderOf(q, item).indexOf(Number(item.given));
    return shown >= 0 ? shown : null;
  }
  return item.given;
}

function byTopicOf(a: IPracticeAttempt): TopicResult[] {
  const m = new Map<string, TopicResult>();
  for (const it of a.items) {
    const r = m.get(it.topic) ?? { topic: it.topic, correct: 0, total: 0 };
    r.total++;
    if (it.correct) r.correct++;
    m.set(it.topic, r);
  }
  return [...m.values()];
}

export function buildView(course: PracticeCourseId, a: IPracticeAttempt, qs: Map<string, QFull>, now = new Date()): RunnerView {
  const finished = a.status === "finished";
  const showFeedback = (it: IPracticeItem) => finished || (a.kind !== "exam" && it.given !== null);
  const questions = a.items.map<RunnerQuestion>((it, index) => {
    const q = qs.get(String(it.questionId));
    const topic = findTopic(course, it.topic);
    if (!q) {
      return {
        index,
        topic: it.topic,
        topicTitle: topic?.title ?? it.topic,
        level: 1,
        type: "text",
        prompt: "Bu savol mentor tomonidan o'chirilgan.",
        options: [],
        given: it.given,
        feedback: finished ? { correct: Boolean(it.correct), correctText: "—", explanation: "" } : null,
      };
    }
    return {
      index,
      topic: it.topic,
      topicTitle: topic?.title ?? it.topic,
      level: q.level,
      type: q.type,
      prompt: q.prompt,
      options: q.type === "choice" ? orderOf(q, it).map((o) => q.options[o] ?? "") : [],
      given: displayGiven(q, it),
      feedback: showFeedback(it) ? feedbackFor(q, it) : null,
    };
  });
  let result: ResultView | null = null;
  if (finished) {
    const byTopic = byTopicOf(a);
    const stored = a.advice as ResultView["advice"] | null;
    result = {
      correct: a.correctCount,
      total: a.items.length,
      score: a.score,
      stars: a.stars,
      coins: a.coins,
      passed: a.kind === "exam" ? a.score >= EXAM_PASS : null,
      byTopic: byTopic.map((t) => {
        const tp = findTopic(course, t.topic);
        return { ...t, title: tp?.title ?? t.topic, emoji: tp?.emoji ?? "📘" };
      }),
      advice: stored && stored.source === "ai" ? stored : ruleAdvice(course, a.kind, byTopic, a.score),
      hasAiAdvice: Boolean(stored && stored.source === "ai"),
    };
  }
  return {
    id: String(a._id),
    kind: a.kind,
    title: attemptTitle(course, a),
    topic: a.topic,
    level: a.level,
    status: a.status,
    deadline: a.deadline ? a.deadline.toISOString() : null,
    serverNow: now.toISOString(),
    questions,
    result,
  };
}

async function loadOwn(studentId: Id, attemptId: string): Promise<IPracticeAttempt> {
  if (!mongoose.isValidObjectId(attemptId)) throw new PracticeError("Mashq topilmadi");
  const a = await PracticeAttempt.findOne({ _id: oid(attemptId), studentId: oid(studentId) }).lean<IPracticeAttempt | null>();
  if (!a) throw new PracticeError("Mashq topilmadi");
  return a;
}

export async function getAttemptView(studentId: Id, attemptId: string, now = new Date()): Promise<RunnerView> {
  await ready();
  let a = await loadOwn(studentId, attemptId);
  if (a.status === "active" && a.kind === "exam" && a.deadline && a.deadline.getTime() + EXAM_GRACE_MS < now.getTime()) {
    await finishAttempt(studentId, attemptId);
    a = await loadOwn(studentId, attemptId);
  }
  return buildView(a.course, a, await questionsOf(a), now);
}

// ---------- Javob ----------

async function recordProgress(studentId: Id, course: PracticeCourseId, entries: { questionId: mongoose.Types.ObjectId; topic: string; correct: boolean }[], now = new Date()) {
  if (!entries.length) return;
  const sid = oid(studentId);
  const existing = await PracticeProgress.find({ studentId: sid, questionId: { $in: entries.map((e) => e.questionId) } })
    .select("questionId box")
    .lean<{ questionId: mongoose.Types.ObjectId; box: number }[]>();
  const boxes = new Map(existing.map((e) => [String(e.questionId), e.box]));
  await PracticeProgress.bulkWrite(
    entries.map((e) => {
      const nb = nextBox(boxes.get(String(e.questionId)) ?? 0, e.correct, now);
      return {
        updateOne: {
          filter: { studentId: sid, questionId: e.questionId },
          update: {
            $set: { course, topic: e.topic, box: nb.box, dueAt: nb.dueAt, lastCorrect: e.correct, lastAt: now },
            $inc: { seen: 1, correct: e.correct ? 1 : 0, wrong: e.correct ? 0 : 1 },
          },
          upsert: true,
        },
      };
    }),
    { ordered: false }
  );
}

/** Javobni tekshirish: variantli — ko'rsatilgan o'rin raqami, yozma — matn */
function check(q: QFull, item: IPracticeItem, answer: unknown): { given: string; correct: boolean } {
  if (q.type === "choice") {
    const shown = Number(answer);
    const order = orderOf(q, item);
    if (!Number.isInteger(shown) || shown < 0 || shown >= order.length) throw new PracticeError("Variantni tanlang");
    const original = order[shown];
    return { given: String(original), correct: original === q.correctIndex };
  }
  const text = typeof answer === "string" ? answer.trim().slice(0, 300) : "";
  if (!text) throw new PracticeError("Javobni yozing");
  return { given: text, correct: isTextAnswerCorrect(text, q.answers) };
}

export async function answerQuestion(studentId: Id, attemptId: string, index: number, answer: unknown, now = new Date()): Promise<AnswerResult> {
  await ready();
  const a = await loadOwn(studentId, attemptId);
  if (a.status !== "active") throw new PracticeError("Bu mashq yakunlangan");
  if (!Number.isInteger(index) || index < 0 || index >= a.items.length) throw new PracticeError("Savol topilmadi");
  const total = a.items.length;
  if (a.kind === "exam" && a.deadline && a.deadline.getTime() + EXAM_GRACE_MS < now.getTime()) {
    await finishAttempt(studentId, attemptId);
    return { saved: false, feedback: null, answered: a.items.filter((i) => i.given !== null).length, total, expired: true };
  }
  const item = a.items[index];
  const q = (await PracticeQuestion.findById(item.questionId)
    .select("_id topic level type prompt options correctIndex answers explanation tip")
    .lean<QFull | null>()) as QFull | null;
  if (!q) throw new PracticeError("Savol o'chirilgan — keyingisiga o'ting");
  const res = check(q, item, answer);
  const path = `items.${index}`;

  if (a.kind === "exam") {
    // Imtihonda javobni yakunlaguncha o'zgartirish mumkin; to'g'riligi yakunda hisoblanadi va ko'rsatiladi
    const r = await PracticeAttempt.updateOne(
      { _id: a._id, status: "active" },
      { $set: { [`${path}.given`]: res.given, [`${path}.correct`]: res.correct, [`${path}.answeredAt`]: now } }
    );
    if (!r.modifiedCount && !r.matchedCount) throw new PracticeError("Bu mashq yakunlangan");
    const answered = a.items.filter((i, k) => i.given !== null || k === index).length;
    return { saved: true, feedback: null, answered, total };
  }

  // Mashqda javob bir marta: parallel ikki bosish bitta natija beradi.
  // `null` emas, `$type: "null"`: massivda "items.0.given" elementlarning yo'q "0" maydoniga ham mos kelib qolardi
  const r = await PracticeAttempt.updateOne(
    { _id: a._id, status: "active", [`${path}.given`]: { $type: "null" } },
    { $set: { [`${path}.given`]: res.given, [`${path}.correct`]: res.correct, [`${path}.answeredAt`]: now }, $inc: { correctCount: res.correct ? 1 : 0 } }
  );
  if (!r.modifiedCount) {
    const fresh = await loadOwn(studentId, attemptId);
    const it = fresh.items[index];
    if (it.given === null) throw new PracticeError("Bu mashq yakunlangan");
    return { saved: false, feedback: feedbackFor(q, it), answered: fresh.items.filter((i) => i.given !== null).length, total };
  }
  await recordProgress(studentId, a.course, [{ questionId: item.questionId, topic: item.topic, correct: res.correct }], now);
  const answered = a.items.filter((i, k) => i.given !== null || k === index).length;
  return { saved: true, feedback: feedbackFor(q, { ...item, ...res, answeredAt: now }), answered, total };
}

// ---------- Yakunlash va mukofot ----------

async function practiceCoinsToday(studentId: Id, now = new Date()): Promise<number> {
  const from = dateFromKey(toDateKey(now));
  const rows = await CoinLedger.aggregate<{ s: number }>([
    { $match: { studentId: oid(studentId), type: "practice", amount: { $gt: 0 }, createdAt: { $gte: from }, idempotencyKey: { $not: /^practice-exam:/ } } },
    { $group: { _id: null, s: { $sum: "$amount" } } },
  ]);
  return rows[0]?.s ?? 0;
}

export async function finishAttempt(studentId: Id, attemptId: string, now = new Date()): Promise<RunnerView> {
  await ready();
  const own = await loadOwn(studentId, attemptId);
  // Holatni atomik o'zgartirish: ikki marta bosilsa ham mukofot bir marta
  const a = await PracticeAttempt.findOneAndUpdate(
    { _id: own._id, status: "active" },
    { $set: { status: "finished", finishedAt: now } },
    { returnDocument: "after" }
  ).lean<IPracticeAttempt | null>();
  if (!a) return getAttemptView(studentId, attemptId, now);

  const qs = await questionsOf(a);
  // Imtihonda to'g'rilik qayta hisoblanadi (mentor savolni tuzatgan bo'lishi mumkin)
  if (a.kind === "exam") {
    for (const it of a.items) {
      const q = qs.get(String(it.questionId));
      if (it.given === null || !q) continue;
      it.correct = q.type === "choice" ? Number(it.given) === q.correctIndex : isTextAnswerCorrect(it.given, q.answers);
    }
  }
  const correct = a.items.filter((i) => i.correct).length;
  const total = a.items.length;
  const typed = a.items.map((it) => ({ type: (qs.get(String(it.questionId))?.type ?? "choice") as "choice" | "text", correct: it.correct }));
  const score = a.kind === "exam" ? examScore(typed) : accuracyPct(correct, total);
  const stars = a.kind === "stage" ? starsFor(correct, total) : 0;

  if (a.kind === "exam") {
    await recordProgress(
      studentId,
      a.course,
      a.items.filter((i) => i.given !== null).map((i) => ({ questionId: i.questionId, topic: i.topic, correct: Boolean(i.correct) })),
      now
    );
  }

  // Mukofotlar
  const settings = await getPracticeSettings();
  let coins = 0;
  const sid = String(studentId);
  if (a.kind === "stage" && a.topic && a.level && stars > 0 && settings.coinsPerStar > 0) {
    const prev = (await bestStars(studentId, a.course, a._id)).get(`${a.topic}:${a.level}`) ?? 0;
    let left = settings.dailyCoinCap - (await practiceCoinsToday(studentId, now));
    for (let s = prev + 1; s <= stars && left >= settings.coinsPerStar; s++) {
      const r = await awardCoins({
        studentId,
        coin: settings.coinsPerStar,
        type: "practice",
        description: `Testlar: ${attemptTitle(a.course, a)} — ${s}-yulduz`,
        idempotencyKey: `practice-star:${sid}:${a.course}:${a.topic}:${a.level}:${s}`,
        referenceId: a._id,
      });
      if (r.ok && r.applied) {
        coins += settings.coinsPerStar;
        left -= settings.coinsPerStar;
      }
    }
  }
  if (a.kind === "exam" && score >= EXAM_PASS && settings.examCoins > 0) {
    const r = await awardCoins({
      studentId,
      coin: settings.examCoins,
      type: "practice",
      description: `Testlar: imtihon sinovi — ${score} ball`,
      idempotencyKey: `practice-exam:${sid}:${toDateKey(now)}`,
      referenceId: a._id,
    });
    if (r.ok && r.applied) coins += settings.examCoins;
  }

  // 1-chorak imtihoniga tayyorlik bosqichlari (30/50/70/100%) — har biri bir martalik bonus
  coins += await maybeAwardReadyBonus(studentId, a.course).catch((error) => {
    console.error("Ready bonus error:", error);
    return 0;
  });

  const items = a.items.map((i) => ({ ...i }));
  await PracticeAttempt.updateOne(
    { _id: a._id },
    { $set: { items, correctCount: correct, total, score, stars, coins } }
  );
  return getAttemptView(studentId, attemptId, now);
}

/** Vaqti o'tgan imtihon sinovlarini yakunlash */
export async function finishExpiredExams(studentId: Id, now = new Date()) {
  const expired = await PracticeAttempt.find({
    studentId: oid(studentId),
    kind: "exam",
    status: "active",
    deadline: { $lt: new Date(now.getTime() - EXAM_GRACE_MS) },
  })
    .select("_id")
    .lean();
  for (const e of expired) await finishAttempt(studentId, String(e._id), now);
}

// ---------- Maslahat uchun ma'lumot ----------

export async function adviceInputFor(studentId: Id, attemptId: string) {
  await ready();
  const a = await loadOwn(studentId, attemptId);
  if (a.status !== "finished") throw new PracticeError("Avval mashqni yakunlang");
  const qs = await questionsOf(a);
  const stats = await topicStats(studentId, a.course);
  const course = getPracticeCourse(a.course);
  const mistakes = a.items
    .filter((i) => !i.correct)
    .map((i) => qs.get(String(i.questionId)))
    .filter((q): q is QFull => Boolean(q))
    .slice(0, 8)
    .map((q) => ({
      topic: q.topic,
      prompt: q.prompt.replace(/```/g, "").replace(/\s+/g, " ").slice(0, 220),
      correctText: (q.type === "choice" ? q.options[q.correctIndex] : q.answers[0] ?? "").slice(0, 120),
    }));
  return {
    attempt: a,
    input: {
      course: a.course,
      kind: a.kind,
      score: a.score,
      byTopic: byTopicOf(a),
      overall: course.topics
        .map((t) => ({ topic: t.id, score: topicScore(stats.get(t.id) ? { topic: t.id, answered: stats.get(t.id)!.answered, correct: stats.get(t.id)!.correct } : undefined), answered: stats.get(t.id)?.answered ?? 0 }))
        .filter((t) => t.answered > 0),
      mistakes,
    },
  };
}

export async function saveAdvice(attemptId: Id, advice: unknown) {
  await PracticeAttempt.updateOne({ _id: oid(attemptId) }, { $set: { advice } });
}
