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
const { PracticeProgress } = await import("@/lib/db/models/practice.model");
const { getPracticeCourse } = await import("@/lib/practice/courses");
const { maybeAwardReadyBonus, READY_BONUS } = await import("@/lib/practice/ready-bonus");
const actions = await import("@/actions/practice-mentor.actions");
const { getHub } = await import("@/lib/practice/service");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

/** Har mavzudan 10 ta savol: `wrongIn` mavzusida bittasi noto'g'ri */
async function progress(studentId: mongoose.Types.ObjectId, wrongIn?: string) {
  const docs = getPracticeCourse("cs8").topics.flatMap((t) =>
    Array.from({ length: 10 }, (_, i) => ({
      studentId,
      questionId: new mongoose.Types.ObjectId(),
      course: "cs8",
      topic: t.id,
      lastCorrect: !(t.id === wrongIn && i === 0),
    }))
  );
  await PracticeProgress.insertMany(docs);
}

describe("1-chorak imtihoniga 100% tayyorlar bonusi", () => {
  it("mentor ro'yxati va tugmasi: faqat 100% tayyorlarga, bir marta; keyin avtomatik; chorak 2 bo'lsa berilmaydi", async () => {
    const g = await Group.create({ name: "8-A", grade: 8 });
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: g._id });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: g._id });
    const soli = await User.create({ login: "soli", fullName: "Soli", role: "student", passwordHash: "x", groupId: g._id });
    await progress(ali._id);
    await progress(vali._id, getPracticeCourse("cs8").topics[0].id); // 99%

    actAs(sessionFor(mentor));
    const pre = await actions.readyBonusPreviewAction();
    expect(pre.data).toMatchObject({ bonus: 250, xp: 100, pending: 1, quarterOk: true });
    expect(pre.data!.rows.map((r) => r.name)).toEqual(["Ali"]);
    expect(await CoinLedger.countDocuments()).toBe(0); // ko'rib chiqish hech narsa yozmaydi

    expect((await actions.readyBonusApplyAction()).data!.pending).toBe(1);
    expect(await User.findById(ali._id).lean()).toMatchObject({ spendableBalance: READY_BONUS, xp: 100 });
    expect((await actions.readyBonusApplyAction()).data!.pending).toBe(0);
    expect(await CoinLedger.countDocuments({ studentId: ali._id })).toBe(1);

    // Vali: hali 99% — avtomatik ham bermaydi; 100% bo'lgach — mashq yakunida bir marta
    expect(await maybeAwardReadyBonus(vali._id, "cs8")).toBe(0);
    await PracticeProgress.updateMany({ studentId: vali._id }, { $set: { lastCorrect: true } });
    expect(await maybeAwardReadyBonus(vali._id, "cs8")).toBe(250);
    expect(await maybeAwardReadyBonus(vali._id, "cs8")).toBe(0);

    // «Testlar» ochilganda ham beriladi (allaqachon 100% bo'lganlar)
    const hasan = await User.create({ login: "hasan", fullName: "Hasan", role: "student", passwordHash: "x", groupId: g._id });
    await progress(hasan._id);
    await getHub(hasan._id, getPracticeCourse("cs8"));
    expect(await CoinLedger.countDocuments({ studentId: hasan._id, idempotencyKey: /^exam-ready:q1:/ })).toBe(1);
    await getHub(hasan._id, getPracticeCourse("cs8"));
    expect(await CoinLedger.countDocuments({ studentId: hasan._id })).toBe(1);

    // Faol chorak 2: bonus berilmaydi, karta ko'rinmaydi
    await progress(soli._id);
    await AppSettings.updateOne({ key: "global" }, { $set: { quarter: 2 } }, { upsert: true });
    expect(await maybeAwardReadyBonus(soli._id, "cs8")).toBe(0);
    expect((await actions.readyBonusPreviewAction()).data!.quarterOk).toBe(false);
    expect((await actions.readyBonusApplyAction()).data!.pending).toBe(1);
    expect(await CoinLedger.countDocuments({ studentId: soli._id })).toBe(0);
  });
});
