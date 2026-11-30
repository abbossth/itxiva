import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { StudentProfile } from "@/lib/db/models/student-profile.model";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { ChatMessage, ChatRoom } from "@/lib/db/models/chat.model";
import { ensureGroupRoom } from "@/lib/chat/core";
import { awardCoins } from "@/lib/gamification/award";
import { dateFromKey, isLessonDay, isValidSchedule, toDateKey, type GroupSchedule } from "@/lib/schedule";

// Tug'ilgan kun: o'quvchi profilidagi sana (StudentProfile.birthDate) bo'yicha. Guruhda dars bo'lsa — tabrik dars
// boshlanganda, dars bo'lmasa — kun boshidanoq chiqadi. Tug'ilgan kun egasiga +10 coin (yiliga bir marta) va guruh
// chatiga e'lon. Bu fayl "use server" emas.

export const BIRTHDAY_COINS = 10;
/** Tabriklashda sovg'a qilsa bo'ladigan coin (o'quvchi o'z balansidan) */
export const BIRTHDAY_GIFTS = [5, 10, 15, 20, 25, 30];

export interface BirthdayPerson {
  id: string;
  name: string;
  groupId: string | null;
  groupName: string;
  /** Tabrik hozir ko'rsatiladimi (dars bo'lsa — dars boshlangach) */
  open: boolean;
}

/** "MM-DD" (Toshkent sanasi) */
const monthDay = (dateKey: string) => dateKey.slice(5, 10);

/** Bugun shu sanada tug'ilganlar uchun tug'ilgan kunmi (29-fevral kibisa bo'lmagan yilda 28-fevralda nishonlanadi) */
export function isBirthdayOn(birthDate: Date | string | null | undefined, todayKey: string): boolean {
  if (!birthDate) return false;
  const born = new Date(birthDate).toISOString().slice(5, 10);
  const md = monthDay(todayKey);
  if (born === md) return true;
  const year = Number(todayKey.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return born === "02-29" && md === "02-28" && !leap;
}

/** Guruhda bugun dars bo'lsa — dars boshlangach; bo'lmasa — istalgan payt */
export function birthdayOpen(schedule: Partial<GroupSchedule> | null | undefined, now = new Date()): boolean {
  const today = toDateKey(now);
  if (!isValidSchedule(schedule) || !isLessonDay(schedule, today)) return true;
  return now.getTime() >= dateFromKey(today, schedule.startTime).getTime() - 15 * 60_000;
}

const cache = new Map<string, { at: number; list: Omit<BirthdayPerson, "open">[]; schedules: Map<string, Partial<GroupSchedule> | null> }>();

/** Bugungi tug'ilgan kunlar (o'quvchilar). Bir necha daqiqa keshlanadi — har sahifada bazaga bormasin */
export async function todaysBirthdays(now = new Date()): Promise<BirthdayPerson[]> {
  const key = toDateKey(now);
  let c = cache.get(key);
  if (!c || Date.now() - c.at > 5 * 60_000) {
    await connectToDatabase();
    const [m, d] = key.slice(5).split("-").map(Number);
    const days = [{ m, d }, ...(m === 2 && d === 28 ? [{ m: 2, d: 29 }] : [])];
    const profiles = await StudentProfile.find({
      birthDate: { $ne: null },
      $expr: { $or: days.map((x) => ({ $and: [{ $eq: [{ $month: "$birthDate" }, x.m] }, { $eq: [{ $dayOfMonth: "$birthDate" }, x.d] }] })) },
    })
      .select("studentId birthDate")
      .lean();
    const ids = profiles.filter((p) => isBirthdayOn(p.birthDate, key)).map((p) => p.studentId);
    const users = ids.length > 0 ? await User.find({ _id: { $in: ids }, role: "student" }).select("fullName groupId").lean() : [];
    const groups = await Group.find({ _id: { $in: users.map((u) => (u.groupId ? String(u.groupId) : null)).filter((x): x is string => Boolean(x)) } }).select("name schedule").lean();
    const byId = new Map(groups.map((g) => [g._id.toString(), g]));
    const list = users.map((u) => {
      const gid = u.groupId ? u.groupId.toString() : null;
      return { id: u._id.toString(), name: u.fullName, groupId: gid, groupName: gid ? byId.get(gid)?.name ?? "" : "" };
    });
    c = { at: Date.now(), list, schedules: new Map(groups.map((g) => [g._id.toString(), g.schedule ?? null])) };
    if (cache.size > 3) cache.clear();
    cache.set(key, c);
  }
  return c.list.map((p) => ({ ...p, open: birthdayOpen(p.groupId ? c!.schedules.get(p.groupId) : null, now) }));
}

/** Tug'ilgan kun egasiga +10 coin va guruh chatiga e'lon (tabrik ochilgan paytda, yiliga bir marta). Cron chaqiradi */
export async function celebrateBirthdays(now = new Date()): Promise<number> {
  const year = toDateKey(now).slice(0, 4);
  let done = 0;
  for (const p of await todaysBirthdays(now)) {
    if (!p.open) continue;
    const reason = `Tug'ilgan kuningiz bilan! 🎂 ITXiva sovg'asi`;
    const res = await awardCoins({
      studentId: p.id,
      coin: BIRTHDAY_COINS,
      xp: 0,
      type: "bonus",
      description: reason,
      idempotencyKey: `birthday:${year}:${p.id}`,
      notifyReason: reason,
    });
    if (!res.ok || !res.applied) continue;
    done++;
    if (p.groupId) {
      const room = await ensureGroupRoom(p.groupId);
      const text = `🎂 Bugun ${p.name}ning tug'ilgan kuni! Guruh nomidan tabriklaymiz — unga ${BIRTHDAY_COINS} coin sovg'a qilindi 🎉`;
      await ChatMessage.create({ roomId: room._id, senderId: new mongoose.Types.ObjectId(p.id), senderName: "ITXiva", senderRole: "mentor", text, system: true });
      await ChatRoom.updateOne({ _id: room._id }, { $set: { lastMessageAt: new Date(), lastMessage: { text: text.slice(0, 120), senderName: "ITXiva" } } });
    }
  }
  return done;
}

export interface MonthBirthday {
  id: string;
  name: string;
  groupName: string;
  /** Oyning kuni */
  day: number;
  /** Shu kuni nechaga to'ladi */
  age: number;
  when: "past" | "today" | "soon";
}

/** Ustoz bosh sahifasi: shu oydagi tug'ilgan kunlar (kun tartibida) */
export async function monthBirthdays(now = new Date()): Promise<MonthBirthday[]> {
  await connectToDatabase();
  const key = toDateKey(now);
  const year = Number(key.slice(0, 4));
  const month = Number(key.slice(5, 7));
  const today = Number(key.slice(8, 10));
  const profiles = await StudentProfile.find({ birthDate: { $ne: null }, $expr: { $eq: [{ $month: "$birthDate" }, month] } })
    .select("studentId birthDate")
    .lean();
  if (profiles.length === 0) return [];
  const users = await User.find({ _id: { $in: profiles.map((p) => p.studentId) }, role: "student" }).select("fullName groupId").lean();
  const groups = await Group.find({ _id: { $in: users.map((u) => (u.groupId ? String(u.groupId) : null)).filter((x): x is string => Boolean(x)) } })
    .select("name")
    .lean();
  const groupName = new Map(groups.map((g) => [g._id.toString(), g.name]));
  const userOf = new Map(users.map((u) => [u._id.toString(), u]));
  const out: MonthBirthday[] = [];
  for (const p of profiles) {
    const u = userOf.get(p.studentId.toString());
    if (!u || !p.birthDate) continue;
    const b = new Date(p.birthDate);
    const day = b.getUTCDate();
    out.push({
      id: u._id.toString(),
      name: u.fullName,
      groupName: u.groupId ? groupName.get(u.groupId.toString()) ?? "" : "",
      day,
      age: year - b.getUTCFullYear(),
      when: day < today ? "past" : day === today ? "today" : "soon",
    });
  }
  return out.sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));
}
