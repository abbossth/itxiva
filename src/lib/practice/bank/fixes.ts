import type { BankQuestion } from "../types";
import { FIXES_CS8 } from "./fixes-cs8";
import { FIXES_PY9 } from "./fixes-py9";
import { FIXES_UX10 } from "./fixes-ux10";
import { AMBIGUOUS_FIXES, EXTRA_ANSWERS } from "./fixes-answers";

// Variantlar tuzatmalari: to'g'ri javob boshqa variantlardan ancha uzun bo'lsa, o'quvchi uni uzunligidan topib oladi
// (src/lib/quiz-quality.ts). Bunday savollarning variantlari shu yerda savol kaliti bo'yicha qayta yoziladi —
// asl fayllar o'zgarmaydi. "=" — shu o'rindagi asl variant saqlanadi (odatda 0-o'rin, ya'ni to'g'ri javob).
// Variantlar soni va tartibi o'zgarmaydi: boshlangan urinishlar (ko'rsatish tartibi indekslarda saqlanadi) buzilmaydi.

export const FIXES: Record<string, string[]> = { ...FIXES_CS8, ...FIXES_PY9, ...FIXES_UX10, ...AMBIGUOUS_FIXES };

export function applyFixes(list: BankQuestion[]): BankQuestion[] {
  return list.map((q) => {
    const extra = EXTRA_ANSWERS[q.key];
    if (extra && q.type === "text") return { ...q, answers: [...(q.answers ?? []), ...extra.filter((x) => !q.answers?.includes(x))] };
    const fix = FIXES[q.key];
    if (!fix || q.type !== "choice" || !q.options || fix.length !== q.options.length) return q;
    return { ...q, options: fix.map((o, i) => (o === "=" ? q.options![i] : o)) };
  });
}
