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
  /** Hozirgi egasiga o'tgan vaqt (bozordan olinganda yangilanadi; bo'lmasa — createdAt) */
  ownedSince?: Date | null;
  /** «Sovg'a bozori»da sotuvda (qachondan) */
  listedAt?: Date | null;
  /** Sotib olinayotgan payt: xaridor band qilgan (ikki kishi bir vaqtda ololmaydi) */
  lockBuyer?: mongoose.Types.ObjectId | null;
  /** Bozordan sotib olingan (fromId — sotuvchi) */
  viaMarket?: boolean;
  /** Necha marta qayta sotilgan */
  resales?: number;
  createdAt: Date;
}

/** Bozor jurnali: sotuvga qo'yish, olib qo'yish va sotuv (kunlik cheklov, tarix va komissiya hisobi) */
export interface IGiftMarketLog {
  _id: mongoose.Types.ObjectId;
  kind: "list" | "unlist" | "sale";
  giftDocId: mongoose.Types.ObjectId;
  gift: string;
  no: number | null;
  sellerId: mongoose.Types.ObjectId;
  buyerId?: mongoose.Types.ObjectId | null;
  price: number;
  sellerGot?: number;
  fee?: number;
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
    ownedSince: { type: Date, default: null },
    listedAt: { type: Date, default: null },
    lockBuyer: { type: Schema.Types.ObjectId, ref: "User", default: null },
    viaMarket: { type: Boolean, default: false },
    resales: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
GiftSchema.index({ toId: 1, createdAt: -1 });
GiftSchema.index({ listedAt: -1 }, { partialFilterExpression: { listedAt: { $type: "date" } } });
GiftSchema.index({ fromId: 1, createdAt: -1 });

export const Gift: Model<IGift> = mongoose.models.Gift || mongoose.model<IGift>("Gift", GiftSchema);

const GiftStockSchema = new Schema<IGiftStock>({ _id: { type: String }, sold: { type: Number, default: 0 } });
export const GiftStock: Model<IGiftStock> = mongoose.models.GiftStock || mongoose.model<IGiftStock>("GiftStock", GiftStockSchema);

const GiftMarketLogSchema = new Schema<IGiftMarketLog>(
  {
    kind: { type: String, enum: ["list", "unlist", "sale"], required: true },
    giftDocId: { type: Schema.Types.ObjectId, ref: "Gift", required: true },
    gift: { type: String, required: true },
    no: { type: Number, default: null },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    price: { type: Number, required: true },
    sellerGot: { type: Number, default: 0 },
    fee: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
GiftMarketLogSchema.index({ sellerId: 1, kind: 1, createdAt: -1 });
GiftMarketLogSchema.index({ kind: 1, createdAt: -1 });
export const GiftMarketLog: Model<IGiftMarketLog> = mongoose.models.GiftMarketLog || mongoose.model<IGiftMarketLog>("GiftMarketLog", GiftMarketLogSchema);
