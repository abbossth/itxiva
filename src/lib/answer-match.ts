// Yozma javobni solishtirish (amaliyot testlari va dars testlaridagi qisqa javob uchun umumiy).
// Katta-kichik harf ahamiyatsiz — dasturlash atamalaridan tashqari: Python'ning True/False/None, funksiya chaqiruvi
// (print(), len()), __init__ kabi nomlar, qo'shtirnoqdagi qiymat va camelCase/PascalCase identifikatorlar
// (getElementById, SyntaxError). Tugmalar (Ctrl+V), kengaytmalar (.xlsx), manzillar va formulalar — harf ahamiyatsiz.
// Telefon klaviaturasi qo'shadigan ko'rinmas belgilar olib tashlanadi, kirillcha o'xshash harflar lotinchaga tenglashtiriladi.

const HOMOGLYPH: Record<string, string> = {
  а: "a", в: "b", е: "e", ё: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x", і: "i", ј: "j",
  А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X", І: "I", Ј: "J",
};
const SPECIAL = new Set(["True", "False", "None"]);

/** Katta-kichik harf muhim bo'lgan javobmi (dasturlash atamasi) */
export function caseMatters(answer: string): boolean {
  const a = answer.trim();
  if (SPECIAL.has(a)) return true;
  if (/[A-Za-z_]\w*\(/.test(a) || a.includes("__")) return true;
  if (/^(["']).*\1$/.test(a)) return true;
  return a.length >= 6 && /^[A-Za-z_]\w*$/.test(a) && /[a-z][A-Z]/.test(a);
}

/** Lotincha so'z ichidagi kirillcha o'xshash harflarni almashtirish (butunlay kirillcha so'zlar o'zgarmaydi) */
function fixHomoglyphs(s: string): string {
  return s.replace(/\S+/g, (w) => (/[a-zA-Z]/.test(w) ? w.replace(/[а-яёіјА-ЯІЈ]/g, (c) => HOMOGLYPH[c] ?? c) : w));
}

/** Solishtirish uchun: ko'rinmas belgilar, bo'shliqlar, apostrof va qo'shtirnoq turlari, oxirgi nuqta */
export function normalizeAnswer(raw: string, keepCase = false): string {
  const s = fixHomoglyphs(
    raw
      .normalize("NFKC")
      .replace(/[­​-‏⁠-⁤﻿]/g, "")
      .replace(/[‘’ʻʼ`´]/g, "'")
      .replace(/[“”«»„]/g, '"')
      .replace(/"/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.!;]+$/, "")
      .trim()
  );
  return keepCase ? s : s.toLowerCase();
}

/** Yozma javob to'g'rimi: qabul qilinadigan javoblardan biriga mos (bo'shliqlarsiz solishtirish ham) */
export function isTextAnswerCorrect(given: string, answers: string[]): boolean {
  if (!normalizeAnswer(given)) return false;
  return answers.some((a) => {
    const strict = caseMatters(a);
    const n = normalizeAnswer(a, strict);
    const g = normalizeAnswer(given, strict);
    return n.length > 0 && (n === g || n.replace(/\s/g, "") === g.replace(/\s/g, ""));
  });
}
