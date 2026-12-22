// «Testlar» tayyorlik mukofotlari jadvali (server va brauzer uchun — bazaga bog'liq emas).
// 2026-12-21 23:59 (Toshkent) gacha: 30% — +100, 50% — +200, 70% — +300, 100% — +500 va +100 XP.
// Undan keyin: faqat 100% — +250 coin va +100 XP (oldin olinganlar o'zida qoladi, 100% ikkinchi marta berilmaydi).

export const READY_QUARTER = 1;

export const READY_TIERS = [
  { pct: 30, coin: 100, xp: 0 },
  { pct: 50, coin: 200, xp: 0 },
  { pct: 70, coin: 300, xp: 0 },
  { pct: 100, coin: 500, xp: 100 },
] as const;

/** Bosqich mukofotlarining oxirgi daqiqasi */
export const READY_TIERS_DEADLINE = new Date("2026-12-21T23:59:59.999+05:00");

/** Muddatdan keyingi yagona mukofot */
export const READY_LATE_TIER = { pct: 100, coin: 250, xp: 100 } as const;

export type ReadyTier = { pct: number; coin: number; xp: number };

export const readyTiersOpen = (now: Date = new Date()): boolean => now.getTime() <= READY_TIERS_DEADLINE.getTime();

/** Hozir olish mumkin bo'lgan bosqichlar */
export function activeReadyTiers(now: Date = new Date()): ReadyTier[] {
  return readyTiersOpen(now) ? READY_TIERS.map((t) => ({ ...t })) : [{ ...READY_LATE_TIER }];
}

/** 2026-12-22 23:59:59 da tayyorligi 90% dan past bo'lganlardan bir martalik jarima (avval 70% / −300 edi, muddatgacha o'zgartirildi) */
export const READY_PENALTY = { pct: 90, coin: 500, deadline: new Date("2026-12-22T23:59:59.999+05:00") } as const;
export const readyPenaltyPending = (now: Date = new Date()): boolean => now.getTime() <= READY_PENALTY.deadline.getTime();
