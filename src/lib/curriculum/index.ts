import type { IQuizQuestion } from "@/lib/db/models/quiz.model";
import { bankFor } from "@/lib/practice/bank";
import { answerLengthBias } from "@/lib/quiz-quality";
import { seededRandom, shuffled } from "@/lib/practice/engine";
import type { BankQuestion, PracticeCourseId } from "@/lib/practice/types";
import { CS8_PLAN } from "./cs8";
import { PY9_PLAN } from "./py9";
import { UX10_PLAN } from "./ux10";
import { CS8_Q2_PLAN } from "./cs8-q2";
import { PY9_Q2_PLAN } from "./py9-q2";
import { UX10_Q2_PLAN } from "./ux10-q2";
import type { CoursePlan, PlanLesson } from "./types";

// Choraklar bo'yicha dars rejalari (faqat serverda: savollar banki node:crypto ishlatadi).

const PLANS: Record<PracticeCourseId, CoursePlan[]> = {
  cs8: [CS8_PLAN, CS8_Q2_PLAN],
  py9: [PY9_PLAN, PY9_Q2_PLAN],
  ux10: [UX10_PLAN, UX10_Q2_PLAN],
};

/** Rejasi tayyor choraklar */
export const PLAN_QUARTERS = [1, 2] as const;

/** 1-chorak rejasi */
export function planFor(course: PracticeCourseId): CoursePlan {
  return PLANS[course][0];
}

/** Chorak rejasi (yo'q bo'lsa — null) */
export function planForQuarter(course: PracticeCourseId, quarter: number): CoursePlan | null {
  return PLANS[course].find((p) => p.quarter === quarter) ?? null;
}

export function findPlanLesson(course: PracticeCourseId, key: string): PlanLesson | null {
  for (const plan of PLANS[course]) {
    const hit = plan.lessons.find((l) => l.key === key);
    if (hit) return hit;
  }
  return null;
}

function seedOf(text: string): number {
  return [...text].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 11);
}

/**
 * Dars testi: "Testlar" bankidagi variantli savollardan. Bir mavzuni bir nechta dars o'rgatsa, savollar ular orasida
 * bo'linadi (har darsda boshqa savollar). Natija har safar bir xil — qayta yaratilganda ham.
 */
export function quizQuestionsFor(course: PracticeCourseId, key: string): Omit<IQuizQuestion, "_id">[] {
  const lesson = findPlanLesson(course, key);
  if (!lesson) return [];
  // Darsning o'z savollari (2-chorakdan)
  if (lesson.questions?.length) {
    return lesson.questions.map(([prompt, correct, ...wrong]) => ({
      type: "single_choice" as const,
      prompt,
      options: shuffled([correct, ...wrong], seededRandom(seedOf(`${key}:${prompt}`))),
      correctAnswers: [correct],
      points: 1,
      grading: "auto" as const,
    }));
  }
  const plan = planForQuarter(course, lesson.quarter)!;
  const groupKey = lesson.practice.join("+");
  const siblings = plan.lessons.filter((l) => l.practice.join("+") === groupKey);
  const index = siblings.findIndex((l) => l.key === key);

  const { pool, size } = quizPool(course, lesson.practice, lesson.quizSize);
  if (pool.length === 0) return [];

  // Avvalgi darslar olgan savollardan keyingilari; bank yetmasa — boshidan aylanadi
  const offset = siblings.slice(0, index).reduce((s, l) => s + Math.min(l.quizSize, size), 0);
  const picked: BankQuestion[] = [];
  for (let i = 0; i < size; i++) picked.push(pool[(offset + i) % pool.length]);
  picked.sort((a, b) => a.level - b.level);

  return picked.map((q) => {
    const options = shuffled(q.options!, seededRandom(seedOf(q.key)));
    return {
      type: "single_choice" as const,
      prompt: q.prompt,
      options,
      correctAnswers: [q.options![0]],
      points: 1,
      explanation: q.tip ? `${q.explanation}\n💡 ${q.tip}` : q.explanation,
      grading: "auto" as const,
    };
  });
}

/** Bankda adolatli savol kam bo'lsa ham testda kamida shuncha savol bo'ladi */
const MIN_QUIZ = 6;

/**
 * Dars testi uchun savollar havzasi va test hajmi. Bir xil matnli savol bankda turli mavzularda uchrashi mumkin —
 * bir marta olinadi. To'g'ri javobi uzunligidan bilinib qoladigan savollar olinmaydi: adolatli savollar kam bo'lsa,
 * test qisqaroq bo'ladi (bir mavzudagi darslarda savol takrorlanishi ham mumkin) — faqat MIN_QUIZ ga yetmasa qo'shiladi.
 */
export function quizPool(course: PracticeCourseId, practice: string[], want: number): { pool: BankQuestion[]; size: number } {
  const topics = new Set(practice);
  const seen = new Set<string>();
  const fair: BankQuestion[] = [];
  const biased: BankQuestion[] = [];
  for (const q of bankFor(course)) {
    if (q.type !== "choice" || !topics.has(q.topic) || (q.options?.length ?? 0) < 2 || seen.has(q.prompt)) continue;
    seen.add(q.prompt);
    const bias = answerLengthBias({ type: "single_choice", options: q.options, correctAnswers: [q.options![0]] });
    (bias.biased ? biased : fair).push(q);
  }
  const rand = seededRandom(seedOf(`${course}:${practice.join("+")}`));
  const pool = shuffled(fair, rand);
  const size = Math.min(want, Math.max(pool.length, MIN_QUIZ), pool.length + biased.length);
  return { pool: pool.length >= size ? pool : [...pool, ...shuffled(biased, rand)], size };
}

// ─── Mavjud darslar bilan solishtirish ───────────────────────────────────────

const STOP = new Set([
  "va", "bilan", "uchun", "ning", "dagi", "orqali", "hamda", "ham", "dars", "darsi", "mavzu", "asosiy", "asoslari",
  "tushunchasi", "tushunchalari", "ishlash", "yaratish", "loyihasini", "amaliy", "amaliyot", "kirish", "tanishuv",
]);

/** Matnni so'z o'zaklariga ajratadi: kichik harf, tutuq belgilarsiz, qo'shimchalar ta'sirini kamaytirish uchun 5 harf */
export function stems(text: string): Set<string> {
  const clean = text
    .toLowerCase()
    .replace(/[ʻʼ‘’'`]/g, "")
    .replace(/[^a-z0-9а-яё+#]+/gi, " ");
  const out = new Set<string>();
  for (const w of clean.split(/\s+/)) {
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    out.add(w.slice(0, 5));
  }
  return out;
}

export interface ExistingLessonLite {
  id: string;
  title: string;
  topic?: string;
  planKey?: string | null;
}

/** Reja darsiga eng o'xshash mavjud dars: avval planKey, keyin nom o'xshashligi (bir darsga bitta moslik) */
export function matchPlan(plan: PlanLesson[], existing: ExistingLessonLite[]): Map<string, { lessonId: string; exact: boolean }> {
  const result = new Map<string, { lessonId: string; exact: boolean }>();
  const used = new Set<string>();
  const keys = new Set(plan.map((p) => p.key));

  for (const l of existing) {
    if (l.planKey && keys.has(l.planKey) && !result.has(l.planKey)) {
      result.set(l.planKey, { lessonId: l.id, exact: true });
      used.add(l.id);
    }
  }

  const pairs: { key: string; id: string; score: number }[] = [];
  const planStems = new Map(plan.map((p) => [p.key, { title: stems(p.title), topic: stems(p.topic) }]));
  for (const l of existing) {
    if (used.has(l.id)) continue;
    const own = stems(`${l.title} ${l.topic ?? ""}`);
    if (own.size === 0) continue;
    for (const p of plan) {
      if (result.has(p.key)) continue;
      const s = planStems.get(p.key)!;
      const target = new Set([...s.title, ...s.topic]);
      let hit = 0;
      for (const w of own) if (target.has(w)) hit++;
      // Dars nomidagi so'zlarning qanchasi reja darsida bor + reja nomining qanchasi darsda bor
      let titleHit = 0;
      for (const w of s.title) if (own.has(w)) titleHit++;
      const score = hit / own.size + (s.title.size ? titleHit / s.title.size : 0);
      if (score >= 0.9) pairs.push({ key: p.key, id: l.id, score });
    }
  }
  pairs.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
  for (const pr of pairs) {
    if (result.has(pr.key) || used.has(pr.id)) continue;
    result.set(pr.key, { lessonId: pr.id, exact: false });
    used.add(pr.id);
  }
  return result;
}

/**
 * Yangi darslarni mavjudlari orasiga reja tartibida joylaydi: har bir yangi dars rejadagi oldingi (bor yoki
 * shu safar qo'shilgan) darsdan keyin turadi. Natija — yakuniy tartib (id yoki "new:<kalit>").
 */
export function mergeOrder(planKeys: string[], existingOrdered: string[], anchors: Map<string, string>, adding: Set<string>): string[] {
  const seq = [...existingOrdered];
  let prev: string | null = null;
  for (const key of planKeys) {
    if (adding.has(key)) {
      const token = `new:${key}`;
      const at = prev ? seq.indexOf(prev) + 1 : firstAnchoredIndex(planKeys, key, anchors, seq);
      seq.splice(at, 0, token);
      prev = token;
    } else if (anchors.has(key)) {
      prev = anchors.get(key)!;
    }
  }
  return seq;
}

/** Oldinda hech narsa bo'lmasa: rejada keyin keladigan birinchi mavjud dars oldiga (yo'q bo'lsa — boshiga) */
function firstAnchoredIndex(planKeys: string[], key: string, anchors: Map<string, string>, seq: string[]): number {
  const from = planKeys.indexOf(key);
  for (const k of planKeys.slice(from + 1)) {
    const id = anchors.get(k);
    if (id && seq.includes(id)) return seq.indexOf(id);
  }
  return 0;
}
