import { z } from "zod";
import { generateStructured, isAiConfigured } from "@/lib/ai/claude";
import { findTopic, getPracticeCourse } from "./courses";
import type { PracticeAttemptKind, PracticeCourseId } from "./types";
import type { AdviceView } from "./views";

// Natija bo'yicha maslahat: qoidaga asoslangani har doim (darhol, bepul), AI maslahati — so'ralganda.
// AI ga faqat mavzu nomlari, sonlar va xato qilingan savollar matni yuboriladi (o'quvchi ismi yuborilmaydi).

export interface TopicResult {
  topic: string;
  correct: number;
  total: number;
}

const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

/** Qoidaga asoslangan maslahat: shu urinishda eng ko'p xato qilingan mavzular */
export function ruleAdvice(course: PracticeCourseId, kind: PracticeAttemptKind, byTopic: TopicResult[], score: number): AdviceView {
  const weak = byTopic
    .filter((t) => t.total > 0 && t.correct / t.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
    .slice(0, 3);
  const focus = weak.map((t) => {
    const topic = findTopic(course, t.topic);
    const title = topic ? `${topic.emoji} ${topic.title}` : t.topic;
    return {
      topic: t.topic,
      title,
      why: `${t.total} ta savoldan ${t.correct} tasi to'g'ri (${pct(t.correct, t.total)}%).`,
      how: topic?.summary[0]
        ? `Konspektni o'qing (asosiysi: «${topic.summary[0]}»), so'ng shu mavzuning 1-darajasidan qayta o'ting va xatolar ustida ishlang.`
        : "Konspektni o'qing va shu mavzu bosqichlarini qayta ishlang.",
    };
  });
  let summary: string;
  if (kind === "exam") {
    summary =
      score >= 86
        ? `Ajoyib! ${score} ball — imtihonga tayyorsiz. Natijani mustahkamlash uchun xatolarni takrorlang.`
        : score >= 60
          ? `${score} ball — o'tish chegarasidan yuqori. Zaif mavzularni mustahkamlasangiz, natija yanada oshadi.`
          : `${score} ball — hozircha o'tish uchun 60 ball kerak. Quyidagi mavzulardan boshlang: har kuni 20 ta savol ishlash natijani tez oshiradi.`;
  } else {
    const all = byTopic.reduce((s, t) => s + t.total, 0);
    const ok = byTopic.reduce((s, t) => s + t.correct, 0);
    const p = pct(ok, all);
    summary =
      p >= 90
        ? `Zo'r natija: ${p}%. Keyingi darajaga o'ting!`
        : p >= 60
          ? `${p}% — yaxshi. Xato qilgan savollaringiz izohini o'qing — ular «Xatolar ustida ishlash»da yana chiqadi.`
          : `${p}% — bu mavzuni yana bir bor ko'rib chiqish kerak. Avval konspektni o'qing, keyin qayta urinib ko'ring.`;
  }
  return { source: "rules", summary, focus };
}

const adviceSchema = z.object({
  summary: z.string().describe("Natija haqida 1–2 jumlalik samimiy xulosa"),
  focus: z
    .array(
      z.object({
        topic: z.string().describe("Mavzu kodi (berilgan ro'yxatdagi id) — aynan o'zi"),
        why: z.string().describe("Nega shu mavzu: aniq xatolarga tayanib, 1 jumla"),
        how: z.string().describe("Aniq qadamlar: nimani takrorlash, qanday mashq qilish; 1–2 jumla"),
      })
    )
    .describe("Eng muhim 1–3 ta mavzu, eng zaifidan boshlab"),
  encouragement: z.string().describe("Bir jumlalik dalda"),
});

export interface AiAdviceInput {
  course: PracticeCourseId;
  kind: PracticeAttemptKind;
  score: number;
  byTopic: TopicResult[];
  /** Umumiy (barcha urinishlar bo'yicha) mavzu ko'rsatkichlari */
  overall: { topic: string; score: number; answered: number }[];
  mistakes: { topic: string; prompt: string; correctText: string }[];
}

function topicLine(course: PracticeCourseId, id: string) {
  const t = findTopic(course, id);
  return t ? `${id} — ${t.title}` : id;
}

/** AI maslahati (bepul modellar). Ishlamasa — xato tashlanadi, chaqiruvchi qoidaviy maslahatni ko'rsatadi */
export async function aiAdvice(input: AiAdviceInput): Promise<AdviceView> {
  if (!isAiConfigured()) throw new Error("AI sozlanmagan");
  const course = getPracticeCourse(input.course);
  const prompt = `Sen o'quvchiga imtihonga tayyorlanishda yordam beruvchi murabbiysan. Kurs: ${course.title} (${course.examTitle}).
O'quvchi hozirgina ${input.kind === "exam" ? `imtihon sinovini topshirdi: ${input.score}/100 ball (o'tish — 60)` : "mashq bosqichini yakunladi"}.

Shu urinishdagi natija (mavzu id — nomi: to'g'ri/jami):
${input.byTopic.map((t) => `- ${topicLine(input.course, t.topic)}: ${t.correct}/${t.total}`).join("\n")}

Umumiy tayyorlik (barcha mashqlar, 0–100; ishlangan savollar soni):
${input.overall.map((t) => `- ${topicLine(input.course, t.topic)}: ${t.score} (${t.answered} ta savol)`).join("\n")}

Xato qilingan savollar (qisqartirilgan):
${input.mistakes.length ? input.mistakes.map((m) => `- [${m.topic}] ${m.prompt} → to'g'ri javob: ${m.correctText}`).join("\n") : "- yo'q"}

Vazifa: o'quvchiga qaysi mavzularni birinchi navbatda o'qish kerakligini ayt. Xatolardagi umumiy qonuniyatni top (masalan, «range oxiri kirmasligini unutyapsiz»). Maslahat aniq, qisqa va amaliy bo'lsin; «sen» emas, «siz» deb murojaat qil. focus.topic — faqat yuqoridagi id lardan.`;
  const data = await generateStructured({ schema: adviceSchema, prompt, maxTokens: 1200, deadlineMs: 25_000 });
  const ids = new Set(course.topics.map((t) => t.id));
  return {
    source: "ai",
    summary: data.summary.slice(0, 600),
    focus: data.focus
      .filter((f) => ids.has(f.topic))
      .slice(0, 3)
      .map((f) => {
        const t = findTopic(input.course, f.topic)!;
        return { topic: f.topic, title: `${t.emoji} ${t.title}`, why: f.why.slice(0, 400), how: f.how.slice(0, 500) };
      }),
    encouragement: data.encouragement.slice(0, 300),
  };
}

const groupSchema = z.object({
  summary: z.string().describe("Guruh holati haqida 2–3 jumla"),
  focus: z
    .array(
      z.object({
        topic: z.string().describe("Mavzu kodi (berilgan id)"),
        why: z.string().describe("Nega aynan shu mavzu (sonlarga tayanib)"),
        how: z.string().describe("Darsda nima qilish kerak: qisqa reja (takrorlash, misol, mashq)"),
      })
    )
    .describe("Darsda qayta tushuntirish kerak bo'lgan 2–4 mavzu, eng muhimidan"),
  encouragement: z.string().describe("Mentorga bitta amaliy tavsiya (masalan, kim bilan alohida ishlash kerakligi emas — umumiy usul)"),
});

export interface GroupAdviceInput {
  course: PracticeCourseId;
  students: number;
  activeWeek: number;
  avgReadiness: number;
  topics: { topic: string; accuracy: number | null; students: number; answers: number }[];
  hardQuestions: { topic: string; prompt: string; pct: number }[];
}

/** Mentor uchun guruh tahlili: faqat umumlashgan sonlar (o'quvchi ismlarisiz) */
export async function aiGroupAdvice(input: GroupAdviceInput): Promise<AdviceView> {
  if (!isAiConfigured()) throw new Error("AI sozlanmagan");
  const course = getPracticeCourse(input.course);
  const prompt = `Sen mentorga yordam beruvchi metodistsan. Kurs: ${course.title} (${course.examTitle}).
Guruhda ${input.students} o'quvchi, oxirgi 7 kunda ${input.activeWeek} tasi mashq qilgan, o'rtacha tayyorlik ${input.avgReadiness}%.

Mavzular (id — nomi: guruhning to'g'ri javoblar foizi; nechta o'quvchi ishlagan; jami javoblar):
${input.topics.map((t) => `- ${topicLine(input.course, t.topic)}: ${t.accuracy === null ? "hali ishlanmagan" : `${t.accuracy}%`}; ${t.students} o'quvchi; ${t.answers} javob`).join("\n")}

Eng ko'p xato qilinayotgan savollar:
${input.hardQuestions.length ? input.hardQuestions.map((q) => `- [${q.topic}] ${q.prompt} — ${q.pct}% xato`).join("\n") : "- ma'lumot yetarli emas"}

Vazifa: mentorga guruh qaysi mavzularda qiynalayotganini va darsda nimani qayta tushuntirish kerakligini ayt. Xatolardagi umumiy tushunmovchilikni top. Qisqa va amaliy yoz. focus.topic — faqat yuqoridagi id lardan.`;
  const data = await generateStructured({ schema: groupSchema, prompt, maxTokens: 1500, deadlineMs: 30_000 });
  const ids = new Set(course.topics.map((t) => t.id));
  return {
    source: "ai",
    summary: data.summary.slice(0, 800),
    focus: data.focus
      .filter((f) => ids.has(f.topic))
      .slice(0, 4)
      .map((f) => {
        const t = findTopic(input.course, f.topic)!;
        return { topic: f.topic, title: `${t.emoji} ${t.title}`, why: f.why.slice(0, 400), how: f.how.slice(0, 600) };
      }),
    encouragement: data.encouragement.slice(0, 400),
  };
}

/** Guruh uchun qoidaviy xulosa (AI ishlamasa ham ko'rinadi) */
export function ruleGroupAdvice(input: GroupAdviceInput): AdviceView {
  const weak = input.topics
    .filter((t) => t.accuracy !== null && t.answers >= 5)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .slice(0, 3);
  const untouched = input.topics.filter((t) => t.students === 0).length;
  return {
    source: "rules",
    summary: `Oxirgi 7 kunda ${input.activeWeek}/${input.students} o'quvchi mashq qildi, o'rtacha tayyorlik ${input.avgReadiness}%.${untouched ? ` ${untouched} ta mavzu hali hech kim tomonidan ishlanmagan.` : ""}`,
    focus: weak.map((t) => {
      const topic = findTopic(input.course, t.topic);
      return {
        topic: t.topic,
        title: topic ? `${topic.emoji} ${topic.title}` : t.topic,
        why: `Guruh bo'yicha ${t.accuracy}% to'g'ri (${t.answers} javob).`,
        how: "Darsda qisqa takrorlash va 3–4 ta misolni birga yechish; keyin o'quvchilarga shu mavzu bosqichini berish.",
      };
    }),
  };
}
