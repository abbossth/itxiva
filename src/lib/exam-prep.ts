import { getAppSettings } from "@/lib/settings";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Quiz } from "@/lib/db/models/quiz.model";
import { Announcement } from "@/lib/db/models/announcement.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { DEFAULT_HOMEWORK_COINS } from "@/lib/homework-status";
import { courseForGrade } from "@/lib/practice/courses";
import { matchPlan, planFor } from "@/lib/curriculum";

// Imtihonga tayyorgarlik: barcha faol guruhlarning nashr qilingan darslarida vazifa ochiladi (yozilmaganiga — qo'llanma
// rejasidagi yoki takrorlash vazifasi), barcha vazifa muddati bir kunga qo'yiladi, yopiq testlar ochiladi, o'quvchilarga e'lon.

/** Imtihon oldidan topshirish muddati: 2026-yil 28-dekabr, 23:59 (Toshkent) */
export const EXAM_PREP_DUE = new Date("2026-12-28T23:59:00+05:00");
const DUE_LABEL = "28-dekabr, 23:59";
export const EXAM_PREP_TITLE = "Imtihonga tayyorgarlik: barcha vazifa va testlar ochiq 📚";

export function reviewHomework(title: string): string {
  return [
    `Imtihonga tayyorgarlik: «${title}» mavzusini takrorlang.`,
    "1. Mavzuning asosiy tushunchalarini qisqa konspekt qilib yozing (5–7 gap).",
    "2. Darsda ko'rilgan misolni mustaqil qayta bajaring va natijasini (kod, fayl yoki skrinshot) yuboring.",
    "3. Shu mavzu bo'yicha imtihonda tushishi mumkin bo'lgan 3 ta savol tuzib, javobini yozing.",
  ].join("\n");
}

const hasHomework = (h: { instructions?: string; attachments?: unknown[] } | null | undefined) =>
  Boolean(h?.instructions?.trim()) || (h?.attachments?.length ?? 0) > 0;

export interface ExamPrepResult {
  groups: number;
  lessons: number;
  /** Vazifa yozilmagan darslarga qo'shilgani */
  added: number;
  /** Yopiq bo'lib, endi ochilgani */
  opened: number;
  /** Muddati o'zgargani */
  moved: number;
  /** Ochilgan testlar */
  quizzes: number;
  announcementId: string | null;
}

type LessonRow = {
  _id: mongoose.Types.ObjectId;
  groupId: mongoose.Types.ObjectId;
  title: string;
  topic?: string;
  planKey?: string | null;
  quarter: number;
  homework?: { isEnabled?: boolean; instructions?: string; attachments?: unknown[]; dueAt?: Date | null; coinsReward?: number } | null;
};

/** dryRun: faqat sanaydi, hech narsa o'zgartirmaydi */
export async function applyExamPrep(actorId: string, opts: { dryRun?: boolean; announce?: boolean } = {}): Promise<ExamPrepResult> {
  await connectToDatabase();
  const groups = await Group.find({ isActive: true }).select("grade").lean();
  // Imtihon faol chorak bo'yicha: keyingi chorak darslari (oldindan ochilgan bo'lsa ham) olinmaydi
  const { quarter } = await getAppSettings();
  const lessons = (await Lesson.find({ groupId: { $in: groups.map((g) => g._id) }, isPublished: true, quarter: { $lte: quarter } })
    .select("groupId title topic planKey quarter homework")
    .lean()) as unknown as LessonRow[];

  // Qo'llanma rejasidagi vazifa matni (1-chorak darslari reja bilan solishtiriladi)
  const planHomework = new Map<string, string>();
  for (const g of groups) {
    const course = courseForGrade(g.grade);
    if (!course) continue;
    const plan = planFor(course.id);
    const mine = lessons.filter((l) => String(l.groupId) === String(g._id) && l.quarter === 1);
    const matches = matchPlan(
      plan.lessons,
      mine.map((l) => ({ id: String(l._id), title: l.title, topic: l.topic, planKey: l.planKey }))
    );
    for (const p of plan.lessons) {
      const m = matches.get(p.key);
      if (m && p.homework?.trim()) planHomework.set(m.lessonId, p.homework);
    }
  }

  let added = 0;
  let opened = 0;
  let moved = 0;
  const ops: mongoose.AnyBulkWriteOperation[] = [];
  for (const l of lessons) {
    const id = String(l._id);
    if (!hasHomework(l.homework)) {
      added++;
      ops.push({
        updateOne: {
          filter: { _id: l._id },
          update: {
            $set: {
              homework: {
                isEnabled: true,
                instructions: planHomework.get(id) ?? reviewHomework(l.title),
                attachments: [],
                dueAt: EXAM_PREP_DUE,
                coinsReward: l.homework?.coinsReward ?? DEFAULT_HOMEWORK_COINS,
              },
            },
          },
        },
      });
      continue;
    }
    const open = Boolean(l.homework?.isEnabled);
    // Muddat imtihon kunidan keyin (masalan, keyin 29-dekabr / 10-yanvarga surilgan) — qaytarib qisqartirilmaydi
    const sameDue = l.homework?.dueAt && new Date(l.homework.dueAt).getTime() >= EXAM_PREP_DUE.getTime();
    if (open && sameDue) continue;
    if (!open) opened++;
    if (!sameDue) moved++;
    ops.push({ updateOne: { filter: { _id: l._id }, update: { $set: { "homework.isEnabled": true, "homework.dueAt": EXAM_PREP_DUE } } } });
  }

  const lessonIds = lessons.map((l) => l._id);
  const closedQuizzes = await Quiz.countDocuments({ lessonId: { $in: lessonIds }, isPublished: { $ne: true } });
  const result: ExamPrepResult = { groups: groups.length, lessons: lessons.length, added, opened, moved, quizzes: closedQuizzes, announcementId: null };
  if (opts.dryRun) return result;

  if (ops.length) await Lesson.bulkWrite(ops as Parameters<typeof Lesson.bulkWrite>[0], { ordered: false });
  if (closedQuizzes) await Quiz.updateMany({ lessonId: { $in: lessonIds }, isPublished: { $ne: true } }, { $set: { isPublished: true } });

  if (opts.announce !== false && groups.length) {
    const a = await Announcement.create({
      title: EXAM_PREP_TITLE,
      body: [
        "Hurmatli o'quvchilar! Imtihonga yaxshi tayyorlanishingiz uchun barcha darslarning uyga vazifalari va testlari ochildi.",
        `Barcha uyga vazifalarni topshirish muddati — ${DUE_LABEL}. Ilgari topshirmagan vazifalaringizni ham shu kungacha topshirishingiz mumkin.`,
        "Har bir mavzuni takrorlang, testlarni yechib ko'ring va vazifalarni o'z vaqtida yuboring. Omad!",
      ].join("\n\n"),
      theme: "important",
      links: [{ label: "Vazifalarim", url: "https://www.itxiva.uz/homework" }],
      audience: "groups",
      groupIds: groups.map((g) => g._id),
      grades: [],
      startsAt: new Date(),
      endsAt: EXAM_PREP_DUE,
      status: "published",
      publishedAt: new Date(),
      createdBy: new mongoose.Types.ObjectId(actorId),
    });
    result.announcementId = String(a._id);
  }

  await AuditLog.create({ actorId, action: "EXAM_PREP_OPEN_ALL", details: { ...result, dueAt: EXAM_PREP_DUE } });
  return result;
}
