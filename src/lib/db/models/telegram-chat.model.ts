import mongoose, { Schema, Model } from "mongoose";

// Bot qo'shilgan Telegram guruhlari: nomidan aniqlanadi ("8.2 | Dasturlash" → 8.2 guruhi,
// "Teacher Abbos | O'quvchilar" → umumiy). Ustoz qo'shsa — darhol faol; boshqa odam qo'shsa — ustoz saytda tasdiqlaguncha kutadi.

export type TelegramChatKind = "general" | "group" | "none";
export type TelegramChatStatus = "active" | "pending" | "left";

export interface ITelegramChat {
  _id: mongoose.Types.ObjectId;
  chatId: string;
  title: string;
  kind: TelegramChatKind;
  groupId: mongoose.Types.ObjectId | null;
  status: TelegramChatStatus;
  /** Qo'shgan odamning Telegram id si va (ulangan bo'lsa) saytdagi hisobi */
  addedByTgId: string | null;
  addedByUserId: mongoose.Types.ObjectId | null;
  /** Faollashtirilgan payt: undan oldingi e'lonlar qayta yuborilmaydi */
  activatedAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const TelegramChatSchema = new Schema<ITelegramChat>(
  {
    chatId: { type: String, required: true, unique: true },
    title: { type: String, default: "", maxlength: 256 },
    kind: { type: String, enum: ["general", "group", "none"], default: "none" },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null },
    status: { type: String, enum: ["active", "pending", "left"], default: "pending" },
    addedByTgId: { type: String, default: null },
    addedByUserId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    activatedAt: { type: Date, default: null },
    lastError: { type: String, default: null, maxlength: 300 },
  },
  { timestamps: true }
);
TelegramChatSchema.index({ status: 1, kind: 1, groupId: 1 });

export const TelegramChat: Model<ITelegramChat> = mongoose.models.TelegramChat || mongoose.model<ITelegramChat>("TelegramChat", TelegramChatSchema);

/** Guruhga yuborilgan xabar (kalit bo'yicha bir marta): masalan `exam-day:<examId>:<chatId>` */
export interface ITelegramChatPost {
  key: string;
  chatId: string;
  at: Date;
}

const TelegramChatPostSchema = new Schema<ITelegramChatPost>({
  key: { type: String, required: true, unique: true },
  chatId: { type: String, required: true },
  at: { type: Date, required: true },
});
// 120 kundan keyin o'chadi (eslatmalar shu muddatdan uzoq takrorlanmaydi)
TelegramChatPostSchema.index({ at: 1 }, { expireAfterSeconds: 120 * 86_400 });

export const TelegramChatPost: Model<ITelegramChatPost> =
  mongoose.models.TelegramChatPost || mongoose.model<ITelegramChatPost>("TelegramChatPost", TelegramChatPostSchema);
