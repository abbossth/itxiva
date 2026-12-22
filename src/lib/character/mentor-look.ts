import { User } from "@/lib/db/models/user.model";
import { ALL_ITEM_KEYS, MAX_POWER, MENTOR_LEVEL, cleanLook, gameLook, type GameLook } from "./catalog";

/** Ustoz personaji (hamma buyum ochiq); hali yaratmagan bo'lsa — null. Bu fayl "use server" emas */
export async function getMentorLook(userId: string): Promise<GameLook | null> {
  const u = await User.findById(userId).select("character").lean();
  if (!u?.character?.updatedAt) return null;
  const raw = (u.character.look ?? null) as Record<string, unknown> | null;
  return gameLook(cleanLook(raw, ALL_ITEM_KEYS, MENTOR_LEVEL, MAX_POWER, raw?.color), MENTOR_LEVEL);
}
