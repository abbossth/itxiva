"use server";

import { revalidatePath } from "next/cache";
import { requireAuth, requireMentor } from "@/lib/auth/guards";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { checkRateLimit } from "@/lib/rate-limit";
import { cleanAbout, cleanPrivacy, type ProfilePrivacy } from "@/lib/profile-privacy";
import type { ActionResult } from "./auth.actions";

/** Ommaviy profil: nimani ko'rsatish va «O'zim haqimda» */
export async function saveProfilePrivacyAction(input: { privacy: Partial<ProfilePrivacy>; about: string }): Promise<ActionResult<{ privacy: ProfilePrivacy; about: string }>> {
  const session = await requireAuth();
  const rate = checkRateLimit(`profile_privacy_${session.userId}`, 30, 10 * 60 * 1000);
  if (!rate.allowed) return { success: false, message: "Juda ko'p o'zgartirish — birozdan keyin urinib ko'ring" };
  const privacy = cleanPrivacy(input?.privacy);
  const about = cleanAbout(input?.about);
  await connectToDatabase();
  await User.updateOne({ _id: session.userId }, { $set: { profilePrivacy: privacy, about } });
  revalidatePath(`/u/${session.userId}`);
  return { success: true, message: "Saqlandi", data: { privacy, about } };
}

/** Ustoz o'z profil rasmini qo'yadi yoki olib tashlaydi (null) */
export async function setMentorPhotoAction(key: unknown): Promise<ActionResult<{ photoUrl: string | null }>> {
  const session = await requireMentor();
  if (key !== null && (typeof key !== "string" || !key.startsWith(`avatars/${session.userId}/`) || key.includes(".."))) {
    return { success: false, message: "Rasm noto'g'ri" };
  }
  await connectToDatabase();
  await User.updateOne({ _id: session.userId }, { $set: { photoKey: key } });
  await AuditLog.create({
    actorId: session.userId,
    action: "MENTOR_UPDATE_OWN_PHOTO",
    targetUserId: session.userId,
    details: { fullName: session.fullName, removed: key === null },
  });
  revalidatePath("/profile");
  revalidatePath(`/u/${session.userId}`);
  const photoUrl = key ? await getDownloadPresignedUrl({ key }).catch(() => null) : null;
  return { success: true, message: key ? "Rasm saqlandi" : "Rasm olib tashlandi", data: { photoUrl } };
}
