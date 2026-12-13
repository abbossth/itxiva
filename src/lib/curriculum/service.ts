import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Quiz } from "@/lib/db/models/quiz.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { DEFAULT_HOMEWORK_COINS } from "@/lib/homework-status";
import { courseForGrade } from "@/lib/practice/courses";
import { currentAcademicYear, isAcademicYear } from "@/lib/settings";
import { addDaysToKey, dateFromKey, isValidSchedule, lessonDaysFrom, type GroupSchedule } from "@/lib/schedule";
import { findPlanLesson, matchPlan, mergeOrder, planFor, quizQuestionsFor } from "./index";
import type { PlanLesson } from "./types";

// 1-chorak rejasi: guruh darslarini qo'llanma bilan solishtirish va yetishmaganlarini qo'shish (faqat serverda).

export const PLAN_QUARTER = 1;

export interface PlanRow {
  key: string;
  chapter: string;
  topic: string;
  title: string;
  konspekt: string;
  homework: string;
  links: { title: string; url: string }[];
  quizCount: number;
  match: null | {
    lessonId: string;
    title: string;
    /** Reja bo'yicha qo'shilgan (aniq) yoki nomi o'xshash (taxminiy) */
    exact: boolean;
    missing: { konspekt: boolean; homework: boolean; quiz: boolean };
  };
}

export interface PlanStatus {
  groupId: string;
  groupName: string;
  courseTitle: string;
  rows: PlanRow[];
  /** Rejaga mos kelmagan mavjud 1-chorak darslari soni */
  otherLessons: number;
}

const hasText = (s: unknown) => typeof s === "string" && s.trim().length > 0;

type LessonLite = {
  _id: mongoose.Types.ObjectId;
  title: string;
  topic?: string;
  planKey?: string | null;
  description?: string;
  date?: Date;
  order: number;
  homework?: { instructions?: string; attachments?: unknown[] } | null;
};

async function loadGroupLessons(groupId: string) {
  const lessons = (await Lesson.find({ groupId, quarter: PLAN_QUARTER })
    .sort({ order: 1, date: 1 })
    .select("title topic planKey description date order homework.instructions homework.attachments materials.urlOrKey")
    .lean()) as unknown as (LessonLite & { materials?: { urlOrKey: string }[] })[];
  const quizzes = await Quiz.find({ lessonId: { $in: lessons.map((l) => l._id) } }).select("lessonId").lean();
  const withQuiz = new Set(quizzes.map((q) => String(q.lessonId)));
  return { lessons, withQuiz };
}

function missingOf(l: LessonLite, withQuiz: Set<string>) {
  return {
    konspekt: !hasText(l.description),
    homework: !hasText(l.homework?.instructions) && (l.homework?.attachments?.length ?? 0) === 0,
    quiz: !withQuiz.has(String(l._id)),
  };
}

export async function getPlanStatus(groupId: string): Promise<PlanStatus | null> {
  if (!mongoose.isValidObjectId(groupId)) return null;
  await connectToDatabase();
  const group = await Group.findById(groupId).select("name grade").lean();
  if (!group) return null;
  const course = courseForGrade(group.grade);
  if (!course) return null;
  const plan = planFor(course.id);

  const { lessons, withQuiz } = await loadGroupLessons(groupId);
  const byId = new Map(lessons.map((l) => [String(l._id), l]));
  const matches = matchPlan(
    plan.lessons,
    lessons.map((l) => ({ id: String(l._id), title: l.title, topic: l.topic, planKey: l.planKey }))
  );

  const rows: PlanRow[] = plan.lessons.map((p) => {
    const m = matches.get(p.key);
    const l = m ? byId.get(m.lessonId) : undefined;
    return {
      key: p.key,
      chapter: p.chapter,
      topic: p.topic,
      title: p.title,
      konspekt: p.konspekt,
      homework: p.homework,
      links: p.links,
      quizCount: p.quizSize,
      match: m && l ? { lessonId: m.lessonId, title: l.title, exact: m.exact, missing: missingOf(l, withQuiz) } : null,
    };
  });
  const matched = new Set([...matches.values()].map((m) => m.lessonId));

  return {
    groupId,
    groupName: group.name,
    courseTitle: plan.title,
    rows,
    otherLessons: lessons.filter((l) => !matched.has(String(l._id))).length,
  };
}

export interface ApplyPlanInput {
  groupId: string;
  /** Yangi qo'shiladigan reja darslari */
  add: string[];
  /** Mavjud darsning yetishmagan qismlarini to'ldirish */
  fill: { key: string; lessonId: string }[];
  publish: boolean;
  openQuiz: boolean;
  openHomework: boolean;
}

export interface ApplyPlanResult {
  added: number;
  filled: number;
  quizzes: number;
}

function homeworkDoc(p: PlanLesson, open: boolean) {
  return { isEnabled: open, instructions: p.homework, attachments: [], dueAt: null, coinsReward: DEFAULT_HOMEWORK_COINS };
}

async function createQuiz(course: Parameters<typeof quizQuestionsFor>[0], p: PlanLesson, lessonId: mongoose.Types.ObjectId, open: boolean) {
  const questions = quizQuestionsFor(course, p.key);
  if (questions.length === 0) return false;
  await Quiz.create({
    lessonId,
    title: p.homework ? `${p.title} — test` : p.title,
    description: "Dars bo'yicha bilimingizni tekshiring.",
    questions,
    isPublished: open,
    passingScore: 60,
  });
  return true;
}

/** Guruh jadvali bo'yicha 1-chorak dars kunlari (2-sentabrdan); jadval bo'lmasa — haftada uch marta */
function q1Slots(schedule: GroupSchedule | null | undefined, academicYear: string | undefined, count: number): Date[] {
  const year = (isAcademicYear(academicYear) ? academicYear : currentAcademicYear()).slice(0, 4);
  const startKey = `${year}-09-02`;
  const valid = isValidSchedule(schedule);
  const keys = valid ? lessonDaysFrom(schedule, startKey, count) : [];
  while (keys.length < count) keys.push(addDaysToKey(startKey, Math.floor(keys.length / 3) * 7 + (keys.length % 3) * 2));
  return keys.map((k) => dateFromKey(k, valid ? schedule!.startTime : "08:00"));
}

const linkMaterials = (p: PlanLesson) => p.links.map((l) => ({ type: "link" as const, title: l.title, urlOrKey: l.url }));

export async function applyPlan(actorId: string, input: ApplyPlanInput): Promise<ApplyPlanResult> {
  await connectToDatabase();
  const group = await Group.findById(input.groupId).select("grade schedule academicYear").lean();
  if (!group) throw new Error("Guruh topilmadi");
  const course = courseForGrade(group.grade);
  if (!course) throw new Error("Bu sinf uchun qo'llanma rejasi yo'q");
  const plan = planFor(course.id);

  const { lessons, withQuiz } = await loadGroupLessons(input.groupId);
  const byId = new Map(lessons.map((l) => [String(l._id), l]));
  const takenKeys = new Set(lessons.map((l) => l.planKey).filter(Boolean) as string[]);

  let added = 0;
  let filled = 0;
  let quizzes = 0;

  // 1) Mavjud darslarni to'ldirish (faqat bo'sh qismlar; borini o'zgartirmaydi)
  const anchors = new Map<string, string>();
  for (const l of lessons) if (l.planKey) anchors.set(l.planKey, String(l._id));
  for (const f of input.fill) {
    const p = findPlanLesson(course.id, f.key);
    const l = byId.get(f.lessonId);
    if (!p || !l) continue;
    const miss = missingOf(l, withQuiz);
    const $set: Record<string, unknown> = {};
    if (miss.konspekt) $set.description = p.konspekt;
    if (miss.homework && p.homework) $set.homework = homeworkDoc(p, input.openHomework);
    const filling = Object.keys($set).length > 0 || miss.quiz;
    if (filling && !hasText(l.topic)) $set.topic = p.topic;
    // To'liq darsga faqat reja kaliti yoziladi (keyingi safar aniq taniladi); havolalar to'ldirilganda qo'shiladi
    if (!l.planKey && !takenKeys.has(p.key)) {
      $set.planKey = p.key;
      takenKeys.add(p.key);
    }
    const have = new Set((l.materials ?? []).map((m) => m.urlOrKey));
    const newLinks = filling ? linkMaterials(p).filter((m) => !have.has(m.urlOrKey)) : [];
    const update: Record<string, unknown> = {};
    if (Object.keys($set).length) update.$set = $set;
    if (newLinks.length) update.$push = { materials: { $each: newLinks } };
    if (Object.keys(update).length) await Lesson.updateOne({ _id: l._id }, update);
    if (miss.quiz && (await createQuiz(course.id, p, l._id, input.openQuiz))) quizzes++;
    if (filling) filled++;
    anchors.set(p.key, String(l._id));
  }

  // 2) Yangi darslar: reja tartibida mavjudlari orasiga
  const adding = new Set(input.add.filter((k) => !takenKeys.has(k) && findPlanLesson(course.id, k)));
  if (adding.size > 0) {
    // Taxminiy moslik ham joylashtirish uchun tayanch bo'ladi
    const guess = matchPlan(
      plan.lessons,
      lessons.map((l) => ({ id: String(l._id), title: l.title, topic: l.topic, planKey: l.planKey }))
    );
    for (const [key, m] of guess) if (!anchors.has(key)) anchors.set(key, m.lessonId);

    const seq = mergeOrder(
      plan.lessons.map((p) => p.key),
      lessons.map((l) => String(l._id)),
      anchors,
      adding
    );
    const slots = q1Slots(group.schedule, group.academicYear, plan.lessons.length);
    const planIndex = new Map(plan.lessons.map((p, i) => [p.key, i]));
    // Sana: guruh jadvalidagi 1-chorak dars kunlaridan rejadagi o'rniga mosi; atrofdagi mavjud darslar sanasi oralig'ida
    const dateOf = (i: number, key: string): Date => {
      let lo: Date | undefined;
      let hi: Date | undefined;
      for (let j = i - 1; j >= 0 && !lo; j--) lo = byId.get(seq[j])?.date;
      for (let j = i + 1; j < seq.length && !hi; j++) hi = byId.get(seq[j])?.date;
      let d = slots[planIndex.get(key) ?? 0];
      if (lo && d.getTime() < new Date(lo).getTime()) d = new Date(lo);
      if (hi && d.getTime() > new Date(hi).getTime()) d = new Date(hi);
      return d;
    };

    const idOf = new Map<string, string>();
    for (let i = 0; i < seq.length; i++) {
      const token = seq[i];
      if (!token.startsWith("new:")) continue;
      const p = findPlanLesson(course.id, token.slice(4))!;
      try {
        const lesson = await Lesson.create({
          groupId: input.groupId,
          quarter: PLAN_QUARTER,
          order: i + 1,
          title: p.title,
          topic: p.topic,
          description: p.konspekt,
          date: dateOf(i, p.key),
          isPublished: input.publish,
          materials: linkMaterials(p),
          homework: p.homework ? homeworkDoc(p, input.openHomework) : null,
          planKey: p.key,
          // O'tgan chorak darsi: dars kuni avtomatik ochilmaydi (vazifasiga muddat qo'yilib, jarima tushmasin) —
          // o'quvchilarga ko'rsatishni mentor o'zi hal qiladi
          autoPublishedAt: new Date(),
        });
        idOf.set(token, String(lesson._id));
        added++;
        if (await createQuiz(course.id, p, lesson._id, input.openQuiz)) quizzes++;
      } catch (e) {
        // Parallel bosishda shu kalit allaqachon qo'shilgan — o'tkazib yuboriladi
        if ((e as { code?: number }).code !== 11000) throw e;
      }
    }

    // Tartib raqamlari: yangi qo'shilganlar bilan birga 1, 2, 3 ...
    // (yaratilmay qolgan dars bo'lsa, raqamlar bo'shliqsiz qoladi)
    const ops: mongoose.AnyBulkWriteOperation[] = [];
    let n = 0;
    seq.forEach((token, i) => {
      const id = token.startsWith("new:") ? idOf.get(token) : token;
      if (!id) return;
      n++;
      const current = byId.get(id)?.order ?? i + 1;
      if (current !== n) ops.push({ updateOne: { filter: { _id: new mongoose.Types.ObjectId(id) }, update: { $set: { order: n } } } });
    });
    if (ops.length) await Lesson.bulkWrite(ops, { ordered: false });
  }

  await AuditLog.create({
    actorId,
    action: "APPLY_LESSON_PLAN",
    details: { groupId: input.groupId, course: course.id, added, filled, quizzes, publish: input.publish },
  });

  return { added, filled, quizzes };
}
