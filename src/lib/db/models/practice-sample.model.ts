import mongoose, { Schema, type Model } from "mongoose";

/**
 * Namuna (mashq) testini yechish urinishi — src/lib/practice/samples.ts.
 * "review": nazariy qism tekshirildi, o'quvchi amaliy topshiriqlarni mezon bo'yicha o'zi baholayapti;
 * "done": yakunlandi (jami ball hisoblangan).
 */
export interface IPracticeSampleAttempt {
  _id: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  groupId: mongoose.Types.ObjectId | null;
  sampleId: string;
  status: "review" | "done";
  /** Tanlangan variantlar (0 — A); javob berilmagan — null */
  picks: (number | null)[];
  /** Amaliy topshiriqlarga yozilgan javoblar */
  texts: string[];
  /** Har topshiriq bo'yicha o'quvchi belgilagan mezon bandlari */
  checks: boolean[][];
  choiceScore: number;
  taskScore: number;
  score: number;
  /** Yechishga ketgan vaqt (soniya, brauzer o'lchagan — taxminiy) */
  seconds: number;
  finishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PracticeSampleAttemptSchema = new Schema<IPracticeSampleAttempt>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null, index: true },
    sampleId: { type: String, required: true },
    status: { type: String, enum: ["review", "done"], default: "review" },
    picks: { type: [Schema.Types.Mixed], default: [] },
    texts: { type: [String], default: [] },
    checks: { type: [[Boolean]], default: [] },
    choiceScore: { type: Number, default: 0 },
    taskScore: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    seconds: { type: Number, default: 0 },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PracticeSampleAttemptSchema.index({ studentId: 1, sampleId: 1, createdAt: -1 });

export const PracticeSampleAttempt: Model<IPracticeSampleAttempt> =
  mongoose.models.PracticeSampleAttempt || mongoose.model<IPracticeSampleAttempt>("PracticeSampleAttempt", PracticeSampleAttemptSchema);
