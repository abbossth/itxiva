import { createHash } from "node:crypto";
import type { BankQuestion, PracticeCourseId, PracticeLevel } from "../types";
import { seededRandom } from "../engine";

// Savollar bankini yozish uchun qisqa yordamchilar.
//   c(daraja, savol, [TO'G'RI, xato1, xato2, xato3], izoh, eslab_qol?) — variantli savol (to'g'risi doim birinchi yoziladi)
//   w(daraja, savol, javob(lar), izoh, eslab_qol?)                    — yozma (ochiq) savol
// Kalit savol matnining xeshidan olinadi: savol qo'shilsa yoki tartibi o'zgarsa ham eski kalitlar o'zgarmaydi.

export function questionKey(course: PracticeCourseId, topic: string, prompt: string): string {
  return `${course}.${topic}.${createHash("sha1").update(prompt).digest("hex").slice(0, 10)}`;
}

export interface TopicWriter {
  c(level: PracticeLevel, prompt: string, options: [string, string, string, string] | [string, string, string] | [string, string], explanation: string, tip?: string): void;
  w(level: PracticeLevel, prompt: string, answers: string | string[], explanation: string, tip?: string): void;
  list: BankQuestion[];
}

export function topicWriter(course: PracticeCourseId, topic: string): TopicWriter {
  const list: BankQuestion[] = [];
  return {
    list,
    c(level, prompt, options, explanation, tip) {
      list.push({ key: questionKey(course, topic, prompt), course, topic, level, type: "choice", prompt, options: [...options], explanation, ...(tip ? { tip } : {}) });
    },
    w(level, prompt, answers, explanation, tip) {
      list.push({
        key: questionKey(course, topic, prompt),
        course,
        topic,
        level,
        type: "text",
        prompt,
        answers: Array.isArray(answers) ? answers : [answers],
        explanation,
        ...(tip ? { tip } : {}),
      });
    },
  };
}

/** Bir mavzu savollarini yozish: `fill` ichida c()/w() chaqiriladi */
export function topic(course: PracticeCourseId, id: string, fill: (t: TopicWriter, rand: () => number) => void): BankQuestion[] {
  const t = topicWriter(course, id);
  // Har mavzuning generatorlari o'z urug'iga ega — bank har safar aynan bir xil chiqadi
  const seed = [...`${course}.${id}`].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);
  fill(t, seededRandom(seed));
  return t.list;
}

/** [min, max] oralig'idagi butun son */
export function rint(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

export function pick<T>(rand: () => number, list: readonly T[]): T {
  return list[Math.floor(rand() * list.length)];
}

/**
 * To'g'ri javob va xato variantlar: takrorlanmaydigan 3 ta xato tanlanadi (to'g'ri javobga teng bo'lganlari tashlanadi).
 * Yetmasa — `fallback` dan to'ldiriladi.
 */
export function distinct(correct: string, wrongs: string[], fallback: () => string): [string, string, string, string] {
  const out: string[] = [];
  for (const w of [...wrongs]) {
    if (w !== correct && !out.includes(w)) out.push(w);
    if (out.length === 3) break;
  }
  let guard = 0;
  while (out.length < 3 && guard++ < 50) {
    const f = fallback();
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  // Fallback ham yetmasa (masalan, doim bir xil qiymat qaytarsa): son javobga qo'shni sonlar
  const n = Number(correct);
  for (let k = 1; out.length < 3 && Number.isFinite(n) && k < 20; k++) {
    for (const v of [String(n + k), String(n - k)]) if (out.length < 3 && v !== correct && !out.includes(v)) out.push(v);
  }
  if (out.length < 3) throw new Error(`Savol uchun yetarli xato variant topilmadi: ${correct}`);
  return [correct, out[0], out[1], out[2]];
}

/** Kod bloki (savol matnida ``` bilan ajratiladi) */
export function code(src: string): string {
  return "```\n" + src.replace(/^\n+|\s+$/g, "") + "\n```";
}
