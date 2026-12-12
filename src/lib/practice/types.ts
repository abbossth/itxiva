// "Testlar" (mashq) bo'limining umumiy turlari: kurslar, mavzular, savollar banki va mijozga yuboriladigan ko'rinishlar.

export type PracticeCourseId = "cs8" | "py9" | "ux10";

/** Savol darajasi: 1 — tanishuv, 2 — mustahkamlash, 3 — imtihon darajasi */
export type PracticeLevel = 1 | 2 | 3;

export type PracticeQuestionType = "choice" | "text";

export interface PracticeTopic {
  id: string;
  title: string;
  /** Qisqa nom (jadval ustunlari uchun) */
  short: string;
  emoji: string;
  /** Bob (bo'lim) nomi — yo'lda guruhlab ko'rsatiladi */
  chapter: string;
  /** Mavzu konspekti: imtihon oldidan eslab qolinadigan asosiy faktlar */
  summary: string[];
}

export interface PracticeCourse {
  id: PracticeCourseId;
  title: string;
  /** Qaysi sinflar shu kursni o'qiydi */
  grades: number[];
  /** Imtihon nomi ("1-chorak yakuniy nazorati") */
  examTitle: string;
  topics: PracticeTopic[];
}

/**
 * Kodda yozilgan savol (bank). Variantli savolda `options[0]` — to'g'ri javob (ko'rsatishda aralashtiriladi).
 * Yozma savolda `answers` — qabul qilinadigan javoblar (katta-kichik harf, bo'shliqlar farqi hisobga olinmaydi).
 */
export interface BankQuestion {
  key: string;
  course: PracticeCourseId;
  topic: string;
  level: PracticeLevel;
  type: PracticeQuestionType;
  prompt: string;
  options?: string[];
  answers?: string[];
  explanation: string;
  tip?: string;
}

/** O'quvchiga yuboriladigan savol (javobsiz) */
export interface PracticeQuestionView {
  id: string;
  topic: string;
  level: PracticeLevel;
  type: PracticeQuestionType;
  prompt: string;
  /** Aralashtirilgan tartibdagi variantlar */
  options: string[];
}

/** Javobdan keyin ko'rsatiladigan izoh */
export interface PracticeFeedback {
  correct: boolean;
  /** To'g'ri variant raqami (aralashtirilgan tartibda) — variantli savolda */
  correctIndex?: number;
  /** To'g'ri javob matni */
  correctText: string;
  explanation: string;
  tip?: string;
}

export type PracticeAttemptKind = "stage" | "review" | "mix" | "exam";
