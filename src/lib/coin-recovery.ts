import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { LiveGame } from "@/lib/db/models/live-game.model";
import { LiveGamePlayer } from "@/lib/db/models/live-game-player.model";
import { QuizSubmission } from "@/lib/db/models/quiz-submission.model";
import { Quiz } from "@/lib/db/models/quiz.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { awardCoins } from "@/lib/gamification/award";
import { getAppSettings } from "@/lib/settings";
import { dateFromKey } from "@/lib/schedule";
import { dayKey } from "@/lib/gamification/periods";
import { quizFinishKey, quizFinishReward } from "@/lib/gamification/quiz-rewards";
import { rewardFinishedGame } from "@/lib/live-game/finish";
import { refundStudentGame } from "@/lib/live-game/student-games";
import { QUIZ_PLACE_COINS } from "@/lib/quiz-game";
import { User } from "@/lib/db/models/user.model";
import { Quest } from "@/lib/db/models/quest.model";
import { QuestSubmission } from "@/lib/db/models/quest-submission.model";
import { ActivityEvent } from "@/lib/db/models/activity-event.model";
import { AttendanceSession } from "@/lib/db/models/attendance-session.model";
import { AttendanceRecord } from "@/lib/db/models/attendance-record.model";
import { coinRulesOf } from "@/lib/attendance-status";
import { recordTarget, settleRecordCoins } from "@/lib/attendance/core";
import { completeAutoQuest, evaluateAutoQuests, loadStudentScope, questOpen, questVisibleTo } from "@/lib/gamification/quests";

// Berilmay qolgan coinlarni tiklash. Coin berish bir lahza ishlamay qolsa (masalan, 2026-12-02: baza ulanishi uzilib,
// server nusxasi coin berishni to'xtatgan edi), mukofot "berildi" deb belgilanib, coin esa tushmay qolishi mumkin:
//  - jonli o'yin yakunlangan, lekin sovrinlar berilmagan (rewardedAt yo'q);
//  - super baraban / priz qutisi ochilgan, coin tushmagan;
//  - dars testini yakunlash coini (fonda beriladi);
//  - test reytingidagi 1–3 o'rin bonusi;
//  - kunlik kirish (va boshqa avtomatik topshiriqlar) bonusi: seriya "bugun kirdi" deb yozilgan, kirish voqeasi va
//    coin esa yozilmagan (o'sha kuni qayta urinilmasdi).
// Har bir mukofot o'zining coin kaliti bilan beriladi — kim allaqachon olgan bo'lsa, ikkinchi marta olmaydi.
// Kunlik cron oxirgi 2 kun uchun ishlatadi (o'zini o'zi tiklash).

const DAY_MS = 86_400_000;

export interface RecoveryResult {
  refunds: number;
  attendance: number;
  questCoins: number;
  logins: number;
  liveGames: number;
  livePrizes: number;
  quizCoins: number;
  quizPlaces: number;
}

/** Allaqachon berilgan kalitlar (bitta so'rov bilan) */
async function existingKeys(keys: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (let i = 0; i < keys.length; i += 500) {
    const rows = await CoinLedger.find({ idempotencyKey: { $in: keys.slice(i, i + 500) } }).select("idempotencyKey").lean();
    for (const r of rows) if (r.idempotencyKey) out.add(r.idempotencyKey);
  }
  return out;
}

async function recoverLiveGames(since: Date): Promise<number> {
  const games = await LiveGame.find({ status: "finished", rewardedAt: null, finishedAt: { $gte: since } }).select("_id").limit(200).lean();
  let n = 0;
  for (const g of games) {
    try {
      if (await rewardFinishedGame(g._id)) n++;
    } catch (error) {
      console.error("Coin recovery (live game) error:", error);
    }
  }
  return n;
}

async function recoverLivePrizes(since: Date): Promise<number> {
  const players = await LiveGamePlayer.find({ prizes: { $elemMatch: { openedAt: { $gte: since }, coins: { $gt: 0 } } } })
    .select("gameId studentId prizes")
    .limit(2000)
    .lean();
  const items = players.flatMap((p) =>
    (p.prizes ?? [])
      .filter((x) => x.openedAt && new Date(x.openedAt) >= since && (x.coins ?? 0) > 0)
      .map((x) => ({ p, x, key: `live-prize:${p.gameId}:${p.studentId}:${x.round}` }))
  );
  const have = await existingKeys(items.map((i) => i.key));
  let n = 0;
  for (const { p, x, key } of items) {
    if (have.has(key)) continue;
    const reason = x.kind === "box" ? "Jonli o'yinda Super priz qutisi" : "Jonli o'yinda Super baraban";
    const r = await awardCoins({
      studentId: p.studentId,
      coin: x.coins,
      xp: 0,
      type: "bonus",
      description: `${reason}: +${x.coins} coin`,
      referenceId: p.gameId,
      idempotencyKey: key,
      notifyReason: reason,
    });
    if (r.ok && r.applied) n++;
  }
  return n;
}

/** Shu paytdan boshlab dars testi har to'g'ri javobga emas, yakunlanganda mukofot beradi (oldingilar eski qoida bilan berilgan) */
export const QUIZ_FINISH_SINCE = new Date("2026-12-17T15:00:00+05:00");

async function recoverQuizCoins(since: Date): Promise<number> {
  const { gamification: s } = await getAppSettings();
  if (!s.enabled || s.quizFinishCoins <= 0) return 0;
  const from = since > QUIZ_FINISH_SINCE ? since : QUIZ_FINISH_SINCE;
  const subs = await QuizSubmission.find({ submittedAt: { $gte: from } })
    .select("studentId quizId answers submittedAt")
    .limit(5000)
    .lean();
  if (subs.length === 0) return 0;
  const quizzes = await Quiz.find({ _id: { $in: [...new Set(subs.map((x) => String(x.quizId)))] } })
    .select("questions._id")
    .lean();
  const sizeOf = new Map(quizzes.map((q) => [String(q._id), q.questions?.length ?? 0]));
  const items = subs.map((sub) => ({
    studentId: String(sub.studentId),
    day: dayKey(sub.submittedAt ?? new Date()),
    key: quizFinishKey(sub.studentId, sub.quizId),
    correct: (sub.answers ?? []).filter((a) => a.isCorrect).length,
    total: sizeOf.get(String(sub.quizId)) ?? 0,
  }));
  const have = await existingKeys([...new Set(items.map((i) => i.key))]);
  // Kunlik chegara — topshirilgan KUN bo'yicha (bugungi emas)
  const usedOn = new Map<string, number>();
  const used = async (studentId: string, day: string) => {
    const k = `${studentId}:${day}`;
    if (!usedOn.has(k)) {
      const dayStart = dateFromKey(day);
      const [row] = await CoinLedger.aggregate<{ sum: number }>([
        { $match: { studentId: new mongoose.Types.ObjectId(studentId), type: "quiz", amount: { $gt: 0 }, createdAt: { $gte: dayStart, $lt: new Date(dayStart.getTime() + DAY_MS) }, idempotencyKey: { $not: /^quiz-place:/ } } },
        { $group: { _id: null, sum: { $sum: "$amount" } } },
      ]);
      usedOn.set(k, row?.sum ?? 0);
    }
    return usedOn.get(k)!;
  };
  let n = 0;
  const done = new Set<string>();
  for (const it of items) {
    if (have.has(it.key) || done.has(it.key)) continue;
    done.add(it.key);
    const coins = Math.min(quizFinishReward(s.quizFinishCoins, it.correct, it.total), Math.max(0, s.quizDailyCap - (await used(it.studentId, it.day))));
    if (coins <= 0) continue;
    const r = await awardCoins({
      studentId: it.studentId,
      coin: coins,
      type: "quiz",
      description: `Test yakunlandi: ${it.correct}/${it.total} to'g'ri`,
      idempotencyKey: it.key,
    });
    if (r.ok && r.applied) {
      n += coins;
      usedOn.set(`${it.studentId}:${it.day}`, (usedOn.get(`${it.studentId}:${it.day}`) ?? 0) + coins);
    }
  }
  return n;
}

async function recoverQuizPlaces(since: Date): Promise<number> {
  const quizzes = await Quiz.find({ placesAwardedAt: { $gte: since } }).select("_id lessonId title").lean();
  if (quizzes.length === 0) return 0;
  const lessons = await Lesson.find({ _id: { $in: quizzes.map((q) => q.lessonId) } }).select("title").lean();
  const titleOf = new Map(lessons.map((l) => [l._id.toString(), l.title]));
  let n = 0;
  for (const quiz of quizzes) {
    const winners = await QuizSubmission.find({ quizId: quiz._id, "game.score": { $gt: 0 } })
      .select("studentId")
      .sort({ "game.score": -1, "game.finishedAt": 1 })
      .limit(QUIZ_PLACE_COINS.length)
      .lean();
    for (const [i, w] of winners.entries()) {
      const r = await awardCoins({
        studentId: w.studentId,
        coin: QUIZ_PLACE_COINS[i],
        type: "quiz",
        description: `«${quiz.title}» testi reytingida ${i + 1}-o'rin`,
        referenceId: quiz._id,
        idempotencyKey: `quiz-place:${quiz._id}:${w.studentId}`,
        notifyReason: `«${titleOf.get(String(quiz.lessonId)) ?? quiz.title}» darsi testi reytingida ${i + 1}-o'rin`,
      });
      if (r.ok && r.applied) n++;
    }
  }
  return n;
}

/**
 * O'quvchi ochgan, lekin BOSHLANMAGAN (coin yetmagan, egasi bekor qilgan, vaqti tugagan) o'yinlar: qo'shilgan coinlar
 * qaytarilmay qolgan bo'lsa — qaytariladi. Ustoz "coinsiz to'xtatish"ni tanlagan o'yinlar qaytarilmaydi.
 */
async function recoverRefunds(since: Date): Promise<number> {
  const games = await LiveGame.find({
    studentGame: true,
    status: "finished",
    refundedAt: null,
    noRefund: { $ne: true },
    index: -1,
    finishedAt: { $gte: since },
    "contributions.0": { $exists: true },
  })
    .select("_id contributions")
    .limit(500)
    .lean();
  let n = 0;
  for (const g of games) n += await refundStudentGame(g, "o'yin boshlanmadi");
  return n;
}

/**
 * Davomat: "kelgan"/"kechikkan" deb belgilangan, lekin coini qoidadagidan kam tushgan yozuvlar — farqi beriladi.
 * "Kelmagan"larga orqaga qarab jarima QO'LLANMAYDI (ba'zilari xato tufayli davomatdan o'ta olmagan bo'lishi mumkin).
 */
async function recoverAttendance(since: Date): Promise<number> {
  const sessions = await AttendanceSession.find({ $or: [{ date: { $gte: since } }, { createdAt: { $gte: since } }] }).limit(500);
  let n = 0;
  for (const session of sessions) {
    const rules = coinRulesOf(session);
    const records = await AttendanceRecord.find({ sessionId: session._id, status: { $in: ["present", "late"] } });
    for (const record of records) {
      const target = recordTarget(rules, record, true).coins;
      if (target <= 0 || (record.coinsAwarded ?? 0) >= target) continue;
      try {
        const moved = await settleRecordCoins(session, record, { silent: true, description: "Dars davomati uchun (qayta hisoblandi)" });
        if (moved > 0) n++;
      } catch (error) {
        console.error("Coin recovery (attendance) error:", error);
      }
    }
  }
  return n;
}

/** Topshiriq yozilgan (approved), lekin coini tushmagan */
async function recoverQuestCoins(since: Date): Promise<number> {
  const subs = await QuestSubmission.find({ auto: true, status: "approved", submittedAt: { $gte: since }, $or: [{ coins: { $gt: 0 } }, { xp: { $gt: 0 } }] })
    .select("questId studentId periodKey coins xp")
    .limit(5000)
    .lean();
  if (subs.length === 0) return 0;
  const keyOf = (x: (typeof subs)[number]) => `quest:auto:${x.questId}:${x.studentId}:${x.periodKey}`;
  const have = await existingKeys(subs.map(keyOf));
  const missing = subs.filter((x) => !have.has(keyOf(x)));
  if (missing.length === 0) return 0;
  const quests = await Quest.find({ _id: { $in: [...new Set(missing.map((x) => String(x.questId)))] } }).select("title autoRule").lean();
  const byId = new Map(quests.map((q) => [String(q._id), q]));
  let n = 0;
  for (const x of missing) {
    const q = byId.get(String(x.questId));
    if (!q) continue;
    const r = await awardCoins({
      studentId: x.studentId,
      coin: x.coins ?? 0,
      xp: x.xp ?? 0,
      type: q.autoRule?.kind === "login" ? "login" : "quest",
      referenceId: q._id,
      description: `Topshiriq: ${q.title}`,
      idempotencyKey: keyOf(x),
    });
    if (r.ok && r.applied) n++;
  }
  return n;
}

/**
 * Kirgan, lekin kirish voqeasi yozilmagan o'quvchilar (seriya bo'yicha aniqlanadi): voqea yoziladi va o'sha kunning
 * kirish topshiriqlari beriladi. Bugun uchun — barcha avtomatik topshiriqlar qayta tekshiriladi.
 */
async function recoverLogins(since: Date, now: Date): Promise<number> {
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - DAY_MS));
  const days = [today, ...(dateFromKey(yesterday).getTime() + DAY_MS > since.getTime() ? [yesterday] : [])];
  const students = await User.find({ role: "student", "streak.lastDayKey": { $in: days } }).select("streak").lean();
  if (students.length === 0) return 0;
  // Kim qaysi kuni kirgan: oxirgi kirish kuni; bugun kirib seriyasi 2+ bo'lsa — kecha ham kirgan
  const visits: { id: mongoose.Types.ObjectId; day: string }[] = [];
  for (const u of students) {
    const last = u.streak?.lastDayKey;
    if (!last) continue;
    visits.push({ id: u._id, day: last });
    if (last === today && days.includes(yesterday) && (u.streak?.current ?? 0) >= 2) visits.push({ id: u._id, day: yesterday });
  }
  const events = await ActivityEvent.find({ kind: "login", dayKey: { $in: days }, studentId: { $in: students.map((u) => u._id) } })
    .select("studentId dayKey")
    .lean();
  const seen = new Set(events.map((e) => `${e.studentId}:${e.dayKey}`));
  const lost = visits.filter((v) => !seen.has(`${v.id}:${v.day}`));
  if (lost.length === 0) return 0;
  const { gamification } = await getAppSettings();
  if (!gamification.enabled) return 0;
  const loginQuests = await Quest.find({ status: "published", isActive: true, verify: "auto", repeat: "daily", "autoRule.kind": "login" });
  let n = 0;
  for (const v of lost) {
    try {
      await ActivityEvent.create({ studentId: v.id, kind: "login", dayKey: v.day, ref: "" });
    } catch (error) {
      if ((error as { code?: number })?.code !== 11000) throw error;
    }
    if (v.day === today) {
      n += await evaluateAutoQuests(v.id, gamification);
      continue;
    }
    const scope = await loadStudentScope(v.id);
    if (!scope) continue;
    for (const q of loginQuests) {
      if (!questOpen(q) || !questVisibleTo(q, scope)) continue;
      if (await completeAutoQuest(q, scope._id, scope.groupId, undefined, `d:${v.day}`)) n++;
    }
  }
  return n;
}

/** `since` dan beri berilmay qolgan coinlarni beradi (takror ishga tushirish xavfsiz) */
export async function recoverLostCoins(since: Date, opts: { refundsSince?: Date } = {}): Promise<RecoveryResult> {
  await connectToDatabase();
  const safe = async (name: string, f: () => Promise<number>) => {
    try {
      return await f();
    } catch (error) {
      console.error(`Coin recovery (${name}) error:`, error);
      return 0;
    }
  };
  return {
    // Avval kirishlar (yangi topshiriq yozuvlari), keyin coini tushmagan topshiriqlar
    refunds: await safe("refunds", () => recoverRefunds(opts.refundsSince ?? since)),
    attendance: await safe("attendance", () => recoverAttendance(since)),
    logins: await safe("logins", () => recoverLogins(since, new Date())),
    questCoins: await safe("quest coins", () => recoverQuestCoins(since)),
    liveGames: await safe("live games", () => recoverLiveGames(since)),
    livePrizes: await safe("live prizes", () => recoverLivePrizes(since)),
    quizCoins: await safe("quiz coins", () => recoverQuizCoins(since)),
    quizPlaces: await safe("quiz places", () => recoverQuizPlaces(since)),
  };
}

/**
 * Bir martalik tiklash (kalit bo'yicha): deploydan keyin ishga tushadi, ikki nusxadan faqat bittasi bajaradi.
 * 2026-12-02: baza uzilishi tufayli server nusxasi coin berishni to'xtatgan edi — 30-noyabrdan beri yo'qolganlari beriladi.
 */
export const ONE_TIME_RECOVERY_KEY = "coin-recovery-2026-12-02b";
export async function runOneTimeCoinRecovery(key = ONE_TIME_RECOVERY_KEY, since = new Date("2026-11-30T00:00:00+05:00")): Promise<RecoveryResult | null> {
  await connectToDatabase();
  const { MaintenanceRun } = await import("@/lib/db/models/maintenance-run.model");
  const { ensureInit } = await import("@/lib/db/ensure-init");
  await ensureInit(MaintenanceRun);
  try {
    await MaintenanceRun.create({ key, at: new Date() });
  } catch (error) {
    if ((error as { code?: number })?.code === 11000) return null;
    throw error;
  }
  // Boshlanmagan o'yinlar qaytarimi uzoqroq davr uchun ham xavfsiz (faqat qaytarilmaganlari, har kimga bir marta)
  const result = await recoverLostCoins(since, { refundsSince: new Date(Math.min(since.getTime(), Date.parse("2026-11-01T00:00:00+05:00"))) });
  await MaintenanceRun.updateOne({ key }, { $set: { result } });
  console.log("Coin recovery done:", JSON.stringify(result));
  return result;
}
