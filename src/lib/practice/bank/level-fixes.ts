import type { BankQuestion } from "../types";
import { LEVEL_CS8 } from "./level-cs8";
import { LEVEL_PY9 } from "./level-py9";
import { LEVEL_UX10_A } from "./level-ux10-a";
import { LEVEL_UX10_B } from "./level-ux10-b";
import { LEVEL_UX10_C } from "./level-ux10-c";
import { LEVEL_UX10_D } from "./level-ux10-d";
import { LEVEL_UX10_E } from "./level-ux10-e";

// Namuna (maktab bergan 1-chorak mashq testi) darajasiga keltirish — fixes.ts dan KEYIN qo'llanadi.
// Namunada to'g'ri javob uzunligidan bilinmaydi: chalg'ituvchi variantlar ham to'g'risidek uzun va ishonarli
// («Internet ulanish tezligini sezilarli darajada oshirib beradigan tizim»). Shu yerda to'g'ri javobi boshqalardan
// sezilarli uzun savollarning bitta chalg'ituvchi varianti shunday qayta yoziladi, 3 variantli tasniflash savollariga
// esa to'rtinchi variant qo'shiladi (namunadagidek har savolda 4 variant).
// "=" — shu o'rindagi joriy (fixes.ts dan keyingi) variant saqlanadi; 0-o'rin (to'g'ri javob) doim "=".
// Variantlar soni oshsa, boshlangan urinishlardagi eski tartib mos kelmaydi — service.orderOf yangi tartib tuzadi.

export const LEVEL_FIXES: Record<string, string[]> = {
  ...LEVEL_CS8,
  ...LEVEL_PY9,
  ...LEVEL_UX10_A,
  ...LEVEL_UX10_B,
  ...LEVEL_UX10_C,
  ...LEVEL_UX10_D,
  ...LEVEL_UX10_E,
};

export function applyLevelFixes(list: BankQuestion[]): BankQuestion[] {
  return list.map((q) => {
    const fix = LEVEL_FIXES[q.key];
    if (!fix || q.type !== "choice" || !q.options) return q;
    const n = q.options.length;
    if (fix.length < n || fix.length > 4 || fix[0] !== "=" || fix.some((o, i) => o === "=" && i >= n)) return q;
    return { ...q, options: fix.map((o, i) => (o === "=" ? q.options![i] : o)) };
  });
}
