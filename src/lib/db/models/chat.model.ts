import mongoose, { Schema, Model } from "mongoose";

// Chat: umumiy (hamma uchun bitta), o'quv guruhi chati (guruh o'quvchilari + mentorlar), o'quvchilar yaratgan guruhlar
// (a'zolar ro'yxati bilan) va shaxsiy xabarlar (ikki kishi). Xabarlar alohida kolleksiyada, o'qilgan joy — ChatRead.

export type ChatRoomKind = "general" | "group" | "custom" | "dm";

export interface IChatRoom {
  _id: mongoose.Types.ObjectId;
  kind: ChatRoomKind;
  /** custom guruh nomi (general/group/dm uchun nom hisoblanadi) */
  name?: string;
  /** kind = "group": o'quv guruhi */
  groupId?: mongoose.Types.ObjectId | null;
  /** custom va dm: a'zolar (general va group'da — bo'sh, a'zolik avtomatik) */
  members: mongoose.Types.ObjectId[];
  /** custom: yaratgan o'quvchi (a'zo qo'shadi/chiqaradi, nomini o'zgartiradi) */
  ownerId?: mongoose.Types.ObjectId | null;
  /** custom: adminlar (a'zo qo'shadi/chiqaradi); egasi doim admin hisoblanadi */
  admins?: mongoose.Types.ObjectId[];
  /** custom: faqat egasi va adminlar yozadi (e'lonlar kanali kabi) */
  onlyAdmins?: boolean;
  /** dm: ikki foydalanuvchi id'si tartiblangan holda ("a:b") — bitta juftlik uchun bitta xona */
  dmKey?: string | null;
  lastMessageAt?: Date | null;
  lastMessage?: { text: string; senderName: string } | null;
  /** Guruh rasmi (R2: chat/avatar/…); v — o'zgargan vaqt (brauzer keshi yangilansin) */
  avatar?: { key: string; v: number } | null;
  /** O'quvchilar o'chirgan suhbat/guruh: ularga ko'rinmaydi, faqat ustoz kuzatuvida qoladi; 30 kundan keyin tozalanadi */
  hiddenAt?: Date | null;
  /** Kim o'chirgan: ustoz a'zo bo'lgan suhbatni o'quvchi o'chirsa ham, ustoz uni kuzatuvda ko'radi */
  hiddenBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const ChatRoomSchema = new Schema<IChatRoom>(
  {
    kind: { type: String, enum: ["general", "group", "custom", "dm"], required: true, index: true },
    name: { type: String, trim: true, maxlength: 60 },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null },
    members: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    admins: { type: [{ type: Schema.Types.ObjectId, ref: "User" }], default: [] },
    onlyAdmins: { type: Boolean, default: false },
    dmKey: { type: String, default: null },
    lastMessageAt: { type: Date, default: null },
    lastMessage: { type: new Schema({ text: String, senderName: String }, { _id: false }), default: null },
    avatar: { type: new Schema({ key: String, v: Number }, { _id: false }), default: null },
    hiddenAt: { type: Date, default: null },
    hiddenBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);
ChatRoomSchema.index({ members: 1, lastMessageAt: -1 });
ChatRoomSchema.index({ dmKey: 1 }, { unique: true, partialFilterExpression: { dmKey: { $type: "string" } } });
ChatRoomSchema.index({ kind: 1, groupId: 1 }, { unique: true, partialFilterExpression: { kind: { $in: ["general", "group"] } } });

export interface IChatMessage {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  senderName: string;
  senderRole: "mentor" | "student";
  text: string;
  /** Ovozli xabar: R2 kaliti, turi, davomiyligi (soniya) va hajmi */
  voice?: { key: string; mime: string; duration: number; size: number } | null;
  /** Dumaloq video xabar (Telegramdagidek, 60 s gacha): R2 kaliti, turi, davomiyligi va hajmi */
  videoNote?: { key: string; mime: string; duration: number; size: number } | null;
  /** Rasm: R2 kaliti, turi, o'lchamlari va hajmi */
  image?: { key: string; mime: string; width: number; height: number; size: number } | null;
  /** Fayl (hujjat, arxiv, kod…): R2 kaliti, asl nomi, turi va hajmi — 30 kundan keyin ombordan o'chadi */
  file?: { key: string; name: string; mime: string; size: number } | null;
  /** Stiker (STICKER_PACKS dagi kod yoki animatsiyali premium stiker "a:…") */
  sticker?: string | null;
  /** GIF (o'z to'plamimizdagi "g:…" kodi) */
  gif?: string | null;
  /** Platforma yangiligi (lib/whats-new.ts id) — "IT Xiva" nomidan e'lon posti */
  news?: string | null;
  /** Xizmat yozuvi: guruhdan chiqdi, qo'shildi, nomi o'zgardi… (oddiy xabar emas) */
  system?: boolean;
  /** Uzatilgan xabar: asl muallifning ismi (uzatilganni qayta uzatganda ham — birinchi muallif) */
  forwardedFrom?: string | null;
  /** Javob berilgan xabar (iqtibos) */
  replyTo?: { id: mongoose.Types.ObjectId; senderName: string; text: string; deleted?: boolean } | null;
  /** @belgilanganlar (id va ism — matnda "@Ism Familiya" ko'rinishida) */
  mentions?: { id: mongoose.Types.ObjectId; name: string }[];
  /** Reaksiyalar: emoji va kim qo'ygani (bir odam — bitta reaksiya) */
  reactions?: { emoji: string; userId: mongoose.Types.ObjectId }[];
  /** Reaksiya yoki o'chirish bo'lgan vaqt: brauzer shundan keyingi o'zgarishlarni so'raydi */
  changedAt?: Date | null;
  /** Matni tahrirlangan vaqt ("tahrirlandi" belgisi) */
  editedAt?: Date | null;
  /** O'chirilgan xabar: matni ko'rsatilmaydi */
  deletedAt?: Date | null;
  deletedBy?: mongoose.Types.ObjectId | null;
  createdAt?: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: "ChatRoom", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ["mentor", "student"], required: true },
    text: { type: String, default: "", maxlength: 2000 },
    voice: { type: new Schema({ key: String, mime: String, duration: Number, size: Number }, { _id: false }), default: null },
    videoNote: { type: new Schema({ key: String, mime: String, duration: Number, size: Number }, { _id: false }), default: null },
    image: { type: new Schema({ key: String, mime: String, width: Number, height: Number, size: Number }, { _id: false }), default: null },
    file: { type: new Schema({ key: String, name: String, mime: String, size: Number }, { _id: false }), default: null },
    sticker: { type: String, default: null },
    gif: { type: String, default: null },
    news: { type: String, default: null },
    system: { type: Boolean, default: false },
    forwardedFrom: { type: String, default: null, maxlength: 120 },
    replyTo: { type: new Schema({ id: Schema.Types.ObjectId, senderName: String, text: String, deleted: { type: Boolean, default: false } }, { _id: false }), default: null },
    mentions: { type: [new Schema({ id: Schema.Types.ObjectId, name: String }, { _id: false })], default: [] },
    reactions: { type: [new Schema({ emoji: String, userId: Schema.Types.ObjectId }, { _id: false })], default: [] },
    changedAt: { type: Date, default: null },
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
ChatMessageSchema.index({ roomId: 1, _id: -1 });
ChatMessageSchema.index({ roomId: 1, changedAt: 1 }, { partialFilterExpression: { changedAt: { $type: "date" } } });
/** Xabarlar 30 kundan (1 oy) keyin avtomatik o'chadi (MongoDB TTL — baza o'zi, taxminan bir daqiqa ichida o'chiradi).
 *  Bazadagi mavjud indeks muddati `ensureChatTtl()` bilan shu qiymatga keltiriladi. */
export const CHAT_MESSAGE_TTL_DAYS = 30;
ChatMessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: CHAT_MESSAGE_TTL_DAYS * 86_400 });

export interface IChatRead {
  userId: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  /** Shu xabargacha (shu ham) o'qilgan */
  lastReadId: mongoose.Types.ObjectId;
  /** Foydalanuvchi shu suhbatni oxirgi marta ochib turgan vaqt (ochiq turganda Telegram xabari yuborilmaydi) */
  seenAt?: Date | null;
  /** Shu suhbat bo'yicha oxirgi Telegram xabari (10 daqiqada ko'pi bilan bittasi) */
  notifiedAt?: Date | null;
  /** Suhbat ovozsiz: push, Telegram va sahifadagi xabarnoma kelmaydi, menyu nishonida sanalmaydi */
  muted?: boolean;
  /** «O'zimdan o'chirish»: shu vaqtgacha bo'lgan xabarlar bu foydalanuvchiga ko'rinmaydi (shaxsiy suhbat yangi xabar kelguncha ro'yxatdan yashiriladi) */
  clearedAt?: Date | null;
  /** Ro'yxat tepasiga mahkamlangan vaqt (null — mahkamlanmagan); bir foydalanuvchida ko'pi bilan CHAT_PIN_LIMIT ta */
  pinnedAt?: Date | null;
}
/** Ro'yxat tepasiga mahkamlash mumkin bo'lgan suhbatlar soni */
export const CHAT_PIN_LIMIT = 5;

const ChatReadSchema = new Schema<IChatRead>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  roomId: { type: Schema.Types.ObjectId, ref: "ChatRoom", required: true },
  lastReadId: { type: Schema.Types.ObjectId, required: true },
  seenAt: { type: Date, default: null },
  notifiedAt: { type: Date, default: null },
  muted: { type: Boolean, default: false },
  clearedAt: { type: Date, default: null },
  pinnedAt: { type: Date, default: null },
});
ChatReadSchema.index({ userId: 1, roomId: 1 }, { unique: true });
// "Kim o'qidi" — suhbat bo'yicha
ChatReadSchema.index({ roomId: 1, lastReadId: -1 });

/** Stiker va GIF'lar necha marta yuborilgan — "Mashhur" ro'yxati uchun */
export interface IChatMediaStat {
  key: string;
  count: number;
  lastAt: Date;
}
const ChatMediaStatSchema = new Schema<IChatMediaStat>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  lastAt: { type: Date, default: () => new Date() },
});
ChatMediaStatSchema.index({ count: -1 });

export const ChatRoom: Model<IChatRoom> = mongoose.models.ChatRoom || mongoose.model<IChatRoom>("ChatRoom", ChatRoomSchema);
export const ChatMessage: Model<IChatMessage> = mongoose.models.ChatMessage || mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
export const ChatRead: Model<IChatRead> = mongoose.models.ChatRead || mongoose.model<IChatRead>("ChatRead", ChatReadSchema);

/** "... yozmoqda": har bir foydalanuvchi uchun suhbatda bitta yozuv, bir necha soniya amal qiladi */
export interface IChatTyping {
  roomId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  at: Date;
  /** Premium «yozmoqda»ni yashirgan: faqat ustozlarga ko'rinadi */
  hidden?: boolean;
}
const ChatTypingSchema = new Schema<IChatTyping>({
  roomId: { type: Schema.Types.ObjectId, required: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  at: { type: Date, required: true },
  hidden: { type: Boolean, default: false },
});
ChatTypingSchema.index({ roomId: 1, userId: 1 }, { unique: true });
// Eski yozuvlarni baza o'zi tozalaydi (so'rovda baribir oxirgi soniyalar olinadi)
ChatTypingSchema.index({ at: 1 }, { expireAfterSeconds: 120 });
export const ChatTyping: Model<IChatTyping> = mongoose.models.ChatTyping || mongoose.model<IChatTyping>("ChatTyping", ChatTypingSchema);

export const ChatMediaStat: Model<IChatMediaStat> = mongoose.models.ChatMediaStat || mongoose.model<IChatMediaStat>("ChatMediaStat", ChatMediaStatSchema);

/**
 * Qaysi yangilik e'loni chatga post qilingan (xabarlar CHAT_MESSAGE_TTL_DAYS kunda o'chadi, bu belgi esa qoladi —
 * e'lon qayta post qilinmaydi). Doimiy, kichik kolleksiya.
 */
export interface IChatNewsPost {
  newsId: string;
  at: Date;
}
const ChatNewsPostSchema = new Schema<IChatNewsPost>({
  newsId: { type: String, required: true, unique: true },
  at: { type: Date, required: true },
});
/**
 * TTL indeksining muddati bazada qurilgan paytdagi qiymatda qoladi (mongoose mavjud indeksni o'zgartirmaydi).
 * Jarayon boshida bir marta tekshiriladi: muddat CHAT_MESSAGE_TTL_DAYS dan farq qilsa — collMod bilan yangilanadi,
 * u ruxsat etilmasa indeks qayta quriladi. Xabarlarning o'ziga tegmaydi.
 */
let ttlSync: Promise<void> | null = null;
export function ensureChatTtl(): Promise<void> {
  ttlSync ??= (async () => {
    const coll = ChatMessage.collection;
    const want = CHAT_MESSAGE_TTL_DAYS * 86_400;
    const indexes = await coll.indexes().catch(() => []);
    const idx = indexes.find((i) => i.key && Object.keys(i.key).length === 1 && i.key.createdAt === 1);
    if (idx?.name && idx.expireAfterSeconds === want) return;
    if (idx?.name) {
      try {
        await coll.db.command({ collMod: coll.collectionName, index: { name: idx.name, expireAfterSeconds: want } });
        return;
      } catch {
        await coll.dropIndex(idx.name);
      }
    }
    await coll.createIndex({ createdAt: 1 }, { expireAfterSeconds: want });
  })().catch((err) => {
    console.error("Chat TTL sync error:", err);
    ttlSync = null;
  });
  return ttlSync;
}

export const ChatNewsPost: Model<IChatNewsPost> = mongoose.models.ChatNewsPost || mongoose.model<IChatNewsPost>("ChatNewsPost", ChatNewsPostSchema);
