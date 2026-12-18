import mongoose from "mongoose";
import { ChatRoom } from "@/lib/db/models/chat.model";
import { dmKeyOf, postChatMessage } from "@/lib/chat/core";
import { refusing } from "@/lib/chat/privacy";
import { ChatMessage } from "@/lib/db/models/chat.model";
import { SYSTEM_SENDER_ID, SYSTEM_SENDER_NAME } from "@/lib/chat/system";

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

/**
 * Tizim xabari («ITXiva» nomidan, ko'k galochka bilan): har bir oluvchiga «ITXiva» bilan shaxsiy suhbatda.
 * Suhbat faqat o'qish uchun; ustozning shaxsiy chatidan foydalanilmaydi. Telefonga push ham boradi (Telegram — alohida).
 * Natija — nechta oluvchiga yozildi.
 */
export async function sendSystemDirect(toIds: string[], text: string, opts: { push?: boolean } = {}): Promise<number> {
  const sys = new mongoose.Types.ObjectId(SYSTEM_SENDER_ID);
  const body = text.slice(0, 4000);
  const preview = body.replace(/\s+/g, " ").slice(0, 120);
  let sent = 0;
  const delivered: string[] = [];
  for (const to of toIds) {
    if (!mongoose.isValidObjectId(to) || to === SYSTEM_SENDER_ID) continue;
    const key = dmKeyOf(SYSTEM_SENDER_ID, to);
    const room = await ChatRoom.findOneAndUpdate(
      { dmKey: key },
      { $setOnInsert: { kind: "dm", dmKey: key, members: [sys, new mongoose.Types.ObjectId(to)] } },
      { upsert: true, returnDocument: "after" }
    ).lean();
    if (!room) continue;
    const msg = await ChatMessage.create({ roomId: room._id, senderId: sys, senderName: SYSTEM_SENDER_NAME, senderRole: "mentor", text: body, system: false });
    await ChatRoom.updateOne({ _id: room._id }, { $set: { lastMessageAt: msg.createdAt, lastMessage: { text: preview, senderName: SYSTEM_SENDER_NAME } } });
    sent++;
    delivered.push(to);
  }
  if (opts.push !== false && delivered.length) {
    const { sendPush } = await import("@/lib/push");
    await sendPush(delivered, { title: SYSTEM_SENDER_NAME, body: preview, url: "/chat", tag: "itxiva-system" }).catch(() => 0);
  }
  return sent;
}
