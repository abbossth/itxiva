// "Testlar" bo'limining sof (bazasiz) mantig'i: javobni tekshirish, yulduzlar, takrorlash jadvali, tayyorlik foizi,
// imtihon sinovi ballari. Hammasi testlanadigan oddiy funksiyalar.

export const STAGE_SIZE = 10;
export const REVIEW_SIZE = 10;
export const MIX_SIZE = 12;
/** Imtihon sinovi rasmiy formatda: 25 ta yopiq test (3 balldan) + 5 ta ochiq savol (5 balldan) = 100 ball */
export const EXAM_CHOICE = 25;
export const EXAM_TEXT = 5;
export const EXAM_CHOICE_POINTS = 3;
export const EXAM_TEXT_POINTS = 5;
export const EXAM_PASS = 60;
export const EXAM_MINUTES = 45;
/** Kunlik maqsad (javoblar soni) */
export const DAILY_GOAL = 20;

// ---------- Javobni tekshirish ----------

/** Yozma javobni solishtirish uchun: katta-kichik harf, bo'shliqlar, apostrof va qo'shtirnoq turlari tenglashtiriladi */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[“”«»„]/g, '"')
    .replace(/"/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!;]+$/, "")
    .trim();
}

/** Yozma javob to'g'rimi: qabul qilinadigan javoblardan biriga mos (bo'shliqlarsiz solishtirish ham) */
export function isTextAnswerCorrect(given: string, answers: string[]): boolean {
  const g = normalizeAnswer(given);
  if (!g) return false;
  const gTight = g.replace(/\s/g, "");
  return answers.some((a) => {
    const n = normalizeAnswer(a);
    return n.length > 0 && (n === g || n.replace(/\s/g, "") === gTight);
  });
}

// ---------- Yulduzlar va bosqichlar ----------

/** Bosqich natijasi: 60% — 1 yulduz (o'tdi), 80% — 2, 95% — 3 */
export function starsFor(correct: number, total: number): number {
  if (total <= 0) return 0;
  const p = correct / total;
  if (p >= 0.95) return 3;
  if (p >= 0.8) return 2;
  if (p >= 0.6) return 1;
  return 0;
}

/** Daraja ochiqmi: 1-daraja doim ochiq, keyingisi — oldingi darajadan kamida 1 yulduz olinganda */
export function isLevelUnlocked(level: number, bestStars: Record<number, number>): boolean {
  if (level <= 1) return true;
  return (bestStars[level - 1] ?? 0) >= 1;
}

// ---------- Takrorlash jadvali (Leitner) ----------

const BOX_DAYS = [0, 1, 2, 4, 8, 16];

/** Javobdan keyin qutining yangi holati: to'g'ri — keyingi quti, xato — boshiga (darhol takrorlanadi) */
export function nextBox(box: number, correct: boolean, now = new Date()): { box: number; dueAt: Date } {
  const next = correct ? Math.min(BOX_DAYS.length - 1, box + 1) : 0;
  return { box: next, dueAt: new Date(now.getTime() + BOX_DAYS[next] * 86_400_000) };
}

// ---------- Tayyorlik ----------

export interface TopicStat {
  topic: string;
  answered: number;
  correct: number;
}

/** Mavzu bo'yicha ishonchli natija uchun kerakli javoblar soni */
export const TOPIC_MIN_ANSWERS = 10;

/** Mavzu ko'rsatkichi (0–100): to'g'ri javoblar ulushi × qamrov (kamida 10 ta javob bo'lsa to'liq) */
export function topicScore(stat: TopicStat | undefined): number {
  if (!stat || stat.answered === 0) return 0;
  const accuracy = stat.correct / stat.answered;
  const coverage = Math.min(1, stat.answered / TOPIC_MIN_ANSWERS);
  return Math.round(accuracy * coverage * 100);
}

/** Imtihonga tayyorlik (0–100): barcha mavzular ko'rsatkichlarining o'rtachasi (ishlanmagan mavzu — 0) */
export function readiness(topicIds: string[], stats: TopicStat[]): number {
  if (topicIds.length === 0) return 0;
  const by = new Map(stats.map((s) => [s.topic, s]));
  const sum = topicIds.reduce((acc, id) => acc + topicScore(by.get(id)), 0);
  return Math.round(sum / topicIds.length);
}

export function accuracyPct(correct: number, answered: number): number {
  return answered > 0 ? Math.round((correct / answered) * 100) : 0;
}

// ---------- Imtihon sinovi ----------

/** 100 ballik natija: yopiq test 3 balldan, yozma savol 5 balldan */
export function examScore(items: { type: "choice" | "text"; correct: boolean | null }[]): number {
  let s = 0;
  for (const it of items) if (it.correct) s += it.type === "choice" ? EXAM_CHOICE_POINTS : EXAM_TEXT_POINTS;
  return s;
}

// ---------- Tasodifiylik ----------

/** Urug'li tasodifiy sonlar (mulberry32) — bank generatorlari va testlar uchun takrorlanuvchan */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Variantlar uchun tasodifiy tartib: order[ko'rsatilgan o'rin] = asl indeks */
export function optionOrder(count: number, rand: () => number = Math.random): number[] {
  return shuffled(
    Array.from({ length: count }, (_, i) => i),
    rand
  );
}

export interface Candidate {
  id: string;
  topic: string;
  /** Hech ko'rilmagan */
  fresh: boolean;
  /** Oxirgi javob xato edi */
  weak: boolean;
}

/**
 * Bosqich uchun savollar tanlash: avval ko'rilmaganlar va xato qilinganlar, keyin qolganlari — har guruh ichida tasodifiy.
 * Shunda har urinish yangi savollar beradi, xatolar esa qaytib keladi.
 */
export function pickForStage(cands: Candidate[], size: number, rand: () => number = Math.random): string[] {
  const fresh = shuffled(cands.filter((c) => c.fresh), rand);
  const weak = shuffled(cands.filter((c) => !c.fresh && c.weak), rand);
  const rest = shuffled(cands.filter((c) => !c.fresh && !c.weak), rand);
  // Xatolar ham kelsin: bosqichning ~30% i xato qilinganlardan (bo'lsa)
  const weakQuota = Math.min(weak.length, Math.round(size * 0.3));
  const picked = [...weak.slice(0, weakQuota), ...fresh, ...weak.slice(weakQuota), ...rest].slice(0, size);
  return shuffled(picked, rand).map((c) => c.id);
}

/** Bir nechta mavzudan teng taqsimlab tanlash (imtihon sinovi va aralash mashq) */
export function pickSpread(cands: Candidate[], size: number, rand: () => number = Math.random): string[] {
  const byTopic = new Map<string, Candidate[]>();
  for (const c of shuffled(cands, rand)) {
    const list = byTopic.get(c.topic) ?? [];
    list.push(c);
    byTopic.set(c.topic, list);
  }
  // Har mavzu ichida: avval ko'rilmagan/xato qilinganlar
  for (const [k, list] of byTopic) byTopic.set(k, [...list.filter((c) => c.fresh || c.weak), ...list.filter((c) => !c.fresh && !c.weak)]);
  const topics = shuffled([...byTopic.keys()], rand);
  const out: string[] = [];
  let round = 0;
  while (out.length < size) {
    let added = false;
    for (const t of topics) {
      const c = byTopic.get(t)![round];
      if (c && out.length < size) {
        out.push(c.id);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  return out;
}
