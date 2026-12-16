import mongoose, { Schema, Model } from "mongoose";

/**
 * Storis va instant (faqat rasm, Premium): 24 soatdan keyin bazadan o'zi o'chadi (TTL), fayli — kunlik cron.
 * story — galereyadan, qayta ko'rish mumkin; instant — kameradan tezkor rasm, har kim bir marta ko'radi.
 */
export type StoryKind = "story" | "instant";

export interface IStory {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  kind: StoryKind;
  key: string;
  mime: string;
  caption: string;
  views: { userId: mongoose.Types.ObjectId; at: Date }[];
  expiresAt: Date;
  createdAt: Date;
}

const StorySchema = new Schema<IStory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["story", "instant"], required: true },
    key: { type: String, required: true },
    mime: { type: String, required: true },
    caption: { type: String, default: "", maxlength: 150 },
    views: { type: [new Schema({ userId: Schema.Types.ObjectId, at: Date }, { _id: false })], default: [] },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
StorySchema.index({ userId: 1, createdAt: -1 });

export const Story: Model<IStory> = mongoose.models.Story || mongoose.model<IStory>("Story", StorySchema);

export const STORY_TTL_MS = 24 * 3_600_000;
export const STORIES_PER_DAY = 10;
