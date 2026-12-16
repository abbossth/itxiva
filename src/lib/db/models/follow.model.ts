import mongoose, { Schema, Model } from "mongoose";

/** Obuna: followerId → followeeId (storis va instantlar «Obunachilarimga» bo'lsa — faqat obunachilarga) */
export interface IFollow {
  _id: mongoose.Types.ObjectId;
  followerId: mongoose.Types.ObjectId;
  followeeId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const FollowSchema = new Schema<IFollow>(
  {
    followerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    followeeId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
FollowSchema.index({ followerId: 1, followeeId: 1 }, { unique: true });
FollowSchema.index({ followeeId: 1, createdAt: -1 });

export const Follow: Model<IFollow> = mongoose.models.Follow || mongoose.model<IFollow>("Follow", FollowSchema);

/** Ko'pi bilan nechta odamga obuna bo'lish mumkin */
export const FOLLOW_MAX = 1000;
