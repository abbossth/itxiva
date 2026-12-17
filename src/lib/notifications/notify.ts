import { after } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { escapeHtml, isTelegramConfigured, sendTelegramMessage, type MessageButton } from "@/lib/telegram/api";
import { isNotificationEnabled, type NotificationType } from "./types";
import { formatDateTimeUz } from "@/lib/utils";
import { LEVEL_EMOJI } from "@/lib/gamification/levels";
import { penaltyAmount } from "@/lib/penalty-ladder";

// Barcha Telegram bildirishnomalari shu modul orqali ketadi.
// Yangi tur qo'shish: types.ts ga tur va sozlama yorlig'i, shu yerga payload va matn shabloni.

export interface NotificationPayloads {
  homework_graded: { lessonId: string; lessonTitle: string; returned?: boolean; score?: number; coins?: number; feedback?: string; appealRejected?: boolean };
  lesson_new: { lessonId: string; lessonTitle: string; hasHomework?: boolean; /** Darsdagi vazifa endi ochildi */ homeworkOpened?: boolean; dueLabel?: string };
  material_new: { lessonId: string; lessonTitle: string; materialTitle: string };
  exam_new: { kind: "quiz" | "exam"; title: string; href: string; startsAt?: string | null };
  exam_reminder: { exams: { title: string; ends: string }[] };
  homework_due: { lessonId: string; lessonTitle: string; dueLabel: string; /** Mentor qo'lda yuborgan eslatma */ fromMentor?: boolean };
  coins_changed: {
    amount: number;
    reason: string;
    balance?: number;
    /** Jarima (sababsiz qoldirish, topshirilmagan vazifa): zinapoya bo'yicha summa va oydagi tartibi */
    /** `next` — shu oyda yana takrorlansa olinadigan jarima (berilmasa — standart zinapoya) */
    penalty?: { wanted: number; no: number; next?: number };
  };
  order_status: { productTitle: string; status: "accepted" | "rejected" | "handed_over"; note?: string; refunded?: number };
  product_new: { title: string; price: number; /** Chegirma boshlanganda: asl narx va tugash vaqti */ oldPrice?: number; saleEndsAt?: string };
  level_up: { level: number; name: string; bonus: number };
  gift_received: { fromName: string; giftEmoji: string; giftTitle: string; message?: string; toId: string };
  platform_news: { items: { badge: string; title: string; text: string }[] };
  quest_new: { questId: string; title: string; coinsLabel: string };
  quest_result: { questId: string; title: string; approved: boolean; coins?: number; xp?: number; reason?: string };
  weekly_result: { questId: string; title: string; place: number | null; coins?: number };
  live_game: {
    gameId: string;
    modeTitle: string;
    tagline: string;
    /** 1-o'rin mukofoti (coin) */
    topPrize?: number;
    /** O'quvchi ochgan o'yin: kim ochdi, kimlar uchun, sovrinlar va coin yig'ish holati */
    student?: {
      creatorName: string;
      /** "8-sinflar uchun umumiy" yoki "Guruh: 8-A" */
      audience: string;
      questions: number;
      /** 1-, 2-, 3-o'rin (jamoaviyda faqat birinchisi — g'olib jamoaning har bir a'zosiga) */
      prizes: number[];
      team: boolean;
      /** Sovrin shuncha o'yinchi bo'lsa beriladi */
      minPlayers: number;
      /** Boshlanishi uchun kerakli o'yinchilar */
      needPlayers: number;
      /** Yig'iladigan narx (0 — bepul) va hozir yig'ilgani */
      price: number;
      paid: number;
    };
  };
  student_game_new: { gameId: string; creatorName: string; groupName?: string; modeTitle: string; audience: string; questions: number; price: number; paid: number; recipients: number; /** Botni ulamaganlar (ularga xabar bormaydi) */ noTelegram?: number };
  chat_message: { roomId: string; roomTitle: string; senderName: string; text: string; voice?: boolean; reason?: "dm" | "mention" | "reply" };
  quest_submitted: { questTitle: string; studentName: string; groupName?: string; pending: number };
  homework_submitted: { lessonId: string; lessonTitle: string; studentName: string; groupName?: string; isLate?: boolean; resubmitted?: boolean; appeal?: { score: number; reason: string } };
  order_new: { productTitle: string; price: number; studentName: string };
  exam_finished: { examId: string; title: string; submitted: number; total: number; avgPercent: number | null; ungraded: number };
  lesson_reminder: {
    minutesLeft: number;
    startTime: string;
    endTime: string;
    /** Mentorga boradigan xabarda guruh nomi ko'rsatiladi */
    groupName?: string;
    lessonId?: string;
    lessonTitle?: string;
    forMentor?: boolean;
  };
}

interface Message {
  text: string;
  button?: MessageButton | null;
}

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://itxiva.uz").replace(/\/$/, "");

/** Telegram tugmasi faqat ochiq https manzilni qabul qiladi (lokal ishlab chiqishda tugma qo'yilmaydi) */
function link(text: string, path: string): MessageButton | null {
  return SITE_URL.startsWith("https://") ? { text, url: `${SITE_URL}${path}` } : null;
}

const b = (v: unknown) => `<b>${escapeHtml(v)}</b>`;
const clip = (v: string, max = 300) => (v.length > max ? `${v.slice(0, max - 1)}…` : v);

function studentLiveGame(p: NotificationPayloads["live_game"], s: NonNullable<NotificationPayloads["live_game"]["student"]>): Message {
  const places = s.prizes.map((n, i) => (n > 0 ? `${i + 1}-o'rin ${b(`+${n}`)}` : "")).filter(Boolean);
  const prize = s.team
    ? s.prizes[0] > 0
      ? `🏆 G'olib jamoaning har bir a'zosiga ${b(`+${s.prizes[0]} coin`)}`
      : ""
    : places.length > 0
    ? `🏆 Coin yutib oling: ${places.join(" · ")}`
    : "";
  const left = Math.max(0, s.price - s.paid);
  return {
    text: [
      `🎮 ${b(`${s.creatorName} jonli o'yin ochdi!`)}`,
      `${b(p.modeTitle)} — ${escapeHtml(p.tagline)}`,
      `\n👥 ${escapeHtml(s.audience)}`,
      `❓ ${s.questions} ta savol`,
      prize ? `\n${prize}` : "",
      prize && s.minPlayers > 1 ? `<i>(kamida ${s.minPlayers} o'yinchi qatnashsa)</i>` : "",
      s.price > 0
        ? `\n🪙 O'yin uchun ${b(`${s.price} coin`)} birgalikda yig'iladi — hozir ${b(`${s.paid}/${s.price}`)}${left > 0 ? `, yana ${left} coin kerak` : ""}.\nIstalgancha hissa qo'shing; o'yin boshlanmasa coin qaytariladi.`
        : `\n🆓 Bepul o'yin — coin to'lash shart emas`,
      s.needPlayers > 1 ? `▶️ ${s.needPlayers} ta o'yinchi to'plangach boshlanadi` : "",
      "\nTugmani bosing va o'yinga qo'shiling 👇",
    ]
      .filter(Boolean)
      .join("\n"),
    button: link("🎮 O'yinga qo'shilish", `/live/${p.gameId}`),
  };
}

const templates: { [T in NotificationType]: (p: NotificationPayloads[T]) => Message } = {
  live_game: (p) =>
    p.student ? studentLiveGame(p, p.student) : {
    text: [
      `🎮 ${b("Jonli o'yin boshlanmoqda!")}`,
      `${b(escapeHtml(p.modeTitle))} — ${escapeHtml(p.tagline)}`,
      p.topPrize ? `\n🏆 G'oliblarga coin: 1-o'rin ${b(`+${p.topPrize}`)}` : "",
      "\nTugmani bosing va o'yinga qo'shiling 👇",
    ]
      .filter(Boolean)
      .join("\n"),
    button: link("🎮 Qatnashish", `/live/${p.gameId}`),
  },
  gift_received: (p) => ({
    text: [`🎁 ${b(`${escapeHtml(p.fromName)} sizga sovg'a yubordi!`)}`, `${p.giftEmoji} ${b(escapeHtml(p.giftTitle))}`, p.message ? `\n💬 ${escapeHtml(p.message)}` : ""]
      .filter(Boolean)
      .join("\n"),
    button: link("Sovg'alarimni ko'rish", `/u/${p.toId}`),
  }),
  platform_news: (p) => ({
    text: [
      `📢 ${b(p.items.length > 1 ? `IT Xiva'da ${p.items.length} ta yangilik` : "IT Xiva'da yangilik")}`,
      ...p.items.slice(0, 6).map((n) => `\n${b(`${escapeHtml(n.badge)} · ${escapeHtml(n.title)}`)}\n${escapeHtml(n.text)}`),
    ].join("\n"),
    button: link("Saytda ko'rish", "/"),
  }),
  level_up: (p) => ({
    text: [`🎉 ${b("Yangi daraja!")}`, `${LEVEL_EMOJI[p.level - 1] ?? "⭐"} ${p.level}-daraja · ${b(escapeHtml(p.name))}`, p.bonus > 0 ? `\n🪙 Bonus: ${b(`+${p.bonus}`)} coin` : ""]
      .filter(Boolean)
      .join("\n"),
    button: link("Yutuqlarimni ko'rish", "/achievements"),
  }),
  quest_new: (p) => ({
    text: [`🎯 ${b("Yangi topshiriq")}`, escapeHtml(p.title), `\n🪙 ${escapeHtml(p.coinsLabel)}`].join("\n"),
    button: link("Topshiriqni ochish", `/quests/${p.questId}`),
  }),
  quest_result: (p) => ({
    text: p.approved
      ? [`✅ ${b("Topshiriq tasdiqlandi")}`, escapeHtml(p.title), `\n🪙 ${b(`+${p.coins ?? 0}`)} coin · +${p.xp ?? 0} XP`].join("\n")
      : [`↩️ ${b("Topshiriq rad etildi")}`, escapeHtml(p.title), p.reason ? `\n💬 ${escapeHtml(clip(p.reason, 800))}` : "", "\nTuzatib, qayta yuborishingiz mumkin."]
          .filter(Boolean)
          .join("\n"),
    button: link("Topshiriqni ochish", `/quests/${p.questId}`),
  }),
  weekly_result: (p) => ({
    text: [
      `🏁 ${b("Haftalik masala yakunlandi")}`,
      escapeHtml(p.title),
      p.place ? `\n🏆 Siz ${b(`${p.place}-o'rin`)}ni oldingiz${p.coins ? ` · +${p.coins} coin` : ""}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    button: link("Topshiriqlar", "/quests"),
  }),
  student_game_new: (p) => ({
    text: [
      `🎮 ${b("O'quvchi jonli o'yin ochdi")}`,
      `${escapeHtml(p.creatorName)}${p.groupName ? ` · ${escapeHtml(p.groupName)}` : ""}`,
      `\n${b(p.modeTitle)} · ${p.questions} ta savol`,
      `👥 ${escapeHtml(p.audience)}`,
      p.price > 0 ? `🪙 Yig'ildi: ${b(`${p.paid}/${p.price}`)} coin` : "🆓 Bepul o'yin",
      `📨 Telegram e'loni: ${b(p.recipients)} ta o'quvchiga${p.noTelegram ? ` (yana ${p.noTelegram} tasi botni ulamagan — ularga bormadi)` : ""}`,
    ].join("\n"),
    button: link("Kuzatish", `/mentor/live/${p.gameId}`),
  }),
  chat_message: (p) => ({
    text: [
      p.reason === "mention"
        ? `📣 ${b(p.senderName)} sizni belgiladi${p.roomTitle ? ` · ${escapeHtml(p.roomTitle)}` : ""}`
        : p.reason === "reply"
          ? `↩️ ${b(p.senderName)} xabaringizga javob berdi${p.roomTitle ? ` · ${escapeHtml(p.roomTitle)}` : ""}`
          : p.reason === "dm"
            ? `💬 ${b(p.senderName)} sizga yozdi`
            : `💬 ${b(p.senderName)}${p.roomTitle ? ` · ${escapeHtml(p.roomTitle)}` : ""}`,
      p.voice ? "🎤 Ovozli xabar" : escapeHtml(clip(p.text, 500)),
    ].join("\n"),
    button: link("Javob berish", `/chat?room=${p.roomId}`),
  }),
  quest_submitted: (p) => ({
    text: [
      `📥 ${b("Topshiriqqa yangi dalil")}`,
      `${escapeHtml(p.studentName)}${p.groupName ? ` · ${escapeHtml(p.groupName)}` : ""}`,
      escapeHtml(p.questTitle),
      `\nNavbatda: ${b(p.pending)} ta`,
    ].join("\n"),
    button: link("Tekshirish", "/mentor/quests/review"),
  }),
  homework_graded: (p) =>
    p.appealRejected
      ? {
          text: [`⚖️ ${b("E'tirozingiz ko'rib chiqildi")}`, escapeHtml(p.lessonTitle), `\nBaho o'zgarmadi: ${b(`${p.score ?? 0} / 100`)}`, p.feedback ? `💬 ${escapeHtml(clip(p.feedback, 1500))}` : ""]
            .filter(Boolean)
            .join("\n"),
          button: link("Vazifani ochish", `/lessons/${p.lessonId}?tab=homework`),
        }
      : p.returned
      ? {
          text: [`🔁 ${b("Vazifa qayta ishlashga qaytarildi")}`, escapeHtml(p.lessonTitle), p.feedback ? `\n💬 ${escapeHtml(clip(p.feedback, 1500))}` : ""]
            .filter(Boolean)
            .join("\n"),
          button: link("Vazifani ochish", `/lessons/${p.lessonId}?tab=homework`),
        }
      : {
          text: [
            `✅ ${b("Vazifa tekshirildi")}`,
            escapeHtml(p.lessonTitle),
            `\n📊 Ball: ${b(`${p.score ?? 0} / 100`)}`,
            p.coins ? `🪙 Coin: ${b(`+${p.coins}`)}` : "",
            p.feedback ? `💬 ${escapeHtml(clip(p.feedback, 1500))}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          button: link("Natijani ko'rish", `/lessons/${p.lessonId}?tab=homework`),
        },
  lesson_new: (p) => ({
    text: p.homeworkOpened
      ? [`📝 ${b("Yangi uyga vazifa")}`, escapeHtml(p.lessonTitle), p.dueLabel ? `\n⏰ Muddat: ${escapeHtml(p.dueLabel)}` : ""].filter(Boolean).join("\n")
      : [`📚 ${b("Yangi dars")}`, escapeHtml(p.lessonTitle), p.hasHomework ? "\n📝 Uyga vazifa ham bor" : ""].filter(Boolean).join("\n"),
    button: link("Darsni ochish", `/lessons/${p.lessonId}`),
  }),
  material_new: (p) => ({
    text: `📎 ${b("Yangi material")}\n${escapeHtml(p.lessonTitle)}\n\n${escapeHtml(p.materialTitle)}`,
    button: link("Materialni ko'rish", `/lessons/${p.lessonId}`),
  }),
  exam_new: (p) => ({
    text: [`${p.kind === "exam" ? "🎓" : "🧩"} ${b(p.kind === "exam" ? "Yangi imtihon e'lon qilindi" : "Yangi test")}`, escapeHtml(p.title), p.startsAt ? `\n🗓 Boshlanishi: ${escapeHtml(p.startsAt)}` : ""]
      .filter(Boolean)
      .join("\n"),
    button: link(p.kind === "exam" ? "Imtihonni ko'rish" : "Testni ochish", p.href),
  }),
  homework_due: (p) => ({
    text: `⏰ ${b(p.fromMentor ? "Uyga vazifani topshirish esingizdan chiqmasin" : "Vazifa muddati yaqin")}\n${escapeHtml(p.lessonTitle)}\n\nMuddat: ${b(p.dueLabel)}`,
    button: link("Vazifani topshirish", `/lessons/${p.lessonId}?tab=homework`),
  }),
  coins_changed: (p) => {
    if (p.penalty) {
      const taken = Math.abs(p.amount);
      return {
        text: [
          `⚠️ ${b(`−${p.penalty.wanted} coin jarima`)}`,
          `Sabab: ${escapeHtml(p.reason)}`,
          taken < p.penalty.wanted
            ? `\nBalansda yetarli coin yo'q edi: ${taken > 0 ? `${b(taken)} coin olindi` : "hech narsa olinmadi"}.`
            : "",
          typeof p.balance === "number" ? `Balans: ${b(p.balance)}` : "",
          (p.penalty.next ?? penaltyAmount(p.penalty.no + 1)) > 0
            ? `\nShu oyda yana takrorlansa: −${p.penalty.next ?? penaltyAmount(p.penalty.no + 1)} coin.`
            : "",
        ]
          .filter(Boolean)
          .join("\n"),
        button: link("Coin tarixini ko'rish", "/profile"),
      };
    }
    return {
      text: [
        `🪙 ${b(p.amount >= 0 ? `+${p.amount} coin berildi` : `${p.amount} coin olindi`)}`,
        `Sabab: ${escapeHtml(p.reason)}`,
        typeof p.balance === "number" ? `Balans: ${b(p.balance)}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      button: link("Balansni ko'rish", "/profile"),
    };
  },
  order_status: (p) => {
    const head = {
      accepted: `👍 ${b("Buyurtma qabul qilindi")}`,
      rejected: `❌ ${b("Buyurtma rad etildi")}`,
      handed_over: `🎁 ${b("Buyurtma topshirildi")}`,
    }[p.status];
    const tail = {
      accepted: "Mentor sovg'ani tayyorlab, sizga topshiradi.",
      rejected: p.refunded ? `${p.refunded} coin balansingizga qaytarildi.` : "",
      handed_over: "Olganingizni saytda tasdiqlang.",
    }[p.status];
    return {
      text: [head, escapeHtml(p.productTitle), p.note ? `\n💬 ${escapeHtml(clip(p.note))}` : "", tail ? `\n${tail}` : ""].filter(Boolean).join("\n"),
      button: link("Buyurtmalarim", "/shop/orders"),
    };
  },
  product_new: (p) => ({
    text: p.oldPrice
      ? `🏷 ${b("Chegirma!")}\n${escapeHtml(p.title)}\n\n<s>${p.oldPrice} coin</s> → ${b(`${p.price} coin`)} (−${Math.round((1 - p.price / p.oldPrice) * 100)}%)${
          p.saleEndsAt ? `\n⏳ ${escapeHtml(formatDateTimeUz(p.saleEndsAt))} gacha` : ""
        }`
      : `🛍 ${b("Do'konda yangi mahsulot")}\n${escapeHtml(p.title)}\n\nNarxi: ${b(`${p.price} coin`)}`,
    button: link("Do'konni ochish", "/shop"),
  }),
  homework_submitted: (p) => ({
    text: p.appeal
      ? [
          `⚖️ ${b("Bahoga e'tiroz")}`,
          `${escapeHtml(p.studentName)}${p.groupName ? ` · ${escapeHtml(p.groupName)}` : ""}`,
          escapeHtml(p.lessonTitle),
          `\nBaho: ${b(`${p.appeal.score} / 100`)}`,
          `💬 ${escapeHtml(clip(p.appeal.reason, 1000))}`,
        ].join("\n")
      : [
      `📥 ${b(p.resubmitted ? "Vazifa qayta topshirildi" : "Yangi vazifa topshirildi")}`,
      `${escapeHtml(p.studentName)}${p.groupName ? ` · ${escapeHtml(p.groupName)}` : ""}`,
      escapeHtml(p.lessonTitle),
      p.isLate ? "\n⚠️ Muddatdan keyin topshirildi" : "",
    ]
      .filter(Boolean)
      .join("\n"),
    button: link(p.appeal ? "Ko'rib chiqish" : "Tekshirish", `/mentor/homework/${p.lessonId}`),
  }),
  order_new: (p) => ({
    text: `🛒 ${b("Do'konda yangi buyurtma")}\n${escapeHtml(p.studentName)}\n${escapeHtml(p.productTitle)} — ${b(`${p.price} coin`)}`,
    button: link("Buyurtmalarni ochish", "/mentor/orders"),
  }),
  exam_reminder: (p) => ({
    text: [
      `⏰ ${b(`Sizda hali ${p.exams.length} ta imtihon topshirilmagan`)}`,
      "",
      ...p.exams.map((e, i) => `${i + 1}. ${escapeHtml(e.title)}\n    ⌛ ${escapeHtml(e.ends)} gacha`),
      "",
      "Saytdagi «Imtihonlar» bo'limiga kiring va topshiring. Hammasini topshirmaguningizcha eslatib turamiz.",
    ].join("\n"),
    button: link("🎓 Imtihonlarni ochish", "/exams"),
  }),
  exam_finished: (p) => ({
    text: [
      `🏁 ${b("Imtihon yakunlandi")}`,
      escapeHtml(p.title),
      `\n👥 Topshirdi: ${b(`${p.submitted} / ${p.total}`)}`,
      p.avgPercent === null ? "" : `📊 O'rtacha natija: ${b(`${p.avgPercent}%`)}`,
      p.ungraded > 0 ? `📝 Tekshirilishi kerak: ${b(p.ungraded)}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    button: link("Natijalarni ko'rish", `/mentor/exams/${p.examId}`),
  }),
  lesson_reminder: (p) => ({
    text: [
      `🔔 ${b(p.minutesLeft >= 50 ? "Bir soatdan keyin dars" : `${p.minutesLeft} daqiqadan keyin dars`)}`,
      p.groupName ? `👥 ${escapeHtml(p.groupName)}` : "",
      `🕒 Bugun ${b(`${p.startTime}–${p.endTime}`)}`,
      p.lessonTitle ? `📚 ${escapeHtml(p.lessonTitle)}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    button: p.lessonId
      ? link("Darsni ochish", p.forMentor ? `/mentor/lessons/${p.lessonId}/edit` : `/lessons/${p.lessonId}`)
      : link(p.forMentor ? "Davomatni ochish" : "Darslarni ochish", p.forMentor ? "/mentor/groups" : "/lessons"),
  }),
};

export function buildNotification<T extends NotificationType>(type: T, payload: NotificationPayloads[T]): Message {
  return templates[type](payload);
}

// Telegram bitta botga soniyasiga ~30 ta xabardan ortiq yuborishga ruxsat bermaydi
const BATCH_SIZE = 25;
const BATCH_PAUSE_MS = 1100;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Recipients = { ids: (string | mongoose.Types.ObjectId)[] } | { groupId: string | mongoose.Types.ObjectId } | { role: "mentor" | "student" };

/**
 * Xabarni darhol yuboradi va yetkazilganlar sonini qaytaradi (cron va testlar uchun).
 * Faqat Telegram'ni ulagan va shu turni o'chirmagan foydalanuvchilarga boradi.
 */
export async function sendNotifications<T extends NotificationType>(
  recipients: Recipients,
  type: T,
  payload: NotificationPayloads[T]
): Promise<number> {
  if (!isTelegramConfigured()) return 0;
  await connectToDatabase();

  const filter: Record<string, unknown> = { "telegram.chatId": { $type: "string" } };
  if ("ids" in recipients) {
    const ids = recipients.ids.filter((id) => mongoose.isValidObjectId(id));
    if (ids.length === 0) return 0;
    filter._id = { $in: ids };
  } else if ("groupId" in recipients) {
    filter.groupId = recipients.groupId;
    filter.role = "student";
  } else {
    filter.role = recipients.role;
  }

  const users = await User.find(filter).select("telegram.chatId notificationPrefs").lean();
  const targets = users.filter((u) => u.telegram?.chatId && isNotificationEnabled(u.notificationPrefs, type));
  if (targets.length === 0) return 0;

  const message = buildNotification(type, payload);
  let delivered = 0;

  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    if (i > 0) await sleep(BATCH_PAUSE_MS);
    const results = await Promise.all(
      targets.slice(i, i + BATCH_SIZE).map(async (user) => {
        const chatId = user.telegram!.chatId!;
        let result = await sendTelegramMessage(chatId, message.text, message.button);
        if (!result.ok && result.retryAfter) {
          await sleep(Math.min(result.retryAfter, 5) * 1000);
          result = await sendTelegramMessage(chatId, message.text, message.button);
        }
        if (result.blocked) {
          // Foydalanuvchi botni bloklagan — hisobdan uziladi, qayta ulashi mumkin
          await User.updateOne({ _id: user._id, "telegram.chatId": chatId }, { $set: { "telegram.chatId": null, "telegram.linkedAt": null } });
        } else if (!result.ok) {
          console.error(`Telegram notification failed (${type}):`, result.description);
        }
        return result.ok;
      })
    );
    delivered += results.filter(Boolean).length;
  }
  return delivered;
}

/** Yuborishni javobdan keyinga qoldiradi — foydalanuvchi so'rovi Telegram'ni kutib qolmaydi */
function defer(task: () => Promise<unknown>): void {
  if (!isTelegramConfigured()) return;
  const run = () => task().catch((error) => console.error("Notification error:", error));
  try {
    after(run);
  } catch {
    // So'rov kontekstidan tashqarida (skript, test): fonda bajariladi
    void run();
  }
}

/** Bitta foydalanuvchiga */
export function notify<T extends NotificationType>(userId: string | mongoose.Types.ObjectId, type: T, payload: NotificationPayloads[T]): void {
  defer(() => sendNotifications({ ids: [userId] }, type, payload));
}

export function notifyMany<T extends NotificationType>(userIds: (string | mongoose.Types.ObjectId)[], type: T, payload: NotificationPayloads[T]): void {
  if (userIds.length > 0) defer(() => sendNotifications({ ids: userIds }, type, payload));
}

/** Guruhning barcha o'quvchilariga */
export function notifyGroup<T extends NotificationType>(groupId: string | mongoose.Types.ObjectId, type: T, payload: NotificationPayloads[T]): void {
  defer(() => sendNotifications({ groupId }, type, payload));
}

export function notifyAllStudents<T extends NotificationType>(type: T, payload: NotificationPayloads[T]): void {
  defer(() => sendNotifications({ role: "student" }, type, payload));
}

export function notifyMentors<T extends NotificationType>(type: T, payload: NotificationPayloads[T]): void {
  defer(() => sendNotifications({ role: "mentor" }, type, payload));
}
