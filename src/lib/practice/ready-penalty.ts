import mongoose from "mongoose";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { MaintenanceRun } from "@/lib/db/models/maintenance-run.model";
import { deductClamped } from "@/lib/penalties";
import { notify } from "@/lib/notifications/notify";
import { compareUz } from "@/lib/sort-uz";
import { courseForGrade } from "./courses";
import { readinessOf } from "./ready-bonus";
import { getPracticeSettings } from "./settings";
import { READY_PENALTY, READY_QUARTER } from "./ready-tiers";
import type { PracticeCourseId } from "./types";

// «Testlar»: 2026-12-22 23:59:59 (Toshkent) da tayyorligi READY_PENALTY.pct (90%) dan past o'quvchilardan bir martalik
// −READY_PENALTY.coin (500). Aniq muddatda server taymeri (instrumentation-node) qo'llaydi, 5 daqiqalik cron — zaxira
// (MaintenanceRun kaliti); har o'quvchiga bir marta (idempotencyKey). Muddatgacha — «ITXiva» chatida ogohlantirish (warnReadyPenalty).
// Balans manfiyga tushmaydi — bori olinadi. O'quvchiga «ITXiva» chatidan sababi bilan xabar boradi.

export const readyPenaltyKey = (studentId: unknown) => `exam-ready-penalty:q${READY_QUARTER}:${studentId}`;
const RUN_KEY = `practice-ready-penalty:q${READY_QUARTER}:2026-12-22:${READY_PENALTY.pct}`;
/** Server uzoq ishlamay qolsa ham, muddatdan keyin shuncha vaqt ichida qo'llanadi (keyin — yo'q) */
const APPLY_WINDOW_MS = 3 * 86_400_000;

type Oid = mongoose.Types.ObjectId;

export interface ReadyPenaltyRow {
  studentId: string;
  name: string;
  group: string;
  readiness: number;
  balance: number;
  /** Olinadigan (yoki olingan) coin: READY_PENALTY.coin yoki balansdagi bori */
  coin: number;
}

/** Tayyorligi READY_PENALTY.pct dan past, hali jarima olmagan o'quvchilar (hech narsa o'zgarmaydi) */
export async function readyPenaltyCandidates(): Promise<ReadyPenaltyRow[]> {
  const groups = await Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: Oid; name: string; grade: number }[]>();
  const rows: ReadyPenaltyRow[] = [];
  for (const course of new Set(groups.map((g) => courseForGrade(g.grade)?.id).filter((c): c is PracticeCourseId => Boolean(c)))) {
    const gs = groups.filter((g) => courseForGrade(g.grade)?.id === course);
    const students = await User.find({ role: "student", groupId: { $in: gs.map((g) => g._id) } })
      .select("fullName groupId spendableBalance")
      .lean<{ _id: Oid; fullName: string; groupId: Oid; spendableBalance?: number }[]>();
    if (students.length === 0) continue;
    const ready = await readinessOf(students.map((s) => s._id), course);
    const done = new Set(
      (await CoinLedger.find({ idempotencyKey: { $in: students.map((s) => readyPenaltyKey(s._id)) } }).select("studentId").lean()).map((l) => String(l.studentId))
    );
    const groupName = new Map(gs.map((g) => [String(g._id), g.name]));
    for (const s of students) {
      const id = String(s._id);
      const pct = ready.get(id) ?? 0;
      if (pct >= READY_PENALTY.pct || done.has(id)) continue;
      const balance = Math.max(0, s.spendableBalance ?? 0);
      rows.push({ studentId: id, name: s.fullName, group: groupName.get(String(s.groupId)) ?? "", readiness: pct, balance, coin: Math.min(READY_PENALTY.coin, balance) });
    }
  }
  return rows.sort((a, b) => a.readiness - b.readiness || compareUz(a.group, b.group) || compareUz(a.name, b.name));
}

/** Bitta o'quvchiga jarima (bir marta). Olingan coin qaytadi; allaqachon olingan bo'lsa — null */
async function penalize(row: ReadyPenaltyRow): Promise<number | null> {
  const reason = `«Testlar»da tayyorlik ${READY_PENALTY.pct}% ga yetmagani uchun (${row.readiness}%)`;
  // Avval yozuv (unique kalit) — ikki nusxa bir vaqtda ishlasa ham coin bir marta olinadi
  let entry;
  try {
    entry = await CoinLedger.create({ studentId: row.studentId, amount: 0, xp: 0, type: "penalty", description: reason, idempotencyKey: readyPenaltyKey(row.studentId), balanceAfter: row.balance });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return null;
    throw err;
  }
  const { applied, balanceAfter } = await deductClamped(row.studentId, READY_PENALTY.coin);
  await CoinLedger.updateOne({ _id: entry._id }, { $set: { amount: -applied, balanceAfter } });
  notify(row.studentId, "coins_changed", { amount: -applied, reason, balance: balanceAfter });
  const { sendSystemDirect } = await import("@/lib/chat/direct");
  await sendSystemDirect(
    [row.studentId],
    `⚠️ «Testlar» bo'limida tayyorligingiz ${row.readiness}% — 22-dekabr 23:59:59 gacha ${READY_PENALTY.pct}% ga yetmadi, shuning uchun ${applied > 0 ? `−${applied} coin` : "jarima"} yozildi${
      applied < READY_PENALTY.coin ? ` (balansingizda ${applied} coin bor edi)` : ""
    }. Testlarni ishlashda davom eting: 100% ga yetsangiz +250 coin va +100 XP olasiz.`,
    { push: true }
  ).catch((error) => console.error("Ready penalty message error:", error));
  return applied;
}

/** Cron: muddat o'tgach bir marta qo'llaydi. Qo'llanmasa (vaqti emas, o'chirilgan yoki bajarilgan) — null */
export async function applyReadyPenalty(now: Date = new Date()): Promise<{ students: number; coins: number } | null> {
  const due = READY_PENALTY.deadline.getTime();
  if (now.getTime() <= due || now.getTime() > due + APPLY_WINDOW_MS) return null;
  if (await MaintenanceRun.exists({ key: RUN_KEY })) return null;
  if (!(await getPracticeSettings()).enabled) return null;
  const rows = await readyPenaltyCandidates();
  let students = 0;
  let coins = 0;
  for (const row of rows) {
    const applied = await penalize(row);
    if (applied === null) continue;
    students++;
    coins += applied;
  }
  await MaintenanceRun.updateOne({ key: RUN_KEY }, { $setOnInsert: { key: RUN_KEY, at: new Date(), result: { students, coins } } }, { upsert: true });
  return { students, coins };
}

/**
 * Muddatgacha ogohlantirish: tayyorligi 90% dan past har bir o'quvchiga «ITXiva» chatida shaxsiy xabar (hozirgi foizi bilan).
 * Ikki bosqich: e'lon (darhol) va oxirgi eslatma (21:00 dan keyin). Har bosqich bir marta (MaintenanceRun kaliti).
 */
export async function warnReadyPenalty(now: Date = new Date()): Promise<{ stage: string; students: number } | null> {
  const due = READY_PENALTY.deadline.getTime();
  if (now.getTime() > due) return null;
  if (!(await getPracticeSettings()).enabled) return null;
  const left = due - now.getTime();
  const stage = left <= 3 * 3_600_000 ? "final" : "announce";
  const claim = async (s: string) => (await MaintenanceRun.updateOne({ key: `${RUN_KEY}:warn:${s}` }, { $setOnInsert: { key: `${RUN_KEY}:warn:${s}`, at: new Date() } }, { upsert: true })).upsertedCount === 1;
  // Kech boshlansa — e'lon belgisi ham qo'yiladi (bir kunda ikki emas, bitta xabar)
  if (stage === "final") await claim("announce");
  if (!(await claim(stage))) return null;
  const rows = await readyPenaltyCandidates();
  if (rows.length === 0) return { stage, students: 0 };
  const { sendSystemDirect } = await import("@/lib/chat/direct");
  const hours = Math.max(1, Math.floor(left / 3_600_000));
  let students = 0;
  for (const r of rows) {
    const head = stage === "final" ? `⏰ Oxirgi ${hours} soat!` : "⚠️ Muhim: «Testlar» jarimasi o'zgardi";
    const text = `${head}

Bugun 22-dekabr soat 23:59:59 gacha «Testlar» bo'limida tayyorligingiz ${READY_PENALTY.pct}% ga yetmasa — −${READY_PENALTY.coin} coin jarima yoziladi.

Sizda hozir: ${r.readiness}%. Yana ${Math.max(0, READY_PENALTY.pct - r.readiness)}% kerak.

Hoziroq «Testlar» bo'limiga kiring va mashqlarni ishlang. Ertaga imtihon — bu sizga ham yordam beradi!`;
    students += await sendSystemDirect([r.studentId], text, { push: true }).catch((error) => {
      console.error("Ready penalty warning error:", error);
      return 0;
    });
  }
  return { stage, students };
}

export interface ReadyPenaltyView {
  pct: number;
  coin: number;
  deadline: string;
  /** Muddat o'tib, jarima qo'llanganmi */
  applied: { at: string; students: number; coins: number } | null;
  /** Hozir READY_PENALTY.pct dan past (muddatgacha — jarima oladiganlar ro'yxati) */
  rows: ReadyPenaltyRow[];
}

/** Mentor: kimlarga jarima tushadi (muddatgacha) yoki qo'llangan natija */
export async function readyPenaltyView(): Promise<ReadyPenaltyView> {
  const run = await MaintenanceRun.findOne({ key: RUN_KEY }).lean();
  const result = (run?.result ?? null) as { students: number; coins: number } | null;
  return {
    pct: READY_PENALTY.pct,
    coin: READY_PENALTY.coin,
    deadline: READY_PENALTY.deadline.toISOString(),
    applied: run ? { at: new Date(run.at).toISOString(), students: result?.students ?? 0, coins: result?.coins ?? 0 } : null,
    rows: run ? [] : await readyPenaltyCandidates(),
  };
}
