import type { PracticeCourseId } from "@/lib/practice/types";

// "Muhammad al-Xorazmiy vorislari" qo'llanmalaridagi 1-chorak dars rejasi: har bir mashg'ulot — bitta dars.
// Mentor "Qo'llanma bo'yicha" sahifasida guruh darslarini shu reja bilan solishtiradi va yetishmaganlarini
// konspekt, uyga vazifa va test bilan bir bosishda qo'shadi.

export interface PlanLink {
  title: string;
  url: string;
}

export interface PlanLesson {
  /** Barqaror kalit ("cs8-q1-07"): qo'shilgan dars `Lesson.planKey` da saqlanadi — qayta qo'shilmaydi */
  key: string;
  /** Bob nomi (ro'yxatda guruhlash uchun) */
  chapter: string;
  /** Qo'llanmadagi mavzu nomi (darsning "mavzu" maydoni) */
  topic: string;
  /** Dars nomi */
  title: string;
  /** Test savollari olinadigan "Testlar" bo'limi mavzulari */
  practice: string[];
  /** Testdagi savollar soni */
  quizSize: number;
  /** Dars konspekti (oddiy matn, qatorlar saqlanadi) */
  konspekt: string;
  /** Uyga vazifa matni; bo'sh — vazifasiz dars (nazorat ishi) */
  homework: string;
  links: PlanLink[];
}

export interface CoursePlan {
  course: PracticeCourseId;
  title: string;
  lessons: PlanLesson[];
}

/** Dars yozish uchun qisqa shakl: konspekt bo'laklardan yig'iladi */
export interface LessonDraft {
  title: string;
  /** Darsning maqsadi — bir gap */
  goal: string;
  /** Asosiy fikrlar */
  points: string[];
  /** Kod yoki misol (chekinish saqlanadi) */
  example?: string;
  /** Tayanch tushunchalar */
  terms?: string[];
  /** Uyga vazifa bandlari; bo'sh — vazifasiz */
  homework: string[];
  /** Topshirish shakli ("Fayl: ism_familiya.py") */
  submit?: string;
  links?: PlanLink[];
  /** Testdagi savollar soni (sukutda 10) */
  quizSize?: number;
  /** Shu dars uchun test mavzulari (sukutda — mavzuniki) */
  practice?: string[];
}

export interface TopicDraft {
  chapter: string;
  topic: string;
  practice: string[];
  lessons: LessonDraft[];
}
