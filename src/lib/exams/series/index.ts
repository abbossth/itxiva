import type { Q1ExamDef } from "../q1-exams";
import { G8_SERIES } from "./g8";
import { G9_SERIES } from "./g9";
import { G10_SERIES } from "./g10";
import { G11_SERIES } from "./g11";

// 1-chorak bo'yicha har sinf uchun 4 ta imtihon (asosiy 1-chorak imtihonidan tashqari, savollari boshqa).

export interface SeriesExamDef extends Q1ExamDef {
  /** Sinf ichidagi tartib raqami: 1–4 */
  no: number;
}

export const SERIES_PER_GRADE = 4;

export const SERIES_EXAMS: readonly SeriesExamDef[] = [G8_SERIES, G9_SERIES, G10_SERIES, G11_SERIES].flatMap((list) =>
  list.map((d, i) => ({ ...d, no: i + 1 }))
);

export const seriesExamTitle = (d: Pick<SeriesExamDef, "grade" | "subject" | "no">) => `1-chorak, ${d.no}-imtihon — ${d.grade}-sinf (${d.subject})`;
