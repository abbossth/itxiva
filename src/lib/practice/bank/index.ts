import { createHash } from "node:crypto";
import type { BankQuestion, PracticeCourseId } from "../types";
import * as cs8a from "./cs8-a";
import * as cs8b from "./cs8-b";
import * as cs8c from "./cs8-c";
import * as cs8d from "./cs8-d";
import * as cs8e from "./cs8-e";
import * as cs8f from "./cs8-f";
import * as py9a from "./py9-a";
import * as py9b from "./py9-b";
import * as py9c from "./py9-c";
import * as py9d from "./py9-d";
import * as py9e from "./py9-e";
import * as py9f from "./py9-f";
import * as py9g from "./py9-g";
import * as ux10a from "./ux10-a";
import * as ux10b from "./ux10-b";
import * as ux10c from "./ux10-c";
import * as ux10d from "./ux10-d";
import * as ux10e from "./ux10-e";
import * as ux10f from "./ux10-f";
import { applyFixes } from "./fixes";
import { applyLevelFixes } from "./level-fixes";
import { withinSampleLevel } from "./sample-level";

// Savollar banki: barcha kurs fayllaridagi savollarni yig'adi (faqat serverda — node:crypto).
// Bir mavzu bir nechta fayl/eksportda bo'lishi mumkin; mavzu savolning `topic` maydonidan olinadi.
// Kalit savol matnidan olingani uchun ikki generator aynan bir xil savol chiqarsa — birinchisi qoladi.

function collect(...mods: Record<string, unknown>[]): BankQuestion[] {
  const out: BankQuestion[] = [];
  const seen = new Set<string>();
  for (const m of mods)
    for (const v of Object.values(m))
      if (Array.isArray(v))
        for (const q of v as BankQuestion[]) {
          if (seen.has(q.key)) continue;
          seen.add(q.key);
          out.push(q);
        }
  return out;
}

const BY_COURSE: Record<PracticeCourseId, BankQuestion[]> = {
  // withinSampleLevel — namuna darajasidan yuqori (uzun kodli, formulali) savollar chiqariladi (sample-level.ts)
  cs8: withinSampleLevel(applyLevelFixes(applyFixes(collect(cs8a, cs8b, cs8c, cs8d, cs8e, cs8f)))),
  py9: withinSampleLevel(applyLevelFixes(applyFixes(collect(py9a, py9b, py9c, py9d, py9e, py9f, py9g)))),
  ux10: withinSampleLevel(applyLevelFixes(applyFixes(collect(ux10a, ux10b, ux10c, ux10d, ux10e, ux10f)))),
};

export const BANK: BankQuestion[] = [...BY_COURSE.cs8, ...BY_COURSE.py9, ...BY_COURSE.ux10];

export function bankFor(course: PracticeCourseId): BankQuestion[] {
  return BY_COURSE[course];
}

/** Bank mazmunining xeshi — o'zgarmagan bo'lsa bazaga qayta yozilmaydi */
export const BANK_HASH = createHash("sha1").update(JSON.stringify(BANK)).digest("hex").slice(0, 16);
