import type { AttendanceStatus } from "@/lib/db/models/attendance-record.model";
import { PENALTY_LADDER_LABEL } from "@/lib/penalty-ladder";

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; short: string; className: string; activeClassName: string }
> = {
  present: {
    label: "Kelgan",
    short: "✓",
    className: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    activeClassName: "bg-emerald-600 border-emerald-600 text-white",
  },
  late: {
    label: "Kechikkan",
    short: "K",
    className: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
    activeClassName: "bg-amber-500 border-amber-500 text-white",
  },
  excused: {
    label: "Sababli",
    short: "S",
    className: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    activeClassName: "bg-blue-600 border-blue-600 text-white",
  },
  absent: {
    label: "Kelmagan",
    short: "✗",
    className: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
    activeClassName: "bg-rose-600 border-rose-600 text-white",
  },
};

export const ATTENDANCE_STATUS_ORDER: AttendanceStatus[] = ["present", "late", "excused", "absent"];

export type AttendanceCoinRules = Record<AttendanceStatus, number> & {
  /** Sababsiz kelmaganga oy ichidagi zinapoya: 1-marta −50, 2-martadan −100 (`absent` — birinchi pog'ona) */
  absentLadder?: boolean;
  /** Kelgan / kechikkan uchun XP. Eski darslarda yo'q — XP coinga teng edi */
  presentXp?: number;
  lateXp?: number;
  /** Jarima zinapoyasi (musbat sonlar): [1-marta, 2-martadan]. Eski darslarda yo'q — PENALTY_LADDER */
  ladder?: number[];
  /** Dars boshlanganidan shuncha daqiqa o'tib kelgan — "kechikkan" (0/yo'q — avtomatik emas) */
  lateAfterMin?: number;
  /** Kelish vaqtiga qarab coin (src/lib/attendance/settings.ts) */
  tiers?: { untilMin: number; coins: number; xp: number }[];
  /** Aksiya ko'paytiruvchisi (1 — aksiya yo'q) */
  boost?: number;
};

/**
 * Sukutdagi coin qoidasi: kelgan +50, kechikkan +20, sababli 0,
 * sababsiz kelmagan — kalendar oy ichida −50 / −100 (src/lib/penalties.ts).
 * Haqiqiy qoida mentor sozlamasidan olinadi (`rulesFromSettings`), bu — faqat zaxira qiymat.
 */
export const ATTENDANCE_COINS: AttendanceCoinRules = { present: 50, late: 20, excused: 0, absent: -50, absentLadder: true };

/**
 * Sessiyaning coin qoidasi. Qoida saqlanmagan eski sessiyalar o'z davridagi hisobda qoladi:
 * qatnashganga belgilangan mukofot, qolganlarga 0 (o'tgan darslar qayta hisoblanmaydi).
 */
export function coinRulesOf(session: {
  coinRules?: Partial<AttendanceCoinRules> | null;
  defaultCoinsReward?: number | null;
}): AttendanceCoinRules {
  const r = session.coinRules;
  if (r && typeof r.present === "number") {
    const out: AttendanceCoinRules = { present: r.present, late: r.late ?? 0, excused: r.excused ?? 0, absent: r.absent ?? 0, absentLadder: Boolean(r.absentLadder) };
    if (typeof r.presentXp === "number") out.presentXp = r.presentXp;
    if (typeof r.lateXp === "number") out.lateXp = r.lateXp;
    if (Array.isArray(r.ladder) && r.ladder.length > 0) out.ladder = r.ladder.map(Number);
    if (typeof r.lateAfterMin === "number") out.lateAfterMin = r.lateAfterMin;
    if (Array.isArray(r.tiers)) out.tiers = r.tiers.map((t) => ({ untilMin: Number(t.untilMin), coins: Number(t.coins), xp: Number(t.xp) }));
    if (typeof r.boost === "number") out.boost = r.boost;
    return out;
  }
  const reward = session.defaultCoinsReward ?? 10;
  return { present: reward, late: reward, excused: 0, absent: 0 };
}

/** "+5", "−5", "0" */
export function formatCoinDelta(amount: number): string {
  if (amount > 0) return `+${amount}`;
  if (amount < 0) return `−${Math.abs(amount)}`;
  return "0";
}

/** Holat uchun coin qoidasi matni: "+10", sababsiz kelmaganda zinapoya bo'lsa "−50 / −100" */
export function coinRuleLabel(rules: AttendanceCoinRules, status: AttendanceStatus): string {
  if (status === "absent" && rules.absentLadder) return rules.ladder?.length ? rules.ladder.map((n) => `−${n}`).join(" / ") : PENALTY_LADDER_LABEL;
  return formatCoinDelta(rules[status]);
}
