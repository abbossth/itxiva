import mongoose, { Schema, Document, Model } from "mongoose";

// submitted: o'quvchi yubordi, mentor hali tekshirmagan -> graded: ball qo'yildi (yopiq).
// returned: mentor qayta ishlashga qaytardi, o'quvchi yana yubora oladi.
export type HomeworkStatus = "submitted" | "returned" | "graded";

export interface IHomeworkFile {
  key: string;
  name: string;
  mimeType?: string;
  size?: number;
  /** Fayl mazmunining SHA-256 xeshi (plagiat: nomi boshqa bo'lsa ham bir xil fayl topiladi) */
  sha256?: string;
}

/** Javob maydonida yozish jarayoni (brauzer o'lchaydi): qo'lda yozilgan va joylashtirilgan belgilar, vaqt */
export interface IHomeworkAuthoring {
  typed: number;
  pasted: number;
  pastes: number;
  ms: number;
  /** Yozish davomida boshqa oyna/ilovaga o'tishlar soni va u yerda o'tgan vaqt (ms) */
  leaves?: number;
  awayMs?: number;
  /** Cheklov to'xtatgan uzun matn qo'yish urinishlari */
  blocked?: number;
}

export interface IIntegrityMatch {
  submissionId: string | mongoose.Types.ObjectId;
  studentId: string | mongoose.Types.ObjectId;
  /** Tekshiruv paytidagi ism va guruh (keyin o'zgarsa ham hisobot o'qiladi) */
  fullName: string;
  groupName: string;
  lessonId: string | mongoose.Types.ObjectId;
  percent: number;
}

/**
 * Javob yuborilganda avtomatik tekshiruv: boshqa javoblarga o'xshashlik (plagiat) va AI yozganlik ehtimoli.
 * pending — tekshirilmoqda; done — tayyor; failed — AI qismi ishlamadi (o'xshashlik baribir hisoblangan)
 */
export interface IHomeworkIntegrity {
  status: "pending" | "done" | "failed";
  /** 0–100: eng o'xshash javob bilan moslik */
  similarity: number;
  matches: IIntegrityMatch[];
  /** 0–100: AI yordamida yozilgan bo'lish ehtimoli; null — aniqlab bo'lmaydi (matn yo'q yoki juda qisqa) */
  aiScore: number | null;
  aiSignals: string[];
  checkedAt: Date | string | null;
}

export interface IHomeworkAppeal {
  status: "open" | "accepted" | "rejected";
  reason: string;
  at: Date | string;
  /** Ustoz javobi (rad etilganda — sababi; qayta baholaganda — yangi izoh) */
  answer: string;
  resolvedAt: Date | string | null;
  resolvedBy: string | mongoose.Types.ObjectId | null;
}

export interface IHomeworkSubmissionData {
  _id: string | mongoose.Types.ObjectId;
  lessonId: string | mongoose.Types.ObjectId;
  groupId: string | mongoose.Types.ObjectId;
  studentId: string | mongoose.Types.ObjectId;
  text: string;
  links: string[];
  files: IHomeworkFile[];
  status: HomeworkStatus;
  submittedAt: Date | string;
  isLate: boolean;
  attempt: number;
  score?: number | null;
  feedback?: string;
  coinsAwarded: number;
  /** Shu javob uchun berilgan XP (coinning yarmi); yo'q bo'lsa — eski qoida: coin bilan teng */
  xpAwarded?: number | null;
  gradedAt?: Date | string | null;
  gradedBy?: string | mongoose.Types.ObjectId | null;
  integrity?: IHomeworkIntegrity | null;
  /** Bahoni AI avtomatik qo'ygan (mentor o'zgartirsa — false bo'ladi) */
  autoGraded?: boolean;
  /** Avtomatik AI baholash holati: pending — ishlayapti; done — tugadi (baholadi yoki mentorga qoldirdi);
   *  failed — AI ishlamadi (keyin qayta uriniladi); skipped — AI o'qiy olmaydi */
  aiGrade?: { status: "pending" | "done" | "failed" | "skipped"; at: Date | string; note: string } | null;
  /** O'quvchining bahoga e'tirozi: open — ustozda; accepted — ustoz qayta baholadi; rejected — baho o'zgarmadi */
  appeal?: IHomeworkAppeal | null;
  /** Shu javob bo'yicha nechta e'tiroz yuborilgan (chegara bor) */
  appealCount?: number;
  /** Javob vazifaga tegishli emas (masalan, "..", boshqa narsa) — topshirilmagan hisoblanadi: muddat o'tsa jarima tushadi */
  offTopic?: boolean;
  authoring?: IHomeworkAuthoring | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface IHomeworkSubmission extends Document, Omit<IHomeworkSubmissionData, "_id"> {
  _id: mongoose.Types.ObjectId;
}

const HomeworkFileSchema = new Schema<IHomeworkFile>(
  {
    key: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    mimeType: { type: String, trim: true },
    size: { type: Number },
    sha256: { type: String },
  },
  { _id: false }
);

const IntegrityMatchSchema = new Schema<IIntegrityMatch>(
  {
    submissionId: { type: Schema.Types.ObjectId, ref: "HomeworkSubmission", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fullName: { type: String, default: "" },
    groupName: { type: String, default: "" },
    lessonId: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    percent: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const IntegritySchema = new Schema<IHomeworkIntegrity>(
  {
    status: { type: String, enum: ["pending", "done", "failed"], default: "pending" },
    similarity: { type: Number, default: 0, min: 0, max: 100 },
    matches: [IntegrityMatchSchema],
    aiScore: { type: Number, default: null, min: 0, max: 100 },
    aiSignals: [{ type: String }],
    checkedAt: { type: Date, default: null },
  },
  { _id: false }
);

const HomeworkSubmissionSchema = new Schema<IHomeworkSubmission>(
  {
    lessonId: { type: Schema.Types.ObjectId, ref: "Lesson", required: true, index: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, default: "" },
    links: [{ type: String, trim: true }],
    files: [HomeworkFileSchema],
    status: {
      type: String,
      enum: ["submitted", "returned", "graded"],
      default: "submitted",
      index: true,
    },
    submittedAt: { type: Date, default: Date.now },
    isLate: { type: Boolean, default: false },
    attempt: { type: Number, default: 1 },
    score: { type: Number, default: null, min: 0, max: 100 },
    feedback: { type: String, default: "", trim: true },
    coinsAwarded: { type: Number, default: 0 },
    xpAwarded: { type: Number, default: null },
    gradedAt: { type: Date, default: null },
    gradedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    integrity: { type: IntegritySchema, default: null },
    autoGraded: { type: Boolean, default: false },
    appeal: {
      type: new Schema<IHomeworkAppeal>(
        {
          status: { type: String, enum: ["open", "accepted", "rejected"], required: true },
          reason: { type: String, default: "" },
          at: { type: Date, required: true },
          answer: { type: String, default: "" },
          resolvedAt: { type: Date, default: null },
          resolvedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
        },
        { _id: false }
      ),
      default: null,
    },
    appealCount: { type: Number, default: 0 },
    offTopic: { type: Boolean, default: false },
    authoring: {
      type: new Schema<IHomeworkAuthoring>({ typed: Number, pasted: Number, pastes: Number, ms: Number, leaves: Number, awayMs: Number, blocked: Number }, { _id: false }),
      default: null,
    },
    aiGrade: {
      type: new Schema(
        { status: { type: String, enum: ["pending", "done", "failed", "skipped"] }, at: Date, note: { type: String, default: "" } },
        { _id: false }
      ),
      default: null,
    },
  },
  { timestamps: true }
);

// Bitta darsga bitta o'quvchidan bitta javob (qayta yuborish shu hujjatni yangilaydi)
HomeworkSubmissionSchema.index({ lessonId: 1, studentId: 1 }, { unique: true });
HomeworkSubmissionSchema.index({ groupId: 1, status: 1 });
HomeworkSubmissionSchema.index({ studentId: 1, submittedAt: -1 });
HomeworkSubmissionSchema.index({ "files.sha256": 1 }, { partialFilterExpression: { "files.sha256": { $type: "string" } } });
HomeworkSubmissionSchema.index({ "appeal.status": 1 }, { partialFilterExpression: { "appeal.status": "open" } });

export const HomeworkSubmission: Model<IHomeworkSubmission> =
  mongoose.models.HomeworkSubmission ||
  mongoose.model<IHomeworkSubmission>("HomeworkSubmission", HomeworkSubmissionSchema);
