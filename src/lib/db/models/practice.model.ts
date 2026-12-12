import mongoose, { Schema, Model } from "mongoose";
import type { PracticeAttemptKind, PracticeCourseId, PracticeLevel, PracticeQuestionType } from "@/lib/practice/types";

// "Testlar" (mashq) bo'limi: savollar banki, o'quvchi urinishlari va har savol bo'yicha o'zlashtirish holati.

const COURSES: PracticeCourseId[] = ["cs8", "py9", "ux10"];

// ---------- Savol ----------

export interface IPracticeQuestion {
  _id: mongoose.Types.ObjectId;
  course: PracticeCourseId;
  topic: string;
  level: PracticeLevel;
  type: PracticeQuestionType;
  prompt: string;
  /** Variantli savol: variantlar (to'g'risi — `correctIndex`) */
  options: string[];
  correctIndex: number;
  /** Yozma savol: qabul qilinadigan javoblar */
  answers: string[];
  explanation: string;
  tip?: string;
  /** Bankdagi savolning doimiy kaliti (mentor qo'shgan savolda yo'q) */
  key?: string | null;
  source: "bank" | "mentor";
  /** Mentor o'zgartirgan bank savoli — bank yangilansa ham ustidan yozilmaydi */
  edited: boolean;
  active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const PracticeQuestionSchema = new Schema<IPracticeQuestion>(
  {
    course: { type: String, enum: COURSES, required: true },
    topic: { type: String, required: true },
    level: { type: Number, enum: [1, 2, 3], required: true },
    type: { type: String, enum: ["choice", "text"], required: true },
    prompt: { type: String, required: true, maxlength: 4000 },
    options: { type: [String], default: [] },
    correctIndex: { type: Number, default: 0 },
    answers: { type: [String], default: [] },
    explanation: { type: String, default: "", maxlength: 4000 },
    tip: { type: String, default: "", maxlength: 1000 },
    key: { type: String, default: null },
    source: { type: String, enum: ["bank", "mentor"], default: "mentor" },
    edited: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
PracticeQuestionSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { key: { $type: "string" } } });
PracticeQuestionSchema.index({ course: 1, topic: 1, level: 1, active: 1 });

export const PracticeQuestion: Model<IPracticeQuestion> =
  mongoose.models.PracticeQuestion || mongoose.model<IPracticeQuestion>("PracticeQuestion", PracticeQuestionSchema);

// ---------- Urinish (bitta mashq yoki imtihon sinovi) ----------

export interface IPracticeItem {
  questionId: mongoose.Types.ObjectId;
  topic: string;
  /** Variantlar ko'rsatilish tartibi: order[ko'rsatilgan o'rin] = asl indeks */
  order: number[];
  /** Variantli: tanlangan ASL indeks (satr ko'rinishida); yozma: kiritilgan matn */
  given: string | null;
  correct: boolean | null;
  answeredAt: Date | null;
}

export interface IPracticeAttempt {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  groupId: mongoose.Types.ObjectId | null;
  course: PracticeCourseId;
  kind: PracticeAttemptKind;
  topic: string | null;
  level: PracticeLevel | null;
  status: "active" | "finished";
  /** Yakunlanmay tashlab ketilgan (yangi mashq boshlanganda): mukofot berilmaydi, statistikaga kirmaydi */
  abandoned: boolean;
  items: IPracticeItem[];
  startedAt: Date;
  /** Imtihon sinovi: shu vaqtgacha topshirilishi kerak */
  deadline: Date | null;
  finishedAt: Date | null;
  correctCount: number;
  total: number;
  /** Imtihon sinovi: 100 ballik natija; mashqda — foiz */
  score: number;
  stars: number;
  coins: number;
  advice: unknown;
  createdAt?: Date;
  updatedAt?: Date;
}

const PracticeItemSchema = new Schema<IPracticeItem>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "PracticeQuestion", required: true },
    topic: { type: String, required: true },
    order: { type: [Number], default: [] },
    given: { type: String, default: null },
    correct: { type: Boolean, default: null },
    answeredAt: { type: Date, default: null },
  },
  { _id: false }
);

const PracticeAttemptSchema = new Schema<IPracticeAttempt>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null },
    course: { type: String, enum: COURSES, required: true },
    kind: { type: String, enum: ["stage", "review", "mix", "exam"], required: true },
    topic: { type: String, default: null },
    level: { type: Number, default: null },
    status: { type: String, enum: ["active", "finished"], default: "active" },
    abandoned: { type: Boolean, default: false },
    items: { type: [PracticeItemSchema], default: [] },
    startedAt: { type: Date, default: () => new Date() },
    deadline: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    correctCount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    stars: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },
    advice: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);
PracticeAttemptSchema.index({ studentId: 1, course: 1, status: 1, finishedAt: -1 });
PracticeAttemptSchema.index({ groupId: 1, finishedAt: -1 });

export const PracticeAttempt: Model<IPracticeAttempt> =
  mongoose.models.PracticeAttempt || mongoose.model<IPracticeAttempt>("PracticeAttempt", PracticeAttemptSchema);

// ---------- Savol bo'yicha o'zlashtirish (takrorlash jadvali — Leitner qutilari) ----------

export interface IPracticeProgress {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  questionId: mongoose.Types.ObjectId;
  course: PracticeCourseId;
  topic: string;
  seen: number;
  correct: number;
  wrong: number;
  /** 0 — hali o'zlashtirilmagan (xato qilingan) … 5 — mustahkam */
  box: number;
  dueAt: Date;
  lastCorrect: boolean;
  lastAt: Date;
}

const PracticeProgressSchema = new Schema<IPracticeProgress>({
  studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  questionId: { type: Schema.Types.ObjectId, ref: "PracticeQuestion", required: true },
  course: { type: String, enum: COURSES, required: true },
  topic: { type: String, required: true },
  seen: { type: Number, default: 0 },
  correct: { type: Number, default: 0 },
  wrong: { type: Number, default: 0 },
  box: { type: Number, default: 0 },
  dueAt: { type: Date, default: () => new Date() },
  lastCorrect: { type: Boolean, default: false },
  lastAt: { type: Date, default: () => new Date() },
});
PracticeProgressSchema.index({ studentId: 1, questionId: 1 }, { unique: true });
PracticeProgressSchema.index({ studentId: 1, course: 1, topic: 1 });
PracticeProgressSchema.index({ questionId: 1 });

export const PracticeProgress: Model<IPracticeProgress> =
  mongoose.models.PracticeProgress || mongoose.model<IPracticeProgress>("PracticeProgress", PracticeProgressSchema);

// ---------- Sozlamalar va bank holati ----------

export interface IPracticeMeta {
  key: string;
  value: unknown;
}

const PracticeMetaSchema = new Schema<IPracticeMeta>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export const PracticeMeta: Model<IPracticeMeta> =
  mongoose.models.PracticeMeta || mongoose.model<IPracticeMeta>("PracticeMeta", PracticeMetaSchema);
