import type { PracticeAttemptKind, PracticeCourseId, PracticeFeedback, PracticeLevel, PracticeQuestionType } from "./types";

// "Testlar" bo'limi: server amallari qaytaradigan (mijozga yuboriladigan) ko'rinishlar. Faqat turlar — mijozda ham ishlatiladi.

export type LevelMap = Record<PracticeLevel, number>;

export interface PracticeSettings {
  /** Bo'lim o'quvchilarga ochiqmi */
  enabled: boolean;
  /** Bosqichda yangi olingan har bir yulduz uchun coin */
  coinsPerStar: number;
  /** Imtihon sinovidan o'tganda (kuniga bir marta) */
  examCoins: number;
  /** Yulduzlardan bir kunda olinadigan eng ko'p coin */
  dailyCoinCap: number;
  /** Yakuniy nazorat (imtihon) sanasi, YYYY-MM-DD; "" — belgilanmagan. O'quvchilarga sanoq va reja shunga moslanadi */
  examDate: string;
}

export interface HubTopic {
  id: string;
  title: string;
  short: string;
  emoji: string;
  summary: string[];
  /** Daraja bo'yicha faol savollar soni */
  counts: LevelMap;
  /** Daraja bo'yicha eng yaxshi natija (0–3 yulduz) */
  stars: LevelMap;
  /** Ishlangan turli savollar soni va hozir to'g'ri bilinadiganlari */
  answered: number;
  correct: number;
  /** Mavzu ko'rsatkichi 0–100 */
  score: number;
  /** Takrorlash vaqti kelgan savollar */
  due: number;
}

export interface AttemptSummary {
  id: string;
  kind: PracticeAttemptKind;
  title: string;
  status: "active" | "finished";
  correct: number;
  answered: number;
  total: number;
  score: number;
  stars: number;
  coins: number;
  at: string;
}

export interface PracticeHub {
  course: { id: PracticeCourseId; title: string; examTitle: string };
  settings: PracticeSettings;
  chapters: { chapter: string; topics: HubTopic[] }[];
  readiness: number;
  /** Tayyorlik bosqichlari mukofoti (30/50/70/100%): olinganmi */
  readyTiers?: { pct: number; coin: number; got: boolean }[];
  /** 30/50/70/100% bosqich mukofotlari hali ochiqmi (muddatdan keyin — faqat 100%) */
  readyOpen?: boolean;
  /** Ogohlantirish: muddatgacha tayyorlik shu foizga yetmasa — jarima (faqat hozir pastda bo'lsa) */
  readyPenalty?: { pct: number; coin: number; deadline: string } | null;
  totalQuestions: number;
  /** Kamida bir marta ishlangan turli savollar */
  seenQuestions: number;
  accuracy: number;
  today: number;
  dailyGoal: number;
  streak: number;
  dueCount: number;
  active: AttemptSummary[];
  recent: AttemptSummary[];
  exams: { id: string; score: number; at: string }[];
  bestExam: number | null;
  /** Keyingi tavsiya etilgan bosqich */
  next: { topic: string; level: PracticeLevel } | null;
  /** Eng zaif (ishlangan) mavzular, kuchsizidan */
  weakTopics: string[];
  /** Bugun yakunlangan mashq turlari (bugungi reja belgilari uchun) */
  doneToday: PracticeAttemptKind[];
  /** Oxirgi 7 kunda imtihon sinovi yechilganmi */
  examThisWeek: boolean;
  /** Imtihongacha qolgan kunlar (0 — bugun); sana belgilanmagan yoki o'tib ketgan bo'lsa null */
  examDaysLeft: number | null;
}

export interface AdviceView {
  source: "ai" | "rules";
  summary: string;
  focus: { topic: string | null; title: string; why: string; how: string }[];
  encouragement?: string;
}

export interface RunnerQuestion {
  index: number;
  topic: string;
  topicTitle: string;
  level: PracticeLevel;
  type: PracticeQuestionType;
  prompt: string;
  /** Ko'rsatish tartibidagi variantlar */
  options: string[];
  /** Javob: variantli — ko'rsatilgan o'rin, yozma — matn; javob berilmagan — null */
  given: number | string | null;
  /** Mashqda javobdan keyin, imtihon sinovida — faqat yakunlangach */
  feedback: PracticeFeedback | null;
}

export interface ResultView {
  correct: number;
  total: number;
  score: number;
  stars: number;
  coins: number;
  passed: boolean | null;
  byTopic: { topic: string; title: string; emoji: string; correct: number; total: number }[];
  advice: AdviceView;
  hasAiAdvice: boolean;
}

export interface RunnerView {
  id: string;
  kind: PracticeAttemptKind;
  title: string;
  topic: string | null;
  level: PracticeLevel | null;
  status: "active" | "finished";
  deadline: string | null;
  serverNow: string;
  questions: RunnerQuestion[];
  result: ResultView | null;
  /** Mentor ko'rayotgan bo'lsa — o'quvchi ismi */
  studentName?: string;
}

/** Javob natijasi (mashqda — darhol izoh, imtihonda — faqat saqlandi) */
export interface AnswerResult {
  saved: boolean;
  feedback: PracticeFeedback | null;
  answered: number;
  total: number;
  /** Imtihon vaqti tugagan — avtomatik yakunlandi */
  expired?: boolean;
}

// ---------- Mentor ----------

export interface MentorStudentRow {
  id: string;
  name: string;
  readiness: number;
  seen: number;
  accuracy: number;
  stars: number;
  today: number;
  week: number;
  lastAt: string | null;
  bestExam: number | null;
  lastExam: number | null;
  /** Mavzu id → ko'rsatkich (0–100), ishlanmagan — null */
  topics: Record<string, number | null>;
}

export interface MentorGroupStats {
  group: { id: string; name: string; grade: number };
  course: { id: PracticeCourseId; title: string; examTitle: string };
  topics: { id: string; short: string; title: string; emoji: string; chapter: string }[];
  students: MentorStudentRow[];
  summary: {
    students: number;
    activeWeek: number;
    avgReadiness: number;
    answersWeek: number;
    examsTaken: number;
    avgExam: number | null;
  };
  /** Mavzular: guruh bo'yicha o'rtacha natija (ishlaganlar orasida) va qamrov */
  topicStats: { id: string; title: string; emoji: string; accuracy: number | null; students: number; answers: number }[];
  /** Ko'p xato qilinayotgan savollar */
  hardQuestions: { id: string; topic: string; prompt: string; wrong: number; seen: number; pct: number }[];
}

export interface MentorStudentDetail {
  student: { id: string; name: string; groupName: string };
  course: { id: PracticeCourseId; title: string; examTitle: string };
  readiness: number;
  topics: (HubTopic & { chapter: string })[];
  attempts: AttemptSummary[];
  mistakes: { id: string; topic: string; prompt: string; wrong: number; seen: number }[];
}

export interface MentorQuestionRow {
  id: string;
  course: PracticeCourseId;
  topic: string;
  level: PracticeLevel;
  type: PracticeQuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  answers: string[];
  explanation: string;
  tip: string;
  source: "bank" | "mentor";
  edited: boolean;
  active: boolean;
  seen: number;
  correctPct: number | null;
}
