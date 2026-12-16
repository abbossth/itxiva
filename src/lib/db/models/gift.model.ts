import mongoose, { Schema, Model } from "mongoose";

/** Yuborilgan sovg'a: kimdan, kimga, qaysi, necha coin va qisqa tilak (tilakni faqat oluvchi ko'radi) */
export interface IGift {
  _id: mongoose.Types.ObjectId;
  fromId: mongoose.Types.ObjectId;
  toId: mongoose.Types.ObjectId;
  gift: string;
  coins: number;
  message: string;
  /** Sanoqli sovg'aning tartib raqami */
  no?: number | null;
  /** Oluvchi profilida yashirgan */
  hidden?: boolean;
  /** Anonim: yuboruvchi ismi hech kimga ko'rinmaydi (faqat ustozga) */
  anonymous?: boolean;
  createdAt: Date;
}

/** Sanoqli sovg'alar: nechtasi sotilgan (raqam berish va tugaganini bilish uchun) */
export interface IGiftStock {
  _id: string;
  sold: number;
}

const GiftSchema = new Schema<IGift>(
  {
    fromId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    toId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    gift: { type: String, required: true },
    coins: { type: Number, required: true },
    message: { type: String, default: "", maxlength: 150 },
    no: { type: Number, default: null },
    hidden: { type: Boolean, default: false },
    anonymous: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
GiftSchema.index({ toId: 1, createdAt: -1 });
GiftSchema.index({ fromId: 1, createdAt: -1 });

export const Gift: Model<IGift> = mongoose.models.Gift || mongoose.model<IGift>("Gift", GiftSchema);

const GiftStockSchema = new Schema<IGiftStock>({ _id: { type: String }, sold: { type: Number, default: 0 } });
export const GiftStock: Model<IGiftStock> = mongoose.models.GiftStock || mongoose.model<IGiftStock>("GiftStock", GiftStockSchema);
