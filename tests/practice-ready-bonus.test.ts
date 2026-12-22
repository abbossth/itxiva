import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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

// Bosqich mukofotlari 2026-12-21 23:59 gacha — testlar qaysi kuni ishlamasin, vaqt qo'lda beriladi (faqat Date)
const setNow = (iso: string) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
};
afterEach(() => vi.useRealTimers());

describe("1-chorak imtihoniga tayyorlik bonusi: 30% +100, 50% +200, 70% +300, 100% +500", () => {
  beforeEach(() => setNow("2026-12-21T12:00:00+05:00"));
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

describe("muddatdan keyin (2026-12-21 23:59 dan so'ng): faqat 100% — +250 coin va +100 XP", () => {
  it("30/50/70% berilmaydi; 100% ga yetganga 250+100 XP bir marta; oldin olganlarga qayta yo'q; eski 250 ga farq yo'q", async () => {
    setNow("2026-12-22T00:00:30+05:00");
    const g = await Group.create({ name: "8-A", grade: 8 });
    const mk = (login: string) => User.create({ login, fullName: login, role: "student", passwordHash: "x", groupId: g._id });
    const [ali, soli, vali, hasan] = await Promise.all([mk("ali"), mk("soli"), mk("vali"), mk("hasan")]);
    await progress(ali._id);
    await progress(soli._id, undefined, 0.75); // 70% dan ko'p, lekin 100% emas
    await progress(vali._id);
    await awardCoins({ studentId: vali._id, coin: 250, xp: 100, type: "bonus", description: "eski", idempotencyKey: readyBonusKey(vali._id) });
    // Hasan muddatgacha 30% va 50% ni olgan, keyin 100% ga yetdi
    await progress(hasan._id);
    for (const pct of [30, 50]) await awardCoins({ studentId: hasan._id, coin: pct === 30 ? 100 : 200, xp: 0, type: "bonus", description: "bosqich", idempotencyKey: `exam-ready:q1:p${pct}:${hasan._id}` });

    expect(await maybeAwardReadyBonus(soli._id, "cs8")).toBe(0);
    expect(await maybeAwardReadyBonus(ali._id, "cs8")).toBe(250);
    expect(await maybeAwardReadyBonus(ali._id, "cs8")).toBe(0);
    expect(await User.findById(ali._id).lean()).toMatchObject({ spendableBalance: 250, xp: 100 });
    expect(await maybeAwardReadyBonus(vali._id, "cs8")).toBe(0);
    expect(await maybeAwardReadyBonus(hasan._id, "cs8")).toBe(250);
    expect(await User.findById(hasan._id).lean()).toMatchObject({ spendableBalance: 550, xp: 100 });

    // «Testlar»da: olinganlari va 100%; muddat tugagani
    const hub = await getHub(hasan._id, getPracticeCourse("cs8"));
    expect(hub.readyOpen).toBe(false);
    expect(hub.readyTiers!.map((t) => [t.pct, t.got])).toEqual([[30, true], [50, true], [100, true]]);
    const soliHub = await getHub(soli._id, getPracticeCourse("cs8"));
    expect(soliHub.readyTiers).toEqual([{ pct: 100, coin: 250, got: false }]);
  });
});

describe("22-dekabr 23:59:59: tayyorligi 90% dan past bo'lganlarga −500 coin (bir marta)", () => {
  it("muddatgacha — ogohlantirish va ro'yxat; keyin bir marta, balans manfiyga tushmaydi, ITXiva xabari", async () => {
    const { applyReadyPenalty, readyPenaltyView, readyPenaltyKey, warnReadyPenalty } = await import("@/lib/practice/ready-penalty");
    const { READY_PENALTY } = await import("@/lib/practice/ready-tiers");
    const { ChatMessage } = await import("@/lib/db/models/chat.model");
    expect(READY_PENALTY).toMatchObject({ pct: 90, coin: 500 });
    setNow("2026-12-22T17:00:00+05:00");
    const g = await Group.create({ name: "8-A", grade: 8 });
    const mk = (login: string, coins: number) =>
      User.create({ login, fullName: login, role: "student", passwordHash: "x", groupId: g._id, totalCoins: coins, spendableBalance: coins });
    const [ali, soli, kam] = await Promise.all([mk("ali", 1000), mk("soli", 1000), mk("kam", 120)]);
    await progress(ali._id); // 100%
    await progress(soli._id, undefined, 0.75); // 90% dan past
    await progress(kam._id, undefined, 0.1);

    expect(await applyReadyPenalty()).toBeNull(); // hali muddat bor
    const pre = await readyPenaltyView();
    expect(pre.applied).toBeNull();
    expect(pre.rows.map((r) => [r.name, r.coin])).toEqual([["kam", 120], ["soli", 500]]);
    expect((await getHub(soli._id, getPracticeCourse("cs8"))).readyPenalty).toMatchObject({ pct: 90, coin: 500 });
    expect((await getHub(ali._id, getPracticeCourse("cs8"))).readyPenalty).toBeNull();

    // Ogohlantirish: e'lon bir marta, 21:00 dan keyin oxirgi eslatma bir marta
    expect(await warnReadyPenalty()).toEqual({ stage: "announce", students: 2 });
    expect(await warnReadyPenalty()).toBeNull();
    setNow("2026-12-22T21:30:00+05:00");
    expect(await warnReadyPenalty()).toEqual({ stage: "final", students: 2 });
    expect(await warnReadyPenalty()).toBeNull();
    expect(await ChatMessage.countDocuments({ text: /tayyorligingiz 90% ga yetmasa/ })).toBe(4);

    setNow("2026-12-23T00:00:00+05:00");
    expect(await warnReadyPenalty()).toBeNull();
    expect(await applyReadyPenalty()).toEqual({ students: 2, coins: 620 });
    expect(await applyReadyPenalty()).toBeNull(); // ikkinchi marta — yo'q
    expect(await User.findById(soli._id).lean()).toMatchObject({ spendableBalance: 500 });
    expect(await User.findById(kam._id).lean()).toMatchObject({ spendableBalance: 0 });
    expect((await User.findById(ali._id).lean())?.spendableBalance).toBeGreaterThanOrEqual(1000);
    expect(await CoinLedger.findOne({ idempotencyKey: readyPenaltyKey(kam._id) }).lean()).toMatchObject({ amount: -120, type: "penalty" });
    expect(await ChatMessage.countDocuments({ text: /tayyorligingiz \d+% — 22-dekabr 23:59:59/ })).toBe(2);
    expect((await readyPenaltyView()).applied).toMatchObject({ students: 2, coins: 620 });
    expect((await getHub(soli._id, getPracticeCourse("cs8"))).readyPenalty).toBeNull();
  });
});
