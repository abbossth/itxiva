import { code, distinct, rint, type TopicWriter } from "./helpers";

// Python savollari uchun umumiy yordamchilar (bank fayli emas — index.ts uni yig'maydi).

/** «Natija qanday?» savoli: kod + to'g'ri javob + xato variantlar */
export function out(t: TopicWriter, rand: () => number, level: 1 | 2 | 3, src: string, ans: string, wrongs: string[], why: string, tip?: string) {
  t.c(level, `Natija qanday?\n${code(src)}`, distinct(ans, wrongs, () => `${ans} ${rint(rand, 1, 9)}`), why, tip);
}

/** Yozma: «Natijani yozing» */
export function outW(t: TopicWriter, level: 1 | 2 | 3, src: string, ans: string | string[], why: string, tip?: string) {
  t.w(level, `Natijani yozing:\n${code(src)}`, ans, why, tip);
}

export const pyList = (xs: (number | string)[]) => `[${xs.map((x) => (typeof x === "string" ? `'${x}'` : String(x))).join(", ")}]`;
