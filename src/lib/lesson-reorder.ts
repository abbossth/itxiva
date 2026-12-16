import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { Announcement } from "@/lib/db/models/announcement.model";
import { EXAM_PREP_TITLE } from "@/lib/exam-prep";
import { courseForGrade } from "@/lib/practice/courses";
import { matchPlan, planFor } from "@/lib/curriculum";
import { PLAN_QUARTER } from "@/lib/curriculum/service";
import { groupShortName } from "@/lib/group-name";
import { isValidSchedule, lessonDaysFrom, toDateKey } from "@/lib/schedule";

// Darslarni tartiblash (bir martalik, mentor tasdiqlaydi; avval nima o'zgarishi ko'rsatiladi):
// 1) qo'llanma rejasidagi darslar reja tartibida 1, 2, 3… raqamlanadi;
// 2) qo'llanmadan tashqari darslar yashiriladi (qoralama) va oxiriga qo'yiladi — dars kuni o'zi qayta ochilmaydi;
// 3) dars sanalari yangi tartib bo'yicha guruh jadvaliga ketma-ket qo'yiladi (chorakning birinchi dars kunidan) —
//    faqat dars sanasi, vazifa muddatiga tegilmaydi;
// 4) oldindagi (muddati o'tmagan, ochiq) uyga vazifalar: muddati eng yaqin yarmi — 29-dekabr, qolgani — 10-yanvar (23:59).
// Faqat qo'llanma rejasi bor chorak (1-chorak) tartiblanadi; boshqa choraklar darslariga tegilmaydi (vazifa muddatidan tashqari).

export const DUE_NEAR = new Date("2026-12-29T23:59:00+05:00");
export const DUE_FAR = new Date("2027-01-10T23:59:00+05:00");
export const REORDER_ACTION = "LESSON_REORDER_GUIDE";

export interface ReorderGroup {
  groupId: string;
  name: string;
  /** Qo'llanma darslari (reja tartibida) */
  guide: number;
  /** Yashiriladigan (qo'llanmadan tashqari) darslar */
  hidden: number;
  /** Raqami o'zgaradigan darslar */
  renumbered: number;
  /** Sanasi o'zgaradigan darslar */
  redated: number;
  /** Yangi sanalar oralig'i (YYYY-MM-DD) */
  firstKey: string | null;
  lastKey: string | null;
  /** Vazifa muddati: 29-dekabrga / 10-yanvarga */
  near: number;
  far: number;
  /** Tartiblanmadi: sababi */
  skipped: string | null;
}

export interface ReorderResult {
  groups: ReorderGroup[];
  /** Avval bajarilganmi (karta ko'rsatilmaydi) */
  done: boolean;
}

type Row = {
  _id: mongoose.Types.ObjectId;
  quarter: number;
  order: number;
  title: string;
  topic?: string;
  planKey?: string | null;
  date?: Date | null;
  isPublished: boolean;
  autoPublishedAt?: Date | null;
  homework?: { isEnabled?: boolean; dueAt?: Date | null } | null;
};

const storedDate = (key: string) => new Date(`${key}T00:00:00.000Z`);

export async function applyLessonReorder(actorId: string, opts: { dryRun?: boolean; now?: Date } = {}): Promise<ReorderResult> {
  await connectToDatabase();
  const now = opts.now ?? new Date();
  const done = Boolean(await AuditLog.exists({ action: REORDER_ACTION }));
  const groups = await Group.find({ isActive: true }).select("name shortName grade schedule").sort({ grade: 1, name: 1 }).lean();
  const out: ReorderGroup[] = [];
  const ops: mongoose.AnyBulkWriteOperation[] = [];

  for (const g of groups) {
    const row: ReorderGroup = { groupId: String(g._id), name: groupShortName(g), guide: 0, hidden: 0, renumbered: 0, redated: 0, firstKey: null, lastKey: null, near: 0, far: 0, skipped: null };
    const lessons = (await Lesson.find({ groupId: g._id })
      .select("quarter order title topic planKey date isPublished autoPublishedAt homework.isEnabled homework.dueAt")
      .sort({ order: 1, date: 1, _id: 1 })
      .lean()) as unknown as Row[];
    const set = new Map<string, Record<string, unknown>>();
    const put = (id: mongoose.Types.ObjectId, k: string, v: unknown) => set.set(String(id), { ...set.get(String(id)), [k]: v });
    const hiddenIds = new Set<string>();

    const course = courseForGrade(g.grade);
    const q1 = lessons.filter((l) => l.quarter === PLAN_QUARTER);
    if (!course) row.skipped = "Qo'llanma rejasi yo'q";
    else if (q1.length === 0) row.skipped = "1-chorak darslari yo'q";
    else {
      const plan = planFor(course.id);
      const matches = matchPlan(
        plan.lessons,
        q1.map((l) => ({ id: String(l._id), title: l.title, topic: l.topic, planKey: l.planKey }))
      );
      const byId = new Map(q1.map((l) => [String(l._id), l]));
      const guide = plan.lessons.flatMap((p) => {
        const m = matches.get(p.key);
        return m ? [byId.get(m.lessonId)!] : [];
      });
      const inGuide = new Set(guide.map((l) => String(l._id)));
      const others = q1.filter((l) => !inGuide.has(String(l._id)));
      const seq = [...guide, ...others];
      row.guide = guide.length;

      seq.forEach((l, i) => {
        if (l.order !== i + 1) {
          put(l._id, "order", i + 1);
          row.renumbered++;
        }
      });
      for (const l of others) {
        hiddenIds.add(String(l._id));
        if (l.isPublished) {
          put(l._id, "isPublished", false);
          row.hidden++;
        }
        // Dars kuni avtomatik qayta ochilmasin
        if (!l.autoPublishedAt) put(l._id, "autoPublishedAt", now);
      }

      // Sanalar: chorakning birinchi dars sanasidan jadval bo'yicha ketma-ket
      const dated = q1.filter((l) => l.date).map((l) => toDateKey(l.date!)).sort();
      if (isValidSchedule(g.schedule) && dated.length) {
        const keys = lessonDaysFrom(g.schedule, dated[0], seq.length);
        if (keys.length === seq.length) {
          seq.forEach((l, i) => {
            if (!l.date || toDateKey(l.date) !== keys[i]) {
              put(l._id, "date", storedDate(keys[i]));
              row.redated++;
            }
          });
          row.firstKey = keys[0];
          row.lastKey = keys[guide.length ? guide.length - 1 : keys.length - 1];
        }
      } else if (!isValidSchedule(g.schedule)) row.skipped = "Guruh jadvali yo'q — sanalar o'zgarmaydi";
    }

    // Oldindagi vazifalar (barcha choraklar, ko'rinadigan darslar): eng yaqin yarmi — 29-dekabr, qolgani — 10-yanvar
    const willBeOrder = (l: Row) => (set.get(String(l._id))?.order as number | undefined) ?? l.order;
    const upcoming = lessons
      .filter((l) => l.isPublished && !hiddenIds.has(String(l._id)) && l.homework?.isEnabled && l.homework.dueAt && new Date(l.homework.dueAt).getTime() > now.getTime())
      .sort((a, b) => new Date(a.homework!.dueAt!).getTime() - new Date(b.homework!.dueAt!).getTime() || a.quarter - b.quarter || willBeOrder(a) - willBeOrder(b));
    const half = Math.ceil(upcoming.length / 2);
    upcoming.forEach((l, i) => {
      const due = i < half ? DUE_NEAR : DUE_FAR;
      if (new Date(l.homework!.dueAt!).getTime() !== due.getTime()) put(l._id, "homework.dueAt", due);
      if (i < half) row.near++;
      else row.far++;
    });

    for (const [id, $set] of set) ops.push({ updateOne: { filter: { _id: new mongoose.Types.ObjectId(id) }, update: { $set } } });
    out.push(row);
  }

  const result: ReorderResult = { groups: out, done };
  if (opts.dryRun) return result;
  if (ops.length) await Lesson.bulkWrite(ops as Parameters<typeof Lesson.bulkWrite>[0], { ordered: false });

  // O'quvchilarga: yangi muddatlar haqida e'lon; eski «28-dekabr» e'loni yopiladi (ikki xil muddat ko'rinmasin)
  const moved = out.filter((g) => g.near + g.far > 0);
  if (moved.length) {
    await Announcement.updateMany({ title: EXAM_PREP_TITLE, status: "published", endsAt: { $gt: now } }, { $set: { endsAt: now } });
    await Announcement.create({
      title: "Uyga vazifa muddatlari yangilandi 📅",
      body: [
        "Hurmatli o'quvchilar! Uyga vazifalarni topshirish muddatlari yangilandi.",
        "Muddati eng yaqin bo'lgan vazifalarning yarmini 29-dekabr, 23:59 gacha, qolganlarini esa 10-yanvar, 23:59 gacha topshirishingiz mumkin.",
        "Har bir vazifaning aniq muddati «Vazifalarim» sahifasida ko'rsatilgan. Omad!",
      ].join("\n\n"),
      theme: "important",
      links: [{ label: "Vazifalarim", url: "https://www.itxiva.uz/homework" }],
      audience: "groups",
      groupIds: moved.map((g) => new mongoose.Types.ObjectId(g.groupId)),
      grades: [],
      startsAt: now,
      endsAt: DUE_FAR,
      status: "published",
      publishedAt: now,
      createdBy: new mongoose.Types.ObjectId(actorId),
    });
  }
  await AuditLog.create({
    actorId,
    action: REORDER_ACTION,
    details: { groups: out.map(({ groupId, guide, hidden, renumbered, redated, near, far }) => ({ groupId, guide, hidden, renumbered, redated, near, far })), dueNear: DUE_NEAR, dueFar: DUE_FAR },
  });
  return { groups: out, done: true };
}
