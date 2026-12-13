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
export function topic(course: PracticeCourseId, id: string, fill: (t: TopicWriter, rand: () => number) => void, salt = ""): BankQuestion[] {
  const t = topicWriter(course, id);
  // Har mavzuning generatorlari o'z urug'iga ega — bank har safar aynan bir xil chiqadi.
  // salt — bir mavzu uchun ikkinchi fayldagi generatorlar boshqa tasodifiy ketma-ketlik olishi uchun.
  const seed = [...`${course}.${id}${salt}`].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7);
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

/** Ro'yxatdan `n` ta har xil element (asl ro'yxat o'zgarmaydi) */
export function sample<T>(rand: () => number, list: readonly T[], n: number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export interface Pair {
  /** Atama (masalan, «Ctrl+C») */
  a: string;
  /** Uning ma'nosi (masalan, «nusxalash») */
  b: string;
  /** Qo'shimcha izoh (bo'lmasa «a — b.» yoziladi) */
  why?: string;
}

/**
 * Juftliklar jadvalidan ikki yo'nalishli savollar: «a nima?» (variantlar — boshqa b lar) va «b qaysi?» (variantlar — boshqa a lar).
 * Xato variantlar shu jadvalning boshqa qatorlaridan olinadi, shuning uchun ular doim mavzuga oid va ishonarli.
 */
export function pairQuestions(
  t: TopicWriter,
  rand: () => number,
  items: Pair[],
  opts: { fwd?: (p: Pair) => string; back?: (p: Pair) => string; levels?: [PracticeLevel, PracticeLevel]; tip?: string },
): void {
  const [lf, lb] = opts.levels ?? [1, 2];
  for (const p of items) {
    const why = p.why ?? `${p.a} — ${p.b}.`;
    if (opts.fwd) {
      const wrong = sample(rand, items.filter((x) => x.b !== p.b).map((x) => x.b), 3);
      if (wrong.length === 3) t.c(lf, opts.fwd(p), [p.b, wrong[0], wrong[1], wrong[2]], why, opts.tip);
    }
    if (opts.back) {
      const wrong = sample(rand, items.filter((x) => x.a !== p.a).map((x) => x.a), 3);
      if (wrong.length === 3) t.c(lb, opts.back(p), [p.a, wrong[0], wrong[1], wrong[2]], why, opts.tip);
    }
  }
}

/** Toifaga ajratish: har bir misol uchun «Bu qaysi …?» savoli; variantlar — barcha toifalar */
export function classify(t: TopicWriter, rand: () => number, level: PracticeLevel, prompt: (x: string) => string, cats: string[], items: [string, string, string][], tip?: string) {
  for (const [x, cat, why] of items) {
    const others = sample(rand, cats.filter((c) => c !== cat), 3);
    const opts = [cat, ...others];
    if (opts.length < 2) continue;
    t.c(level, prompt(x), opts as [string, string, string, string], why, tip);
  }
}
