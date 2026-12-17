import mongoose from "mongoose";
import { ChatRoom } from "@/lib/db/models/chat.model";
import { dmKeyOf, postChatMessage } from "@/lib/chat/core";
import { refusing } from "@/lib/chat/privacy";

export type DirectSender = { userId: string; role: "mentor" | "student"; groupId?: string | null; fullName: string };

/**
 * Shaxsiy xabar: suhbat bo'lmasa yaratiladi (oluvchining «kim yoza oladi» sozlamasi va bloklashi hisobga olinadi).
 * Natija — suhbat id yoki sabab (yuborilmagan bo'lsa).
 */
export async function sendDirect(me: DirectSender, toId: string, text: string, opts: { silentTelegram?: boolean } = {}): Promise<{ ok: true; roomId: string } | { ok: false; error: string }> {
  const v = { userId: me.userId, role: me.role, groupId: me.groupId ?? null, fullName: me.fullName };
  const key = dmKeyOf(me.userId, toId);
  if (!(await ChatRoom.exists({ dmKey: key })) && (await refusing([toId], v, "dm")).has(toId)) return { ok: false, error: "Bu foydalanuvchi shaxsiy xabarlarni cheklagan" };
  const room = await ChatRoom.findOneAndUpdate(
    { dmKey: key },
    { $setOnInsert: { kind: "dm", dmKey: key, members: [new mongoose.Types.ObjectId(me.userId), new mongoose.Types.ObjectId(toId)] } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  if (!room) return { ok: false, error: "Suhbat topilmadi" };
  const posted = await postChatMessage(String(room._id), v, { text, silentTelegram: opts.silentTelegram });
  return posted.ok ? { ok: true, roomId: String(room._id) } : { ok: false, error: posted.error };
}
