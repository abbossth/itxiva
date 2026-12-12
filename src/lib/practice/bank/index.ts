import { createHash } from "node:crypto";
import type { BankQuestion, PracticeCourseId } from "../types";
import * as cs8a from "./cs8-a";
import * as cs8b from "./cs8-b";
import * as cs8c from "./cs8-c";
import * as py9a from "./py9-a";
import * as py9b from "./py9-b";
import * as py9c from "./py9-c";
import * as ux10a from "./ux10-a";
import * as ux10b from "./ux10-b";
import * as ux10c from "./ux10-c";

// Savollar banki: barcha kurs fayllaridagi savollarni yig'adi (faqat serverda — node:crypto).
// Bir mavzu bir nechta fayl/eksportda bo'lishi mumkin; mavzu savolning `topic` maydonidan olinadi.

function collect(...mods: Record<string, unknown>[]): BankQuestion[] {
  const out: BankQuestion[] = [];
  for (const m of mods) for (const v of Object.values(m)) if (Array.isArray(v)) out.push(...(v as BankQuestion[]));
  return out;
}

const BY_COURSE: Record<PracticeCourseId, BankQuestion[]> = {
  cs8: collect(cs8a, cs8b, cs8c),
  py9: collect(py9a, py9b, py9c),
  ux10: collect(ux10a, ux10b, ux10c),
};

export const BANK: BankQuestion[] = [...BY_COURSE.cs8, ...BY_COURSE.py9, ...BY_COURSE.ux10];

export function bankFor(course: PracticeCourseId): BankQuestion[] {
  return BY_COURSE[course];
}

/** Bank mazmunining xeshi — o'zgarmagan bo'lsa bazaga qayta yozilmaydi */
export const BANK_HASH = createHash("sha1").update(JSON.stringify(BANK)).digest("hex").slice(0, 16);
