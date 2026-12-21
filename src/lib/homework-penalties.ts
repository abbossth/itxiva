import mongoose from "mongoose";
import { HOMEWORK_PENALTY } from "@/lib/penalty-ladder";
import { createHash } from "node:crypto";
import { connectToDatabase } from "@/lib/db/connect";
import { Lesson } from "@/lib/db/models/lesson.model";
import { User } from "@/lib/db/models/user.model";
import { HomeworkSubmission } from "@/lib/db/models/homework-submission.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { Penalty } from "@/lib/db/models/penalty.model";
import { deductClamped, ensurePenalty } from "@/lib/penalties";
import { notify } from "@/lib/notifications/notify";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { Group } from "@/lib/db/models/group.model";
import { groupShortName } from "@/lib/group-name";

// Uyga vazifani muddatida topshirmaganlarga jarima (har safar −45 coin), keyin topshirmaguncha har oy yana −45.
// Har 5 daqiqalik cron (/api/cron/reminders) va kunlik cron chaqiradi. Bu fayl "use server" emas.

const DAY_MS = 24 * 60 * 60 * 1000;
/** Juda eski muddatlar uchun jarima qo'llanmaydi */
const LOOKBACK_MS = 14 * DAY_MS;
/** Qoida shu paytdan kuchga kirgan: undan oldingi muddatlar uchun orqaga qarab jarima yo'q */
export const HOMEWORK_PENALTY_SINCE = new Date("2026-11-09T00:00:00+05:00");

/** Bitta o'quvchiga vazifa jarimasi (bir vazifaga bir marta — takror chaqirilsa hech narsa qilmaydi) */
export async function penalizeMissedHomework(
  studentId: string | mongoose.Types.ObjectId,
  lesson: { _id: string | mongoose.Types.ObjectId; title: string; dueAt: Date },
  reasonBase = `«${lesson.title}» uyga vazifasi muddatida topshirilmagani uchun`
): Promise<boolean> {
  const { penalty, created } = await ensurePenalty({ studentId, kind: "homework", refId: lesson._id, at: lesson.dueAt, reasonBase });
  if (!created) return false;
  const { applied, balanceAfter } = await deductClamped(studentId, penalty.wanted);
  if (applied > 0) {
    await Penalty.updateOne({ _id: penalty._id }, { $set: { applied } });
    await CoinLedger.create({
      studentId,
      amount: -applied,
      xp: 0,
      type: "penalty",
      referenceId: lesson._id,
      description: penalty.reason,
      balanceAfter,
    });
  }
  notify(studentId, "coins_changed", {
    amount: -applied,
    reason: penalty.reason,
    balance: balanceAfter,
    penalty: { wanted: penalty.wanted, no: penalty.no, next: HOMEWORK_PENALTY },
  });
  return true;
}

type MoveRow = { studentId: string; oldGroupId: string; newGroupId: string; at: Date };

/** O'quvchilarning guruh almashtirishlari (AuditLog MOVE_STUDENT), vaqt bo'yicha o'sib boruvchi */
async function loadMoves(filter: Record<string, unknown>): Promise<Map<string, MoveRow[]>> {
  const rows = await AuditLog.find({ action: "MOVE_STUDENT", ...filter }).select("targetUserId details createdAt").sort({ createdAt: 1 }).lean();
  const out = new Map<string, MoveRow[]>();
  for (const r of rows) {
    if (!r.targetUserId) continue;
    const d = (r.details ?? {}) as { oldGroupId?: unknown; newGroupId?: unknown };
    const id = String(r.targetUserId);
    const list = out.get(id) ?? [];
    list.push({ studentId: id, oldGroupId: d.oldGroupId ? String(d.oldGroupId) : "", newGroupId: d.newGroupId ? String(d.newGroupId) : "", at: new Date(r.createdAt) });
    out.set(id, list);
  }
  return out;
}

/**
 * Muddat paytida o'quvchi boshqa guruhda bo'lganmi: muddatdan keyingi birinchi ko'chirish qaysi guruhdan bo'lgan bo'lsa,
 * muddat paytida o'sha guruhda edi. Muddatdan keyin ko'chirish bo'lmasa — o'shanda ham hozirgi guruhida edi.
 */
export function wasElsewhereAtDue(moves: MoveRow[] | undefined, groupId: string, dueAt: Date): boolean {
  const first = moves?.find((m) => m.at.getTime() > dueAt.getTime());
  return Boolean(first) && first!.oldGroupId !== groupId;
}

/**
 * Muddatdan KEYIN shu guruhga ko'chirilgan o'quvchilar: bu vazifa ularga berilmagan, jarima yo'q.
 * Ko'chirish vaqti AuditLog (MOVE_STUDENT) dan olinadi — eski ko'chirishlar uchun ham ishlaydi.
 */
async function movedInAfter(groupId: unknown, dueAt: Date, studentIds: mongoose.Types.ObjectId[]): Promise<Set<string>> {
  if (studentIds.length === 0) return new Set();
  const moves = await loadMoves({ targetUserId: { $in: studentIds }, createdAt: { $gt: dueAt } });
  const gid = String(groupId);
  return new Set([...moves.keys()].filter((id) => wasElsewhereAtDue(moves.get(id), gid, dueAt)));
}

export interface MovedPenaltyItem {
  penaltyId: string;
  studentId: string;
  studentName: string;
  lessonTitle: string;
  groupName: string;
  /** Olingan coin (balans 0 bo'lgan bo'lsa — 0) */
  amount: number;
  monthly: boolean;
  at: string;
}

/**
 * Ilgari noto'g'ri yozilgan vazifa jarimalari: o'quvchi muddat paytida boshqa guruhda bo'lgan (keyin ko'chirilgan),
 * lekin yangi guruhining vazifasi uchun jarima olgan. Hech narsani o'zgartirmaydi (oldindan ko'rish uchun).
 */
export async function findMovedHomeworkPenalties(now: Date = new Date()): Promise<MovedPenaltyItem[]> {
  await connectToDatabase();
  const moves = await loadMoves({});
  if (moves.size === 0) return [];
  const penalties = await Penalty.find({ kind: "homework", voidedAt: null, studentId: { $in: [...moves.keys()].map((id) => new mongoose.Types.ObjectId(id)) } })
    .select("studentId refId applied createdAt")
    .lean();
  if (penalties.length === 0) return [];
  const groupIds = [...new Set([...moves.values()].flat().map((m) => m.newGroupId).filter((g) => mongoose.isValidObjectId(g)))];
  const lessons = await Lesson.find({ groupId: { $in: groupIds }, "homework.dueAt": { $ne: null } }).select("title groupId homework.dueAt").lean();
  type L = (typeof lessons)[number];
  const byRef = new Map<string, { lesson: L; monthly: boolean }>();
  for (const l of lessons) {
    byRef.set(String(l._id), { lesson: l, monthly: false });
    const months = Math.min(36, monthsSince(new Date(l.homework!.dueAt!), now));
    for (let k = 1; k <= months; k++) byRef.set(String(monthlyHomeworkRef(l._id, k)), { lesson: l, monthly: true });
  }
  const wrong = penalties.filter((p) => {
    const hit = byRef.get(String(p.refId));
    return hit && wasElsewhereAtDue(moves.get(String(p.studentId)), String(hit.lesson.groupId), new Date(hit.lesson.homework!.dueAt!));
  });
  if (wrong.length === 0) return [];
  const [users, groups] = await Promise.all([
    User.find({ _id: { $in: wrong.map((p) => p.studentId) } }).select("fullName").lean(),
    Group.find({ _id: { $in: groupIds } }).select("name shortName grade").lean(),
  ]);
  const nameOf = new Map(users.map((u) => [String(u._id), u.fullName]));
  const groupOf = new Map(groups.map((g) => [String(g._id), groupShortName(g)]));
  return wrong
    .map((p) => {
      const hit = byRef.get(String(p.refId))!;
      return {
        penaltyId: String(p._id),
        studentId: String(p.studentId),
        studentName: nameOf.get(String(p.studentId)) ?? "?",
        lessonTitle: hit.lesson.title,
        groupName: groupOf.get(String(hit.lesson.groupId)) ?? "",
        amount: p.applied ?? 0,
        monthly: hit.monthly,
        at: new Date(p.createdAt ?? now).toISOString(),
      };
    })
    .sort((a, b) => a.studentName.localeCompare(b.studentName) || a.at.localeCompare(b.at));
}

/**
 * Muddati o'tgan vazifalar: guruhda hech narsa topshirmagan o'quvchilardan coin olinadi va xabar yuboriladi.
 * Muddatdan keyin topshirish mumkin, lekin olingan jarima qaytarilmaydi.
 * Har bir dars o'z muddati uchun bir marta ko'rib chiqiladi (`homeworkPenaltyDueAt`); bitta vazifa uchun
 * bitta jarima — Penalty unique indeksi kafolatlaydi (cron takror yoki parallel ishlasa ham).
 */
export async function applyMissedHomeworkPenalties(now: Date = new Date()): Promise<{ lessons: number; penalized: number }> {
  await connectToDatabase();
  const since = new Date(Math.max(now.getTime() - LOOKBACK_MS, HOMEWORK_PENALTY_SINCE.getTime()));

  const lessons = await Lesson.find({
    isPublished: true,
    "homework.isEnabled": true,
    "homework.dueAt": { $gt: since, $lte: now },
    $expr: { $ne: ["$homeworkPenaltyDueAt", "$homework.dueAt"] },
  })
    .select("title groupId homework.dueAt")
    .lean();

  let penalized = 0;
  for (const lesson of lessons) {
    const dueAt = new Date(lesson.homework!.dueAt!);
    const [students, submitted] = await Promise.all([
      // Muddatdan keyin qo'shilgan o'quvchi bu vazifa uchun javobgar emas
      User.find({ groupId: lesson.groupId, role: "student", createdAt: { $lte: dueAt } }).select("_id").lean(),
      // "Vazifaga tegishli emas" deb belgilangan javob topshirilmagan hisoblanadi
      HomeworkSubmission.find({ lessonId: lesson._id, offTopic: { $ne: true } }).select("studentId").lean(),
    ]);
    const done = new Set(submitted.map((s) => s.studentId.toString()));
    const newcomers = await movedInAfter(lesson.groupId, dueAt, students.map((u) => u._id));

    for (const student of students) {
      if (done.has(student._id.toString()) || newcomers.has(student._id.toString())) continue;
      if (await penalizeMissedHomework(student._id, { _id: lesson._id, title: lesson.title, dueAt })) penalized++;
    }
    await Lesson.updateOne({ _id: lesson._id }, { $set: { homeworkPenaltyDueAt: dueAt } });
  }
  return { lessons: lessons.length, penalized };
}

/** Takroriy jarima yozuvi uchun barqaror id (dars + muddatdan keyingi nechanchi oy): har biri bir marta */
export function monthlyHomeworkRef(lessonId: string | mongoose.Types.ObjectId, monthNo: number): mongoose.Types.ObjectId {
  return new mongoose.Types.ObjectId(createHash("sha1").update(`hw-monthly:${String(lessonId)}:${monthNo}`).digest("hex").slice(0, 24));
}

/** Muddatdan beri to'liq o'tgan oylar soni (20-noyabr → 20-dekabrdan boshlab 1) */
export function monthsSince(from: Date, now: Date): number {
  let k = (now.getUTCFullYear() - from.getUTCFullYear()) * 12 + (now.getUTCMonth() - from.getUTCMonth());
  const shifted = new Date(from);
  shifted.setUTCMonth(from.getUTCMonth() + k);
  if (shifted.getTime() > now.getTime()) k--;
  return Math.max(0, k);
}

/**
 * Bajarilmagan vazifa: muddatdan keyin har to'liq oy o'tganda yana −45 coin (20-noyabr muddat → 20-dekabr, 20-yanvar…)
 * — toki o'quvchi topshirmaguncha ("vazifaga tegishli emas" javob topshirilmagan hisoblanadi). Kunlik cron chaqiradi.
 */
export async function applyMonthlyHomeworkPenalties(now: Date = new Date()): Promise<{ lessons: number; penalized: number }> {
  await connectToDatabase();
  const lessons = await Lesson.find({
    isPublished: true,
    "homework.isEnabled": true,
    "homework.dueAt": { $gte: HOMEWORK_PENALTY_SINCE, $lte: new Date(now.getTime() - 27 * DAY_MS) },
  })
    .select("title groupId homework.dueAt")
    .lean();
  let penalized = 0;
  for (const lesson of lessons) {
    const dueAt = new Date(lesson.homework!.dueAt!);
    const monthNo = monthsSince(dueAt, now);
    if (monthNo < 1) continue;
    const [students, submitted] = await Promise.all([
      User.find({ groupId: lesson.groupId, role: "student", createdAt: { $lte: dueAt } }).select("_id").lean(),
      HomeworkSubmission.find({ lessonId: lesson._id, offTopic: { $ne: true } }).select("studentId").lean(),
    ]);
    const done = new Set(submitted.map((s) => s.studentId.toString()));
    const newcomers = await movedInAfter(lesson.groupId, dueAt, students.map((u) => u._id));
    for (const student of students) {
      if (done.has(student._id.toString()) || newcomers.has(student._id.toString())) continue;
      const ok = await penalizeMissedHomework(
        student._id,
        { _id: monthlyHomeworkRef(lesson._id, monthNo), title: lesson.title, dueAt: now },
        `«${lesson.title}» uyga vazifasi hali bajarilmagani uchun (har oy, topshirguncha)`
      );
      if (ok) penalized++;
    }
  }
  return { lessons: lessons.length, penalized };
}
