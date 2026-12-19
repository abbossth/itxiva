import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");
const { PracticeProgress, PracticeQuestion } = await import("@/lib/db/models/practice.model");
const { getPracticeCourse } = await import("@/lib/practice/courses");
const { maybeAwardReadyBonus, READY_TIERS, READY_TOTAL, readyBonusKey } = await import("@/lib/practice/ready-bonus");
const { awardCoins } = await import("@/lib/gamification/award");
const actions = await import("@/actions/practice-mentor.actions");
const { getHub } = await import("@/lib/practice/service");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

/** Har mavzudan 10 ta savol: `wrongIn` mavzusida bittasi noto'g'ri; `share` — mavzularning shu ulushi ishlangan */
async function progress(studentId: mongoose.Types.ObjectId, wrongIn?: string, share = 1) {
  // Tayyorlik faqat faol savollarga qaraydi — har mavzu uchun faol savol (soxta id bilan bazada yaratiladi)
  const topics = getPracticeCourse("cs8").topics;
  const docs = [];
  for (const t of topics.slice(0, Math.ceil(topics.length * share))) {
    for (let i = 0; i < 10; i++) {
      const _id = new mongoose.Types.ObjectId();
      await PracticeQuestion.collection.insertOne({ _id, course: "cs8", topic: t.id, level: 1, type: "choice", prompt: `${t.id}-${i}`, options: ["a", "b"], correctIndex: 0, active: true });
      docs.push({ studentId, questionId: _id, course: "cs8", topic: t.id, lastCorrect: !(t.id === wrongIn && i === 0) });
    }
  }
  await PracticeProgress.insertMany(docs);
}

const owedOf = (rows: { name: string; owed: number; given: number; readiness: number }[], name: string) => rows.find((r) => r.name === name);

describe("1-chorak imtihoniga tayyorlik bonusi: 30% +100, 50% +200, 70% +300, 100% +500", () => {
  it("bosqichlar va jami 1100; oldin 250 olganga farqi va o'tgan bosqichlar; bir marta; avtomatik; chorak 2 da yo'q", async () => {
    expect(READY_TIERS.map((t) => [t.pct, t.coin])).toEqual([[30, 100], [50, 200], [70, 300], [100, 500]]);
    expect(READY_TOTAL).toBe(1100);
    const g = await Group.create({ name: "8-A", grade: 8 });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: g._id });
    const soli = await User.create({ login: "soli", fullName: "Soli", role: "student", passwordHash: "x", groupId: g._id });
    const zero = await User.create({ login: "zero", fullName: "Zero", role: "student", passwordHash: "x", groupId: g._id });
    await progress(ali._id);
    // Vali: avval 100% uchun eski bonusni olgan (+250 coin, +100 XP)
    await progress(vali._id);
    await awardCoins({ studentId: vali._id, coin: 250, xp: 100, type: "bonus", description: "eski", idempotencyKey: readyBonusKey(vali._id) });
    await progress(soli._id, undefined, 0.55); // ~55%
    await progress(zero._id, undefined, 0.1); // 30% dan kam

    actAs(sessionFor(mentor));
    const pre = await actions.readyBonusPreviewAction();
    expect(pre.data).toMatchObject({ pending: 3, quarterOk: true });
    expect(owedOf(pre.data!.rows, "Ali")).toMatchObject({ owed: 1100, given: 0 });
    expect(owedOf(pre.data!.rows, "Vali")).toMatchObject({ owed: 850, given: 250 });
    const soliRow = owedOf(pre.data!.rows, "Soli")!;
    expect(soliRow.readiness).toBeGreaterThanOrEqual(50);
    expect(soliRow.readiness).toBeLessThan(70);
    expect(soliRow.owed).toBe(300);
    expect(owedOf(pre.data!.rows, "Zero")).toBeUndefined();
    expect(pre.data!.pendingCoins).toBe(1100 + 850 + 300);
    expect(await CoinLedger.countDocuments({ studentId: { $ne: vali._id } })).toBe(0); // ko'rib chiqish hech narsa yozmaydi

    const res = await actions.readyBonusApplyAction();
    expect(res.data).toMatchObject({ pending: 3, pendingCoins: 2250 });
    expect(await User.findById(ali._id).lean()).toMatchObject({ spendableBalance: 1100, xp: 100 });
    expect(await User.findById(vali._id).lean()).toMatchObject({ spendableBalance: 1100, xp: 100 }); // XP qayta berilmadi
    expect(await User.findById(soli._id).lean()).toMatchObject({ spendableBalance: 300 });
    expect((await actions.readyBonusApplyAction()).data!.pending).toBe(0);
    expect(await maybeAwardReadyBonus(vali._id, "cs8")).toBe(0);
    const after = await actions.readyBonusPreviewAction();
    expect(owedOf(after.data!.rows, "Vali")).toMatchObject({ owed: 0, given: 1100 });

    // Soli 100% ga yetdi — mashq yakunida qolgan bosqichlar (300 + 500), bir marta
    await PracticeProgress.deleteMany({ studentId: soli._id });
    await progress(soli._id);
    expect(await maybeAwardReadyBonus(soli._id, "cs8")).toBe(800);
    expect(await maybeAwardReadyBonus(soli._id, "cs8")).toBe(0);
    expect(await User.findById(soli._id).lean()).toMatchObject({ spendableBalance: 1100, xp: 100 });

    // «Testlar» ochilganda ham beriladi va bosqichlar holati ko'rinadi
    const hasan = await User.create({ login: "hasan", fullName: "Hasan", role: "student", passwordHash: "x", groupId: g._id });
    await progress(hasan._id);
    const hub = await getHub(hasan._id, getPracticeCourse("cs8"));
    expect(await CoinLedger.countDocuments({ studentId: hasan._id, idempotencyKey: /^exam-ready:q1:/ })).toBe(4);
    expect(hub.readyTiers!.map((t) => t.got)).toEqual([true, true, true, true]);
    await getHub(hasan._id, getPracticeCourse("cs8"));
    expect(await CoinLedger.countDocuments({ studentId: hasan._id })).toBe(4);

    // Faol chorak 2: bonus berilmaydi, karta ko'rinmaydi
    const olim = await User.create({ login: "olim", fullName: "Olim", role: "student", passwordHash: "x", groupId: g._id });
    await progress(olim._id);
    await AppSettings.updateOne({ key: "global" }, { $set: { quarter: 2 } }, { upsert: true });
    expect(await maybeAwardReadyBonus(olim._id, "cs8")).toBe(0);
    expect((await actions.readyBonusPreviewAction()).data!.quarterOk).toBe(false);
    await actions.readyBonusApplyAction();
    expect(await CoinLedger.countDocuments({ studentId: olim._id })).toBe(0);
  });
});
