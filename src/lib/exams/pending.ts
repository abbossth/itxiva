import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Exam } from "@/lib/db/models/exam.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { User } from "@/lib/db/models/user.model";
import { MaintenanceRun } from "@/lib/db/models/maintenance-run.model";
import { getTashkentParts } from "@/lib/schedule";
import { sendSystemDirect } from "@/lib/chat/direct";
import { sendNotifications } from "@/lib/notifications/notify";

// Hozir ochiq, lekin o'quvchi hali topshirmagan imtihonlar: menyudagi nishon va eslatmalar (chat + Telegram) uchun.

export interface PendingExam {
  id: string;
  title: string;
  endTime: Date;
}

/** Ochiq (e'lon qilingan, vaqti boshlangan va tugamagan) imtihonlar */
async function openExams(now: Date, groupId?: string) {
  return Exam.find({ isPublished: true, startTime: { $lte: now }, endTime: { $gt: now }, ...(groupId ? { groupIds: new mongoose.Types.ObjectId(groupId) } : {}) })
    .select("title groupIds endTime maxAttempts")
    .sort({ endTime: 1, title: 1 })
    .lean();
}

/** Bitta o'quvchi: topshirilmagan ochiq imtihonlar soni (menyu nishoni) */
export async function pendingExamCount(studentId: string, groupId: string | null | undefined, now = new Date()): Promise<number> {
  if (!groupId || !mongoose.isValidObjectId(groupId)) return 0;
  await connectToDatabase();
  const exams = await openExams(now, groupId);
  if (exams.length === 0) return 0;
  const done = await ExamSubmission.distinct("examId", { examId: { $in: exams.map((e) => e._id) }, studentId: new mongoose.Types.ObjectId(studentId), status: { $ne: "in_progress" } });
  return exams.length - done.length;
}

/**
 * Barcha o'quvchilar: kimda qaysi imtihonlar topshirilmagan. Hozir imtihon ishlayotganlar (urinish ochiq) — kiritilmaydi
 * (ularni bezovta qilmaslik uchun).
 */
export async function pendingExamsByStudent(now = new Date()): Promise<Map<string, PendingExam[]>> {
  await connectToDatabase();
  const out = new Map<string, PendingExam[]>();
  const exams = await openExams(now);
  if (exams.length === 0) return out;
  const groupIds = [...new Set(exams.flatMap((e) => e.groupIds.map(String)))];
  const students = await User.find({ role: "student", groupId: { $in: groupIds }, isActive: { $ne: false } }).select("groupId").lean();
  if (students.length === 0) return out;
  const subs = await ExamSubmission.find({ examId: { $in: exams.map((e) => e._id) }, studentId: { $in: students.map((s) => s._id) } })
    .select("examId studentId status")
    .lean();
  const done = new Set<string>();
  const busy = new Set<string>();
  for (const s of subs) {
    if (s.status === "in_progress") busy.add(String(s.studentId));
    else done.add(`${s.studentId}:${s.examId}`);
  }
  for (const st of students) {
    const sid = String(st._id);
    if (busy.has(sid)) continue;
    const list = exams
      .filter((e) => e.groupIds.some((g) => String(g) === String(st.groupId)) && !done.has(`${sid}:${e._id}`))
      .map((e) => ({ id: String(e._id), title: e.title, endTime: new Date(e.endTime) }));
    if (list.length) out.set(sid, list);
  }
  return out;
}

export interface OpenExamProgress {
  id: string;
  title: string;
  endTime: string;
  /** Topshirganlar / imtihon guruhlaridagi faol o'quvchilar */
  done: number;
  total: number;
}

/** Ustoz bosh sahifasi: hozir ochiq imtihonlar — nechta o'quvchi topshirdi (tugash vaqti bo'yicha) */
export async function openExamProgress(now = new Date()): Promise<OpenExamProgress[]> {
  await connectToDatabase();
  const exams = await openExams(now);
  if (exams.length === 0) return [];
  const groupIds = [...new Set(exams.flatMap((e) => e.groupIds.map(String)))];
  const students = await User.find({ role: "student", groupId: { $in: groupIds }, isActive: { $ne: false } }).select("groupId").lean();
  const groupOf = new Map(students.map((s) => [String(s._id), String(s.groupId)]));
  const subs = await ExamSubmission.find({ examId: { $in: exams.map((e) => e._id) }, status: { $ne: "in_progress" } })
    .select("examId studentId")
    .lean();
  const done = new Map<string, Set<string>>();
  for (const s of subs) {
    const k = String(s.examId);
    done.set(k, (done.get(k) ?? new Set()).add(String(s.studentId)));
  }
  return exams.map((e) => {
    const groups = new Set(e.groupIds.map(String));
    const total = students.filter((s) => groups.has(String(s.groupId))).length;
    const by = done.get(String(e._id)) ?? new Set();
    return {
      id: String(e._id),
      title: e.title,
      endTime: new Date(e.endTime).toISOString(),
      done: [...by].filter((sid) => groups.has(groupOf.get(sid) ?? "")).length,
      total,
    };
  });
}

/** Eslatma vaqtlari (Toshkent): 08:00, 13:00, 19:00 — har biri 30 daqiqa ichida bir marta */
export const EXAM_REMINDER_HOURS = [8, 13, 19] as const;
const WINDOW_MIN = 30;

const fmtEnd = (d: Date) =>
  new Intl.DateTimeFormat("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(d);

export function examReminderText(list: PendingExam[]): string {
  const lines = list.map((e, i) => `${i + 1}. ${e.title} — ${fmtEnd(e.endTime)} gacha`);
  return [
    `📝 Eslatma: sizda hali ${list.length} ta imtihon topshirilmagan.`,
    ...lines,
    "",
    "«Imtihonlar» bo'limiga kiring (chap menyuda) va topshiring. Hammasini topshirmaguningizcha eslatib turaman.",
  ].join("\n");
}

/**
 * Cron (har 5 daqiqa): eslatma vaqti bo'lsa — topshirilmagan imtihoni bor har bir o'quvchiga «ITXiva» tizim suhbatida
 * va Telegram botda xabar. Har vaqt oralig'ida faqat bir marta (ikki server bir vaqtda ishlasa ham — MaintenanceRun kaliti).
 */
export async function remindPendingExams(now = new Date()): Promise<{ slot: string; students: number; chat: number; telegram: number } | null> {
  const { dateKey, minutes } = getTashkentParts(now);
  const hour = EXAM_REMINDER_HOURS.find((h) => minutes >= h * 60 && minutes < h * 60 + WINDOW_MIN);
  if (hour === undefined) return null;
  const slot = `exam-remind:${dateKey}:${hour}`;
  await connectToDatabase();
  const pending = await pendingExamsByStudent(now);
  if (pending.size === 0) return null;
  try {
    await MaintenanceRun.create({ key: slot, at: now });
  } catch {
    return null; // bu oraliqda allaqachon yuborilgan
  }
  // Chatda — «ITXiva» tizim suhbatidan (ustozning shaxsiy chatidan emas)
  let chat = 0;
  for (const [sid, list] of pending) chat += await sendSystemDirect([sid], examReminderText(list)).catch(() => 0);
  // Telegram: bir xil ro'yxatli o'quvchilar bitta guruhda (bot cheklovlari sendNotifications ichida)
  const byList = new Map<string, { ids: string[]; list: PendingExam[] }>();
  for (const [sid, list] of pending) {
    const key = list.map((e) => e.id).join(",");
    const g = byList.get(key) ?? { ids: [], list };
    g.ids.push(sid);
    byList.set(key, g);
  }
  let telegram = 0;
  for (const g of byList.values()) {
    telegram += await sendNotifications({ ids: g.ids }, "exam_reminder", { exams: g.list.map((e) => ({ title: e.title, ends: fmtEnd(e.endTime) })) }).catch(() => 0);
  }
  await MaintenanceRun.updateOne({ key: slot }, { $set: { result: { students: pending.size, chat, telegram } } });
  return { slot, students: pending.size, chat, telegram };
}
