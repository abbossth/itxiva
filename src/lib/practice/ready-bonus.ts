import mongoose from "mongoose";
import { PracticeProgress } from "@/lib/db/models/practice.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { awardCoins } from "@/lib/gamification/award";
import { notify } from "@/lib/notifications/notify";
import { getAppSettings } from "@/lib/settings";
import { compareUz } from "@/lib/sort-uz";
import { courseForGrade, getPracticeCourse } from "./courses";
import { readiness, type TopicStat } from "./engine";
import { activeQuestionIds } from "./active-questions";
import type { PracticeCourseId } from "./types";
import { READY_QUARTER, READY_TIERS, activeReadyTiers, readyTiersOpen } from "./ready-tiers";

// «Testlar» bo'limi: 1-chorak imtihoniga tayyorlik bosqichlari uchun bir martalik coin (jadval — ./ready-tiers):
// 2026-12-21 23:59 gacha 30% — +100, 50% — +200, 70% — +300, 100% — +500 (va +100 XP), har bosqich alohida.
// Undan keyin faqat 100% — +250 coin va +100 XP (100% ni oldin olganlarga qayta berilmaydi).
// Muddatgacha: oldin 100% uchun kamroq (+250) olganlarga farqi (+250) beriladi, XP qayta berilmaydi.
// Avtomatik — mashq yakunlanganda yoki «Testlar» ochilganda; mentor tugmasi — hammasiga darhol.
// Savollar banki 1-chorakniki: bonus faqat faol chorak 1 bo'lganda beriladi.

export { READY_QUARTER, READY_TIERS, READY_TIERS_DEADLINE, READY_LATE_TIER, activeReadyTiers, readyTiersOpen } from "./ready-tiers";
export const READY_TOTAL = READY_TIERS.reduce((s, t) => s + t.coin, 0);

/** 100% bosqichi kaliti — avvalgi (250 coinlik) bonus bilan bir xil, shuning uchun u qayta berilmaydi */
export const readyBonusKey = (studentId: unknown) => `exam-ready:q${READY_QUARTER}:${studentId}`;
export const readyTierKey = (pct: number, studentId: unknown) => (pct === 100 ? readyBonusKey(studentId) : `exam-ready:q${READY_QUARTER}:p${pct}:${studentId}`);
/** Avval 100% uchun kamroq olganlarga farqi */
export const readyTopupKey = (studentId: unknown) => `exam-ready:q${READY_QUARTER}:p100-topup:${studentId}`;

const REASON = `${READY_QUARTER}-chorak imtihoniga tayyorlik`;

type Oid = mongoose.Types.ObjectId;

export interface ReadyGrant {
  key: string;
  pct: number;
  coin: number;
  xp: number;
  topup: boolean;
}

/** O'quvchilar tayyorligi (0–100) — bitta so'rov bilan */
export async function readinessOf(ids: Oid[], course: PracticeCourseId): Promise<Map<string, number>> {
  const rows = await PracticeProgress.aggregate<{ _id: { s: Oid; t: string }; answered: number; correct: number }>([
    { $match: { studentId: { $in: ids }, course, questionId: { $in: await activeQuestionIds(course) } } },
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

/** Kimga nima berilishi kerak (tayyorlik va allaqachon berilganlarga qarab) va shu paytgacha berilgan coin */
async function owedGrants(ready: Map<string, number>, now: Date = new Date()): Promise<{ owed: Map<string, ReadyGrant[]>; given: Map<string, number> }> {
  const open = readyTiersOpen(now);
  const active = new Map(activeReadyTiers(now).map((t) => [t.pct, t]));
  const minPct = Math.min(...active.keys());
  const ids = [...ready.keys()].filter((id) => (ready.get(id) ?? 0) >= minPct);
  const keys = ids.flatMap((id) => [...READY_TIERS.map((t) => readyTierKey(t.pct, id)), readyTopupKey(id)]);
  const ledger = new Map(
    (await CoinLedger.find({ idempotencyKey: { $in: keys } }).select("idempotencyKey amount").lean()).map((l) => [String(l.idempotencyKey), l.amount ?? 0])
  );
  const owed = new Map<string, ReadyGrant[]>();
  const given = new Map<string, number>();
  for (const id of ids) {
    const pct = ready.get(id) ?? 0;
    const list: ReadyGrant[] = [];
    let got = 0;
    for (const t of READY_TIERS) {
      const key = readyTierKey(t.pct, id);
      const had = ledger.get(key);
      if (had !== undefined) {
        got += had;
        if (t.pct === 100) {
          const topKey = readyTopupKey(id);
          if (ledger.has(topKey)) got += ledger.get(topKey) ?? 0;
          // Oldin kamroq berilgan (100% uchun 250) — farqi (faqat bosqich mukofotlari muddatigacha)
          else if (open && had < t.coin) list.push({ key: topKey, pct: t.pct, coin: t.coin - had, xp: 0, topup: true });
        }
      } else {
        // Muddatdan keyin faqat 100% (o'z qiymati bilan)
        const cur = active.get(t.pct);
        if (cur && pct >= t.pct) list.push({ key, pct: t.pct, coin: cur.coin, xp: cur.xp, topup: false });
      }
    }
    given.set(id, got);
    if (list.length) owed.set(id, list);
  }
  return { owed, given };
}

/** Bosqichlarni beradi; Telegram'ga bitta umumiy xabar. Berilgan coin qaytadi. */
async function grant(studentId: string, grants: ReadyGrant[]): Promise<number> {
  let coins = 0;
  let balance: number | undefined;
  const done: number[] = [];
  for (const g of grants) {
    const r = await awardCoins({
      studentId,
      coin: g.coin,
      xp: g.xp,
      type: "bonus",
      description: g.topup ? `${REASON} ${g.pct}% — qo'shimcha (oldingi bonus farqi)` : `${REASON} ${g.pct}% — mukofot`,
      idempotencyKey: g.key,
    });
    if (r.ok && r.applied) {
      coins += g.coin;
      balance = r.balance;
      done.push(g.pct);
    }
  }
  if (coins > 0) notify(studentId, "coins_changed", { amount: coins, reason: `${REASON}: ${[...new Set(done)].map((p) => `${p}%`).join(", ")} 🎯`, balance });
  return coins;
}

/** Mashq yakunlangach yoki «Testlar» ochilganda: yetgan bosqichlar uchun bonus (har biri bir marta). Berilgan coin qaytadi. */
export async function maybeAwardReadyBonus(studentId: Oid | string, course: PracticeCourseId): Promise<number> {
  if ((await getAppSettings()).quarter !== READY_QUARTER) return 0;
  const id = new mongoose.Types.ObjectId(String(studentId));
  const ready = await readinessOf([id], course);
  if ((ready.get(String(id)) ?? 0) < Math.min(...activeReadyTiers().map((t) => t.pct))) return 0;
  const list = (await owedGrants(ready)).owed.get(String(id));
  return list ? grant(String(id), list) : 0;
}

/**
 * O'quvchi uchun bosqichlar: qaysi biri olingan («Testlar» sahifasida ko'rsatish uchun).
 * Muddatdan keyin: olinganlari va 100% (olinmagan bo'lsa — yangi qiymati bilan).
 */
export async function readyTiersFor(studentId: Oid | string, now: Date = new Date()): Promise<{ pct: number; coin: number; got: boolean }[]> {
  const id = String(studentId);
  const have = new Set(
    (await CoinLedger.find({ idempotencyKey: { $in: READY_TIERS.map((t) => readyTierKey(t.pct, id)) } }).select("idempotencyKey").lean()).map((l) =>
      String(l.idempotencyKey)
    )
  );
  const open = readyTiersOpen(now);
  const late = activeReadyTiers(now).find((t) => t.pct === 100);
  return READY_TIERS.filter((t) => open || t.pct === 100 || have.has(readyTierKey(t.pct, id))).map((t) => {
    const got = have.has(readyTierKey(t.pct, id));
    return { pct: t.pct, coin: !got && late ? late.coin : t.coin, got };
  });
}

export interface ReadyBonusRow {
  studentId: string;
  name: string;
  group: string;
  readiness: number;
  /** Shu paytgacha berilgan coin */
  given: number;
  /** Hali berilishi kerak bo'lgan coin */
  owed: number;
}

export interface ReadyBonusResult {
  tiers: { pct: number; coin: number; xp: number }[];
  /** Kamida 30% tayyor o'quvchilar */
  rows: ReadyBonusRow[];
  /** Hali berilmagan o'quvchilar soni (dryRun) yoki shu safar berilganlar */
  pending: number;
  /** Hali berilmagan (dryRun) yoki shu safar berilgan jami coin */
  pendingCoins: number;
  quarterOk: boolean;
}

/** Mentor: kamida 30% tayyor o'quvchilar va ularga qolgan bonuslar (dryRun — faqat ro'yxat) */
export async function applyReadyBonus(actorId: string, { dryRun, now = new Date() }: { dryRun: boolean; now?: Date }): Promise<ReadyBonusResult> {
  const quarterOk = (await getAppSettings()).quarter === READY_QUARTER;
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: Oid; name: string; grade: number }[]>();
  const rows: ReadyBonusRow[] = [];
  const owedAll = new Map<string, ReadyGrant[]>();
  for (const course of new Set(groups.map((g) => courseForGrade(g.grade)?.id).filter((c): c is PracticeCourseId => Boolean(c)))) {
    const gs = groups.filter((g) => courseForGrade(g.grade)?.id === course);
    const students = await User.find({ role: "student", groupId: { $in: gs.map((g) => g._id) } })
      .select("fullName groupId")
      .lean<{ _id: Oid; fullName: string; groupId: Oid }[]>();
    if (students.length === 0) continue;
    const ready = await readinessOf(students.map((s) => s._id), course);
    const { owed, given } = await owedGrants(ready, now);
    const groupName = new Map(gs.map((g) => [String(g._id), g.name]));
    for (const s of students) {
      const id = String(s._id);
      const pct = ready.get(id) ?? 0;
      if (pct < READY_TIERS[0].pct) continue;
      const list = owed.get(id) ?? [];
      if (list.length) owedAll.set(id, list);
      rows.push({ studentId: id, name: s.fullName, group: groupName.get(String(s.groupId)) ?? "", readiness: pct, given: given.get(id) ?? 0, owed: list.reduce((n, g) => n + g.coin, 0) });
    }
  }
  rows.sort((a, b) => Number(b.owed > 0) - Number(a.owed > 0) || b.readiness - a.readiness || compareUz(a.group, b.group) || compareUz(a.name, b.name));

  let pending = rows.filter((r) => r.owed > 0).length;
  let pendingCoins = rows.reduce((n, r) => n + r.owed, 0);
  if (!dryRun && quarterOk && pending > 0) {
    let n = 0;
    let coins = 0;
    for (const [id, list] of owedAll) {
      const c = await grant(id, list);
      if (c > 0) {
        n++;
        coins += c;
      }
    }
    pending = n;
    pendingCoins = coins;
    await AuditLog.create({ actorId, action: "PRACTICE_READY_BONUS", details: { quarter: READY_QUARTER, tiers: activeReadyTiers(now).map((t) => `${t.pct}%:${t.coin}`), students: n, coins } });
  }
  return { tiers: activeReadyTiers(now), rows, pending, pendingCoins, quarterOk };
}
