import type { BankQuestion } from "../types";

// Namuna (maktab bergan 1-chorak mashq testi) darajasidan yuqori savollar bankdan chiqariladi.
// Namunada kodli savollar bir qatorli (len('salom'), 2 ** 3, 10 % 3, range(1, 5)), amaliy topshiriqlarda kod ko'pi bilan
// 3 qator; formula bilan hisoblanadigan maket o'lchamlari yo'q. Shu sababli:
//   - 4 qatordan uzun kodni kuzatish savollari (klass + maxsus metodlar, ichma-ich sikllar) chiqariladi;
//   - grid ustun kengligini formula bilan hisoblash savollari chiqariladi.
// Chiqarilgan savollar bazada nofaol bo'ladi (seed.ts), boshlangan urinishlarda esa ID bo'yicha ko'rinaveradi.

export const SAMPLE_CODE_LINES = 4;

export function codeLines(prompt: string): number {
  const block = prompt.match(/```\n?([\s\S]*?)```/);
  if (block) return block[1].trim().split("\n").length;
  return prompt.includes("\n") ? prompt.split("\n").length - 1 : 0;
}

export function aboveSampleLevel(q: Pick<BankQuestion, "prompt" | "topic" | "course">): boolean {
  if (codeLines(q.prompt) > SAMPLE_CODE_LINES) return true;
  if (q.course === "ux10" && q.topic === "grid" && /ustun kengligi/i.test(q.prompt)) return true;
  return false;
}

export const withinSampleLevel = (list: BankQuestion[]): BankQuestion[] => list.filter((q) => !aboveSampleLevel(q));
