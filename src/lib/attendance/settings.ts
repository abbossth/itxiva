// Davomat uchun coin va XP qoidalari — mentor "Platforma sozlamalari → Davomat" bo'limida o'zi belgilaydi
// (AppSettings.attendance). Bu fayl brauzer va server uchun umumiy (serverga bog'liq emas).
//
// Har dars ochilganda shu sozlamalardan "surat" olinadi (AttendanceSession.coinRules): keyin sozlama o'zgarsa,
// o'tgan darslarning coini qayta hisoblanmaydi — yangi qoida keyingi ochilgan darslardan amal qiladi.

import type { AttendanceCoinRules } from "@/lib/attendance-status";

/** Darsga kelish vaqtiga qarab coin: dars boshlanganidan `untilMin` daqiqagacha kelganga shuncha coin va XP */
export interface AttendanceTier {
  untilMin: number;
  coins: number;
  xp: number;
}

export interface AttendanceSettings {
  /** Kelgan (QR/kod yoki ustoz belgilagan) */
  present: number;
  presentXp: number;
  /** Kechikkan */
  late: number;
  lateXp: number;
  /** Sababli (odatda 0) */
  excused: number;
  /** Sababsiz kelmaganga oy ichida zinapoya: 1-marta `ladder[0]`, 2-marta `ladder[1]`... oxirgisi — keyingi hammasiga */
  absentLadder: boolean;
  ladder: number[];
  /** Zinapoya o'chiq bo'lsa — har safar shuncha coin olinadi (0 — jarima yo'q) */
  absentFlat: number;
  /**
   * Dars boshlanganidan shuncha daqiqa o'tib QR/kod bilan kelgan o'quvchi avtomatik "kechikkan" bo'ladi.
   * 0 — avtomatik kechikish yo'q (hamma "kelgan").
   */
  lateAfterMin: number;
  /** Erta/o'z vaqtida kelganlarga vaqtga qarab coin (o'sish tartibida); oxirgisidan keyin — oddiy "kelgan" */
  tiers: AttendanceTier[];
  /** Aksiya davri: shu oraliqda ochilgan darslarda kelgan/kechikkan coini `multiplier` barobar */
  boostFrom: string | null;
  boostUntil: string | null;
  boostMultiplier: number;
}

export const MAX_TIERS = 6;
export const MAX_LADDER_STEPS = 3;
export const MAX_ATTENDANCE_COINS = 1000;
export const MAX_ATTENDANCE_XP = 500;
export const BOOST_MULTIPLIERS = [1.5, 2, 3] as const;

export const DEFAULT_ATTENDANCE: AttendanceSettings = {
  present: 50,
  // XP coindan ancha kam: darsga kelish — majburiyat, daraja asosan o'qish (vazifa, test) bilan oshadi
  presentXp: 15,
  late: 20,
  lateXp: 5,
  excused: 0,
  absentLadder: true,
  ladder: [50, 100],
  absentFlat: 50,
  lateAfterMin: 0,
  tiers: [],
  boostFrom: null,
  boostUntil: null,
  boostMultiplier: 2,
};

const intIn = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

const isoOrNull = (v: unknown): string | null => {
  if (typeof v !== "string" || !v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

/** Bazadagi (yoki formadan kelgan) qiymatni tekshiradi; noto'g'ri maydonlar standart qiymatga qaytadi */
export function parseAttendance(raw: unknown): AttendanceSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_ATTENDANCE;
  // Zinapoya: 1–3 pog'ona, har biri oldingisidan kam emas
  const ladderRaw = Array.isArray(r.ladder) && r.ladder.length > 0 ? r.ladder.slice(0, MAX_LADDER_STEPS) : d.ladder;
  const ladder: number[] = [];
  ladderRaw.forEach((v, i) => ladder.push(Math.max(intIn(v, 0, MAX_ATTENDANCE_COINS, d.ladder[Math.min(i, d.ladder.length - 1)]), ladder[i - 1] ?? 0)));
  const seen = new Set<number>();
  const tiers = (Array.isArray(r.tiers) ? r.tiers : [])
    .map((t) => {
      const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
      return {
        untilMin: intIn(o.untilMin, 0, 240, -1),
        coins: intIn(o.coins, 0, MAX_ATTENDANCE_COINS, 0),
        xp: intIn(o.xp, 0, MAX_ATTENDANCE_XP, 0),
      };
    })
    .filter((t) => t.untilMin >= 0 && !seen.has(t.untilMin) && (seen.add(t.untilMin), true))
    .sort((a, b) => a.untilMin - b.untilMin)
    .slice(0, MAX_TIERS);
  const mult = Number(r.boostMultiplier);
  return {
    present: intIn(r.present, 0, MAX_ATTENDANCE_COINS, d.present),
    presentXp: intIn(r.presentXp, 0, MAX_ATTENDANCE_XP, d.presentXp),
    late: intIn(r.late, 0, MAX_ATTENDANCE_COINS, d.late),
    lateXp: intIn(r.lateXp, 0, MAX_ATTENDANCE_XP, d.lateXp),
    excused: intIn(r.excused, 0, MAX_ATTENDANCE_COINS, d.excused),
    absentLadder: typeof r.absentLadder === "boolean" ? r.absentLadder : d.absentLadder,
    ladder,
    absentFlat: intIn(r.absentFlat, 0, MAX_ATTENDANCE_COINS, d.absentFlat),
    lateAfterMin: intIn(r.lateAfterMin, 0, 240, d.lateAfterMin),
    tiers,
    boostFrom: isoOrNull(r.boostFrom),
    boostUntil: isoOrNull(r.boostUntil),
    boostMultiplier: (BOOST_MULTIPLIERS as readonly number[]).includes(mult) ? mult : d.boostMultiplier,
  };
}

/** Aksiya shu paytda amaldami */
export function boostActive(s: Pick<AttendanceSettings, "boostFrom" | "boostUntil" | "boostMultiplier">, at: Date = new Date()): boolean {
  if (!s.boostFrom || !s.boostUntil || s.boostMultiplier === 1) return false;
  const t = at.getTime();
  return t >= Date.parse(s.boostFrom) && t < Date.parse(s.boostUntil);
}

/** Sozlamalardan dars uchun coin qoidasi ("surat"): aksiya bo'lsa — kelgan/kechikkan coini ko'paytiriladi */
export function rulesFromSettings(s: AttendanceSettings, at: Date = new Date()): AttendanceCoinRules {
  const k = boostActive(s, at) ? s.boostMultiplier : 1;
  const m = (n: number) => Math.round(n * k);
  return {
    present: m(s.present),
    late: m(s.late),
    excused: s.excused,
    absent: s.absentLadder ? -s.ladder[0] : -s.absentFlat,
    absentLadder: s.absentLadder,
    presentXp: s.presentXp,
    lateXp: s.lateXp,
    ladder: [...s.ladder],
    lateAfterMin: s.lateAfterMin,
    tiers: s.tiers.map((t) => ({ untilMin: t.untilMin, coins: m(t.coins), xp: t.xp })),
    boost: k,
  };
}

/**
 * QR/kod bilan kelgan o'quvchining holati va mukofoti, dars boshlanganidan necha daqiqa o'tganiga qarab.
 * Qoidada vaqt bosqichlari bo'lmasa — oddiy "kelgan" (yoki `lateAfterMin` o'tgan bo'lsa "kechikkan").
 */
export function checkInReward(
  rules: AttendanceCoinRules,
  lessonStart: Date | null,
  at: Date = new Date()
): { status: "present" | "late"; coins: number; xp: number; minutes: number } {
  const minutes = lessonStart ? Math.max(0, Math.floor((at.getTime() - lessonStart.getTime()) / 60_000)) : 0;
  const xpOf = (st: "present" | "late") => attendanceXp(rules, st, rules[st]);
  if (lessonStart && rules.lateAfterMin && rules.lateAfterMin > 0 && minutes >= rules.lateAfterMin) {
    return { status: "late", coins: rules.late, xp: xpOf("late"), minutes };
  }
  const tier = lessonStart ? (rules.tiers ?? []).find((t) => minutes < t.untilMin) : undefined;
  if (tier) return { status: "present", coins: tier.coins, xp: tier.xp, minutes };
  return { status: "present", coins: rules.present, xp: xpOf("present"), minutes };
}

/**
 * Holat uchun XP. Yangi qoidada (presentXp/lateXp bor) — alohida belgilangan XP; eski darslarda XP coinga teng edi
 * (o'tgan darslar qayta hisoblanmasin).
 */
export function attendanceXp(rules: AttendanceCoinRules, status: string, coins: number): number {
  if (status === "present" && typeof rules.presentXp === "number") return rules.presentXp;
  if (status === "late" && typeof rules.lateXp === "number") return rules.lateXp;
  if (status !== "present" && status !== "late") return 0;
  return Math.max(coins, 0);
}

/** Zinapoya bo'yicha oydagi `no`-jarima (musbat son) */
export function ladderAmount(ladder: readonly number[], no: number): number {
  return ladder[Math.min(Math.max(no, 1), ladder.length) - 1] ?? 0;
}

/** "−50 / −100" */
export function ladderLabel(ladder: readonly number[]): string {
  return ladder.map((n) => `−${n}`).join(" / ");
}
