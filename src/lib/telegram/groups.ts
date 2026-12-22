import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { Exam } from "@/lib/db/models/exam.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Announcement } from "@/lib/db/models/announcement.model";
import { TelegramChat, TelegramChatPost, type ITelegramChat, type TelegramChatKind } from "@/lib/db/models/telegram-chat.model";
import { groupShortName } from "@/lib/group-name";
import { formatSchedule } from "@/lib/schedule";
import { formatDateTimeUz, formatDateUz, formatTimeUz } from "@/lib/utils";
import { escapeHtml, isTelegramConfigured, sendTelegramMessage, type MessageButton } from "./api";
import { OFFICIAL_EXAM, officialDateLabel, officialExamText, officialViewFor, officialVisible, type OfficialExamView } from "@/lib/official-exam";
import { addDaysToKey, dateFromKey } from "@/lib/schedule";
import { READY_PENALTY, readyPenaltyPending } from "@/lib/practice/ready-tiers";
import { getPracticeSettings } from "@/lib/practice/settings";

// Telegram guruhlari: bot qo'shilganda nomidan aniqlanadi va guruhga mos xabarlar yuboriladi —
// yangi imtihon, imtihondan 1 kun va 1 soat oldin eslatma, natijalar e'loni, ustoz e'lonlari, vazifa muddati.
// Har xabar har chatga bir marta (TelegramChatPost kaliti). Har 5 daqiqalik cron (/api/cron/reminders) chaqiradi.

const SITE = (process.env.NEXT_PUBLIC_APP_URL || "https://www.itxiva.uz").replace(/\/$/, "");
const link = (path: string, text: string): MessageButton | null => (SITE.startsWith("https://") ? { text, url: `${SITE}${path}` } : null);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

type Oid = mongoose.Types.ObjectId;
type GroupLite = { _id: Oid; name: string; shortName?: string | null; grade: number; schedule?: unknown };

// ---------- Aniqlash ----------

/** Guruh nomidan: "8.2 | Dasturlash" → 8.2 guruhi; "Teacher Abbos | O'quvchilar" → umumiy; aks holda — aniqlanmadi */
export function detectChatTarget(title: string, groups: GroupLite[]): { kind: TelegramChatKind; groupId: Oid | null } {
  const t = title.replace(/[ʻʼ’‘`´]/g, "'").trim();
  const m = t.match(/(?:^|[^\d.])(\d{1,2})\s*[.,]\s*(\d{1,2})(?![\d.])/);
  if (m) {
    const short = `${Number(m[1])}.${Number(m[2])}`;
    const g = groups.find((x) => groupShortName(x) === short);
    if (g) return { kind: "group", groupId: g._id };
    return { kind: "none", groupId: null };
  }
  const low = t.toLowerCase();
  if (low.includes("o'quvchilar") || low.includes("oquvchilar") || low.includes("teacher abbos")) return { kind: "general", groupId: null };
  return { kind: "none", groupId: null };
}

async function activeGroups(): Promise<GroupLite[]> {
  return Group.find({ isActive: { $ne: false } }).select("name shortName grade schedule").lean<GroupLite[]>();
}

/** Bot guruhga qo'shildi (yoki nomi o'zgardi): yozuv yaratiladi/yangilanadi; ustoz qo'shgan bo'lsa — darhol faol */
export async function registerTelegramChat(input: { chatId: string; title: string; addedByTgId?: string | null; renamed?: boolean }): Promise<ITelegramChat> {
  await connectToDatabase();
  const target = detectChatTarget(input.title, await activeGroups());
  const existing = await TelegramChat.findOne({ chatId: input.chatId }).lean();
  const adder = input.addedByTgId ? await User.findOne({ "telegram.chatId": input.addedByTgId }).select("_id role").lean() : null;
  const byMentor = adder?.role === "mentor";

  if (existing && existing.status !== "left") {
    // Nomi o'zgardi: aniqlash yangilanadi (holat saqlanadi). Qayta qo'shilmagan — faqat nom.
    const set: Record<string, unknown> = { title: input.title };
    if (input.renamed && target.kind !== "none") Object.assign(set, { kind: target.kind, groupId: target.groupId });
    await TelegramChat.updateOne({ _id: existing._id }, { $set: set });
    return (await TelegramChat.findById(existing._id).lean())!;
  }
  const status = byMentor && target.kind !== "none" ? "active" : "pending";
  const doc = await TelegramChat.findOneAndUpdate(
    { chatId: input.chatId },
    {
      $set: {
        title: input.title,
        kind: target.kind,
        groupId: target.groupId,
        status,
        addedByTgId: input.addedByTgId ?? null,
        addedByUserId: adder?._id ?? null,
        activatedAt: status === "active" ? new Date() : null,
        lastError: null,
      },
    },
    { upsert: true, returnDocument: "after" }
  ).lean();
  // Bot qo'shilganda Telegram ikki hodisa yuboradi — salom bir marta (shu daqiqa ichida)
  if (!(await claim(`hello:${input.chatId}:${Math.floor(Date.now() / 60_000)}`, input.chatId))) return doc!;
  if (status === "active") await sendWelcome(doc!);
  else
    await sendTelegramMessage(
      input.chatId,
      target.kind === "none"
        ? "👋 <b>ITXiva bot</b> qo'shildi. Guruh nomidan qaysi guruh ekanini aniqlay olmadim (masalan, «8.2 | Dasturlash»). Ustoz saytda guruhni tanlab tasdiqlaydi."
        : `👋 <b>ITXiva bot</b> qo'shildi: <b>${escapeHtml(await targetLabel(doc!))}</b>. Xabarlar ustoz saytda tasdiqlagandan keyin keladi.`
    );
  return doc!;
}

const knownChats = new Set<string>();

/**
 * Guruhdagi oddiy xabar yoki /ulash: bot qo'shilgani haqidagi hodisa saytga yetmagan bo'lsa ham guruh ro'yxatga olinadi.
 * /ulash — ustoz yozsa, kutayotgan (yoki yangi) guruh darhol faollashadi. Javob: o'zgarish bo'ldimi.
 */
export async function ensureChatFromMessage(input: { chatId: string; title: string; fromTgId: string | null; command?: boolean }): Promise<boolean> {
  if (!input.command && knownChats.has(input.chatId)) return false;
  await connectToDatabase();
  const existing = await TelegramChat.findOne({ chatId: input.chatId }).select("status kind").lean();
  if (!existing || existing.status === "left") {
    await registerTelegramChat({ chatId: input.chatId, title: input.title, addedByTgId: input.fromTgId });
    knownChats.add(input.chatId);
    return true;
  }
  knownChats.add(input.chatId);
  if (!input.command) return false;
  const adder = input.fromTgId ? await User.findOne({ "telegram.chatId": input.fromTgId }).select("_id role").lean() : null;
  if (adder?.role !== "mentor") {
    await sendTelegramMessage(input.chatId, "Guruhni faqat ustoz ulaydi (saytda Telegram'i ulangan bo'lishi kerak).");
    return false;
  }
  if (existing.status === "active") {
    await sendTelegramMessage(input.chatId, "✅ Bu guruh allaqachon ulangan.");
    return false;
  }
  if (existing.kind === "none") {
    await sendTelegramMessage(input.chatId, "Guruh nomidan qaysi guruh ekanini aniqlay olmadim. Saytda «Sozlamalar → Telegram» bo'limida guruhni tanlang.");
    return false;
  }
  const doc = await TelegramChat.findOneAndUpdate(
    { chatId: input.chatId, status: "pending" },
    { $set: { status: "active", activatedAt: new Date(), addedByTgId: input.fromTgId, addedByUserId: adder._id, title: input.title } },
    { returnDocument: "after" }
  ).lean();
  if (doc) await sendWelcome(doc);
  return Boolean(doc);
}

export async function markChatLeft(chatId: string): Promise<void> {
  knownChats.delete(chatId);
  await connectToDatabase();
  await TelegramChat.updateOne({ chatId }, { $set: { status: "left" } });
}

/** Oddiy guruh superguruhga aylanganda chat id o'zgaradi */
export async function migrateChat(fromId: string, toId: string): Promise<void> {
  await connectToDatabase();
  if (await TelegramChat.exists({ chatId: toId })) await TelegramChat.deleteOne({ chatId: fromId });
  else await TelegramChat.updateOne({ chatId: fromId }, { $set: { chatId: toId } });
}

/** Kalitni band qilish (bir marta): band bo'lsa — false */
async function claim(key: string, chatId: string): Promise<boolean> {
  try {
    await TelegramChatPost.create({ key, chatId, at: new Date() });
    return true;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return false;
    throw err;
  }
}

async function targetLabel(chat: Pick<ITelegramChat, "kind" | "groupId">): Promise<string> {
  if (chat.kind === "general") return "Umumiy guruh (barcha o'quvchilar)";
  if (chat.kind === "group" && chat.groupId) {
    const g = await Group.findById(chat.groupId).select("name shortName").lean();
    return g ? `${groupShortName(g)} guruhi` : "Guruh";
  }
  return "Aniqlanmagan";
}

// ---------- Yuborish ----------

/** Bitta chatga; superguruhga aylangan bo'lsa — yangi id ga ko'chiriladi, bot chiqarilgan bo'lsa — «chiqdi» */
async function sendTo(chat: Pick<ITelegramChat, "chatId">, html: string, button?: MessageButton | null): Promise<boolean> {
  let r = await sendTelegramMessage(chat.chatId, html, button);
  if (!r.ok && r.migrateTo) {
    await migrateChat(chat.chatId, r.migrateTo);
    r = await sendTelegramMessage(r.migrateTo, html, button);
  }
  if (!r.ok) {
    await TelegramChat.updateOne({ chatId: chat.chatId }, { $set: { lastError: (r.description ?? "xato").slice(0, 300), ...(r.blocked ? { status: "left" } : {}) } });
  }
  return r.ok;
}

/** Kalit bo'yicha bir marta: avval band qilinadi (parallel cron ham ikki marta yubormaydi), yuborilmasa — bo'shatiladi */
async function postOnce(key: string, chat: ITelegramChat, html: string, button?: MessageButton | null): Promise<boolean> {
  if (!(await claim(`${key}:${chat.chatId}`, chat.chatId))) return false;
  const ok = await sendTo(chat, html, button);
  if (!ok) await TelegramChatPost.deleteOne({ key: `${key}:${chat.chatId}` });
  return ok;
}

async function activeChats(): Promise<{ general: ITelegramChat[]; byGroup: Map<string, ITelegramChat[]> }> {
  const chats = await TelegramChat.find({ status: "active" }).lean();
  const byGroup = new Map<string, ITelegramChat[]>();
  for (const c of chats) if (c.kind === "group" && c.groupId) byGroup.set(String(c.groupId), [...(byGroup.get(String(c.groupId)) ?? []), c]);
  return { general: chats.filter((c) => c.kind === "general"), byGroup };
}

// ---------- Xabar matnlari ----------

type ExamLite = { _id: Oid; title: string; startTime: Date; endTime: Date; durationMinutes: number; groupIds: Oid[]; createdAt?: Date };

const examWhen = (e: ExamLite) =>
  `📅 ${formatDateUz(e.startTime)}, ${formatTimeUz(e.startTime)}–${formatTimeUz(e.endTime)} (Toshkent vaqti)\n⏱ Davomiyligi: ${e.durationMinutes} daqiqa`;

async function upcomingExamsFor(groupId: Oid | null, now: Date): Promise<ExamLite[]> {
  // Faqat rasmiy imtihonlar; hali boshlanmagan yoki hozir ketayotgani (uzoq ochiq oynalar «yaqin» emas)
  return Exam.find({
    isPublished: true,
    isOfficial: true,
    endTime: { $gt: now },
    startTime: { $gt: new Date(now.getTime() - 12 * 3_600_000) },
    ...(groupId ? { groupIds: groupId } : {}),
  })
    .sort({ startTime: 1 })
    .limit(groupId ? 5 : 20)
    .select("title startTime endTime durationMinutes groupIds createdAt")
    .lean<ExamLite[]>();
}

/** Faollashganda: nima keladi, guruh jadvali va yaqin imtihonlar */
export async function sendWelcome(chat: ITelegramChat): Promise<boolean> {
  const now = new Date();
  const lines = [`✅ <b>ITXiva bot ulandi</b> — ${escapeHtml(await targetLabel(chat))}`, ""];
  lines.push("Bu yerga keladi: rasmiy imtihon kuni va vaqti (1 kun va 1 soat oldin eslatma), natijalar e'loni, ustoz e'lonlari, uyga vazifa muddati.");
  if (chat.kind === "group" && chat.groupId) {
    const g = await Group.findById(chat.groupId).select("schedule").lean<{ schedule?: Parameters<typeof formatSchedule>[0] }>();
    lines.push("", `🗓 Dars jadvali: ${escapeHtml(formatSchedule(g?.schedule))}`);
  }
  const official = await officialLines(chat, now);
  if (official) lines.push("", official);
  const exams = chat.kind === "group" ? await upcomingExamsFor(chat.groupId, now) : chat.kind === "general" ? await upcomingExamsFor(null, now) : [];
  if (exams.length && chat.kind === "group") {
    lines.push("", "<b>Yaqin imtihonlar:</b>", ...exams.map((e) => `• ${escapeHtml(e.title)} — ${formatDateTimeUz(e.startTime)}`));
  } else if (exams.length) {
    lines.push("", "<b>Yaqin imtihonlar:</b>", ...(await examLinesByGroup(exams)));
  }
  lines.push("", "Buyruq: /imtihon — yaqin imtihonlar.");
  return sendTo(chat, lines.join("\n"), link("/", "ITXiva'ni ochish"));
}

/** Rasmiy imtihon bloki: guruh chatida — o'z vaqti, umumiyda — jadval */
async function officialLines(chat: Pick<ITelegramChat, "kind" | "groupId">, now: Date): Promise<string | null> {
  const rows = (await officialExamGroups(now)).filter((r) => new Date(r.view.startAt).getTime() > now.getTime());
  if (chat.kind === "group" && chat.groupId) {
    const mine = rows.find((r) => String(r.group._id) === String(chat.groupId));
    return mine ? officialExamBlock(mine.view) : null;
  }
  if (chat.kind === "general" && rows.length) return `🎓 <b>${escapeHtml(OFFICIAL_EXAM.title)}</b> — ${officialDateLabel()}\n${officialTable(rows)}`;
  return null;
}

/** Umumiy guruh uchun: «8.2 — 23-dek, 10:00 · Imtihon nomi» qatorlari */
async function examLinesByGroup(exams: ExamLite[]): Promise<string[]> {
  const ids = [...new Set(exams.flatMap((e) => e.groupIds.map(String)))];
  const groups = await Group.find({ _id: { $in: ids } }).select("name shortName").lean();
  const short = new Map(groups.map((g) => [String(g._id), groupShortName(g)]));
  return exams.map((e) => {
    const names = e.groupIds.map((id) => short.get(String(id))).filter(Boolean).join(", ");
    return `• <b>${escapeHtml(names || "—")}</b>: ${formatDateUz(e.startTime)}, ${formatTimeUz(e.startTime)}–${formatTimeUz(e.endTime)} · ${escapeHtml(e.title)}`;
  });
}

/** Guruhdagi /imtihon buyrug'i */
export async function examListFor(chatId: string): Promise<string> {
  await connectToDatabase();
  const chat = await TelegramChat.findOne({ chatId }).lean();
  if (!chat || chat.status !== "active") return "Bot hali faollashtirilmagan — ustoz saytda tasdiqlashi kerak.";
  const official = await officialLines(chat, new Date());
  const exams = chat.kind === "group" ? await upcomingExamsFor(chat.groupId, new Date()) : await upcomingExamsFor(null, new Date());
  if (official && exams.length === 0) return official;
  if (exams.length === 0) return "📭 Yaqin kunlarda imtihon yo'q.";
  if (official) return [official, "", chat.kind === "group" ? ["<b>Platformadagi imtihonlar:</b>", ...exams.map((e) => `• <b>${escapeHtml(e.title)}</b>\n${examWhen(e)}`)].join("\n\n") : ["<b>Platformadagi imtihonlar:</b>", ...(await examLinesByGroup(exams))].join("\n")].join("\n");
  if (chat.kind === "group") return ["<b>Yaqin imtihonlar:</b>", ...exams.map((e) => `• <b>${escapeHtml(e.title)}</b>\n${examWhen(e)}`)].join("\n\n");
  return ["<b>Yaqin imtihonlar:</b>", ...(await examLinesByGroup(exams))].join("\n");
}

// ---------- Cron ishlari ----------

export interface TelegramGroupJobsResult {
  sent: number;
}

/** Har 5 daqiqada: imtihon e'loni va eslatmalari, ustoz e'lonlari, vazifa muddati */
export async function runTelegramGroupJobs(now: Date = new Date()): Promise<TelegramGroupJobsResult | null> {
  if (!isTelegramConfigured()) return null;
  await connectToDatabase();
  const { general, byGroup } = await activeChats();
  if (general.length === 0 && byGroup.size === 0) return { sent: 0 };
  let sent = 0;
  const chatsOf = (groupIds: Oid[]) => groupIds.flatMap((id) => byGroup.get(String(id)) ?? []);

  // 1) Imtihonlar: yangi e'lon (faollashgandan keyin yaratilgan), 1 kun va 1 soat oldin
  const exams = await Exam.find({ isPublished: true, isOfficial: true, startTime: { $gt: now, $lte: new Date(now.getTime() + 30 * DAY) } })
    .select("title startTime endTime durationMinutes groupIds createdAt")
    .lean<ExamLite[]>();
  const generalNew: ExamLite[] = [];
  const generalDay: ExamLite[] = [];
  for (const e of exams) {
    const left = new Date(e.startTime).getTime() - now.getTime();
    for (const chat of chatsOf(e.groupIds)) {
      const fresh = chat.activatedAt && e.createdAt && new Date(e.createdAt) > new Date(chat.activatedAt);
      if (left > DAY && fresh) {
        if (await postOnce(`exam-new:${e._id}`, chat, `📝 <b>Yangi imtihon: ${escapeHtml(e.title)}</b>\n${examWhen(e)}`, link(`/exams/${e._id}`, "Imtihonni ochish"))) sent++;
      } else if (left <= DAY && left > HOUR) {
        if (await postOnce(`exam-day:${e._id}`, chat, `⏰ <b>Ertaga imtihon: ${escapeHtml(e.title)}</b>\n${examWhen(e)}\n\nTayyorlaning — «Testlar» bo'limida mashq qiling.`, link("/practice", "Testlarni ochish"))) sent++;
      } else if (left <= HOUR) {
        if (await postOnce(`exam-hour:${e._id}`, chat, `🔔 <b>1 soatdan keyin imtihon: ${escapeHtml(e.title)}</b>\n${examWhen(e)}\n\nInternet va zaryadni tekshiring. Omad!`, link(`/exams/${e._id}`, "Imtihonni ochish"))) sent++;
      }
    }
    for (const chat of general) {
      const fresh = chat.activatedAt && e.createdAt && new Date(e.createdAt) > new Date(chat.activatedAt);
      if (left > DAY && fresh) generalNew.push(e);
      else if (left <= DAY && left > HOUR) generalDay.push(e);
    }
  }
  // Umumiy guruhga — bitta jamlangan xabar (har imtihon bir marta kiradi)
  for (const chat of general) {
    for (const [kind, list, head] of [
      ["exam-new", generalNew, "📝 <b>Yangi imtihonlar</b>"],
      ["exam-day", generalDay, "⏰ <b>Ertangi imtihonlar</b>"],
    ] as const) {
      const fresh: ExamLite[] = [];
      for (const e of list) {
        if (await claim(`${kind}:${e._id}:${chat.chatId}`, chat.chatId)) fresh.push(e);
      }
      if (fresh.length === 0) continue;
      const ok = await sendTo(chat, [head, "", ...(await examLinesByGroup(fresh))].join("\n"), link("/exams", "Imtihonlar"));
      if (ok) sent++;
      else await TelegramChatPost.deleteMany({ key: { $in: fresh.map((e) => `${kind}:${e._id}:${chat.chatId}`) } });
    }
  }

  // 2) Ustoz e'lonlari: «hammaga» — umumiy guruhga (u bo'lmasa — har guruhga), guruh/sinf bo'yicha — o'sha guruhlarga
  const anns = await Announcement.find({ status: "published", startsAt: { $lte: now, $gte: new Date(now.getTime() - 3 * DAY) }, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] })
    .select("title body audience groupIds grades startsAt publishedAt")
    .lean();
  if (anns.length) {
    const groups = await activeGroups();
    for (const a of anns) {
      const at = new Date(Math.max(new Date(a.startsAt).getTime(), a.publishedAt ? new Date(a.publishedAt).getTime() : 0));
      const targets =
        a.audience === "all"
          ? general.length
            ? general
            : [...byGroup.values()].flat()
          : chatsOf(groups.filter((g) => (a.audience === "groups" ? (a.groupIds ?? []).some((id) => String(id) === String(g._id)) : (a.grades ?? []).includes(g.grade))).map((g) => g._id));
      const body = a.body.length > 1500 ? `${a.body.slice(0, 1500)}…` : a.body;
      for (const chat of targets) {
        if (!chat.activatedAt || at <= new Date(chat.activatedAt)) continue;
        if (await postOnce(`ann:${a._id}`, chat, `📢 <b>${escapeHtml(a.title)}</b>${body ? `\n\n${escapeHtml(body)}` : ""}`, link("/", "Saytda ko'rish"))) sent++;
      }
    }
  }

  // 3) Uyga vazifa: muddatiga 24 soat qolganda guruhga eslatma
  if (byGroup.size) {
    const lessons = await Lesson.find({
      isPublished: true,
      "homework.isEnabled": true,
      groupId: { $in: [...byGroup.keys()].map((id) => new mongoose.Types.ObjectId(id)) },
      "homework.dueAt": { $gt: now, $lte: new Date(now.getTime() + DAY) },
    })
      .select("title groupId homework.dueAt")
      .lean();
    for (const l of lessons) {
      for (const chat of byGroup.get(String(l.groupId)) ?? []) {
        if (await postOnce(`hw-due:${l._id}:${new Date(l.homework!.dueAt!).getTime()}`, chat, `📚 <b>Uyga vazifa muddati yaqin</b>\n«${escapeHtml(l.title)}» — ${formatDateTimeUz(l.homework!.dueAt!)} gacha topshiring.`, link(`/lessons/${l._id}`, "Vazifani ochish"))) sent++;
      }
    }
  }
  // 4) «Testlar» tayyorlik jarimasi: muddatgacha barcha guruh chatlariga bir marta e'lon
  if (readyPenaltyPending(now) && (await getPracticeSettings()).enabled) {
    const html = `⚠️ <b>«Testlar»: bugun 23:59:59 gacha tayyorlik ${READY_PENALTY.pct}% bo'lsin!</b>\nTayyorligi ${READY_PENALTY.pct}% dan past bo'lgan har bir o'quvchidan <b>−${READY_PENALTY.coin} coin</b> jarima yechiladi.\n\nHoziroq «Testlar» bo'limida mashq qiling — ertangi imtihonga ham tayyorlanasiz.`;
    for (const chat of [...general, ...[...byGroup.values()].flat()]) {
      if (await postOnce(`ready-penalty-${READY_PENALTY.pct}`, chat, html, link("/practice", "Testlarni ochish"))) sent++;
    }
  }
  return { sent };
}

/** Imtihon natijalari e'lon qilinganda — imtihon guruhlarining chatlariga (ballarsiz) */
export async function announceExamResultsToGroups(examId: string): Promise<number> {
  if (!isTelegramConfigured() || !mongoose.isValidObjectId(examId)) return 0;
  await connectToDatabase();
  const exam = await Exam.findById(examId).select("title groupIds isOfficial").lean();
  if (!exam?.isOfficial) return 0;
  const { byGroup } = await activeChats();
  let sent = 0;
  for (const id of exam.groupIds) {
    for (const chat of byGroup.get(String(id)) ?? []) {
      if (await postOnce(`exam-results:${examId}`, chat, `🏁 <b>«${escapeHtml(exam.title)}» natijalari e'lon qilindi</b>\nO'z natijangizni saytda ko'ring.`, link(`/exams/${examId}/result`, "Natijani ko'rish"))) sent++;
    }
  }
  return sent;
}

// ---------- Rasmiy imtihon (maktab grafigi) ----------

/** Platformadagi guruhlar va ularning grafikdagi vaqti (imtihon tugaguncha) */
export async function officialExamGroups(now = new Date()): Promise<{ group: GroupLite; view: OfficialExamView }[]> {
  await connectToDatabase();
  const groups = await activeGroups();
  return groups
    .map((group) => ({ group, view: officialViewFor(group) }))
    .filter((x): x is { group: GroupLite; view: OfficialExamView } => officialVisible(x.view, now))
    .sort((a, b) => a.view.startAt.localeCompare(b.view.startAt));
}

/** Grafikda topilmagan faol guruhlar (nomi grafikdagi koddan farq qiladi) — ustozga ogohlantirish */
export async function officialUnmatchedGroups(): Promise<string[]> {
  await connectToDatabase();
  const { officialSlotFor } = await import("@/lib/official-exam");
  return (await activeGroups()).filter((g) => !officialSlotFor(g.name)).map((g) => `${groupShortName(g)} (${g.name})`);
}

const officialHeader = (v: Pick<OfficialExamView, "groupLabel">) =>
  `🎓 <b>${escapeHtml(OFFICIAL_EXAM.title)}</b> — ${escapeHtml(v.groupLabel)} guruhi\n«${escapeHtml(OFFICIAL_EXAM.project)}» loyihasi`;

/** Guruh chatida /imtihon va salom uchun */
export function officialExamBlock(v: OfficialExamView): string {
  return `${officialHeader(v)}\n\n${officialExamText(v, true)}`;
}

function officialTable(rows: { view: OfficialExamView }[]): string {
  return rows.map(({ view: v }) => `• <b>${escapeHtml(v.groupLabel)}</b>: ${v.start}–${v.end}, xona ${escapeHtml(v.room)} · kelish ${v.arriveBy} gacha`).join("\n");
}

/** Har 5 daqiqada: e'lon (darhol), kechqurun eslatma (oldingi kun 19:00), imtihon kuni — boshlanishdan 2 soat oldin chaqiruv */
export async function runOfficialExamTelegram(now: Date = new Date()): Promise<number> {
  if (!isTelegramConfigured()) return 0;
  const rows = await officialExamGroups(now);
  if (rows.length === 0) return 0;
  const { general, byGroup } = await activeChats();
  const id = OFFICIAL_EXAM.id;
  const evening = dateFromKey(addDaysToKey(OFFICIAL_EXAM.date, -1), "19:00").getTime();
  const pass = `\n\n❗️ O'tish uchun <b>${OFFICIAL_EXAM.passPct}% dan yuqori</b> ball kerak. Tayyorlaning va kechikmang!`;
  let sent = 0;
  const t = now.getTime();
  for (const { group, view: v } of rows) {
    const start = new Date(v.startAt).getTime();
    if (t >= start) continue;
    for (const chat of byGroup.get(String(group._id)) ?? []) {
      if (await postOnce(`official:${id}:announce`, chat, `📢 ${officialExamBlock(v)}${pass}`, link("/exams", "Imtihon ma'lumoti"))) sent++;
      if (t >= evening && start - t > 3 * HOUR && (await postOnce(`official:${id}:evening`, chat, `🌙 <b>Ertaga imtihon!</b>\n\n${officialExamBlock(v)}${pass}`))) sent++;
      if (start - t <= 2 * HOUR && (await postOnce(`official:${id}:soon`, chat, `🔔 <b>Bugun imtihon — ${v.arriveBy} gacha keling!</b>\n\n${officialExamBlock(v)}${pass}`))) sent++;
    }
  }
  const upcoming = rows.filter((r) => new Date(r.view.startAt).getTime() > t);
  if (upcoming.length) {
    const head = `🎓 <b>${escapeHtml(OFFICIAL_EXAM.title)}</b> — «${escapeHtml(OFFICIAL_EXAM.project)}» loyihasi\n📅 <b>${officialDateLabel()}</b>\n\n`;
    const tail = `\n\nHar kim imtihonidan <b>1 soat oldin</b> kelsin. O'tish uchun <b>${OFFICIAL_EXAM.passPct}% dan yuqori</b> ball kerak.`;
    const morning = dateFromKey(OFFICIAL_EXAM.date, "07:30").getTime();
    for (const chat of general) {
      if (await postOnce(`official:${id}:announce`, chat, `📢 ${head}${officialTable(upcoming)}${tail}`, link("/exams", "Imtihon ma'lumoti"))) sent++;
      if (t >= evening && t < morning && (await postOnce(`official:${id}:evening`, chat, `🌙 <b>Ertaga imtihon!</b>\n${head}${officialTable(upcoming)}${tail}`))) sent++;
      if (t >= morning && (await postOnce(`official:${id}:morning`, chat, `☀️ <b>Bugun imtihon!</b>\n${head}${officialTable(upcoming)}${tail}`))) sent++;
    }
  }
  return sent;
}

// ---------- Ustoz uchun ----------

export interface TelegramChatRow {
  id: string;
  title: string;
  kind: TelegramChatKind;
  groupId: string | null;
  label: string;
  status: ITelegramChat["status"];
  addedByMentor: boolean;
  lastError: string | null;
  createdAt: string;
}

export async function listTelegramChats(): Promise<TelegramChatRow[]> {
  await connectToDatabase();
  const chats = await TelegramChat.find({ status: { $ne: "left" } }).sort({ kind: 1, title: 1 }).lean();
  const out: TelegramChatRow[] = [];
  for (const c of chats) {
    const adder = c.addedByUserId ? await User.findById(c.addedByUserId).select("role").lean() : null;
    out.push({
      id: String(c._id),
      title: c.title,
      kind: c.kind,
      groupId: c.groupId ? String(c.groupId) : null,
      label: await targetLabel(c),
      status: c.status,
      addedByMentor: adder?.role === "mentor",
      lastError: c.lastError,
      createdAt: new Date(c.createdAt).toISOString(),
    });
  }
  return out;
}
