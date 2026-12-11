import mongoose from "mongoose";
import { AttendanceSession, type IAttendanceSession } from "@/lib/db/models/attendance-session.model";
import { AttendanceRecord, type AttendanceMethod, type AttendanceStatus, type IAttendanceRecord } from "@/lib/db/models/attendance-record.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { coinRulesOf, type AttendanceCoinRules } from "@/lib/attendance-status";
import { attendanceXp, checkInReward, ladderAmount, rulesFromSettings } from "@/lib/attendance/settings";
import { getAppSettings } from "@/lib/settings";
import { addDaysToKey, dateFromKey, isValidSchedule, toDateKey, type GroupSchedule } from "@/lib/schedule";
import { notify } from "@/lib/notifications/notify";
import { Penalty } from "@/lib/db/models/penalty.model";
import { ensurePenalty } from "@/lib/penalties";
import { syncLevel } from "@/lib/gamification/award";

// Davomatning coin hisobi va sessiyani yakunlash. Server action'lar va cron shu yerdan foydalanadi
// (bu fayl "use server" emas — funksiyalarni brauzerdan chaqirib bo'lmaydi).

type SessionLike = Pick<IAttendanceSession, "_id" | "groupId" | "date" | "coinRules" | "defaultCoinsReward" | "finalizedAt">;

const REASONS: Record<AttendanceStatus, string> = {
  present: "Darsga kelgani uchun",
  late: "Darsga kechikib kelgani uchun",
  excused: "Davomat «sababli» deb belgilandi",
  absent: "Darsga sababsiz kelmagani uchun",
};

/** Kelmaganlarga jarima qo'llanadigan holatmi (eski, qoidasiz sessiyalarda jarima yo'q — doim "yakunlangan") */
export function isSessionFinalized(session: Pick<IAttendanceSession, "coinRules" | "finalizedAt">): boolean {
  return !session.coinRules || Boolean(session.finalizedAt);
}

export async function recomputeSummary(sessionId: string | mongoose.Types.ObjectId) {
  const counts = await AttendanceRecord.aggregate<{ _id: AttendanceStatus; n: number }>([
    { $match: { sessionId: new mongoose.Types.ObjectId(String(sessionId)) } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  const summary = {
    totalPresent: by.present ?? 0,
    totalLate: by.late ?? 0,
    totalExcused: by.excused ?? 0,
    totalAbsent: by.absent ?? 0,
  };
  await AttendanceSession.updateOne({ _id: sessionId }, { $set: { summary } });
  return summary;
}

/** Manfiy o'zgarish balansni 0 dan pastga tushirmaydi */
function clampDelta(delta: number, balance: number): number {
  return delta < 0 ? Math.max(delta, -Math.max(balance, 0)) : delta;
}

/**
 * XP — yozuv ta'siriga teng: kelgani uchun mukofot XP beradi, sababsiz qoldirish jarimasi XP ni ham kamaytiradi
 * (0 dan pastga emas). Holat o'zgarsa yoki bekor qilinsa — yozuvdagi `xpDelta` bo'yicha aynan qaytariladi.
 */

async function moveCoins(
  studentId: string | mongoose.Types.ObjectId,
  wantTotal: number,
  wantBalance: number,
  /** XP o'zgarishi (jarimada manfiy; 0 dan pastga tushmaydi) */
  wantXp = 0
): Promise<{ dTotal: number; dBalance: number; dXp: number; totalAfter?: number; balanceAfter?: number }> {
  if (wantTotal === 0 && wantBalance === 0 && wantXp === 0) return { dTotal: 0, dBalance: 0, dXp: 0 };
  const user = await User.findById(studentId).select("totalCoins spendableBalance xp").lean();
  if (!user) return { dTotal: 0, dBalance: 0, dXp: 0 };
  const dTotal = clampDelta(wantTotal, user.totalCoins ?? 0);
  const dBalance = clampDelta(wantBalance, user.spendableBalance ?? 0);
  const dXp = clampDelta(wantXp, user.xp ?? 0);
  if (dTotal === 0 && dBalance === 0 && dXp === 0) return { dTotal: 0, dBalance: 0, dXp: 0 };
  const updated = await User.findByIdAndUpdate(
    studentId,
    { $inc: { totalCoins: dTotal, spendableBalance: dBalance, xp: dXp } },
    { returnDocument: "after" }
  );
  if (dXp > 0) await syncLevel(studentId);
  return { dTotal, dBalance, dXp, totalAfter: updated?.totalCoins, balanceAfter: updated?.spendableBalance };
}

/**
 * Yozuv hozirgi holatida qancha coin va XP olishi kerak (jarimadan tashqari).
 * QR/kod bilan kelganda vaqtga qarab belgilangan mukofot (`reward`) holati o'zgarmaguncha amal qiladi.
 */
export function recordTarget(
  rules: AttendanceCoinRules,
  record: Pick<IAttendanceRecord, "status" | "reward">,
  finalized: boolean
): { coins: number; xp: number } {
  // Yakunlanmagan darsda "kelmagan" hali jarima emas: mentor belgilab bo'lguncha kutiladi
  if (record.status === "absent") return { coins: finalized ? rules.absent : Math.max(rules.absent, 0), xp: 0 };
  const reward = record.reward && record.reward.status === record.status ? record.reward : null;
  if (reward) return { coins: reward.coins, xp: Math.max(0, reward.xp) };
  const coins = rules[record.status];
  return { coins, xp: Math.max(0, attendanceXp(rules, record.status, coins)) };
}

/**
 * Yozuvning coin ta'sirini uning hozirgi holatiga moslaydi.
 * Yozuv o'zining haqiqiy ta'sirini saqlaydi (`coinsAwarded`, `balanceDelta`), shuning uchun holat necha marta
 * o'zgartirilmasin, coin yig'ilib ketmaydi va jarima bekor qilinganda aynan olingan miqdor qaytadi.
 */
export async function settleRecordCoins(
  session: SessionLike,
  record: IAttendanceRecord,
  opts: { silent?: boolean; description?: string } = {}
): Promise<number> {
  const rules = coinRulesOf(session);
  const finalized = isSessionFinalized(session);
  // Yakunlangan darsda sababsiz kelmaganga oy ichidagi zinapoya: −50 / −100 (tartib birinchi qo'llanganda belgilanadi)
  const penalized = record.status === "absent" && finalized && Boolean(rules.absentLadder);
  const penaltyRes = penalized
    ? await ensurePenalty({ studentId: record.studentId, kind: "absence", refId: session._id, at: session.date, ladder: rules.ladder })
    : null;
  const { coins: target, xp: xpTarget } = penaltyRes
    ? { coins: -penaltyRes.penalty.wanted, xp: 0 }
    : recordTarget(rules, record, finalized);
  const prevTotal = record.coinsAwarded ?? 0;
  const prevBalance = record.balanceDelta ?? prevTotal;
  // XP faqat mukofotda (kelgan/kechikkan); jarima (kelmagan) XP ga tegmaydi — avval olingan bo'lsa, qaytariladi
  const prevXp = record.xpDelta ?? Math.max(prevTotal, 0);

  const moved = await moveCoins(record.studentId, target - prevTotal, target - prevBalance, xpTarget - prevXp);
  record.coinsAwarded = prevTotal + moved.dTotal;
  record.balanceDelta = prevBalance + moved.dBalance;
  record.xpDelta = prevXp + moved.dXp;
  await record.save();

  const amount = moved.dTotal || moved.dBalance;
  const reason = penaltyRes?.penalty.reason ?? REASONS[record.status];
  if (penaltyRes) {
    const applied = Math.max(-(record.balanceDelta ?? 0), 0);
    if (applied !== penaltyRes.penalty.applied) {
      await Penalty.updateOne({ _id: penaltyRes.penalty._id }, { $set: { applied } });
    }
  } else if (!penalized) {
    // "Kelmagan" boshqa holatga o'zgardi (masalan, sababli): jarima yozuvi ham bekor
    await Penalty.deleteOne({ kind: "absence", refId: session._id, studentId: record.studentId });
  }

  if (amount !== 0 || moved.dXp !== 0) {
    await CoinLedger.create({
      studentId: record.studentId,
      amount,
      xp: moved.dXp,
      type: amount > 0 ? "attendance" : penaltyRes ? "penalty" : "adjustment",
      referenceId: session._id,
      description: opts.description ?? reason,
      balanceAfter: moved.totalAfter,
    });
  }
  if (!opts.silent && penaltyRes?.created) {
    // Yangi jarima haqida doim xabar: balansda coin bo'lmasa ham (olingan miqdor kamroq bo'lishi mumkin)
    const penalty = penaltyRes.penalty;
    const balance = moved.balanceAfter ?? (await User.findById(record.studentId).select("spendableBalance").lean())?.spendableBalance;
    notify(record.studentId, "coins_changed", {
      amount,
      reason,
      balance,
      penalty: { wanted: penalty.wanted, no: penalty.no, next: rules.ladder?.length ? ladderAmount(rules.ladder, penalty.no + 1) : undefined },
    });
  } else if (!opts.silent && amount !== 0) {
    notify(record.studentId, "coins_changed", { amount, reason, balance: moved.balanceAfter });
  }
  return amount;
}

/** O'quvchining shu darsdagi holatini o'rnatadi (yozuv bo'lmasa yaratadi) va coinni moslaydi */
export async function applyAttendanceStatus(
  session: SessionLike,
  studentId: string | mongoose.Types.ObjectId,
  status: AttendanceStatus,
  opts: { notes?: string; method?: AttendanceMethod; silent?: boolean } = {}
): Promise<{ oldStatus: AttendanceStatus | null; coinDelta: number }> {
  let record = await AttendanceRecord.findOne({ sessionId: session._id, studentId });
  const oldStatus = record?.status ?? null;

  if (!record) {
    record = await AttendanceRecord.create({
      sessionId: session._id,
      studentId,
      groupId: session.groupId,
      status,
      method: opts.method ?? "manual",
      markedAt: new Date(),
      coinsAwarded: 0,
      balanceDelta: 0,
      notes: opts.notes,
    });
  } else {
    if (opts.notes !== undefined) record.notes = opts.notes;
    // Holat o'zgarmagan bo'lsa coin qayta hisoblanmaydi (faqat izoh saqlanadi)
    if (oldStatus === status) {
      await record.save();
      return { oldStatus, coinDelta: 0 };
    }
    record.status = status;
  }

  const coinDelta = await settleRecordCoins(session, record, { silent: opts.silent });
  return { oldStatus, coinDelta };
}

/** Mentor sozlamasidagi joriy davomat qoidasi (yangi ochiladigan dars uchun "surat") */
export async function currentAttendanceRules(at: Date = new Date()): Promise<AttendanceCoinRules> {
  return rulesFromSettings((await getAppSettings()).attendance, at);
}

/** Darsning boshlanish vaqti: guruh jadvali bo'yicha; jadval bo'lmasa — sessiya ochilgan vaqt */
export function lessonStartOf(
  session: Pick<IAttendanceSession, "date" | "startTime">,
  schedule: Partial<GroupSchedule> | null | undefined
): Date {
  return isValidSchedule(schedule) ? dateFromKey(toDateKey(session.date), schedule.startTime) : new Date(session.startTime);
}

/** QR/kod bilan kelgan o'quvchining holati va mukofoti (dars boshlanganidan necha daqiqa o'tganiga qarab) */
export async function checkInRewardFor(
  session: Pick<IAttendanceSession, "groupId" | "date" | "startTime" | "coinRules" | "defaultCoinsReward">,
  at: Date = new Date()
) {
  const rules = coinRulesOf(session);
  if (!rules.lateAfterMin && !rules.tiers?.length) return checkInReward(rules, null, at);
  const group = await Group.findById(session.groupId).select("schedule").lean();
  return checkInReward(rules, lessonStartOf(session, group?.schedule), at);
}

// Dars tugaganidan keyin sessiya shuncha vaqt ochiq qolishi mumkin
const CLOSE_GRACE_MS = 30 * 60 * 1000;
// Jadvali yo'q guruhda sessiya eng ko'pi bilan shuncha ochiq turadi (dars shu vaqtda tugagan hisoblanadi)
const MAX_OPEN_MS = 3 * 60 * 60 * 1000;

/** Darsning tugash vaqti: guruh jadvali bo'yicha; jadval bo'lmasa — boshlanganidan 3 soat keyin */
export function lessonEndOf(
  session: Pick<IAttendanceSession, "date" | "startTime">,
  schedule: Partial<GroupSchedule> | null | undefined
): Date {
  return isValidSchedule(schedule)
    ? dateFromKey(toDateKey(session.date), schedule.endTime)
    : new Date(new Date(session.startTime).getTime() + MAX_OPEN_MS);
}

/** Sessiya guruhining jadvali bo'yicha dars tugash vaqti */
export async function lessonEndForSession(session: Pick<IAttendanceSession, "groupId" | "date" | "startTime">): Promise<Date> {
  const group = await Group.findById(session.groupId).select("schedule").lean();
  return lessonEndOf(session, group?.schedule);
}

/** Belgilanmagan o'quvchilarga "kelmagan" yozuvi (jarimasiz — jarimani `finalizeSession` qo'llaydi) */
async function markMissingAsAbsent(session: Pick<IAttendanceSession, "_id" | "groupId">, at: Date) {
  const [students, existing] = await Promise.all([
    User.find({ groupId: session.groupId, role: "student" }).select("_id").lean(),
    AttendanceRecord.find({ sessionId: session._id }).select("studentId").lean(),
  ]);
  const marked = new Set(existing.map((r) => r.studentId.toString()));
  const missing = students.filter((st) => !marked.has(st._id.toString()));
  if (missing.length > 0) {
    await AttendanceRecord.insertMany(
      missing.map((st) => ({
        sessionId: session._id,
        studentId: st._id,
        groupId: session.groupId,
        status: "absent",
        method: "manual",
        markedAt: at,
        coinsAwarded: 0,
        balanceDelta: 0,
      })),
      { ordered: false }
    ).catch((error) => {
      // Parallel belgilash bilan to'qnashuv (unikal indeks) — mavjud yozuv ustun turadi
      if ((error as { code?: number })?.code !== 11000) throw error;
    });
  }
}

/**
 * Darsni yakunlaydi: belgilanmagan o'quvchilar "kelmagan" bo'ladi va kelmaganlarga jarima qo'llanadi.
 * Bir sessiya uchun faqat bir marta ishlaydi.
 */
export async function finalizeSession(sessionId: string | mongoose.Types.ObjectId): Promise<boolean> {
  const now = new Date();
  const session = await AttendanceSession.findOneAndUpdate(
    { _id: sessionId, finalizedAt: null },
    { $set: { finalizedAt: now } },
    { returnDocument: "after" }
  );
  if (!session) return false;

  await markMissingAsAbsent(session, now);

  const absent = await AttendanceRecord.find({ sessionId: session._id, status: "absent" });
  for (const record of absent) {
    // Bitta o'quvchidagi xato qolganlarini to'xtatmasin
    await settleRecordCoins(session, record).catch((error) => console.error("finalizeSession settle error:", error));
  }
  await recomputeSummary(session._id);
  return true;
}

/**
 * Ochiq sessiyani yopadi. Belgilanmaganlar darhol "kelmagan" bo'ladi, lekin jarima dars tugagach qo'llanadi:
 * dars boshida yopilgan sessiyadan keyin kechikib kelgan o'quvchidan coin olinib, keyin qaytarilmasin.
 */
export async function closeSession(sessionId: string | mongoose.Types.ObjectId, actorId?: string, now: Date = new Date()): Promise<boolean> {
  const closed = await AttendanceSession.findOneAndUpdate(
    { _id: sessionId, status: "active" },
    { $set: { status: "closed", endTime: now } },
    { returnDocument: "after" }
  );
  if (!closed) return false;
  if (now.getTime() >= (await lessonEndForSession(closed)).getTime()) {
    await finalizeSession(closed._id);
  } else {
    await markMissingAsAbsent(closed, now);
  }
  const summary = await recomputeSummary(closed._id);
  await AuditLog.create({
    actorId: actorId ?? closed.mentorId,
    action: "CLOSE_ATTENDANCE",
    details: { sessionId: closed._id.toString(), summary, auto: !actorId },
  });
  return true;
}

/**
 * Mentor yopishni unutgan sessiyalar: dars tugaganidan 30 daqiqa o'tgach yoki ertasi kuni avtomatik yopiladi.
 * Dars tugashidan oldin yopilgan sessiyalarda kelmaganlarga jarima ham shu yerda (dars tugagach) qo'llanadi.
 */
export async function closeExpiredSessions(now: Date = new Date()): Promise<number> {
  const active = await AttendanceSession.find({ status: "active" }).select("groupId date startTime").lean();
  let closed = 0;
  if (active.length > 0) {
    const groups = await Group.find({ _id: { $in: active.map((s) => s.groupId) } }).select("schedule").lean();
    const scheduleOf = new Map(groups.map((g) => [g._id.toString(), g.schedule]));
    const todayKey = toDateKey(now);

    for (const s of active) {
      const schedule = scheduleOf.get(s.groupId.toString());
      const expiresAt = lessonEndOf(s, schedule).getTime() + (isValidSchedule(schedule) ? CLOSE_GRACE_MS : 0);
      if (toDateKey(s.date) !== todayKey || now.getTime() > expiresAt) {
        // Bitta darsdagi xato boshqa darslarni yopishni to'xtatmasin
        if (await closeSession(s._id, undefined, now).catch((error) => (console.error("closeSession error:", error), false))) closed++;
      }
    }
  }
  await finalizeEndedSessions(now);
  return closed;
}

/**
 * Dars tugashidan oldin yopilgan (QR) sessiyalar: dars tugagach kelmaganlarga jarima qo'llanadi.
 * Qo'lda kiritilgan darslar bunga kirmaydi — ularni mentor "Yakunlash" bilan o'zi yakunlaydi.
 */
export async function finalizeEndedSessions(now: Date = new Date()): Promise<number> {
  const waiting = await AttendanceSession.find({
    status: "closed",
    finalizedAt: null,
    coinRules: { $ne: null },
    isManual: { $ne: true },
  })
    .select("groupId date startTime")
    .lean();
  if (waiting.length === 0) return 0;

  const groups = await Group.find({ _id: { $in: waiting.map((s) => s.groupId) } }).select("schedule").lean();
  const scheduleOf = new Map(groups.map((g) => [g._id.toString(), g.schedule]));
  let finalized = 0;
  for (const s of waiting) {
    if (now.getTime() < lessonEndOf(s, scheduleOf.get(s.groupId.toString())).getTime()) continue;
    if (await finalizeSession(s._id).catch((error) => (console.error("finalizeSession error:", error), false))) finalized++;
  }
  return finalized;
}

/** Guruhning shu kundagi sessiyasi (bo'lsa) */
export function findSessionOnDay(groupId: string | mongoose.Types.ObjectId, dateKey: string) {
  return AttendanceSession.findOne({
    groupId,
    date: { $gte: dateFromKey(dateKey), $lt: dateFromKey(addDaysToKey(dateKey, 1)) },
  }).sort({ status: 1, createdAt: 1 });
}

/**
 * Sessiyani butunlay o'chiradi: har bir yozuv bergan/olgan coin qaytariladi, yozuvlar va sessiya o'chiriladi.
 * O'quvchilarga xabar yuborilmaydi.
 */
export async function deleteSessionWithCoins(sessionId: string | mongoose.Types.ObjectId): Promise<{ records: number; reverted: number } | null> {
  const session = await AttendanceSession.findById(sessionId);
  if (!session) return null;

  const records = await AttendanceRecord.find({ sessionId: session._id });
  let reverted = 0;
  for (const record of records) {
    const total = record.coinsAwarded ?? 0;
    const balance = record.balanceDelta ?? total;
    const xp = record.xpDelta ?? Math.max(total, 0);
    const moved = await moveCoins(record.studentId, -total, -balance, -xp);
    const amount = moved.dTotal || moved.dBalance;
    if (amount !== 0 || moved.dXp !== 0) {
      reverted++;
      await CoinLedger.create({
        studentId: record.studentId,
        amount,
        xp: moved.dXp,
        type: "adjustment",
        referenceId: session._id,
        description: "Davomat o'chirildi — coin qayta hisoblandi",
        balanceAfter: moved.totalAfter,
      });
    }
  }
  await AttendanceRecord.deleteMany({ sessionId: session._id });
  await Penalty.deleteMany({ kind: "absence", refId: session._id });
  await AttendanceSession.deleteOne({ _id: session._id });
  return { records: records.length, reverted };
}

/**
 * Arxivdan tiklangan sessiya uchun: o'chirilganda qaytarib olingan coinlar o'quvchilarga qayta beriladi
 * (jarimalar qayta olinadi). Yozuv haqiqatda ko'chgan miqdorni saqlaydi.
 */
export async function reapplySessionCoins(
  sessionId: string | mongoose.Types.ObjectId,
  studentIds: Array<string | mongoose.Types.ObjectId>
): Promise<number> {
  const records = await AttendanceRecord.find({ sessionId, studentId: { $in: studentIds } });
  let applied = 0;
  for (const record of records) {
    const total = record.coinsAwarded ?? 0;
    const balance = record.balanceDelta ?? total;
    const xp = record.xpDelta ?? Math.max(total, 0);
    const moved = await moveCoins(record.studentId, total, balance, xp);
    if (moved.dTotal !== total || moved.dBalance !== balance || moved.dXp !== xp) {
      record.coinsAwarded = moved.dTotal;
      record.balanceDelta = moved.dBalance;
      record.xpDelta = moved.dXp;
      await record.save();
    }
    const amount = moved.dTotal || moved.dBalance;
    if (amount === 0) continue;
    applied++;
    await CoinLedger.create({
      studentId: record.studentId,
      amount,
      xp: moved.dXp,
      type: "adjustment",
      referenceId: record.sessionId,
      description: "Davomat arxivdan tiklandi — coin qayta hisoblandi",
      balanceAfter: moved.totalAfter,
    });
  }
  return applied;
}

/**
 * Eski qoidada (qatnashganga belgilangan mukofot, jarimasiz) olingan davomatni joriy qoidaga o'tkazadi:
 * har bir yozuvning coini qayta hisoblanadi (masalan kelgan +10 → +5, kelmagan 0 → −5).
 * O'quvchilarga xabar yuborilmaydi; o'zgarish coin tarixida ko'rinadi.
 */
export async function convertSessionToCurrentRules(sessionId: string | mongoose.Types.ObjectId): Promise<{ changed: number } | null> {
  const rules = await currentAttendanceRules();
  const session = await AttendanceSession.findOneAndUpdate(
    { _id: sessionId, coinRules: null, status: "closed" },
    { $set: { coinRules: rules, defaultCoinsReward: rules.present, finalizedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!session) return null;

  const records = await AttendanceRecord.find({ sessionId: session._id });
  let changed = 0;
  for (const record of records) {
    const amount = await settleRecordCoins(session, record, {
      silent: true,
      description: "Davomat yangi coin qoidasiga o'tkazildi",
    });
    if (amount !== 0) changed++;
  }
  return { changed };
}
