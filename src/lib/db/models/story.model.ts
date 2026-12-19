import mongoose, { Schema, Model } from "mongoose";

/**
 * Storis va instant (faqat rasm, Premium): 24 soatdan keyin bazadan o'zi o'chadi (TTL), fayli — kunlik cron.
 * story — galereyadan, qayta ko'rish mumkin; instant — kameradan tezkor rasm, har kim (ustoz ham) bir marta ko'radi, egasidan tashqari.
 */
export type StoryKind = "story" | "instant";
/** Kim ko'radi: hamma (sukut), o'z o'quv guruhi yoki faqat tanlanganlar. hideIds — shulardan yashiriladi. Ustoz — har doim ko'radi */
export type StoryAudience = "all" | "followers" | "group" | "custom";

export interface IStory {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  kind: StoryKind;
  key: string;
  mime: string;
  /** Rasm yoki video (storis — 20 s, instant — 10 s gacha) */
  media: "image" | "video";
  /** Video uzunligi, soniya */
  duration?: number | null;
  caption: string;
  views: { userId: mongoose.Types.ObjectId; at: Date }[];
  /** Instant: ustoz nazorat uchun ochganlari («Ko'rganlar»ga yozilmaydi, lekin bir martalik qoidasi unga ham) */
  opened?: { userId: mongoose.Types.ObjectId; at: Date }[];
  audience: StoryAudience;
  /** audience = group: egasining o'quv guruhi */
  groupId?: mongoose.Types.ObjectId | null;
  allowIds: mongoose.Types.ObjectId[];
  hideIds: mongoose.Types.ObjectId[];
  likes: { userId: mongoose.Types.ObjectId; at: Date }[];
  comments: { _id: mongoose.Types.ObjectId; userId: mongoose.Types.ObjectId; name: string; text: string; at: Date }[];
  /** Juda kichik xira oldindan ko'rinish (data:image, ~1 KB) — media yuklanguncha darhol ko'rinadi */
  thumb?: string;
  /** Belgilangan odamlar (@): ularga xabar boradi va storisni ko'ra oladi */
  mentions: { userId: mongoose.Types.ObjectId; name: string }[];
  /** Tezkor reaksiyalar (instant kvadratchasi ostidan): har kimdan bitta, oxirgisi */
  reactions: { userId: mongoose.Types.ObjectId; emoji: string; at: Date }[];
  expiresAt: Date;
  createdAt: Date;
}

const StorySchema = new Schema<IStory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["story", "instant"], required: true },
    key: { type: String, required: true },
    mime: { type: String, required: true },
    media: { type: String, enum: ["image", "video"], default: "image" },
    duration: { type: Number, default: null },
    caption: { type: String, default: "", maxlength: 150 },
    views: { type: [new Schema({ userId: Schema.Types.ObjectId, at: Date }, { _id: false })], default: [] },
    opened: { type: [new Schema({ userId: Schema.Types.ObjectId, at: Date }, { _id: false })], default: [] },
    audience: { type: String, enum: ["all", "followers", "group", "custom"], default: "all" },
    groupId: { type: Schema.Types.ObjectId, default: null },
    allowIds: { type: [Schema.Types.ObjectId], default: [] },
    hideIds: { type: [Schema.Types.ObjectId], default: [] },
    likes: { type: [new Schema({ userId: Schema.Types.ObjectId, at: Date }, { _id: false })], default: [] },
    comments: {
      type: [new Schema({ userId: Schema.Types.ObjectId, name: String, text: { type: String, maxlength: 300 }, at: Date })],
      default: [],
    },
    thumb: { type: String, default: "", maxlength: 4000 },
    mentions: { type: [new Schema({ userId: Schema.Types.ObjectId, name: String }, { _id: false })], default: [] },
    reactions: { type: [new Schema({ userId: Schema.Types.ObjectId, emoji: String, at: Date }, { _id: false })], default: [] },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
StorySchema.index({ userId: 1, createdAt: -1 });

export const Story: Model<IStory> = mongoose.models.Story || mongoose.model<IStory>("Story", StorySchema);

export const STORY_TTL_MS = 24 * 3_600_000;
/** Kunlik limit (har biri alohida): storis — 10 ta, instant — 10 ta. Sanoq har kuni Toshkent vaqti bilan 00:00 da noldan boshlanadi */
export const STORIES_PER_DAY = 10;
export const INSTANTS_PER_DAY = 10;
/** Video: eng uzun (soniya) va eng katta hajm */
export const STORY_VIDEO_MAX_S = { story: 20, instant: 10 } as const;
export const STORY_VIDEO_MAX_BYTES = { story: 30 * 1024 * 1024, instant: 15 * 1024 * 1024 } as const;
export const STORY_VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const STORY_COMMENTS_MAX = 200;
export const STORY_MENTIONS_MAX = 10;
/** Oldindan ko'rinish: faqat kichik data:image (webp/jpeg/png) */
export const isStoryThumb = (v: unknown): v is string => typeof v === "string" && v.length <= 4000 && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v);

/** Shu odam storisni ko'ra oladimi: ustoz va egasi — har doim; yashirilganlar — yo'q; keyin auditoriya bo'yicha */
export function canSeeStory(
  s: Pick<IStory, "userId" | "audience" | "groupId" | "allowIds" | "hideIds"> & { mentions?: { userId: mongoose.Types.ObjectId }[] },
  v: { userId: string; role: string; groupId?: string | null },
  /** Ko'ruvchi obuna bo'lganlar («Obunachilarimga» uchun) */
  following?: Set<string>
): boolean {
  if (v.role === "mentor" || String(s.userId) === v.userId) return true;
  if ((s.hideIds ?? []).some((id) => String(id) === v.userId)) return false;
  // Belgilangan odam — auditoriyadan qat'i nazar ko'radi
  if ((s.mentions ?? []).some((m) => String(m.userId) === v.userId)) return true;
  const audience = s.audience ?? "all";
  if (audience === "followers") return Boolean(following?.has(String(s.userId)));
  if (audience === "group") return Boolean(v.groupId) && String(s.groupId ?? "") === v.groupId;
  if (audience === "custom") return (s.allowIds ?? []).some((id) => String(id) === v.userId);
  return true;
}

/** Instantni qayta ochish oynasi: birinchi ochilgandan keyin shu vaqt ichida (sahifa qayta yuklansa, internet uzilsa) yana ochiladi, keyin — yo'q */
export const INSTANT_REOPEN_MS = 60_000;
/** Shu odam instantni qachon birinchi ochgan (ko'rgan yoki ustoz nazorat uchun ochgan); ochmagan bo'lsa — null */
export function instantOpenedAt(x: Pick<IStory, "views" | "opened">, userId: string): Date | null {
  const hit = [...(x.views ?? []), ...(x.opened ?? [])].find((v) => String(v.userId) === userId);
  return hit ? new Date(hit.at) : null;
}
