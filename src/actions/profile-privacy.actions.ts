"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/guards";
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
