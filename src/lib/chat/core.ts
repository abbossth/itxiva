import { isSticker } from "./stickers";
import { SYSTEM_AVATAR, SYSTEM_FULL_STYLE, SYSTEM_SENDER_ID, SYSTEM_SENDER_NAME, SYSTEM_STYLE, isSystemId } from "./system";
import { gifOf, isGif, isPremiumSticker, premiumSticker } from "./media-catalog";
import { cleanStyle, isPremium, nameStyleOf, type NameStyle, type PremiumStyle } from "@/lib/premium";
import { cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { CHAT_MESSAGE_TTL_DAYS, CHAT_PIN_LIMIT, ChatMediaStat, ensureChatTtl, ChatMessage, ChatRead, ChatRoom, ChatTyping, type IChatRoom } from "@/lib/db/models/chat.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { groupShortName } from "@/lib/group-name";
import { newsCard, syncNewsToChat, type NewsCard } from "./news-feed";
import { topTitles, type UserTitle } from "@/lib/titles";
import { hidesOnline, hidesTyping } from "./privacy";

// Chat qoidalari (server, "use server" emas):
// - Umumiy chat: hamma o'qiydi va yozadi.
// - O'quv guruhi chati: shu guruh o'quvchilari va mentorlar.
// - O'quvchilar guruhi (custom) va shaxsiy xabar (dm): faqat a'zolar yozadi. Mentor hammasini ko'radi va xabarni
//   o'chira oladi (bolalar xavfsizligi uchun kuzatuv) — bu chat oynasida ochiq yozilgan; a'zo bo'lmasa, yozmaydi.
// - Mentor yozishni taqiqlagan o'quvchi (`chatMutedUntil`) faqat o'qiydi.

export type Id = string | mongoose.Types.ObjectId;

export interface ChatViewer {
  userId: string;
  role: "mentor" | "student";
  groupId: string | null;
  fullName: string;
}

export const MAX_CUSTOM_MEMBERS = 60;
export const MAX_OWNED_GROUPS = 10;
export const MESSAGE_MAX = 2000;
/** O'qilmagan sonini ko'rsatishda chegara */
const UNREAD_CAP = 99;
/** Hech qachon ochilmagan xona: faqat shuncha kunlik xabarlar "o'qilmagan" sanaladi (yangi o'quvchida 99+ bo'lmasin) */
const FRESH_DAYS = 3;

const oid = (v: Id) => new mongoose.Types.ObjectId(String(v));
const objectIdAt = (date: Date) => mongoose.Types.ObjectId.createFromTime(Math.floor(date.getTime() / 1000));

export function dmKeyOf(a: Id, b: Id): string {
  return [String(a), String(b)].sort().join(":");
}

// Umumiy va guruh xonalari: har 20 s da har o'quvchi so'raydi — upsert (yozish) har safar emas, xona bor bo'lsa
// oddiy o'qish; oxirgi xabar ma'lumoti eskirmasin deb kesh qisqa (3 s), bir vaqtdagi so'rovlar bitta o'qishni kutadi
const ROOM_TTL_MS = process.env.VITEST ? 0 : 3000;
const roomCache = new Map<string, { at: number; p: Promise<IChatRoom> }>();
function cachedRoom(key: string, load: () => Promise<IChatRoom>): Promise<IChatRoom> {
  const now = Date.now();
  const c = roomCache.get(key);
  if (c && now - c.at < ROOM_TTL_MS) return c.p;
  const p = load().catch((err) => {
    roomCache.delete(key);
    throw err;
  });
  if (roomCache.size > 1000) roomCache.clear();
  roomCache.set(key, { at: now, p });
  return p;
}

async function findOrCreateRoom(filter: Record<string, unknown>): Promise<IChatRoom> {
  await connectToDatabase();
  const have = await ChatRoom.findOne(filter).lean();
  if (have) return have;
  return (await ChatRoom.findOneAndUpdate(filter, { $setOnInsert: { ...filter, members: [] } }, { upsert: true, returnDocument: "after" }).lean())!;
}

export function ensureGeneralRoom(): Promise<IChatRoom> {
  return cachedRoom("general", () => findOrCreateRoom({ kind: "general", groupId: null }));
}

export function ensureGroupRoom(groupId: Id): Promise<IChatRoom> {
  return cachedRoom(`g:${groupId}`, () => findOrCreateRoom({ kind: "group", groupId: oid(groupId) }));
}

const isMember = (room: Pick<IChatRoom, "members">, userId: string) => room.members.some((m) => String(m) === userId);

/** Ko'ra oladimi */
export function canRead(room: Pick<IChatRoom, "kind" | "groupId" | "members"> & { hiddenAt?: Date | null }, v: ChatViewer): boolean {
  if (room.kind === "general") return true;
  if (v.role === "mentor") return true;
  // O'chirilgan (yashirilgan) suhbat — faqat ustoz kuzatuvida
  if (room.hiddenAt) return false;
  if (room.kind === "group") return Boolean(v.groupId) && String(room.groupId) === v.groupId;
  return isMember(room, v.userId);
}

/**
 * O'qilganini saqlash mumkinmi: suhbat ishtirokchisi (umumiy / o'z sinfi chati yoki a'zo). Yoza olmasa ham — masalan,
 * «faqat adminlar yozadi» guruhining oddiy a'zosi; aks holda o'qigan xabarlari har safar yana «yangi» bo'lib chiqadi.
 * Mentor kuzatuvi (a'zo bo'lmagan guruh va shaxsiy suhbatlar) hech narsa yozmaydi.
 */
export function canMarkRead(room: Pick<IChatRoom, "kind" | "groupId" | "members">, v: ChatViewer): boolean {
  if (room.kind === "general" || room.kind === "group") return canRead(room, v);
  return isMember(room, v.userId);
}

/** Yoza oladimi (taqiq alohida tekshiriladi) */
export function canWrite(room: Pick<IChatRoom, "kind" | "groupId" | "members" | "onlyAdmins" | "ownerId" | "admins"> & { hiddenAt?: Date | null }, v: ChatViewer): boolean {
  if (room.kind === "general" || room.kind === "group") return canRead(room, v);
  // O'chirilgan suhbatga hech kim yoza olmaydi (yozilgani hech kimga ko'rinmas edi)
  if (room.hiddenAt) return false;
  if (!isMember(room, v.userId)) return false;
  // «ITXiva» tizim suhbati — faqat o'qish uchun
  if (room.kind === "dm" && room.members.some(isSystemId)) return false;
  // "Faqat adminlar yozadi" rejimidagi guruh
  if (room.kind === "custom" && room.onlyAdmins) return isGroupAdmin(room, v.userId);
  return true;
}

/** Guruh egasi yoki admini */
export function isGroupAdmin(room: Pick<IChatRoom, "ownerId" | "admins">, userId: string): boolean {
  return String(room.ownerId) === userId || (room.admins ?? []).some((a) => String(a) === userId);
}

export interface ChatRoomItem {
  id: string;
  kind: IChatRoom["kind"];
  title: string;
  subtitle: string;
  lastText: string | null;
  lastAt: string | null;
  unread: number;
  /** Mentor kuzatuvdagi xona (a'zo emas) */
  watching: boolean;
  /** Kuzatuvdagi shaxsiy suhbat: sarlavhadagi «A ↔ B» tartibida ikkala a'zo (A — chapda, B — o'ngda ko'rsatiladi) */
  watchPair?: [string, string] | null;
  /** Kuzatuv: a'zolar o'chirgan suhbat (ularga ko'rinmaydi) */
  hiddenByMembers?: boolean;
  ownerId: string | null;
  memberCount: number;
  /** Ovozsiz (bildirishnomalar o'chiq) */
  muted: boolean;
  /** Ro'yxat tepasiga mahkamlangan vaqt (ISO) — mahkamlanmagan bo'lsa null */
  pinnedAt: string | null;
  /** Hozir yozayotganlar (ism) — ro'yxatda oxirgi xabar o'rnida "yozmoqda…" */
  typing: string[];
  /** Guruh rasmi manzili (bo'lmasa — null) */
  avatar: string | null;
  /** Rasmini o'zgartira oladimi (guruh egasi/admini; o'quv guruhi va umumiy chat — ustoz) */
  canEditAvatar: boolean;
  /** Shaxsiy xabarda suhbatdosh: Premium ism uslubi va personaji (ro'yxat va sarlavhada) */
  peer: { id: string; role: "mentor" | "student"; style: NameStyle | null; look: GameLook | null; lastActiveAt: string | null; title?: UserTitle | null; system?: boolean } | null;
  /** Shaxsiy suhbatda ko'rinadigan xabar yo'q (hech narsa yozilmagan, hammasi o'chirilgan yoki muddati o'tgan) — ro'yxatda turmaydi */
  empty?: boolean;
}

/** O'zgartirish huquqi: custom — egasi/admini yoki ustoz; o'quv guruhi va umumiy — faqat ustoz */
export function canEditRoomAvatar(room: Pick<IChatRoom, "kind" | "ownerId" | "admins">, v: Pick<ChatViewer, "userId" | "role">): boolean {
  if (room.kind === "dm") return false;
  if (v.role === "mentor") return true;
  return room.kind === "custom" && isGroupAdmin(room, v.userId);
}

async function unreadCounts(
  rooms: IChatRoom[],
  userId: string,
  mutedOut?: Set<string>,
  clearedOut?: Map<string, Date>,
  pinnedOut?: Map<string, Date>
): Promise<Map<string, number>> {
  const reads = await ChatRead.find({ userId: oid(userId), roomId: { $in: rooms.map((r) => r._id) } }).lean();
  const readOf = new Map(reads.map((r) => [String(r.roomId), r.lastReadId]));
  for (const r of reads) {
    if (r.muted) mutedOut?.add(String(r.roomId));
    if (r.clearedAt) clearedOut?.set(String(r.roomId), new Date(r.clearedAt));
    if (r.pinnedAt) pinnedOut?.set(String(r.roomId), new Date(r.pinnedAt));
  }
  const fresh = objectIdAt(new Date(Date.now() - FRESH_DAYS * 86_400_000));
  const out = new Map<string, number>();
  // Bazaga faqat o'qilgan joydan keyin yangi xabar bo'lgan xonalar uchun boriladi (oxirgi xabar vaqti va o'qilgan
  // xabar id'sidagi vaqt solishtiriladi) — va hammasi BITTA so'rov bilan sanaladi (har xona uchun alohida emas)
  const ask: { roomId: mongoose.Types.ObjectId; after: mongoose.Types.ObjectId }[] = [];
  for (const r of rooms) {
    out.set(String(r._id), 0);
    if (!r.lastMessageAt || Date.now() - new Date(r.lastMessageAt).getTime() > CHAT_MESSAGE_TTL_DAYS * 86_400_000) continue;
    const after = (readOf.get(String(r._id)) as mongoose.Types.ObjectId | undefined) ?? fresh;
    // lastReadId o'sha soniyadagi xabar bo'lishi mumkin — 1 s zaxira bilan
    if (after.getTimestamp().getTime() >= new Date(r.lastMessageAt).getTime() + 1000) continue;
    ask.push({ roomId: r._id as mongoose.Types.ObjectId, after: new mongoose.Types.ObjectId(String(after)) });
  }
  if (ask.length === 0) return out;
  const counts = await ChatMessage.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
    { $match: { $or: ask.map((a) => ({ roomId: a.roomId, _id: { $gt: a.after } })), senderId: { $ne: oid(userId) }, deletedAt: null } },
    { $group: { _id: "$roomId", n: { $sum: 1 } } },
  ]);
  for (const c of counts) out.set(String(c._id), Math.min(UNREAD_CAP, c.n));
  return out;
}

/** Foydalanuvchining xonalari (mentor uchun `watch` — a'zo bo'lmagan o'quvchilar guruhlari va shaxsiy xabarlar) */
export async function listRooms(v: ChatViewer, opts: { watch?: boolean; typing?: boolean } = {}): Promise<ChatRoomItem[]> {
  await connectToDatabase();
  // Yangi deploydan keyin birinchi so'rovda: chiqmagan yangiliklar umumiy chatga post qilinadi (jarayonda bir marta)
  await syncNewsToChat().catch(() => {});
  let rooms: IChatRoom[];
  if (opts.watch && v.role === "mentor") {
    // A'zo bo'lmagan suhbatlar + ustoz a'zo bo'lsa ham, boshqa a'zo o'chirib yuborgan suhbatlar
    rooms = await ChatRoom.find({
      kind: { $in: ["custom", "dm"] },
      lastMessageAt: { $ne: null },
      $or: [{ members: { $ne: oid(v.userId) } }, { hiddenAt: { $ne: null }, hiddenBy: { $ne: oid(v.userId) } }],
    })
      .sort({ lastMessageAt: -1 })
      .limit(200)
      .lean();
  } else {
    const general = await ensureGeneralRoom();
    const groupRooms: IChatRoom[] = [];
    if (v.role === "mentor") {
      // Bitta so'rov bilan; faqat hali chati yo'q guruhlar uchun yaratiladi (har 10–20 s da so'raladi)
      const groups = await Group.find({ isActive: { $ne: false } }).select("_id").lean();
      const existing = await ChatRoom.find({ kind: "group", groupId: { $in: groups.map((g) => g._id) } }).lean();
      const have = new Map(existing.map((r) => [String(r.groupId), r]));
      for (const g of groups) groupRooms.push(have.get(String(g._id)) ?? (await ensureGroupRoom(g._id)));
    } else if (v.groupId) {
      groupRooms.push(await ensureGroupRoom(v.groupId));
    }
    const own = await ChatRoom.find({ kind: { $in: ["custom", "dm"] }, members: oid(v.userId), hiddenAt: null }).sort({ lastMessageAt: -1 }).limit(200).lean();
    rooms = [general, ...groupRooms, ...own];
  }

  // Nomlar: guruh nomi, shaxsiy xabarda — suhbatdosh ismi
  const groupIds = rooms.filter((r) => r.kind === "group").map((r) => r.groupId!);
  const groups = await Group.find({ _id: { $in: groupIds } }).select("name shortName grade").lean();
  const groupName = new Map(groups.map((g) => [String(g._id), groupShortName(g)]));
  const peopleIds = [...new Set(rooms.filter((r) => r.kind === "dm").flatMap((r) => r.members.map(String)))];
  const people = await User.find({ _id: { $in: peopleIds } }).select("fullName role groupId premiumUntil premiumStyle character level lastActiveAt chatHideOnline").lean();
  const personName = new Map(people.map((p) => [String(p._id), p.fullName]));
  personName.set(SYSTEM_SENDER_ID, SYSTEM_SENDER_NAME);
  const personOf = new Map(people.map((p) => [String(p._id), p]));
  const nowMs = Date.now();
  const titles = await topTitles();
  const peerOf = (id: string | undefined): ChatRoomItem["peer"] => {
    if (isSystemId(id)) return { id: SYSTEM_SENDER_ID, role: "mentor", style: SYSTEM_STYLE, look: null, lastActiveAt: null, title: null, system: true };
    const p = id ? personOf.get(id) : undefined;
    if (!p) return null;
    const lvl = Math.max(1, p.level ?? 1);
    const raw = (p.character?.look ?? null) as Record<string, unknown> | null;
    return {
      id: String(p._id),
      role: p.role === "mentor" ? "mentor" : "student",
      style: isPremium(p.premiumUntil, nowMs) ? nameStyleOf(cleanStyle(p.premiumStyle)) : null,
      look: p.role === "student" ? gameLook(cleanLook(raw, p.character?.owned ?? [], lvl, p.character?.power ?? 0, raw?.color), lvl) : null,
      // Onlaynligini yashirgan Premium egasi — o'quvchilarga ko'rinmaydi (ustozga ko'rinadi)
      lastActiveAt: p.lastActiveAt && (v.role === "mentor" || !hidesOnline(p, nowMs)) ? new Date(p.lastActiveAt).toISOString() : null,
      title: titles.get(String(p._id)) ?? null,
    };
  };
  const muted = new Set<string>();
  const cleared = new Map<string, Date>();
  const pinned = new Map<string, Date>();
  const unread = opts.watch ? new Map<string, number>() : await unreadCounts(rooms, v.userId, muted, cleared, pinned);
  // «O'zimdan o'chirilgan» shaxsiy suhbat yangi xabar kelguncha ro'yxatda ko'rinmaydi
  const clearedBefore = (r: IChatRoom) => {
    const c = cleared.get(String(r._id));
    return Boolean(c) && (!r.lastMessageAt || new Date(r.lastMessageAt).getTime() <= c!.getTime());
  };
  rooms = rooms.filter((r) => !(r.kind === "dm" && clearedBefore(r)));
  // "yozmoqda…" — bitta so'rov bilan hamma xonalar uchun
  const typers = opts.watch || !opts.typing
    ? []
    : await ChatTyping.find({ roomId: { $in: rooms.map((r) => r._id) }, userId: { $ne: oid(v.userId) }, at: { $gt: new Date(Date.now() - TYPING_FRESH_MS) } })
        .select("roomId name")
        .limit(50)
        .lean();
  const typingOf = new Map<string, string[]>();
  for (const t of typers) typingOf.set(String(t.roomId), [...(typingOf.get(String(t.roomId)) ?? []), t.name]);

  // Saqlash muddatidan (CHAT_MESSAGE_TTL_DAYS) eski oxirgi xabar allaqachon o'chgan — ro'yxatda ko'rsatilmaydi
  const alive = (at?: Date | null) => Boolean(at) && Date.now() - new Date(at!).getTime() < CHAT_MESSAGE_TTL_DAYS * 86_400_000;
  return rooms.map((r) => {
    let title = "";
    let subtitle = "";
    if (r.kind === "general") {
      title = "Umumiy chat";
      subtitle = "Hamma o'quvchilar va ustozlar";
    } else if (r.kind === "group") {
      title = `${groupName.get(String(r.groupId)) ?? "Guruh"} guruhi`;
      subtitle = "O'quv guruhi chati";
    } else if (r.kind === "custom") {
      title = r.name || "Guruh";
      subtitle = `${r.members.length} a'zo`;
    } else {
      const others = r.members.map(String).filter((m) => m !== v.userId);
      title = opts.watch ? r.members.map((m) => personName.get(String(m)) ?? "?").join(" ↔ ") : personName.get(others[0] ?? "") ?? "Suhbat";
      subtitle = isSystemId(others[0]) ? "Tizim xabarlari" : "Shaxsiy xabar";
    }
    // Kuzatuv: a'zolar o'chirgan suhbat (ularga ko'rinmaydi, 30 kundan keyin tozalanadi)
    if (opts.watch && r.hiddenAt) subtitle = "🗑 A'zolar o'chirgan — faqat sizga ko'rinadi";
    return {
      id: String(r._id),
      kind: r.kind,
      title,
      subtitle,
      lastText: r.lastMessage && alive(r.lastMessageAt) && !clearedBefore(r) ? `${r.lastMessage.senderName}: ${r.lastMessage.text}`.slice(0, 120) : null,
      lastAt: r.lastMessageAt ? new Date(r.lastMessageAt).toISOString() : null,
      unread: unread.get(String(r._id)) ?? 0,
      watching: Boolean(opts.watch),
      hiddenByMembers: Boolean(opts.watch && r.hiddenAt),
      watchPair: opts.watch && r.kind === "dm" && r.members.length === 2 ? [String(r.members[0]), String(r.members[1])] : null,
      ownerId: r.ownerId ? String(r.ownerId) : null,
      memberCount: r.members.length,
      muted: muted.has(String(r._id)),
      pinnedAt: pinned.get(String(r._id))?.toISOString() ?? null,
      typing: typingOf.get(String(r._id)) ?? [],
      avatar: r.avatar?.key ? `/api/chat/media?room=${r._id}&v=${r.avatar.v}` : r.kind === "dm" && !opts.watch && r.members.some(isSystemId) ? SYSTEM_AVATAR : null,
      canEditAvatar: !opts.watch && canEditRoomAvatar(r, v),
      peer: r.kind === "dm" && !opts.watch ? peerOf(r.members.map(String).find((m) => m !== v.userId)) : null,
      empty: r.kind === "dm" && (!r.lastMessage || !alive(r.lastMessageAt)),
    };
  });
}

/** Menyu nishoni uchun: barcha xonalardagi o'qilmaganlar */
export async function unreadTotal(v: ChatViewer): Promise<number> {
  const rooms = await listRooms(v);
  return rooms.reduce((n, r) => n + (r.muted ? 0 : r.unread), 0);
}

export interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: "mentor" | "student";
  text: string;
  /** Ovozli xabar: eshitish manzili /api/chat/media?m=<id> */
  voice: { duration: number } | null;
  /** Dumaloq video xabar: manzil /api/chat/media?m=<id> */
  videoNote: { duration: number } | null;
  /** Rasm: ko'rish manzili /api/chat/media?m=<id> */
  image: { width: number; height: number } | null;
  /** Fayl: yuklab olish manzili /api/chat/media?m=<id> */
  file: { name: string; size: number } | null;
  /** Stiker (emoji yoki animatsiyali premium "a:…") */
  sticker: string | null;
  /** GIF (o'z to'plamimiz, "g:…") */
  gif: string | null;
  /** Yuboruvchi Premium bo'lsa — ism shrifti, belgi, xabar rangi */
  senderStyle: PremiumStyle | null;
  /** Faxriy unvon (Millioner, Boy, XP lideri) */
  senderTitle?: UserTitle | null;
  /** Yuboruvchi skrinshotdan himoyani yoqqan: rasm/video himoyalangan ko'rsatiladi */
  senderGuard?: boolean;
  /** Personajli GIF uchun yuboruvchining personaji */
  senderLook: GameLook | null;
  /** Platforma yangiligi posti (rasm + matn karta) */
  news: NewsCard | null;
  /** Xizmat yozuvi (guruhdan chiqdi, qo'shildi…) — markazda kichik yozuv bo'lib chiziladi */
  system: boolean;
  /** Uzatilgan xabar: asl muallif ismi */
  forwardedFrom: string | null;
  /** Javob berilgan xabar (o'chirilgan bo'lsa — deleted, matn bo'sh) */
  replyTo: { id: string; senderName: string; text: string; deleted?: boolean } | null;
  /** @belgilanganlar */
  mentions: { id: string; name: string }[];
  /** Reaksiyalar: emoji va qo'yganlar id'si */
  reactions: { emoji: string; users: string[] }[];
  deleted: boolean;
  /** Matni tahrirlangan */
  edited: boolean;
  /** Faqat ustoz kuzatuvida: a'zo o'chirgan xabar (matni ko'rinadi, a'zolarga — yo'q) */
  removed?: boolean;
  at: string;
}

/** Belgi qo'shilishidan oldin yozilgan xizmat yozuvlari: faqat o'sha sanagacha va aniq matnlar bo'yicha */
const SYSTEM_FLAG_SINCE = Date.UTC(2026, 10, 28, 17, 32);
const LEGACY_SYSTEM = [/^guruhdan chiqdi$/, / guruhga qo'shildi$/, / guruhdan chiqarildi$/, /^guruh nomini ".*" ga o'zgartirdi$/, / admin qilindi$/, / adminlikdan olindi$/, /^endi (faqat adminlar|hamma a'zolar) yoza oladi$/];
export function isLegacySystemNote(text: string, createdAt?: Date): boolean {
  if (!createdAt || new Date(createdAt).getTime() >= SYSTEM_FLAG_SINCE) return false;
  return LEGACY_SYSTEM.some((r) => r.test(text));
}

/** Kuzatuv (ustoz a'zo bo'lmagan shaxsiy suhbat/guruh): o'chirilgan xabarlar ham matni bilan, «o'chirilgan» belgisi bilan */
export function revealsDeleted(room: Pick<IChatRoom, "kind" | "members"> & { hiddenAt?: Date | null; hiddenBy?: unknown }, v: ChatViewer): boolean {
  if (v.role !== "mentor" || (room.kind !== "dm" && room.kind !== "custom")) return false;
  return !isMember(room, v.userId) || (Boolean(room.hiddenAt) && String(room.hiddenBy ?? "") !== v.userId);
}

export function toItem(m: {
  _id: unknown;
  senderId: unknown;
  senderName: string;
  senderRole: "mentor" | "student";
  text?: string;
  voice?: { duration: number } | null;
  videoNote?: { duration: number } | null;
  image?: { width: number; height: number } | null;
  file?: { name: string; size: number } | null;
  sticker?: string | null;
  gif?: string | null;
  news?: string | null;
  system?: boolean;
  forwardedFrom?: string | null;
  replyTo?: { id: unknown; senderName: string; text: string; deleted?: boolean } | null;
  reactions?: { emoji: string; userId: unknown }[];
  mentions?: { id: unknown; name: string }[];
  deletedAt?: Date | null;
  editedAt?: Date | null;
  createdAt?: Date;
}, opts: { reveal?: boolean } = {}): ChatMessageItem {
  const gone = Boolean(m.deletedAt) && !opts.reveal;
  const reactions = new Map<string, string[]>();
  if (!gone) for (const r of m.reactions ?? []) reactions.set(r.emoji, [...(reactions.get(r.emoji) ?? []), String(r.userId)]);
  return {
    id: String(m._id),
    senderId: String(m.senderId),
    senderName: m.senderName,
    senderRole: m.senderRole,
    text: gone ? "" : m.text ?? "",
    voice: m.voice && !gone ? { duration: m.voice.duration } : null,
    videoNote: m.videoNote && !gone ? { duration: m.videoNote.duration } : null,
    image: m.image && !gone ? { width: m.image.width, height: m.image.height } : null,
    file: m.file && !gone ? { name: m.file.name, size: m.file.size } : null,
    sticker: m.sticker && !gone ? m.sticker : null,
    gif: m.gif && !gone ? m.gif : null,
    senderStyle: null,
    senderLook: null,
    news: m.news && !gone ? newsCard(m.news) : null,
    system: Boolean(m.system) || isLegacySystemNote(m.text ?? "", m.createdAt),
    forwardedFrom: m.forwardedFrom && !gone ? m.forwardedFrom : null,
    // Iqtibos qilingan xabar o'chirilgan bo'lsa — uning matni ko'rsatilmaydi
    replyTo: m.replyTo && !gone ? { id: String(m.replyTo.id), senderName: m.replyTo.senderName, text: m.replyTo.deleted ? "" : m.replyTo.text, deleted: Boolean(m.replyTo.deleted) } : null,
    reactions: [...reactions].map(([emoji, users]) => ({ emoji, users })),
    mentions: gone ? [] : (m.mentions ?? []).map((x) => ({ id: String(x.id), name: x.name })),
    deleted: gone,
    ...(opts.reveal && m.deletedAt ? { removed: true } : {}),
    edited: Boolean(m.editedAt) && !gone,
    at: new Date(m.createdAt ?? Date.now()).toISOString(),
  };
}

// ---- Bildirishnomalar ----

/** Suhbat ochiq turibdi deb hisoblanadigan vaqt (shu orada Telegram xabari yuborilmaydi) */
const SEEN_FRESH_MS = 60_000;
/** Bitta suhbatdan bitta odamga Telegram xabari — ko'pi bilan shuncha vaqtda bir marta */
const seenWrites = new Map<string, number>();

/** Foydalanuvchi suhbatni ochib turibdi (har so'rovda emas — 20 soniyada bir marta yoziladi) */
export async function markSeen(roomId: Id, userId: string) {
  const key = `${roomId}:${userId}`;
  const now = Date.now();
  if (now - (seenWrites.get(key) ?? 0) < 20_000) return;
  seenWrites.set(key, now);
  if (seenWrites.size > 20_000) seenWrites.clear();
  await ChatRead.updateOne(
    { userId: oid(userId), roomId: oid(roomId) },
    { $set: { seenAt: new Date(now) }, $setOnInsert: { lastReadId: objectIdAt(new Date(now)) } },
    { upsert: true }
  );
}

/**
 * Kimlarga Telegram xabari yuboriladi: shaxsiy xabar va o'quvchilar guruhlarida — yozgandan boshqa a'zolar,
 * agar suhbat hozir ochiq bo'lmasa va oxirgi xabardan 10 daqiqa o'tgan bo'lsa. Ular `notifiedAt` bilan belgilanadi.
 * Umumiy va o'quv guruhi chatlari uchun yuborilmaydi (juda ko'p bo'lib ketadi).
 */
/** Push uchun: suhbat shu vaqt ichida ochiq turgan bo'lsa — yuborilmaydi */
const PUSH_SEEN_MS = 20_000;

/** Telegram oralig'i: shaxsiy xabarda suhbat bo'yicha, belgilash/javobda — tezroq */
const TG_DM_GAP_MS = 2 * 60_000;
const TG_DIRECT_GAP_MS = 30_000;

export type ChatNotifyReason = "dm" | "mention" | "reply";

/**
 * Kimga xabar beriladi:
 * - push — shaxsiy xabar va guruhlarda hamma a'zolarga (har xabar; brauzer bir suhbatni bitta bildirishnomaga yig'adi),
 *   istalgan suhbatda esa belgilangan (@) va xabariga javob berilgan odamga;
 * - Telegram — faqat shaxsiy xabar, belgilash va javobda (guruhdagi oddiy xabarlar Telegramga bormaydi).
 * Suhbatni ovozsiz qilganlar va hozir ochib turganlar chiqarib tashlanadi.
 */
export async function chatNotifyTargets(
  room: Pick<IChatRoom, "_id" | "kind" | "members">,
  senderId: string,
  opts: { now?: Date; replyToUserId?: string | null; mentionIds?: string[] } = {}
): Promise<{ telegram: { id: string; reason: ChatNotifyReason }[]; push: string[] }> {
  const now = opts.now ?? new Date();
  const members = room.kind === "dm" || room.kind === "custom" ? room.members.map(String) : [];
  const reason = new Map<string, ChatNotifyReason>();
  if (room.kind === "dm") for (const m of members) reason.set(m, "dm");
  if (opts.replyToUserId) reason.set(opts.replyToUserId, "reply");
  for (const m of opts.mentionIds ?? []) reason.set(m, "mention");
  reason.delete(senderId);
  const others = [...new Set([...members, ...reason.keys()])].filter((m) => m !== senderId);
  if (others.length === 0) return { telegram: [], push: [] };
  const reads = await ChatRead.find({ roomId: room._id, userId: { $in: others.map(oid) } }).select("userId seenAt notifiedAt muted").lean();
  const byUser = new Map(reads.map((r) => [String(r.userId), r]));
  const ago = (d?: Date | null) => (d ? now.getTime() - new Date(d).getTime() : Infinity);
  const push = others.filter((u) => {
    const r = byUser.get(u);
    return !r?.muted && ago(r?.seenAt) >= PUSH_SEEN_MS;
  });
  const telegram = [...reason]
    .filter(([u, why]) => {
      const r = byUser.get(u);
      return !r?.muted && ago(r?.seenAt) >= SEEN_FRESH_MS && ago(r?.notifiedAt) >= (why === "dm" ? TG_DM_GAP_MS : TG_DIRECT_GAP_MS);
    })
    .map(([id, why]) => ({ id, reason: why }));
  if (telegram.length > 0) {
    // ChatRead yo'q bo'lsa — o'qilgan joy "yangi" chegarada (oxirgi 3 kun o'qilmagan bo'lib ko'rinadi)
    await ChatRead.bulkWrite(
      telegram.map((t) => ({
        updateOne: {
          filter: { userId: oid(t.id), roomId: room._id },
          update: { $set: { notifiedAt: now }, $setOnInsert: { lastReadId: objectIdAt(new Date(now.getTime() - FRESH_DAYS * 86_400_000)) } },
          upsert: true,
        },
      }))
    );
  }
  return { telegram, push };
}

/** Bildirishnomadagi suhbat nomi */
async function roomTitleOf(room: Pick<IChatRoom, "kind" | "name" | "groupId">): Promise<string> {
  if (room.kind === "custom") return room.name ?? "Guruh";
  if (room.kind === "general") return "Umumiy chat";
  if (room.kind === "group") {
    const g = room.groupId ? await Group.findById(room.groupId).select("name shortName grade").lean() : null;
    return g ? `${groupShortName(g)} guruhi` : "Guruh chati";
  }
  return "";
}

/** @belgilanganlar: bor foydalanuvchi, suhbatni ko'ra oladi, matnda "@Ism Familiya" bor; ko'pi bilan 10 ta */
async function resolveMentions(room: Pick<IChatRoom, "kind" | "groupId" | "members">, senderId: string, text: string, ids: string[]) {
  const want = [...new Set(ids.filter((i) => mongoose.isValidObjectId(i) && i !== senderId))].slice(0, 10);
  if (want.length === 0 || !text.includes("@")) return [];
  const users = await User.find({ _id: { $in: want.map(oid) } }).select("fullName role groupId").lean();
  return users
    .filter((u) => text.includes(`@${u.fullName}`))
    .filter((u) => canRead(room, { userId: String(u._id), role: u.role, groupId: u.groupId ? String(u.groupId) : null, fullName: u.fullName }))
    .map((u) => ({ id: u._id, name: u.fullName }));
}

/** Suhbatni ovozsiz qilish / qaytarish */
export async function setRoomMuted(roomId: Id, userId: string, muted: boolean) {
  await ChatRead.updateOne(
    { userId: oid(userId), roomId: oid(roomId) },
    { $set: { muted }, $setOnInsert: { lastReadId: objectIdAt(new Date(Date.now() - FRESH_DAYS * 86_400_000)) } },
    { upsert: true }
  );
}

/** Suhbatni ro'yxat tepasiga mahkamlash / olib tashlash. Chegara: CHAT_PIN_LIMIT ta */
export async function setRoomPinned(roomId: Id, userId: string, pin: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  if (pin) {
    const already = await ChatRead.findOne({ userId: oid(userId), roomId: oid(roomId), pinnedAt: { $ne: null } }).select("_id").lean();
    if (already) return { ok: true };
    const count = await ChatRead.countDocuments({ userId: oid(userId), pinnedAt: { $ne: null } });
    if (count >= CHAT_PIN_LIMIT) return { ok: false, error: `Ko'pi bilan ${CHAT_PIN_LIMIT} ta suhbatni mahkamlash mumkin` };
  }
  await ChatRead.updateOne(
    { userId: oid(userId), roomId: oid(roomId) },
    { $set: { pinnedAt: pin ? new Date() : null }, $setOnInsert: { lastReadId: objectIdAt(new Date(Date.now() - FRESH_DAYS * 86_400_000)) } },
    { upsert: true }
  );
  return { ok: true };
}

/** Suhbatdagi hamma xabarni o'qilgan deb belgilash (ro'yxatdagi menyudan) */
export async function markRoomRead(roomId: Id, userId: string) {
  const last = await ChatMessage.findOne({ roomId: oid(roomId) }).sort({ _id: -1 }).select("_id").lean();
  if (last) await markRead(roomId, userId, String(last._id));
}

/** Xabarlar: `after` dan keyingilar (yangilari) yoki `before` dan oldingi 50 tasi (tarix) */
/** Iqtibos qilingan xabarlardan o'chirilganlarini belgilaydi (eski yozuvlar uchun ham — o'qishda tekshiriladi) */
async function hideDeletedQuotes(items: ChatMessageItem[], reveal = false): Promise<ChatMessageItem[]> {
  if (reveal) return items;
  const ids = [...new Set(items.filter((m) => m.replyTo && !m.replyTo.deleted).map((m) => m.replyTo!.id))].filter((id) => mongoose.isValidObjectId(id));
  if (ids.length === 0) return items;
  const gone = new Set((await ChatMessage.find({ _id: { $in: ids.map(oid) }, deletedAt: { $ne: null } }).select("_id").lean()).map((d) => String(d._id)));
  if (gone.size === 0) return items;
  return items.map((m) => (m.replyTo && gone.has(m.replyTo.id) ? { ...m, replyTo: { ...m.replyTo, text: "", deleted: true } } : m));
}

export async function loadMessages(roomId: Id, opts: { after?: string | null; before?: string | null; limit?: number; minId?: mongoose.Types.ObjectId | null; reveal?: boolean }): Promise<ChatMessageItem[]> {
  void ensureChatTtl();
  return withSenders(await hideDeletedQuotes(await loadMessagesRaw(roomId, opts), opts.reveal));
}

/** Senders' Premium style (name font, badge, bubble) and — for character GIFs — their character */
export async function withSenders(items: ChatMessageItem[]): Promise<ChatMessageItem[]> {
  const ids = [...new Set(items.map((m) => m.senderId))].filter((id) => mongoose.isValidObjectId(id));
  if (ids.length === 0) return items;
  const users = await User.find({ _id: { $in: ids.map(oid) } }).select("premiumUntil premiumStyle character level chatNoScreenshot").lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const titles = await topTitles();
  const now = Date.now();
  return items.map((m) => {
    if (isSystemId(m.senderId)) return { ...m, senderStyle: SYSTEM_FULL_STYLE };
    const u = byId.get(m.senderId);
    if (!u) return m;
    const style = isPremium(u.premiumUntil, now) ? cleanStyle(u.premiumStyle) : null;
    const wantsLook = m.gif ? gifOf(m.gif)?.kind === "char" : false;
    const look = wantsLook ? gameLook((u.character?.look ?? null) as Partial<GameLook> | null, u.level ?? 1) : null;
    const title = titles.get(m.senderId) ?? null;
    const guard = Boolean(u.chatNoScreenshot) && Boolean(m.image || m.videoNote);
    return style || look || title || guard ? { ...m, senderStyle: style, senderLook: look, senderTitle: title, senderGuard: guard || undefined } : m;
  });
}

/** A sticker or GIF was sent: count it for the "Mashhur" list */
export async function countMedia(key: string) {
  await ChatMediaStat.updateOne({ key }, { $inc: { count: 1 }, $set: { lastAt: new Date() } }, { upsert: true });
}

/** Most sent stickers and GIFs in the last 60 days */
export async function popularMedia(limit = 24): Promise<{ key: string; count: number }[]> {
  const since = new Date(Date.now() - 60 * 86_400_000);
  const rows = await ChatMediaStat.find({ lastAt: { $gte: since } }).sort({ count: -1 }).limit(limit).lean();
  return rows.filter((r) => isSticker(r.key) || isPremiumSticker(r.key) || isGif(r.key)).map((r) => ({ key: r.key, count: r.count }));
}

async function loadMessagesRaw(roomId: Id, opts: { after?: string | null; before?: string | null; limit?: number; minId?: mongoose.Types.ObjectId | null; reveal?: boolean }): Promise<ChatMessageItem[]> {
  const item = (m: Parameters<typeof toItem>[0]) => toItem(m, { reveal: opts.reveal });
  const limit = Math.min(100, Math.max(1, opts.limit ?? 50));
  // minId — «o'zimdan o'chirilgan» joy: undan oldingi xabarlar bu foydalanuvchiga ko'rinmaydi
  const floor = (id?: mongoose.Types.ObjectId | null) => (opts.minId && (!id || String(opts.minId) > String(id)) ? opts.minId : id ?? null);
  if (opts.after && mongoose.isValidObjectId(opts.after)) {
    // Ikki server bir soniyada yaratgan xabarlarning id tartibi vaqt tartibiga mos kelmasligi mumkin (id = soniya + jarayon
    // belgisi + hisoblagich): kechroq yozilgani kichikroq id olsa, `> after` uni o'tkazib yuborardi. Shuning uchun oxirgi xabar
    // yangi (5 s ichida) bo'lsa — o'sha soniyaning boshidan qayta olinadi (mijoz takrorlarni tashlaydi); eskisida — oddiy `> after`.
    const after = oid(opts.after);
    const sec = Math.floor(after.getTimestamp().getTime() / 1000);
    const recent = Date.now() - sec * 1000 < 5000;
    const range = recent ? { $gte: floor(mongoose.Types.ObjectId.createFromTime(sec)) } : { $gt: floor(after) };
    const list = await ChatMessage.find({ roomId: oid(roomId), _id: range }).sort({ _id: 1 }).limit(limit).lean();
    return list.map(item);
  }
  const filter: Record<string, unknown> = { roomId: oid(roomId) };
  const range: Record<string, unknown> = {};
  if (opts.before && mongoose.isValidObjectId(opts.before)) range.$lt = oid(opts.before);
  if (opts.minId) range.$gt = opts.minId;
  if (Object.keys(range).length) filter._id = range;
  const list = await ChatMessage.find(filter).sort({ _id: -1 }).limit(limit).lean();
  return list.reverse().map(item);
}

/** `since` dan keyin o'zgargan (reaksiya, o'chirish) xabarlar — ochiq suhbatni yangilash uchun */
export async function loadChanged(roomId: Id, since: Date, minId?: mongoose.Types.ObjectId | null, reveal = false): Promise<ChatMessageItem[]> {
  const list = await ChatMessage.find({ roomId: oid(roomId), changedAt: { $gt: since }, ...(minId ? { _id: { $gt: minId } } : {}) }).sort({ changedAt: 1 }).limit(100).lean();
  return withSenders(await hideDeletedQuotes(list.map((m) => toItem(m, { reveal })), reveal));
}

/** Xabar tavsifi: ro'yxatda, iqtibosda va bildirishnomada */
export function previewOf(m: { text?: string; voice?: unknown; videoNote?: unknown; image?: unknown; file?: { name: string } | null; sticker?: string | null; gif?: string | null; news?: string | null }): string {
  if (m.news) return `📢 ${newsCard(m.news)?.title ?? "Yangilik"}`;
  if (m.gif) return `🎞️ GIF${gifOf(m.gif) ? ` · ${gifOf(m.gif)!.caption}` : ""}`;
  if (m.sticker) return `${premiumSticker(m.sticker)?.emoji ?? m.sticker} Stiker`;
  if (m.voice) return "🎤 Ovozli xabar";
  if (m.videoNote) return "📹 Video xabar";
  if (m.image) return m.text ? `🖼 ${m.text}` : "🖼 Rasm";
  if (m.file) return m.text ? `📎 ${m.file.name} · ${m.text}` : `📎 ${m.file.name}`;
  return m.text ?? "";
}

export async function markRead(roomId: Id, userId: string, lastId: string) {
  if (!mongoose.isValidObjectId(lastId)) return;
  // Faqat oldinga suriladi (eski so'rov yangisini bosib ketmasin)
  await ChatRead.updateOne(
    { userId: oid(userId), roomId: oid(roomId), $or: [{ lastReadId: { $lt: oid(lastId) } }, { lastReadId: { $exists: false } }] },
    { $set: { lastReadId: oid(lastId) } },
    { upsert: false }
  );
  await ChatRead.updateOne(
    { userId: oid(userId), roomId: oid(roomId) },
    { $setOnInsert: { lastReadId: oid(lastId) } },
    { upsert: true }
  );
}

// ---- Xabar yuborish (matn va ovozli xabar uchun umumiy) ----

export type PostResult = { ok: true; item: ChatMessageItem } | { ok: false; error: string };

/** Xabarni yozadi: ruxsat va taqiq tekshiriladi, oxirgi xabar yangilanadi, kerak bo'lsa Telegram xabari ketadi */
export async function postChatMessage(
  roomId: Id,
  v: ChatViewer,
  body: {
    text?: string;
    voice?: { key: string; mime: string; duration: number; size: number };
    videoNote?: { key: string; mime: string; duration: number; size: number };
    image?: { key: string; mime: string; width: number; height: number; size: number };
    file?: { key: string; name: string; mime: string; size: number };
    sticker?: string;
    gif?: string;
    replyToId?: string | null;
    /** @belgilanganlar (matnda "@Ism" bo'lishi shart) */
    mentionIds?: string[];
    /** Uzatilgan xabar: asl muallif ismi */
    forwardedFrom?: string | null;
    /** Telegram'ga «yangi xabar» bildirishnomasi yuborilmasin (masalan, eslatma Telegram'ga o'z shablonida alohida boradi) */
    silentTelegram?: boolean;
  }
): Promise<PostResult> {
  await connectToDatabase();
  const room = await ChatRoom.findById(roomId).lean();
  if (!room || !canRead(room, v)) return { ok: false, error: "Suhbat topilmadi" };
  if (!canWrite(room, v)) return { ok: false, error: room.onlyAdmins ? "Bu guruhda faqat adminlar yozadi" : "Bu suhbatga yoza olmaysiz" };
  if (v.role === "student") {
    const me = await User.findById(v.userId).select("chatMutedUntil").lean();
    if (me?.chatMutedUntil && new Date(me.chatMutedUntil).getTime() > Date.now()) {
      return { ok: false, error: `Ustoz sizga ${new Date(me.chatMutedUntil).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" })} gacha yozishni taqiqlagan` };
    }
  }
  // Shaxsiy xabar: suhbatdosh bloklagan bo'lsa — yozib bo'lmaydi
  if (room.kind === "dm") {
    const other = room.members.map(String).find((m) => m !== v.userId);
    if (other && (await User.exists({ _id: oid(other), chatBlocked: oid(v.userId) }))) return { ok: false, error: "Bu foydalanuvchi sizdan xabar qabul qilmaydi" };
  }
  let replyTo: { id: mongoose.Types.ObjectId; senderName: string; text: string } | null = null;
  let replyToUserId: string | null = null;
  if (body.replyToId && mongoose.isValidObjectId(body.replyToId)) {
    const orig = await ChatMessage.findOne({ _id: oid(body.replyToId), roomId: room._id, deletedAt: null }).select("senderId senderName text voice videoNote image file sticker gif").lean();
    if (orig) {
      replyTo = { id: orig._id, senderName: orig.senderName, text: previewOf(orig).slice(0, 120) };
      replyToUserId = String(orig.senderId);
    }
  }
  const text = body.text ?? "";
  const mentions = await resolveMentions(room, v.userId, text, body.mentionIds ?? []);
  const msg = await ChatMessage.create({
    roomId: room._id,
    senderId: v.userId,
    senderName: v.fullName,
    senderRole: v.role,
    text,
    voice: body.voice ?? null,
    videoNote: body.videoNote ?? null,
    image: body.image ?? null,
    file: body.file ?? null,
    sticker: body.sticker && (isSticker(body.sticker) || isPremiumSticker(body.sticker)) ? body.sticker : null,
    gif: body.gif && isGif(body.gif) ? body.gif : null,
    replyTo,
    mentions,
    forwardedFrom: body.forwardedFrom ? body.forwardedFrom.slice(0, 120) : null,
  });
  const preview = `${body.forwardedFrom ? "↪ " : ""}${previewOf(body)}`.slice(0, 120);
  const first = v.fullName.split(" ")[0] || v.fullName;
  await ChatRoom.updateOne({ _id: room._id }, { $set: { lastMessageAt: msg.createdAt, lastMessage: { text: preview, senderName: first } } });
  // Yozgan odam suhbatni ko'rib turibdi; "yozmoqda" belgisi o'chadi
  await markRead(room._id, v.userId, String(msg._id));
  await ChatTyping.deleteOne({ roomId: room._id, userId: oid(v.userId) });

  const targets = await chatNotifyTargets(room, v.userId, { replyToUserId, mentionIds: mentions.map((m) => String(m.id)) }).catch(() => ({
    telegram: [] as { id: string; reason: ChatNotifyReason }[],
    push: [] as string[],
  }));
  const roomTitle = await roomTitleOf(room);
  if (targets.telegram.length > 0 && !body.silentTelegram) {
    const { notifyMany } = await import("@/lib/notifications/notify");
    for (const why of ["dm", "mention", "reply"] as const) {
      const ids = targets.telegram.filter((t) => t.reason === why).map((t) => t.id);
      if (ids.length) notifyMany(ids, "chat_message", { roomId: String(room._id), roomTitle: why === "dm" ? "" : roomTitle, senderName: v.fullName, text: preview, voice: Boolean(body.voice), reason: why });
    }
  }
  if (targets.push.length > 0) {
    const { sendPush } = await import("@/lib/push");
    const mentioned = new Set(mentions.map((m) => String(m.id)));
    const head = (u: string) =>
      mentioned.has(u) ? `📣 ${v.fullName} sizni belgiladi` : u === replyToUserId ? `↩️ ${v.fullName} javob berdi` : v.fullName;
    // Sarlavhasi har xil bo'lganlar alohida yuboriladi
    const groups = new Map<string, string[]>();
    for (const u of targets.push) {
      const t = `${head(u)}${roomTitle && room.kind !== "dm" ? ` · ${roomTitle}` : ""}`;
      groups.set(t, [...(groups.get(t) ?? []), u]);
    }
    for (const [title, ids] of groups) void sendPush(ids, { title, body: preview || "Yangi xabar", url: `/chat?room=${room._id}`, tag: `chat-${room._id}` });
  }
  if (msg.sticker || msg.gif) void countMedia((msg.gif ?? msg.sticker)!).catch(() => {});
  const [item] = await withSenders([toItem(msg.toObject())]);
  return { ok: true, item };
}

// ---- Uzatish (forward) ----

/** Bir uzatishda ko'pi bilan nechta suhbatga */
export const FORWARD_MAX_ROOMS = 5;
/** O'quvchi uzun matnni uzata olmaydi — nusxalash qoidasi bilan bir xil (anti-cheat PASTE_MAX) */
export const FORWARD_STUDENT_TEXT_MAX = 100;

export type ForwardResult = { ok: true; sent: { roomId: string; item: ChatMessageItem }[]; failed: { roomId: string; error: string }[] } | { ok: false; error: string };

/** Xabarni boshqa suhbat(lar)ga nusxa qilib yuboradi: matn, ovoz, rasm (fayli qayta yuklanmaydi), stiker, GIF */
export async function forwardChatMessage(messageId: string, roomIds: string[], v: ChatViewer): Promise<ForwardResult> {
  await connectToDatabase();
  if (!mongoose.isValidObjectId(messageId)) return { ok: false, error: "Xabar topilmadi" };
  const targets = [...new Set(roomIds.filter((id) => mongoose.isValidObjectId(id)))];
  if (targets.length === 0) return { ok: false, error: "Suhbatni tanlang" };
  if (targets.length > FORWARD_MAX_ROOMS) return { ok: false, error: `Ko'pi bilan ${FORWARD_MAX_ROOMS} ta suhbatga uzatish mumkin` };
  const orig = await ChatMessage.findById(messageId).lean();
  if (!orig || orig.deletedAt || orig.system || orig.news) return { ok: false, error: "Bu xabarni uzatib bo'lmaydi" };
  const source = await ChatRoom.findById(orig.roomId).lean();
  if (!source || !canRead(source, v)) return { ok: false, error: "Xabar topilmadi" };
  // «O'zimdan tozalangan» qismidagi xabar ham uzatilmaydi (u foydalanuvchiga ko'rinmaydi)
  const cleared = await ChatRead.findOne({ userId: oid(v.userId), roomId: source._id }).select("clearedAt").lean();
  if (cleared?.clearedAt && orig._id.getTimestamp().getTime() <= new Date(cleared.clearedAt).getTime()) return { ok: false, error: "Xabar topilmadi" };
  if (v.role === "student" && (orig.text ?? "").length > FORWARD_STUDENT_TEXT_MAX) return { ok: false, error: `${FORWARD_STUDENT_TEXT_MAX} belgidan uzun matnni uzatib bo'lmaydi` };
  const body = {
    text: orig.text ?? "",
    voice: orig.voice ?? undefined,
    videoNote: orig.videoNote ?? undefined,
    image: orig.image ?? undefined,
    file: orig.file ?? undefined,
    sticker: orig.sticker ?? undefined,
    gif: orig.gif ?? undefined,
    forwardedFrom: orig.forwardedFrom || orig.senderName,
  };
  const sent: { roomId: string; item: ChatMessageItem }[] = [];
  const failed: { roomId: string; error: string }[] = [];
  for (const roomId of targets) {
    const r = await postChatMessage(roomId, v, body);
    if (r.ok) sent.push({ roomId, item: r.item });
    else failed.push({ roomId, error: r.error });
  }
  return { ok: true, sent, failed };
}

export interface ChatReader {
  userId: string;
  name: string;
  /** Shu xabargacha o'qigan */
  lastReadId: string;
}

/** Guruhlarda o'qiganini yashirgan odam: sozlama yoqilgan va Premium (mentor — har doim) faol */
export const hidesReads = (u: { role?: string; chatHideReads?: boolean; premiumUntil?: Date | string | null }, now = Date.now()) =>
  Boolean(u.chatHideReads) && (u.role === "mentor" || isPremium(u.premiumUntil, now));

/**
 * Suhbatdagi o'qilgan joylar (✓✓ va "kim o'qidi" uchun). Guruhlarda o'qiganini yashirgan Premium egalari chiqmaydi
 * (shaxsiy suhbatda — chiqadi; ustoz esa hammasini ko'radi)
 */
export async function roomReaders(roomId: Id, exceptUserId: string, kind?: IChatRoom["kind"], viewerRole?: string): Promise<ChatReader[]> {
  const reads = await ChatRead.find({ roomId: oid(roomId), userId: { $ne: oid(exceptUserId) } })
    .select("userId lastReadId")
    .sort({ lastReadId: -1 })
    .limit(300)
    .lean();
  const users = await User.find({ _id: { $in: reads.map((r) => r.userId) } }).select("fullName role chatHideReads premiumUntil").lean();
  const now = Date.now();
  const name = new Map(users.filter((u) => kind === "dm" || viewerRole === "mentor" || !hidesReads(u, now)).map((u) => [String(u._id), u.fullName]));
  return reads.filter((r) => name.has(String(r.userId))).map((r) => ({ userId: String(r.userId), name: name.get(String(r.userId))!, lastReadId: String(r.lastReadId) }));
}

// ---- "... yozmoqda" ----

/** Shu vaqt ichida belgi qo'yganlar "yozmoqda" hisoblanadi (brauzer yozayotganda ~3 s da bir belgi yuboradi) */
const TYPING_FRESH_MS = 6000;

export async function setTyping(roomId: Id, v: ChatViewer, on: boolean) {
  if (!on) {
    await ChatTyping.deleteOne({ roomId: oid(roomId), userId: oid(v.userId) });
    return;
  }
  await ChatTyping.updateOne(
    { roomId: oid(roomId), userId: oid(v.userId) },
    { $set: { at: new Date(), name: v.fullName.split(" ")[0] || v.fullName, hidden: await hidesTyping(v.userId) } },
    { upsert: true }
  );
}

/** Hozir yozayotganlar (o'zidan tashqari). «Yozmoqda»ni yashirgan Premium egalari faqat ustozga ko'rinadi */
export async function typingIn(roomId: Id, exceptUserId: string, viewerRole?: string): Promise<string[]> {
  const filter: Record<string, unknown> = { roomId: oid(roomId), userId: { $ne: oid(exceptUserId) }, at: { $gt: new Date(Date.now() - TYPING_FRESH_MS) } };
  if (viewerRole !== "mentor") filter.hidden = { $ne: true };
  const list = await ChatTyping.find(filter)
    .select("name")
    .limit(5)
    .lean();
  return list.map((t) => t.name);
}
