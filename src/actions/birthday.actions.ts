"use server";

import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { ChatMessage } from "@/lib/db/models/chat.model";
import { ensureGroupRoom, postChatMessage } from "@/lib/chat/core";
import { todaysBirthdays } from "@/lib/birthdays";
import { dateFromKey, toDateKey } from "@/lib/schedule";
import { checkRateLimit } from "@/lib/rate-limit";

type Result = { success: true; message: string } | { success: false; error: string };

/** Guruhdosh yoki ustoz tug'ilgan kun egasini guruh chatida o'z nomidan tabriklaydi (kuniga bir marta) */
export async function congratulateBirthdayAction(personId: string): Promise<Result> {
  const session = await requireAuth();
  if (!mongoose.isValidObjectId(personId) || personId === session.userId) return { success: false, error: "Topilmadi" };
  const rate = checkRateLimit(`bday_${session.userId}`, 10, 60_000);
  if (!rate.allowed) return { success: false, error: "Juda tez. Birozdan keyin urinib ko'ring" };
  await connectToDatabase();
  const person = (await todaysBirthdays()).find((p) => p.id === personId);
  if (!person || !person.groupId || !person.open) return { success: false, error: "Bugun uning tug'ilgan kuni emas" };
  if (session.role === "student" && session.groupId !== person.groupId) return { success: false, error: "Faqat guruhdoshlar tabriklay oladi" };
  const room = await ensureGroupRoom(person.groupId);
  const first = person.name.split(" ")[0] || person.name;
  const text = `🎉 Tug'ilgan kuning bilan, ${first}! 🎂 Baxt, sog'lik va yangi yutuqlar tilayman!`;
  const already = await ChatMessage.exists({ roomId: room._id, senderId: session.userId, text, createdAt: { $gte: dateFromKey(toDateKey()) } });
  if (already) return { success: true, message: "Siz allaqachon tabrikladingiz" };
  const r = await postChatMessage(room._id, { userId: session.userId, role: session.role, groupId: session.groupId ?? null, fullName: session.fullName }, { text });
  if (!r.ok) return { success: false, error: r.error };
  return { success: true, message: "Tabrigingiz guruh chatiga yuborildi 🎉" };
}
