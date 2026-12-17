import mongoose from "mongoose";
import { PracticeProgress } from "@/lib/db/models/practice.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { awardCoins } from "@/lib/gamification/award";
import { getAppSettings } from "@/lib/settings";
import { compareUz } from "@/lib/sort-uz";
import { courseForGrade, getPracticeCourse } from "./courses";
import { readiness, type TopicStat } from "./engine";
import type { PracticeCourseId } from "./types";

// «Testlar» bo'limi: 1-chorak imtihoniga 100% tayyor bo'lgan o'quvchiga bir marta +250 coin va +100 XP.
// Avtomatik — mashq yakunlanganda yoki «Testlar» ochilganda tayyorlik 100% bo'lsa; mentor tugmasi — hammasiga darhol.
// Savollar banki 1-chorakniki: bonus faqat faol chorak 1 bo'lganda beriladi.

export const READY_BONUS = 250;
export const READY_BONUS_XP = 100;
export const READY_QUARTER = 1;
export const readyBonusKey = (studentId: unknown) => `exam-ready:q${READY_QUARTER}:${studentId}`;
const REASON = `${READY_QUARTER}-chorak imtihoniga 100% tayyor`;

type Oid = mongoose.Types.ObjectId;

/** O'quvchilar tayyorligi (0–100) — bitta so'rov bilan */
async function readinessOf(ids: Oid[], course: PracticeCourseId): Promise<Map<string, number>> {
  const rows = await PracticeProgress.aggregate<{ _id: { s: Oid; t: string }; answered: number; correct: number }>([
    { $match: { studentId: { $in: ids }, course } },
    { $group: { _id: { s: "$studentId", t: "$topic" }, answered: { $sum: 1 }, correct: { $sum: { $cond: ["$lastCorrect", 1, 0] } } } },
  ]);
  const by = new Map<string, TopicStat[]>();
  for (const r of rows) {
    const k = String(r._id.s);
    by.set(k, [...(by.get(k) ?? []), { topic: r._id.t, answered: r.answered, correct: r.correct }]);
  }
  const topics = getPracticeCourse(course).topics.map((t) => t.id);
  return new Map(ids.map((id) => [String(id), readiness(topics, by.get(String(id)) ?? [])]));
}

async function grant(studentId: Oid | string): Promise<boolean> {
  const r = await awardCoins({
    studentId,
    coin: READY_BONUS,
    xp: READY_BONUS_XP,
    type: "bonus",
    description: `${REASON} — mukofot`,
    idempotencyKey: readyBonusKey(studentId),
    notifyReason: `${REASON} 🎯`,
  });
  return r.ok && r.applied;
}

/** Mashq yakunlangach: tayyorlik 100% bo'lsa bonus (bir marta). Berilgan coin qaytadi. */
export async function maybeAwardReadyBonus(studentId: Oid | string, course: PracticeCourseId): Promise<number> {
  if ((await getAppSettings()).quarter !== READY_QUARTER) return 0;
  const id = new mongoose.Types.ObjectId(String(studentId));
  if (await CoinLedger.exists({ idempotencyKey: readyBonusKey(id) })) return 0;
  if (((await readinessOf([id], course)).get(String(id)) ?? 0) < 100) return 0;
  return (await grant(id)) ? READY_BONUS : 0;
}

export interface ReadyBonusRow {
  studentId: string;
  name: string;
  group: string;
  given: boolean;
}

export interface ReadyBonusResult {
  bonus: number;
  xp: number;
  /** 100% tayyor o'quvchilar (berilgan va berilmagan) */
  rows: ReadyBonusRow[];
  /** Hali berilmaganlar (dryRun) yoki shu safar berilganlar */
  pending: number;
  quarterOk: boolean;
}

/** Mentor: 100% tayyor o'quvchilar va bonus (dryRun — faqat ro'yxat) */
export async function applyReadyBonus(actorId: string, { dryRun }: { dryRun: boolean }): Promise<ReadyBonusResult> {
  const quarterOk = (await getAppSettings()).quarter === READY_QUARTER;
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: Oid; name: string; grade: number }[]>();
  const rows: ReadyBonusRow[] = [];
  for (const course of new Set(groups.map((g) => courseForGrade(g.grade)?.id).filter((c): c is PracticeCourseId => Boolean(c)))) {
    const gs = groups.filter((g) => courseForGrade(g.grade)?.id === course);
    const students = await User.find({ role: "student", groupId: { $in: gs.map((g) => g._id) } })
      .select("fullName groupId")
      .lean<{ _id: Oid; fullName: string; groupId: Oid }[]>();
    if (students.length === 0) continue;
    const ready = await readinessOf(students.map((s) => s._id), course);
    const full = students.filter((s) => (ready.get(String(s._id)) ?? 0) >= 100);
    const have = new Set(
      (await CoinLedger.find({ idempotencyKey: { $in: full.map((s) => readyBonusKey(s._id)) } }).select("idempotencyKey").lean()).map((l) => l.idempotencyKey)
    );
    const groupName = new Map(gs.map((g) => [String(g._id), g.name]));
    for (const s of full) rows.push({ studentId: String(s._id), name: s.fullName, group: groupName.get(String(s.groupId)) ?? "", given: have.has(readyBonusKey(s._id)) });
  }
  rows.sort((a, b) => Number(a.given) - Number(b.given) || compareUz(a.group, b.group) || compareUz(a.name, b.name));

  let pending = rows.filter((r) => !r.given).length;
  if (!dryRun && quarterOk && pending > 0) {
    let n = 0;
    for (const r of rows) if (!r.given && (await grant(r.studentId))) n++;
    pending = n;
    await AuditLog.create({ actorId, action: "PRACTICE_READY_BONUS", details: { quarter: READY_QUARTER, bonus: READY_BONUS, xp: READY_BONUS_XP, students: n } });
  }
  return { bonus: READY_BONUS, xp: READY_BONUS_XP, rows, pending, quarterOk };
}
