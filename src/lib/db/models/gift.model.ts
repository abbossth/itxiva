import mongoose, { Schema, Model } from "mongoose";

/** Yuborilgan sovg'a: kimdan, kimga, qaysi, necha coin va qisqa tilak (tilakni faqat oluvchi ko'radi) */
export interface IGift {
  _id: mongoose.Types.ObjectId;
  fromId: mongoose.Types.ObjectId;
  toId: mongoose.Types.ObjectId;
  gift: string;
  coins: number;
  message: string;
  createdAt: Date;
}

const GiftSchema = new Schema<IGift>(
  {
    fromId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    toId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    gift: { type: String, required: true },
    coins: { type: Number, required: true },
    message: { type: String, default: "", maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
GiftSchema.index({ toId: 1, createdAt: -1 });
GiftSchema.index({ fromId: 1, createdAt: -1 });

export const Gift: Model<IGift> = mongoose.models.Gift || mongoose.model<IGift>("Gift", GiftSchema);
