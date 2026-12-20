"use server";

// Chat amallari: xabar yuborish/o'chirish, shaxsiy suhbat, o'quvchilar guruhlari (yaratish, a'zo qo'shish/chiqarish,
// chiqish, nomini o'zgartirish), foydalanuvchi qidirish, mentor taqiqi. Ro'yxat va xabarlar — /api/chat/* (GET).

import mongoose from "mongoose";
import { isPremiumReaction, isReaction, nextReactions } from "@/lib/chat/reactions";
import { unstable_rethrow } from "next/navigation";
import { connectToDatabase } from "@/lib/db/connect";
import { ChatMessage, ChatRead, ChatRoom } from "@/lib/db/models/chat.model";
import { forgetClearedAt, isOnline, ONLINE_MS } from "@/lib/chat/presence";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { getCurrentUser, requireMentor } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { groupShortName } from "@/lib/group-name";
import { canRead, canWrite, toItem, withSenders, dmKeyOf, isGroupAdmin, setRoomMuted, setRoomPinned, markRoomRead, forwardChatMessage, MAX_CUSTOM_MEMBERS, MAX_OWNED_GROUPS, MESSAGE_MAX, postChatMessage, previewOf, type ChatMessageItem, type ChatViewer } from "@/lib/chat/core";
import { notifyMentors } from "@/lib/notifications/notify";
import { isSticker } from "@/lib/chat/stickers";
import { gifOf, isGif, isPremiumSticker } from "@/lib/chat/media-catalog";
import { isPremium } from "@/lib/premium";
import { popularMedia } from "@/lib/chat/core";
import { topTitles, type UserTitle } from "@/lib/titles";
import { forgetPrivacy, hidesOnline, isChatAllow, refusing, type ChatAllow } from "@/lib/chat/privacy";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });
const oid = (v: string) => new mongoose.Types.ObjectId(v);
const validId = (v: unknown): v is string => typeof v === "string" && mongoose.isValidObjectId(v);

function errorOf(err: unknown, fallback: string) {
  unstable_rethrow(err);
  console.error(fallback, err);
  return fail(fallback);
}

async function viewer(): Promise<ChatViewer | null> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return null;
  return { userId: s.userId, role: s.role, groupId: s.groupId ?? null, fullName: s.fullName };
}

/** Xabar matni: bo'sh joylar tozalanadi, ketma-ket 3 tadan ortiq bo'sh qator qoldirilmaydi */
function cleanText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\r\n?/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim().slice(0, MESSAGE_MAX);
}

export async function sendChatMessageAction(roomId: string, text: string, replyToId?: string | null, mentionIds?: string[]): Promise<Result<ChatMessageItem>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    const body = cleanText(text);
    if (!body) return fail("Xabar bo'sh");
    const rate = checkRateLimit(`chat_${v.userId}`, 20, 60_000);
    if (!rate.allowed) return fail(`Juda tez yozyapsiz. ${rate.resetInSeconds} soniyadan keyin`);
    const r = await postChatMessage(roomId, v, {
      text: body,
      replyToId: validId(replyToId) ? replyToId : null,
      mentionIds: Array.isArray(mentionIds) ? mentionIds.filter((x): x is string => typeof x === "string").slice(0, 10) : [],
    });
    if (!r.ok) return fail(r.error);
    return { success: true, data: r.item };
  } catch (err) {
    return errorOf(err, "Xabarni yuborib bo'lmadi");
  }
}

/** O'z matnli xabarini tahrirlash (ovoz, rasm, stiker, GIF va xizmat yozuvlari tahrirlanmaydi) */
export async function editChatMessageAction(messageId: string, text: string): Promise<Result<ChatMessageItem>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(messageId)) return fail("Xabar topilmadi");
    const body = cleanText(text);
    if (!body) return fail("Xabar bo'sh");
    const rate = checkRateLimit(`chat_edit_${v.userId}`, 20, 60_000);
    if (!rate.allowed) return fail(`Juda tez. ${rate.resetInSeconds} soniyadan keyin`);
    await connectToDatabase();
    const msg = await ChatMessage.findById(messageId).lean();
    if (!msg || msg.deletedAt) return fail("Xabar topilmadi");
    if (String(msg.senderId) !== v.userId) return fail("Faqat o'z xabaringizni tahrirlay olasiz");
    if (msg.voice || msg.image || msg.sticker || msg.gif || msg.news || msg.system) return fail("Bu xabarni tahrirlab bo'lmaydi");
    const room = await ChatRoom.findById(msg.roomId).lean();
    if (!room || !canWrite(room, v)) return fail("Bu suhbatga yoza olmaysiz");
    if (v.role === "student") {
      const me = await User.findById(v.userId).select("chatMutedUntil").lean();
      if (me?.chatMutedUntil && new Date(me.chatMutedUntil).getTime() > Date.now()) return fail("Hozir yozish taqiqlangan");
    }
    if (body === msg.text) return { success: true, data: (await withSenders([toItem(msg)]))[0] };
    const now = new Date();
    // Matndan olib tashlangan @belgilar ham o'chadi
    const mentions = (msg.mentions ?? []).filter((m) => body.includes(`@${m.name}`));
    const next = await ChatMessage.findOneAndUpdate(
      { _id: msg._id, deletedAt: null },
      { $set: { text: body, mentions, editedAt: now, changedAt: now } },
      { returnDocument: "after" }
    ).lean();
    if (!next) return fail("Xabar topilmadi");
    // Unga berilgan javoblardagi iqtibos va ro'yxatdagi "oxirgi xabar" ham yangilanadi
    const preview = previewOf({ text: body }).slice(0, 120);
    await ChatMessage.updateMany({ roomId: msg.roomId, "replyTo.id": msg._id, "replyTo.deleted": { $ne: true } }, { $set: { "replyTo.text": preview, changedAt: now } });
    if (msg.createdAt) await ChatRoom.updateOne({ _id: msg.roomId, lastMessageAt: msg.createdAt }, { $set: { "lastMessage.text": preview } });
    return { success: true, data: (await withSenders([toItem(next)]))[0] };
  } catch (err) {
    return errorOf(err, "Xabarni tahrirlab bo'lmadi");
  }
}

/** Stiker yuborish */
export async function sendChatStickerAction(roomId: string, sticker: string, replyToId?: string | null): Promise<Result<ChatMessageItem>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId) || !(isSticker(sticker) || isPremiumSticker(sticker))) return fail("Stiker topilmadi");
    if (isPremiumSticker(sticker) && !(await hasPremium(v))) return fail("Animatsiyali stikerlar — IT Xiva Premium uchun");
    const rate = checkRateLimit(`chat_${v.userId}`, 20, 60_000);
    if (!rate.allowed) return fail(`Juda tez yozyapsiz. ${rate.resetInSeconds} soniyadan keyin`);
    const r = await postChatMessage(roomId, v, { sticker, replyToId: validId(replyToId) ? replyToId : null });
    return r.ok ? { success: true, data: r.item } : fail(r.error);
  } catch (err) {
    return errorOf(err, "Stikerni yuborib bo'lmadi");
  }
}

/** Premium faolmi (mentorlarga hamma narsa ochiq) */
async function hasPremium(v: ChatViewer): Promise<boolean> {
  if (v.role === "mentor") return true;
  await connectToDatabase();
  const u = await User.findById(v.userId).select("premiumUntil").lean();
  return isPremium(u?.premiumUntil);
}

/** GIF yuborish (o'z to'plamimizdan) */
export async function sendChatGifAction(roomId: string, gif: string, replyToId?: string | null): Promise<Result<ChatMessageItem>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId) || !isGif(gif)) return fail("GIF topilmadi");
    if (gifOf(gif)?.premium && !(await hasPremium(v))) return fail("Bu GIF — IT Xiva Premium uchun");
    const rate = checkRateLimit(`chat_${v.userId}`, 20, 60_000);
    if (!rate.allowed) return fail(`Juda tez yozyapsiz. ${rate.resetInSeconds} soniyadan keyin`);
    const r = await postChatMessage(roomId, v, { gif, replyToId: validId(replyToId) ? replyToId : null });
    return r.ok ? { success: true, data: r.item } : fail(r.error);
  } catch (err) {
    return errorOf(err, "GIFni yuborib bo'lmadi");
  }
}

/** Platformadagi eng mashhur stiker va GIF'lar; o'zim Premiummanmi */
export async function getChatMediaInfoAction(): Promise<Result<{ popular: { key: string; count: number }[]; premium: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    await connectToDatabase();
    const [popular, premium] = await Promise.all([popularMedia(24), hasPremium(v)]);
    return { success: true, data: { popular, premium } };
  } catch (err) {
    return errorOf(err, "Ma'lumotni olib bo'lmadi");
  }
}

export async function deleteChatMessageAction(messageId: string): Promise<Result<{ deleted: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(messageId)) return fail("Xabar topilmadi");
    await connectToDatabase();
    const msg = await ChatMessage.findById(messageId).lean();
    if (!msg) return fail("Xabar topilmadi");
    const room = await ChatRoom.findById(msg.roomId).lean();
    if (!room || !canRead(room, v)) return fail("Xabar topilmadi");
    if (v.role !== "mentor" && String(msg.senderId) !== v.userId) return fail("Faqat o'z xabaringizni o'chira olasiz");
    const now = new Date();
    await ChatMessage.updateOne({ _id: msg._id, deletedAt: null }, { $set: { deletedAt: now, deletedBy: v.userId, changedAt: now } });
    // Unga berilgan javoblardagi iqtibos ham yashiriladi (ochiq suhbatlarda darhol yangilanadi)
    await ChatMessage.updateMany({ roomId: msg.roomId, "replyTo.id": msg._id }, { $set: { "replyTo.text": "", "replyTo.deleted": true, changedAt: now } });
    // Ro'yxatdagi "oxirgi xabar" shu bo'lsa — o'rniga undan oldingi xabar ko'rinadi (o'chirilgani izsiz yo'qoladi)
    if (msg.createdAt) {
      const prevMsg = await ChatMessage.findOne({ roomId: msg.roomId, deletedAt: null }).sort({ _id: -1 }).select("senderName text voice image sticker gif createdAt").lean();
      await ChatRoom.updateOne(
        { _id: msg.roomId, lastMessageAt: msg.createdAt },
        prevMsg
          ? { $set: { lastMessageAt: prevMsg.createdAt, lastMessage: { text: previewOf(prevMsg).slice(0, 120), senderName: prevMsg.senderName.split(" ")[0] || prevMsg.senderName } } }
          : { $set: { lastMessage: null } }
      );
    }
    if (v.role === "mentor" && String(msg.senderId) !== v.userId) {
      await AuditLog.create({ actorId: v.userId, action: "CHAT_DELETE_MESSAGE", details: { messageId: msg._id, roomId: room._id, senderId: msg.senderId, text: msg.text.slice(0, 300) } });
    }
    return { success: true, data: { deleted: true } };
  } catch (err) {
    return errorOf(err, "Xabarni o'chirib bo'lmadi");
  }
}

export interface ChatPerson {
  id: string;
  name: string;
  role: "mentor" | "student";
  group: string | null;
}

/** Shaxsiy xabar yoki guruhga qo'shish uchun odam qidirish (ism bo'yicha) */
export async function searchChatPeopleAction(query: string): Promise<Result<ChatPerson[]>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    const q = typeof query === "string" ? query.trim().slice(0, 40) : "";
    await connectToDatabase();
    const filter: Record<string, unknown> = { _id: { $ne: oid(v.userId) } };
    if (q) filter.fullName = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const users = await User.find(filter).select("fullName role groupId").sort({ role: 1, fullName: 1 }).limit(25).lean();
    const groupIds = users.map((u) => (u.groupId ? String(u.groupId) : null)).filter((g): g is string => Boolean(g));
    const groups = await Group.find({ _id: { $in: groupIds } }).select("name shortName").lean();
    const gname = new Map(groups.map((g) => [String(g._id), groupShortName(g)]));
    return {
      success: true,
      data: users.map((u) => ({ id: String(u._id), name: u.fullName, role: u.role, group: u.groupId ? gname.get(String(u.groupId)) ?? null : null })),
    };
  } catch (err) {
    return errorOf(err, "Qidirib bo'lmadi");
  }
}

/** @belgilash uchun: shu suhbatni ko'ra oladigan odamlar (ism bo'yicha) */
export async function chatMentionCandidatesAction(roomId: string, query: string): Promise<Result<ChatPerson[]>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    const q = typeof query === "string" ? query.trim().slice(0, 40) : "";
    const filter: Record<string, unknown> = { _id: { $ne: oid(v.userId) } };
    if (q) filter.fullName = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    if (room.kind === "dm" || room.kind === "custom") filter._id = { $in: room.members.filter((m) => String(m) !== v.userId) };
    else if (room.kind === "group") filter.$or = [{ role: "mentor" }, { groupId: room.groupId }];
    const users = await User.find(filter).select("fullName role groupId").sort({ role: 1, fullName: 1 }).limit(8).lean();
    return { success: true, data: users.map((u) => ({ id: String(u._id), name: u.fullName, role: u.role, group: null })) };
  } catch (err) {
    return errorOf(err, "Qidirib bo'lmadi");
  }
}

/** Shaxsiy suhbatni ochish (bo'lmasa yaratiladi) */
export async function openDirectChatAction(userId: string): Promise<Result<{ roomId: string }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(userId) || userId === v.userId) return fail("Foydalanuvchi topilmadi");
    await connectToDatabase();
    if (!(await User.exists({ _id: userId }))) return fail("Foydalanuvchi topilmadi");
    if (await User.exists({ _id: userId, chatBlocked: oid(v.userId) })) return fail("Bu foydalanuvchi sizdan xabar qabul qilmaydi");
    const key = dmKeyOf(v.userId, userId);
    // Yangi suhbat: o'quvchining «kim yoza oladi» sozlamasi (avval boshlangan suhbat ochilaveradi)
    if (!(await ChatRoom.exists({ dmKey: key })) && (await refusing([userId], v, "dm")).has(userId)) {
      return fail("Bu o'quvchi shaxsiy xabarlarni cheklagan");
    }
    const room = await ChatRoom.findOneAndUpdate(
      { dmKey: key },
      { $setOnInsert: { kind: "dm", dmKey: key, members: [oid(v.userId), oid(userId)] } },
      { upsert: true, returnDocument: "after" }
    ).lean();
    return { success: true, data: { roomId: String(room!._id) } };
  } catch (err) {
    return errorOf(err, "Suhbatni ochib bo'lmadi");
  }
}

function cleanName(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 40) : "";
}

async function existingUserIds(ids: unknown): Promise<string[]> {
  const list = (Array.isArray(ids) ? ids : []).filter(validId);
  if (list.length === 0) return [];
  const found = await User.find({ _id: { $in: [...new Set(list)].map(oid) } }).select("_id").lean();
  return found.map((u) => String(u._id));
}

/** O'quvchi (yoki mentor) yangi chat guruhi yaratadi: nom va a'zolar */
export async function createChatGroupAction(name: string, memberIds: string[]): Promise<Result<{ roomId: string }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    const title = cleanName(name);
    if (title.length < 3) return fail("Guruh nomi kamida 3 ta belgi bo'lsin");
    const rate = checkRateLimit(`chat_group_${v.userId}`, 5, 60_000);
    if (!rate.allowed) return fail("Juda ko'p urinish — birozdan keyin");
    await connectToDatabase();
    if ((await ChatRoom.countDocuments({ kind: "custom", ownerId: oid(v.userId), hiddenAt: null })) >= MAX_OWNED_GROUPS) {
      return fail(`Ko'pi bilan ${MAX_OWNED_GROUPS} ta guruh yarata olasiz`);
    }
    const picked = (await existingUserIds(memberIds)).filter((id) => id !== v.userId);
    // Sizni bloklagan yoki «kim qo'sha oladi» sozlamasi ruxsat bermaganlar qo'shilmaydi
    const refused = await refusing(picked, v, "add");
    const members = [v.userId, ...picked.filter((id) => !refused.has(id))].slice(0, MAX_CUSTOM_MEMBERS);
    if (members.length < 2) return fail(refused.size ? "Tanlangan odam(lar)ni guruhga qo'shib bo'lmaydi (sozlamasi ruxsat bermaydi)" : "Kamida bitta a'zo qo'shing");
    const room = await ChatRoom.create({ kind: "custom", name: title, ownerId: v.userId, members: members.map(oid) });
    await ChatMessage.create({ roomId: room._id, senderId: v.userId, senderName: v.fullName, senderRole: v.role, text: `"${title}" guruhini yaratdi 👋` });
    await ChatRoom.updateOne({ _id: room._id }, { $set: { lastMessageAt: new Date(), lastMessage: { text: "guruh yaratildi", senderName: v.fullName.split(" ")[0] } } });
    return { success: true, data: { roomId: String(room._id) } };
  } catch (err) {
    return errorOf(err, "Guruhni yaratib bo'lmadi");
  }
}

/** Guruhni boshqara oladigan: egasi, adminlari yoki mentor */
async function ownedGroup(roomId: string, v: ChatViewer) {
  if (!validId(roomId)) return null;
  const room = await ChatRoom.findById(roomId).lean();
  if (!room || room.kind !== "custom") return null;
  if (!isGroupAdmin(room, v.userId) && v.role !== "mentor") return null;
  return room;
}

async function systemNote(roomId: mongoose.Types.ObjectId, v: ChatViewer, text: string) {
  await ChatMessage.create({ roomId, senderId: v.userId, senderName: v.fullName, senderRole: v.role, text, system: true });
  await ChatRoom.updateOne({ _id: roomId }, { $set: { lastMessageAt: new Date(), lastMessage: { text: text.slice(0, 120), senderName: v.fullName.split(" ")[0] } } });
}

export async function addChatMembersAction(roomId: string, userIds: string[]): Promise<Result<{ members: number }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    await connectToDatabase();
    const room = await ownedGroup(roomId, v);
    if (!room) return fail("Faqat guruh egasi a'zo qo'sha oladi");
    const current = new Set(room.members.map(String));
    const candidates = (await existingUserIds(userIds)).filter((id) => !current.has(id));
    // Sizni bloklagan yoki «kim qo'sha oladi» sozlamasi ruxsat bermagan odamni guruhga qo'shib bo'lmaydi
    const blockers = await refusing(candidates, v, "add");
    const add = candidates.filter((id) => !blockers.has(id));
    if (add.length === 0) return fail(blockers.size ? "Tanlangan odam(lar)ni qo'shib bo'lmaydi" : "Yangi a'zo tanlanmadi");
    if (current.size + add.length > MAX_CUSTOM_MEMBERS) return fail(`Guruhda ko'pi bilan ${MAX_CUSTOM_MEMBERS} kishi bo'ladi`);
    await ChatRoom.updateOne({ _id: room._id }, { $addToSet: { members: { $each: add.map(oid) } } });
    const names = (await User.find({ _id: { $in: add.map(oid) } }).select("fullName").lean()).map((u) => u.fullName.split(" ").slice(0, 2).join(" "));
    await systemNote(room._id, v, `${names.join(", ")} guruhga qo'shildi`);
    return { success: true, data: { members: current.size + add.length } };
  } catch (err) {
    return errorOf(err, "A'zo qo'shib bo'lmadi");
  }
}

export async function removeChatMemberAction(roomId: string, userId: string): Promise<Result<{ members: number }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(userId)) return fail("Foydalanuvchi topilmadi");
    await connectToDatabase();
    const room = await ownedGroup(roomId, v);
    if (!room) return fail("Faqat guruh egasi a'zoni chiqara oladi");
    if (String(room.ownerId) === userId) return fail("Guruh egasini chiqarib bo'lmaydi");
    if (!room.members.some((m) => String(m) === userId)) return fail("Bu odam guruhda yo'q");
    // Admin boshqa adminni chiqara olmaydi — faqat egasi yoki mentor
    if (isGroupAdmin(room, userId) && String(room.ownerId) !== v.userId && v.role !== "mentor") return fail("Adminni faqat guruh egasi chiqara oladi");
    await ChatRoom.updateOne({ _id: room._id }, { $pull: { members: oid(userId), admins: oid(userId) } });
    const u = await User.findById(userId).select("fullName").lean();
    await systemNote(room._id, v, `${u?.fullName ?? "A'zo"} guruhdan chiqarildi`);
    return { success: true, data: { members: room.members.length - 1 } };
  } catch (err) {
    return errorOf(err, "A'zoni chiqarib bo'lmadi");
  }
}

/** Guruhdan o'zi chiqish. Egasi chiqsa — guruh boshqa a'zoga o'tadi; hech kim qolmasa — guruh o'chadi */
export async function leaveChatGroupAction(roomId: string): Promise<Result<{ left: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Guruh topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || room.kind !== "custom" || !room.members.some((m) => String(m) === v.userId)) return fail("Guruh topilmadi");
    const rest = room.members.filter((m) => String(m) !== v.userId);
    if (rest.length === 0) {
      // Oxirgi a'zo chiqdi: guruh o'quvchilarga yo'qoladi, ustoz kuzatuvida 30 kun qoladi (keyin tozalanadi)
      await ChatRoom.updateOne({ _id: room._id }, { $set: { hiddenAt: new Date(), hiddenBy: oid(v.userId) } });
      return { success: true, data: { left: true } };
    }
    // Egasi chiqsa — guruh avval adminga, admin bo'lmasa birinchi a'zoga o'tadi
    const admins = (room.admins ?? []).filter((a) => String(a) !== v.userId);
    const newOwner = String(room.ownerId) === v.userId ? admins.find((a) => rest.some((m) => String(m) === String(a))) ?? rest[0] : room.ownerId;
    await ChatRoom.updateOne({ _id: room._id }, { $set: { members: rest, ownerId: newOwner, admins: admins.filter((a) => String(a) !== String(newOwner)) } });
    await systemNote(room._id, v, "guruhdan chiqdi");
    return { success: true, data: { left: true } };
  } catch (err) {
    return errorOf(err, "Guruhdan chiqib bo'lmadi");
  }
}

export async function renameChatGroupAction(roomId: string, name: string): Promise<Result<{ name: string }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    const title = cleanName(name);
    if (title.length < 3) return fail("Guruh nomi kamida 3 ta belgi bo'lsin");
    await connectToDatabase();
    const room = await ownedGroup(roomId, v);
    if (!room) return fail("Faqat guruh egasi nomini o'zgartira oladi");
    await ChatRoom.updateOne({ _id: room._id }, { $set: { name: title } });
    await systemNote(room._id, v, `guruh nomini "${title}" ga o'zgartirdi`);
    return { success: true, data: { name: title } };
  } catch (err) {
    return errorOf(err, "Nomni o'zgartirib bo'lmadi");
  }
}

export interface ChatMember {
  id: string;
  name: string;
  role: "mentor" | "student";
  owner: boolean;
  admin: boolean;
  title?: UserTitle | null;
}

export interface ChatGroupInfo {
  members: ChatMember[];
  name: string;
  onlyAdmins: boolean;
  /** Joriy foydalanuvchi: egasi / admin (boshqara oladi) */
  canManage: boolean;
  isOwner: boolean;
}

/** Guruh (yoki shaxsiy suhbat) a'zolari va sozlamalari */
export async function getChatMembersAction(roomId: string): Promise<Result<ChatGroupInfo>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Guruh topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v) || (room.kind !== "custom" && room.kind !== "dm")) return fail("Guruh topilmadi");
    const users = await User.find({ _id: { $in: room.members } }).select("fullName role").sort({ fullName: 1 }).lean();
    const titles = await topTitles();
    return {
      success: true,
      data: {
        members: users.map((u) => ({
          id: String(u._id),
          name: u.fullName,
          role: u.role,
          owner: String(room.ownerId) === String(u._id),
          admin: room.kind === "custom" && isGroupAdmin(room, String(u._id)),
          title: titles.get(String(u._id)) ?? null,
        })),
        name: room.name ?? "",
        onlyAdmins: Boolean(room.onlyAdmins),
        canManage: room.kind === "custom" && (isGroupAdmin(room, v.userId) || v.role === "mentor"),
        isOwner: String(room.ownerId) === v.userId || (room.kind === "custom" && v.role === "mentor"),
      },
    };
  } catch (err) {
    return errorOf(err, "A'zolarni olib bo'lmadi");
  }
}

/** Egasi (yoki mentor): a'zoni admin qilish / adminlikdan olish */
export async function setChatAdminAction(roomId: string, userId: string, admin: boolean): Promise<Result<{ admin: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId) || !validId(userId)) return fail("Topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || room.kind !== "custom") return fail("Guruh topilmadi");
    if (String(room.ownerId) !== v.userId && v.role !== "mentor") return fail("Adminlarni faqat guruh egasi tayinlaydi");
    if (!room.members.some((m) => String(m) === userId) || String(room.ownerId) === userId) return fail("Bu a'zoni o'zgartirib bo'lmaydi");
    await ChatRoom.updateOne({ _id: room._id }, admin ? { $addToSet: { admins: oid(userId) } } : { $pull: { admins: oid(userId) } });
    const u = await User.findById(userId).select("fullName").lean();
    await systemNote(room._id, v, admin ? `${u?.fullName ?? "A'zo"} admin qilindi` : `${u?.fullName ?? "A'zo"} adminlikdan olindi`);
    return { success: true, data: { admin } };
  } catch (err) {
    return errorOf(err, "O'zgartirib bo'lmadi");
  }
}

/** Egasi/admin: "faqat adminlar yozadi" rejimi */
export async function setChatOnlyAdminsAction(roomId: string, on: boolean): Promise<Result<{ onlyAdmins: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    await connectToDatabase();
    const room = await ownedGroup(roomId, v);
    if (!room) return fail("Faqat guruh egasi yoki admini o'zgartira oladi");
    await ChatRoom.updateOne({ _id: room._id }, { $set: { onlyAdmins: on === true } });
    await systemNote(room._id, v, on ? "endi faqat adminlar yoza oladi" : "endi hamma a'zolar yoza oladi");
    return { success: true, data: { onlyAdmins: on === true } };
  } catch (err) {
    return errorOf(err, "O'zgartirib bo'lmadi");
  }
}

/** Egasi (yoki mentor): guruhni butunlay o'chirish */
export async function deleteChatGroupAction(roomId: string): Promise<Result<{ deleted: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Guruh topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || room.kind !== "custom") return fail("Guruh topilmadi");
    if (String(room.ownerId) !== v.userId && v.role !== "mentor") return fail("Guruhni faqat egasi o'chira oladi");
    if (v.role === "student") {
      // O'quvchi o'chirgan guruh: a'zolarga yo'qoladi, ustoz kuzatuvida 30 kun qoladi (keyin tozalanadi)
      await ChatRoom.updateOne({ _id: room._id }, { $set: { hiddenAt: new Date(), hiddenBy: oid(v.userId) } });
      return { success: true, data: { deleted: true } };
    }
    await ChatMessage.deleteMany({ roomId: room._id });
    await ChatRoom.deleteOne({ _id: room._id });
    if (v.role === "mentor") await AuditLog.create({ actorId: v.userId, action: "CHAT_DELETE_GROUP", details: { roomId: room._id, name: room.name } });
    return { success: true, data: { deleted: true } };
  } catch (err) {
    return errorOf(err, "Guruhni o'chirib bo'lmadi");
  }
}


/** Reaksiya qo'yish/olib tashlash (bir odam — bitta reaksiya; xuddi shunisi qayta bosilsa olinadi) */
export async function toggleChatReactionAction(messageId: string, emoji: string): Promise<Result<{ mine: string[] }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(messageId) || typeof emoji !== "string" || !isReaction(emoji)) return fail("Noto'g'ri reaksiya");
    const rate = checkRateLimit(`chat_react_${v.userId}`, 60, 60_000);
    if (!rate.allowed) return fail("Juda tez");
    await connectToDatabase();
    const msg = await ChatMessage.findById(messageId).select("roomId reactions deletedAt").lean();
    if (!msg || msg.deletedAt) return fail("Xabar topilmadi");
    const room = await ChatRoom.findById(msg.roomId).lean();
    if (!room || !canRead(room, v)) return fail("Xabar topilmadi");
    const mine = (msg.reactions ?? []).filter((r) => String(r.userId) === v.userId).map((r) => r.emoji);
    const premium = await hasPremium(v);
    // Premium reaksiyani faqat Premium egasi qo'yadi (olib tashlash — hammaga mumkin)
    if (isPremiumReaction(emoji) && !mine.includes(emoji) && !premium) return fail("Bu reaksiya — IT Xiva Premium uchun");
    const next = nextReactions(mine, emoji, premium);
    await ChatMessage.updateOne({ _id: msg._id }, { $pull: { reactions: { userId: oid(v.userId) } }, $set: { changedAt: new Date() } });
    if (next.length) await ChatMessage.updateOne({ _id: msg._id }, { $push: { reactions: { $each: next.map((e) => ({ emoji: e, userId: oid(v.userId) })) } } });
    return { success: true, data: { mine: next } };
  } catch (err) {
    return errorOf(err, "Reaksiya qo'yib bo'lmadi");
  }
}

export interface ChatSettings {
  premium: boolean;
  /** Premium: guruhlarda o'qiganini yashirish */
  hideReads: boolean;
  /** Premium: onlayn holatini yashirish */
  hideOnline: boolean;
  /** Premium: «yozmoqda»ni yashirish */
  hideTyping: boolean;
  /** Rasm/video/storislarim skrinshotdan himoyalangan (hammaga ochiq) */
  noScreenshot: boolean;
  /** Boshqalarning instantlarini ko'rsatmaslik */
  hideInstants: boolean;
  /** Kim yangi shaxsiy suhbat boshlay oladi */
  dmFrom: ChatAllow;
  /** Kim chat guruhiga qo'sha oladi */
  addFrom: ChatAllow;
  /** Bloklanganlar */
  blocked: { id: string; name: string }[];
}

async function settingsOf(v: ChatViewer): Promise<ChatSettings | null> {
  const u = await User.findById(v.userId).select("chatHideReads chatHideOnline chatHideTyping chatNoScreenshot chatHideInstants chatDmFrom chatAddFrom chatBlocked premiumUntil").lean();
  if (!u) return null;
  const blocked = (u.chatBlocked ?? []).length ? await User.find({ _id: { $in: u.chatBlocked } }).select("fullName").sort({ fullName: 1 }).lean() : [];
  return {
    premium: v.role === "mentor" || isPremium(u.premiumUntil),
    hideReads: Boolean(u.chatHideReads),
    hideOnline: Boolean(u.chatHideOnline),
    hideTyping: Boolean(u.chatHideTyping),
    noScreenshot: Boolean(u.chatNoScreenshot),
    hideInstants: Boolean(u.chatHideInstants),
    dmFrom: isChatAllow(u.chatDmFrom) ? u.chatDmFrom : "all",
    addFrom: isChatAllow(u.chatAddFrom) ? u.chatAddFrom : "all",
    blocked: blocked.map((b) => ({ id: String(b._id), name: b.fullName })),
  };
}

/** Chat sozlamalari (o'ziniki) */
export async function getChatSettingsAction(): Promise<Result<ChatSettings>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    await connectToDatabase();
    const s = await settingsOf(v);
    return s ? { success: true, data: s } : fail("Tizimga kiring");
  } catch (err) {
    return errorOf(err, "Sozlamalarni olib bo'lmadi");
  }
}

const PREMIUM_KEYS = { hideReads: "chatHideReads", hideOnline: "chatHideOnline", hideTyping: "chatHideTyping" } as const;

/**
 * Sozlamalarni o'zgartirish. Yashirish sozlamalarini yoqish — faqat Premium (o'chirish — hammaga mumkin);
 * kim yoza oladi / qo'sha oladi — hammaga. Hech biri ustozga ta'sir qilmaydi.
 */
export async function setChatSettingsAction(patch: Partial<Pick<ChatSettings, "hideReads" | "hideOnline" | "hideTyping" | "noScreenshot" | "hideInstants" | "dmFrom" | "addFrom">>): Promise<Result<ChatSettings>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!patch || typeof patch !== "object") return fail("Noto'g'ri qiymat");
    const rate = checkRateLimit(`chat_settings_${v.userId}`, 30, 60_000);
    if (!rate.allowed) return fail("Juda tez");
    await connectToDatabase();
    const $set: Record<string, unknown> = {};
    let premium: boolean | null = null;
    for (const [key, field] of Object.entries(PREMIUM_KEYS) as [keyof typeof PREMIUM_KEYS, string][]) {
      const val = patch[key];
      if (val === undefined) continue;
      if (typeof val !== "boolean") return fail("Noto'g'ri qiymat");
      if (val) {
        premium ??= await hasPremium(v);
        if (!premium) return fail("Bu sozlama — IT Xiva Premium uchun");
      }
      $set[field] = val;
    }
    if (patch.noScreenshot !== undefined) {
      if (typeof patch.noScreenshot !== "boolean") return fail("Noto'g'ri qiymat");
      $set.chatNoScreenshot = patch.noScreenshot;
    }
    if (patch.hideInstants !== undefined) {
      if (typeof patch.hideInstants !== "boolean") return fail("Noto'g'ri qiymat");
      $set.chatHideInstants = patch.hideInstants;
    }
    for (const [key, field] of [["dmFrom", "chatDmFrom"], ["addFrom", "chatAddFrom"]] as const) {
      const val = patch[key];
      if (val === undefined) continue;
      if (!isChatAllow(val)) return fail("Noto'g'ri qiymat");
      $set[field] = val;
    }
    if (Object.keys($set).length === 0) return fail("Hech narsa o'zgarmadi");
    await User.updateOne({ _id: oid(v.userId) }, { $set });
    forgetPrivacy(v.userId);
    const s = await settingsOf(v);
    return s ? { success: true, data: s } : fail("Tizimga kiring");
  } catch (err) {
    return errorOf(err, "Sozlamani saqlab bo'lmadi");
  }
}

export type ChatReactionPerson ={ id: string; name: string; role: "mentor" | "student"; emoji: string };

/** Xabarga kim qanday reaksiya qo'ygani (xabarni o'qiy oladigan har kim ko'radi) */
export async function getChatReactionUsersAction(messageId: string): Promise<Result<ChatReactionPerson[]>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(messageId)) return fail("Xabar topilmadi");
    const rate = checkRateLimit(`chat_react_who_${v.userId}`, 60, 60_000);
    if (!rate.allowed) return fail("Juda tez");
    await connectToDatabase();
    const msg = await ChatMessage.findById(messageId).select("roomId reactions deletedAt").lean();
    if (!msg || msg.deletedAt) return fail("Xabar topilmadi");
    const room = await ChatRoom.findById(msg.roomId).lean();
    if (!room || !canRead(room, v)) return fail("Xabar topilmadi");
    const list = msg.reactions ?? [];
    const users = await User.find({ _id: { $in: [...new Set(list.map((r) => String(r.userId)))] } }).select("fullName role").lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    const people: ChatReactionPerson[] = [];
    for (const r of list) {
      const u = byId.get(String(r.userId));
      if (u) people.push({ id: String(u._id), name: u.fullName, role: u.role === "mentor" ? "mentor" : "student", emoji: r.emoji });
    }
    return { success: true, data: people };
  } catch (err) {
    return errorOf(err, "Reaksiyalarni olib bo'lmadi");
  }
}

/** Xabar ustidan ustozga shikoyat: mentorlarga Telegram va amallar tarixi */
export async function reportChatMessageAction(messageId: string, reason: string): Promise<Result<{ reported: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(messageId)) return fail("Xabar topilmadi");
    const rate = checkRateLimit(`chat_report_${v.userId}`, 5, 10 * 60_000);
    if (!rate.allowed) return fail("Juda ko'p shikoyat — birozdan keyin");
    await connectToDatabase();
    const msg = await ChatMessage.findById(messageId).lean();
    if (!msg) return fail("Xabar topilmadi");
    const room = await ChatRoom.findById(msg.roomId).lean();
    if (!room || !canRead(room, v)) return fail("Xabar topilmadi");
    const why = typeof reason === "string" ? reason.trim().slice(0, 300) : "";
    await AuditLog.create({ actorId: v.userId, action: "CHAT_REPORT", details: { messageId: msg._id, roomId: room._id, senderId: msg.senderId, text: msg.text.slice(0, 300), reason: why } });
    notifyMentors("chat_message", {
      roomId: String(room._id),
      roomTitle: "⚠️ Shikoyat",
      senderName: `${v.fullName} → ${msg.senderName}`,
      text: `${msg.text ? `"${msg.text.slice(0, 200)}"` : "(rasm/ovozli xabar)"}${why ? `\nSabab: ${why}` : ""}`,
    });
    return { success: true, data: { reported: true } };
  } catch (err) {
    return errorOf(err, "Shikoyat yuborib bo'lmadi");
  }
}

/** Odamni bloklash: u shaxsiy xabar yoza olmaydi va sizni guruhga qo'sha olmaydi */
export async function setChatBlockAction(userId: string, blocked: boolean): Promise<Result<{ blocked: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(userId) || userId === v.userId) return fail("Foydalanuvchi topilmadi");
    await connectToDatabase();
    const target = await User.findById(userId).select("role").lean();
    if (!target) return fail("Foydalanuvchi topilmadi");
    if (blocked && target.role === "mentor") return fail("Ustozni bloklab bo'lmaydi");
    await User.updateOne({ _id: v.userId }, blocked ? { $addToSet: { chatBlocked: oid(userId) } } : { $pull: { chatBlocked: oid(userId) } });
    return { success: true, data: { blocked } };
  } catch (err) {
    return errorOf(err, "Bloklab bo'lmadi");
  }
}

/** Men bloklaganlar (id) */
export async function getChatBlockedAction(): Promise<Result<string[]>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    await connectToDatabase();
    const me = await User.findById(v.userId).select("chatBlocked").lean();
    return { success: true, data: (me?.chatBlocked ?? []).map(String) };
  } catch (err) {
    return errorOf(err, "Ro'yxatni olib bo'lmadi");
  }
}

/** Suhbatni ovozsiz qilish (shaxsiy suhbatda — shu odamning xabarlari) / qaytarish */
export async function setChatRoomMuteAction(roomId: string, muted: boolean): Promise<Result<{ muted: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    await setRoomMuted(room._id, v.userId, muted === true);
    return { success: true, data: { muted: muted === true } };
  } catch (err) {
    return errorOf(err, "O'zgartirib bo'lmadi");
  }
}

/** Xabarni boshqa suhbat(lar)ga uzatish */
export async function forwardChatMessageAction(messageId: string, roomIds: string[]): Promise<Result<{ sent: number; failed: { roomId: string; error: string }[]; items: { roomId: string; item: ChatMessageItem }[] }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!Array.isArray(roomIds)) return fail("Suhbatni tanlang");
    // Har bir uzatilgan nusxa oddiy xabar kabi sanaladi (spam bo'lmasin)
    const rate = checkRateLimit(`chat_${v.userId}`, 20, 60_000);
    if (!rate.allowed) return fail(`Juda tez yozyapsiz. ${rate.resetInSeconds} soniyadan keyin`);
    const r = await forwardChatMessage(String(messageId), roomIds.map(String), v);
    if (!r.ok) return fail(r.error);
    if (r.sent.length === 0) return fail(r.failed[0]?.error ?? "Uzatib bo'lmadi");
    return { success: true, data: { sent: r.sent.length, failed: r.failed, items: r.sent } };
  } catch (err) {
    return errorOf(err, "Uzatib bo'lmadi");
  }
}

/** Suhbatni ro'yxat tepasiga mahkamlash / olib tashlash (faqat o'zida) */
export async function setChatRoomPinAction(roomId: string, pinned: boolean): Promise<Result<{ pinned: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    const r = await setRoomPinned(room._id, v.userId, pinned === true);
    if (!r.ok) return fail(r.error);
    return { success: true, data: { pinned: pinned === true } };
  } catch (err) {
    return errorOf(err, "O'zgartirib bo'lmadi");
  }
}

/** Suhbatdagi hamma xabarni o'qilgan deb belgilash */
export async function markChatRoomReadAction(roomId: string): Promise<Result<{ read: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    await markRoomRead(room._id, v.userId);
    return { success: true, data: { read: true } };
  } catch (err) {
    return errorOf(err, "Belgilab bo'lmadi");
  }
}

/** Mentor: o'quvchiga chatda yozishni vaqtincha taqiqlash (0 — taqiqni olib tashlash) */
export async function muteChatUserAction(userId: string, hours: number): Promise<Result<{ until: string | null }>> {
  try {
    const mentor = await requireMentor();
    if (!validId(userId)) return fail("Foydalanuvchi topilmadi");
    const h = Math.max(0, Math.min(24 * 30, Math.round(Number(hours) || 0)));
    await connectToDatabase();
    const until = h > 0 ? new Date(Date.now() + h * 3_600_000) : null;
    const res = await User.updateOne({ _id: userId, role: "student" }, { $set: { chatMutedUntil: until } });
    if (res.matchedCount === 0) return fail("O'quvchi topilmadi");
    await AuditLog.create({ actorId: mentor.userId, action: "CHAT_MUTE", details: { userId, hours: h } });
    return { success: true, data: { until: until ? until.toISOString() : null } };
  } catch (err) {
    return errorOf(err, "Taqiq qo'yib bo'lmadi");
  }
}

/** «O'zimdan o'chirish»: shu paytgacha bo'lgan xabarlar faqat menga ko'rinmaydi (boshqalarda qoladi). Shaxsiy suhbat ro'yxatdan yashiriladi */
export async function clearChatForMeAction(roomId: string): Promise<Result<{ cleared: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    // Mentor kuzatayotgan (a'zo bo'lmagan) suhbat uchun emas
    if ((room.kind === "dm" || room.kind === "custom") && !room.members.some((m) => String(m) === v.userId)) return fail("Siz bu suhbat a'zosi emassiz");
    const now = new Date();
    await ChatRead.updateOne(
      { userId: oid(v.userId), roomId: room._id },
      { $set: { clearedAt: now, lastReadId: mongoose.Types.ObjectId.createFromTime(Math.floor(now.getTime() / 1000) + 1) } },
      { upsert: true }
    );
    forgetClearedAt(String(room._id), v.userId);
    return { success: true, data: { cleared: true } };
  } catch (err) {
    return errorOf(err, "Suhbatni o'chirib bo'lmadi");
  }
}

/** Shaxsiy suhbatni ikkala tomondan butunlay o'chirish (istalgan ishtirokchi — Telegram'dagi kabi) */
export async function deleteDirectChatAction(roomId: string): Promise<Result<{ deleted: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    const rate = checkRateLimit(`chat_dm_delete_${v.userId}`, 10, 10 * 60_000);
    if (!rate.allowed) return fail("Juda tez — birozdan keyin urinib ko'ring");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || room.kind !== "dm" || !room.members.some((m) => String(m) === v.userId)) return fail("Suhbat topilmadi");
    // Ikkala tomonga yo'qoladi, lekin ustoz kuzatuvida 30 kun qoladi (xabarlar o'z muddatida o'chadi, xona — kunlik cron).
    // Kalit almashtiriladi: yana yozishsa — yangi, toza suhbat ochiladi (eski xabarlar ularga qaytmaydi)
    const removed = { deletedCount: await ChatMessage.countDocuments({ roomId: room._id }) };
    await ChatRead.deleteMany({ roomId: room._id });
    await ChatRoom.updateOne({ _id: room._id }, { $set: { hiddenAt: new Date(), hiddenBy: oid(v.userId), dmKey: `${room.dmKey ?? "dm"}#del${Date.now()}` } });
    forgetClearedAt(String(room._id));
    // Xavfsizlik: kim, qaysi suhbatni o'chirgani qayd qilinadi (shikoyatlar AuditLog'da alohida saqlanadi)
    await AuditLog.create({ actorId: v.userId, action: "CHAT_DELETE_DM", details: { roomId: room._id, members: room.members, messages: removed.deletedCount ?? 0 } });
    return { success: true, data: { deleted: true } };
  } catch (err) {
    return errorOf(err, "Suhbatni o'chirib bo'lmadi");
  }
}

export interface ChatPresencePerson {
  id: string;
  name: string;
  role: "mentor" | "student";
  lastActiveAt: string | null;
  online: boolean;
  title?: UserTitle | null;
}

/** Suhbat a'zolari va ularning onlayn holati (umumiy chatda — faqat hozir onlayn bo'lganlar) */
export async function getRoomPeopleAction(roomId: string): Promise<Result<{ people: ChatPresencePerson[]; total: number; online: number; onlyOnline: boolean }>> {
  try {
    const v = await viewer();
    if (!v) return fail("Tizimga kiring");
    if (!validId(roomId)) return fail("Suhbat topilmadi");
    await connectToDatabase();
    const room = await ChatRoom.findById(roomId).lean();
    if (!room || !canRead(room, v)) return fail("Suhbat topilmadi");
    const since = new Date(Date.now() - ONLINE_MS);
    let filter: Record<string, unknown>;
    let onlyOnline = false;
    if (room.kind === "dm" || room.kind === "custom") filter = { _id: { $in: room.members } };
    else if (room.kind === "group") filter = { role: "student", groupId: room.groupId };
    else {
      filter = { lastActiveAt: { $gt: since } };
      onlyOnline = true;
    }
    const found = await User.find(filter).select("fullName role lastActiveAt premiumUntil chatHideOnline").sort({ lastActiveAt: -1 }).limit(onlyOnline ? 100 : 200).lean();
    const now = Date.now();
    // Onlaynligini yashirgan Premium egalari: o'quvchilarga «oxirgi marta faol» ko'rinmaydi, umumiy chat ro'yxatida chiqmaydi (ustozga — ko'rinadi)
    const hide = (u: (typeof found)[number]) => v.role !== "mentor" && hidesOnline(u, now);
    const users = found.filter((u) => !(onlyOnline && hide(u))).map((u) => (hide(u) ? { ...u, lastActiveAt: null } : u));
    const titles = await topTitles();
    // Unvonlilar (Millioner, Boy, XP lideri) ro'yxat boshida
    const rank = (t: UserTitle | null) => (t?.coin ? 4 - t.coin : 0) * 2 + (t?.xp ? 1 : 0);
    const people = users
      .map((u) => ({ id: String(u._id), name: u.fullName, role: u.role, lastActiveAt: u.lastActiveAt ? new Date(u.lastActiveAt).toISOString() : null, online: isOnline(u.lastActiveAt, now), title: titles.get(String(u._id)) ?? null }))
      .sort((a, b) => rank(b.title) - rank(a.title) || Number(b.online) - Number(a.online) || (b.lastActiveAt ?? "").localeCompare(a.lastActiveAt ?? "") || a.name.localeCompare(b.name));
    const total = onlyOnline ? await User.estimatedDocumentCount() : people.length;
    return { success: true, data: { people, total, online: people.filter((p) => p.online).length, onlyOnline } };
  } catch (err) {
    return errorOf(err, "A'zolarni olib bo'lmadi");
  }
}
