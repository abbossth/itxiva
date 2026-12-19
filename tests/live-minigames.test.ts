import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyGroup: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { LiveGame } = await import("@/lib/db/models/live-game.model");
const { LiveGamePlayer } = await import("@/lib/db/models/live-game-player.model");
const live = await import("@/actions/live-game.actions");
const mg = await import("@/lib/live-game/minigames");
const modes = await import("@/lib/live-game/modes");

const NOW = new Date("2026-11-10T16:40:00+05:00");
const tick = (ms: number) => vi.setSystemTime(new Date(Date.now() + ms));
type U = Parameters<typeof sessionFor>[0];
const as = (u: U) => actAs(sessionFor(u));

async function seed(questions = 6) {
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  const group = await Group.create({ name: "9-A", grade: 9 });
  const mk = (login: string) => User.create({ login, fullName: login.toUpperCase(), role: "student", passwordHash: "x", groupId: group._id });
  const [ali, vali] = await Promise.all([mk("ali"), mk("vali")]);
  const lesson = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "Dars", isPublished: true, date: NOW });
  await Quiz.create({
    lessonId: lesson._id,
    title: "Test",
    isPublished: true,
    questions: Array.from({ length: questions }, (_, i) => ({
      type: "single_choice" as const,
      prompt: `${i} + ${i}?`,
      options: [String(i * 2), "x"],
      correctAnswers: [String(i * 2)],
      points: 1,
      timeLimit: 10,
    })),
  });
  as(mentor);
  const res = await live.createLiveGameAction({ groupId: group._id.toString(), mode: "classic", source: "all", count: 10 });
  if (!res.success) throw new Error(res.error);
  const id = res.data.gameId;
  for (const s of [ali, vali]) {
    as(s);
    await live.joinLiveGameAction(id);
  }
  as(mentor);
  return { mentor, ali, vali, id };
}

/** Mentor: savol → natija, n marta */
async function playQuestions(mentor: U, id: string, n: number) {
  as(mentor);
  for (let i = 0; i < n; i++) {
    await live.startLiveQuestionAction(id);
    await live.revealLiveQuestionAction(id);
  }
}

/** Birinchi qisqa o'yin har doim g'ildirak — boshqa turlarni sinash uchun u o'tgan deb belgilanadi */
async function skipFirstWheel(id: string) {
  await LiveGame.updateOne({ _id: id }, { $set: { minigameRounds: [-1] } });
}

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("qoidalar", () => {
  it("har 3 savoldan keyin, oxirgisidan keyin emas, har round bir marta; tur takrorlanmaydi", () => {
    expect(mg.minigameDue(2, 10, [])).toBe(true);
    expect(mg.minigameDue(1, 10, [])).toBe(false);
    expect(mg.minigameDue(2, 3, [])).toBe(false);
    expect(mg.minigameDue(2, 10, [2])).toBe(false);
    for (let r = 0; r < 1; r += 0.1) expect(mg.pickMinigame("target", r)).not.toBe("target");
    // Tezkor bosish olib tashlangan — hech qachon tanlanmaydi
    for (let r = 0; r < 1; r += 0.05) expect(mg.pickMinigame(null, r)).not.toBe("tap");
  });

  it("raundlar tartibi tasodifiy: hamma tur bir martadan chiqmaguncha takrorlanmaydi, birinchisi doim g'ildirak emas", () => {
    const firsts = new Set<string>();
    for (let r = 0; r < 1; r += 0.07) firsts.add(mg.pickRound([], false, r));
    expect(firsts.size).toBeGreaterThan(4);
    // Bir aylanish: barcha turlar (zona bilan yana bitta) — hammasi har xil
    for (const zone of [false, true]) {
      const history: string[] = [];
      const kinds = mg.MINIGAME_KINDS.length + (zone ? 1 : 0);
      expect(mg.MINIGAME_KINDS.length).toBe(14);
      for (let i = 0; i < kinds; i++) history.push(mg.pickRound(history, zone, Math.random()));
      expect(new Set(history).size).toBe(history.length);
      expect(history.includes("zone")).toBe(zone);
      // Yangi aylanish: oxirgisi ketma-ket takrorlanmaydi
      for (let r = 0; r < 1; r += 0.1) expect(mg.pickRound(history, zone, r)).not.toBe(history[history.length - 1]);
    }
  });

  it("yangi savolli o'yinlar: har to'g'ri javob 40 ochko, 40 tadan ortig'i hisoblanmaydi", () => {
    for (const kind of ["spot", "compare", "sequence", "count", "truth"] as const) {
      expect(mg.isScoredMinigame(kind)).toBe(true);
      expect(mg.MINIGAMES[kind].title.length).toBeGreaterThan(3);
      const p = mg.minigamePoints(kind, [{ id: "a", value: 7 }, { id: "b", value: 0 }]);
      expect(p.get("a")).toBe(280);
      expect(p.get("b")).toBe(0);
      expect(mg.clampMinigameValue(kind, 999)).toBe(60);
    }
  });

  it("ochko: bosish ×5 (120 gacha) va eng tezga +200, nishon ×40; katta son chegaralanadi", () => {
    const p = mg.minigamePoints("tap", [{ id: "a", value: 50 }, { id: "b", value: 200 }]);
    expect(p.get("a")).toBe(250);
    expect(p.get("b")).toBe(120 * 5 + 200);
    expect(mg.minigamePoints("target", [{ id: "a", value: 10 }]).get("a")).toBe(400);
    expect(mg.clampMinigameValue("tap", 9999)).toBe(150);
    expect(mg.clampMinigameValue("target", -3)).toBe(0);
  });

  it("yangi o'yinlar: xotira ×80, hisob va rang ×40, reaksiya — eng tezlarga o'rin bo'yicha; odam bo'lmagan tezlik hisoblanmaydi", () => {
    expect(mg.minigamePoints("memory", [{ id: "a", value: 7 }]).get("a")).toBe(560);
    expect(mg.minigamePoints("math", [{ id: "a", value: 12 }]).get("a")).toBe(480);
    expect(mg.minigamePoints("colors", [{ id: "a", value: 99 }]).get("a")).toBe(60 * 40);
    expect(mg.minigamePoints("code", [{ id: "a", value: 10 }]).get("a")).toBe(400);
    expect(mg.minigamePoints("typing", [{ id: "a", value: 12 }]).get("a")).toBe(600);
    // Kombo: 1–2 to'g'ri — 1, 3–5 — 2, 6+ — 3 ball
    expect([1, 2, 3, 5, 6, 9].map(mg.comboGain)).toEqual([1, 1, 2, 2, 3, 3]);
    const r = mg.minigamePoints("reaction", [
      { id: "slow", value: 450 },
      { id: "fast", value: 210 },
      { id: "mid", value: 300 },
      { id: "late", value: 900 },
      { id: "none", value: 0 },
    ]);
    expect([r.get("fast"), r.get("mid"), r.get("slow"), r.get("late"), r.get("none")]).toEqual([500, 350, 250, 150, 0]);
    expect(mg.clampMinigameValue("reaction", 80)).toBe(0);
    expect(mg.clampMinigameValue("reaction", 250)).toBe(250);
    expect(mg.clampMinigameValue("wheel", 5)).toBe(0);
    expect(mg.minigameBetter("reaction", 200, 300)).toBe(true);
    expect(mg.minigameBetter("reaction", 0, 300)).toBe(false);
  });

  it("sovg'alar: quti 5–20, super baraban 5–50 (5 ga karrali); g'ildirak vaznlari jami 100", () => {
    expect(mg.WHEEL.reduce((s, w) => s + w.weight, 0)).toBe(100);
    for (let r = 0; r < 1; r += 0.01) {
      const box = mg.openBox(r);
      expect(box).toBeGreaterThanOrEqual(5);
      expect(box).toBeLessThanOrEqual(20);
      const seg = mg.SUPER_WHEEL[mg.spinSuperWheel(r)];
      if (seg.gift) {
        expect(seg.coins).toBe(0);
        continue;
      }
      expect(seg.coins % 5).toBe(0);
      expect(seg.coins).toBeGreaterThanOrEqual(5);
      expect(seg.coins).toBeLessThanOrEqual(50);
    }
    expect(mg.SUPER_WHEEL.filter((w) => !w.gift).map((w) => w.coins)).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    // Personaj uchun bo'laklar: buyum va kuch
    expect(mg.SUPER_WHEEL.filter((w) => w.gift).map((w) => w.gift)).toEqual(["item", "power"]);
    expect(mg.prizeOf("super")).toBe("box");
    expect(mg.prizeOf("superWheel")).toBe("superWheel");
    expect(mg.prizeOf("p500")).toBeNull();
  });

  it("×2 keyingi to'g'ri javobda ishlaydi va bonus raund bilan qo'shiladi", () => {
    const p = { score: 0, streak: 0, lives: 3, eliminated: false, double: true };
    expect(modes.scoreAnswer("classic", p, { isCorrect: true, elapsedMs: 0, limitSec: 10 })).toMatchObject({ points: 2000, double: false });
    expect(modes.scoreAnswer("classic", p, { isCorrect: true, elapsedMs: 0, limitSec: 10, bonus: true }).points).toBe(4000);
    expect(modes.scoreAnswer("classic", p, { isCorrect: false, elapsedMs: 0, limitSec: 10 }).double).toBe(true);
  });
});

describe("o'yin ichida", () => {
  it("mo'ljalga otish: 3-savoldan keyin boshlanadi, natija vaqt oynasida qabul qilinadi, ochko qo'shiladi, keyin 4-savol", async () => {
    const { mentor, ali, vali, id } = await seed();
    await playQuestions(mentor, id, 3);
    await skipFirstWheel(id);
    vi.spyOn(Math, "random").mockReturnValue(0); // tur: mo'ljal
    await live.startLiveQuestionAction(id);
    let g = await LiveGame.findById(id).lean();
    expect(g).toMatchObject({ status: "minigame", minigame: { kind: "target", round: 2 } });

    as(ali);
    expect((await live.submitMinigameAction(id, 2, 10)).success).toBe(false); // sanoq paytida hali qabul qilinmaydi
    tick(3000);
    await live.submitMinigameAction(id, 2, 30);
    await live.submitMinigameAction(id, 2, 50);
    await live.submitMinigameAction(id, 2, 40); // kichigi eng kattasini kamaytirmaydi
    as(vali);
    await live.submitMinigameAction(id, 2, 20);
    tick(20_000);
    expect((await live.submitMinigameAction(id, 2, 99)).success).toBe(false); // vaqt o'tgan

    as(mentor);
    await live.endMinigameAction(id);
    await live.endMinigameAction(id); // ikkinchi marta hech narsa qo'shmaydi
    const score = async (u: { _id: import("mongoose").Types.ObjectId }) => (await LiveGamePlayer.findOne({ studentId: u._id }).lean())?.score;
    // 50 → 40 gacha cheklanadi, ochko — 30 nishongacha ×40
    expect(await score(ali)).toBe(30 * 40);
    expect(await score(vali)).toBe(20 * 40);

    const host = await live.getLiveHostStateAction(id);
    expect(host.success && host.data.minigame?.progress.map((p) => [p.name, p.value, p.points])).toEqual([
      ["ALI", 40, 1200],
      ["VALI", 20, 800],
    ]);

    await live.startLiveQuestionAction(id);
    g = await LiveGame.findById(id).lean();
    expect(g).toMatchObject({ status: "question", index: 3 });
  });

  it("bonus raund: keyingi savolda ochko ikki baravar", async () => {
    const { mentor, ali, id } = await seed();
    await playQuestions(mentor, id, 3);
    await skipFirstWheel(id);
    vi.spyOn(Math, "random").mockReturnValue(0.99); // tur: bonus
    await live.startLiveQuestionAction(id);
    expect((await LiveGame.findById(id).lean())?.minigame?.kind).toBe("bonus");
    vi.restoreAllMocks();
    await live.startLiveQuestionAction(id);
    const g = (await LiveGame.findById(id).lean())!;
    as(ali);
    expect((await live.getLivePlayerStateAction(id)).success && true).toBe(true);
    tick(800);
    await live.answerLiveQuestionAction(id, 3, g.questions[3].correctAnswers[0]);
    expect((await LiveGamePlayer.findOne({ studentId: ali._id }).lean())?.answers.find((a) => a.index === 3)?.points).toBe(1920); // 960 × 2
  });

  it("omad g'ildiragi: har kim o'z g'ildiragini aylantiradi — natija har xil, tugaganda har kimga o'ziniki qo'llanadi", async () => {
    const { mentor, ali, vali, id } = await seed();
    await playQuestions(mentor, id, 3);
    // Tur: 0.9 → g'ildirak (vaznlar jami 24, g'ildirak 20–23); o'yinchilar uchun: 0.01 → +500, 0.5 → +100
    const spy = vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.01).mockReturnValueOnce(0.5);
    await live.startLiveQuestionAction(id);
    spy.mockRestore();
    expect((await LiveGame.findById(id).lean())?.minigame?.kind).toBe("wheel");
    const segs = await Promise.all([ali, vali].map(async (u) => (await LiveGamePlayer.findOne({ studentId: u._id }).lean())!.minigames.find((m) => m.round === 2)!.value));
    expect(new Set(segs.map((v) => mg.WHEEL[v].effect))).toEqual(new Set(["p500", "p100"]));

    // O'quvchi o'z natijasini ko'radi
    as(ali);
    const st = await live.getLivePlayerStateAction(id);
    expect(st.success && st.data.minigame?.myValue).toBe(segs[0]);

    as(mentor);
    await live.endMinigameAction(id);
    for (const [i, u] of [ali, vali].entries()) {
      const p = (await LiveGamePlayer.findOne({ studentId: u._id }).lean())!;
      expect(p.score).toBe(mg.wheelPoints(mg.WHEEL[segs[i]].effect));
    }
  });

  it("g'ildirak: vaznli tasodif chegaralarda to'g'ri segment beradi", () => {
    expect(mg.WHEEL[mg.spinWheel(0)].effect).toBe("p500");
    expect(mg.WHEEL[mg.spinWheel(0.9999)].effect).toBe("none");
  });

  it("qisqa o'yinlar o'chirilgan bo'lsa — to'g'ridan-to'g'ri keyingi savol", async () => {
    const { mentor, id } = await seed();
    await LiveGame.updateOne({ _id: id }, { $set: { "options.minigames": false } });
    await playQuestions(mentor, id, 3);
    await live.startLiveQuestionAction(id);
    expect(await LiveGame.findById(id).lean()).toMatchObject({ status: "question", index: 3 });
  });

  it("reaksiya: eng tez (kichik) vaqt saqlanadi, 120 ms dan tezi hisoblanmaydi", async () => {
    const { mentor, ali, id } = await seed();
    await playQuestions(mentor, id, 3);
    await skipFirstWheel(id);
    // tur: reaksiya (vaznlar: target, memory, math, colors, reaction 2 tadan → 0.375 * 24 = 9)
    vi.spyOn(Math, "random").mockReturnValue(0.3);
    await live.startLiveQuestionAction(id);
    vi.restoreAllMocks();
    expect((await LiveGame.findById(id).lean())?.minigame?.kind).toBe("reaction");
    tick(3000);
    as(ali);
    await live.submitMinigameAction(id, 2, 0);
    await live.submitMinigameAction(id, 2, 340);
    await live.submitMinigameAction(id, 2, 280);
    await live.submitMinigameAction(id, 2, 310);
    await live.submitMinigameAction(id, 2, 60);
    const p = (await LiveGamePlayer.findOne({ studentId: ali._id }).lean())!;
    expect(p.minigames.find((m) => m.round === 2)?.value).toBe(280);
    as(mentor);
    await live.endMinigameAction(id);
    expect((await LiveGamePlayer.findOne({ studentId: ali._id }).lean())?.score).toBe(500);
  });

  it("super priz: g'ildirakdan yutiladi, o'yin tugashi bilan beriladi (ochmasa ham), quti ochilguncha yopiq ko'rinadi, coin bir marta", async () => {
    const { mentor, ali, vali, id } = await seed();
    await playQuestions(mentor, id, 3);
    // ali — "super" (quti), vali — "superWheel"
    const superAt = (effect: string) => {
      let acc = 0;
      for (const w of mg.WHEEL) {
        if (w.effect === effect) return (acc + w.weight / 2) / 100;
        acc += w.weight;
      }
      throw new Error(effect);
    };
    const players = await LiveGamePlayer.find({ gameId: id }).sort({ _id: 1 }).lean();
    const order = players.map((p) => p.studentId.toString());
    const spy = vi.spyOn(Math, "random").mockReturnValueOnce(0.9); // tur: g'ildirak
    for (const sid of order) spy.mockReturnValueOnce(sid === ali._id.toString() ? superAt("super") : superAt("superWheel"));
    await live.startLiveQuestionAction(id);
    spy.mockRestore();
    as(mentor);
    await live.endMinigameAction(id);

    const prizesOf = async (u: { _id: import("mongoose").Types.ObjectId }) => (await LiveGamePlayer.findOne({ studentId: u._id }).lean())?.prizes ?? [];
    expect((await prizesOf(ali)).map((p) => p.kind)).toEqual(["box"]);
    expect((await prizesOf(vali)).map((p) => p.kind)).toEqual(["superWheel"]);

    // O'yin tugamaguncha ochilmaydi
    as(ali);
    expect((await live.openLivePrizeAction(id, 2)).success).toBe(false);

    const balance = async (u: { _id: import("mongoose").Types.ObjectId }) => (await User.findById(u._id).lean())?.spendableBalance ?? 0;
    const before = await balance(ali);
    as(mentor);
    // Coin chiqadi (personaj sovg'asi ehtimoli tashqarida); o'rin sovrinlari ham shu yerda — ularni ayirib hisoblaymiz
    const noGift = vi.spyOn(Math, "random").mockReturnValue(0.9);
    await live.finishLiveGameAction(id);
    noGift.mockRestore();
    const placeCoins = (await LiveGamePlayer.findOne({ studentId: ali._id }).lean())?.coins ?? 0;
    const granted = (await balance(ali)) - before - placeCoins;
    // Ochmasdan ham berildi
    expect(granted).toBeGreaterThanOrEqual(5);
    expect(granted).toBeLessThanOrEqual(20);
    as(ali);
    const st = await live.getLivePlayerStateAction(id);
    expect(st.success && st.data.me?.prizes).toEqual([{ round: 2, kind: "box", coins: 0, segment: -1, opened: false, gift: null }]);

    const afterFinish = await balance(ali);
    const opened = await live.openLivePrizeAction(id, 2);
    expect(opened.success).toBe(true);
    const coins = opened.success ? opened.data.coins : 0;
    expect(coins).toBe(granted);
    expect(await balance(ali)).toBe(afterFinish);
    const st2 = await live.getLivePlayerStateAction(id);
    expect(st2.success && st2.data.me?.prizes[0]).toMatchObject({ opened: true, coins });
    // Qayta ochish — o'sha natija, coin ikkinchi marta berilmaydi
    const again = await live.openLivePrizeAction(id, 2);
    expect(again.success && again.data.coins).toBe(coins);
    expect(await balance(ali)).toBe(afterFinish);

    as(vali);
    const wheel = await live.openLivePrizeAction(id, 2);
    expect(wheel.success && wheel.data.coins).toBe(wheel.success ? mg.SUPER_WHEEL[wheel.data.segment].coins : -1);

    // Personaj sovg'asi: qutidan buyum chiqadi — personajga qo'shiladi, coin yechilmaydi/berilmaydi, takror ochilsa ham bir marta
    as(ali);
    await LiveGamePlayer.updateOne({ studentId: ali._id, gameId: id }, { $push: { prizes: { round: 99, kind: "box", coins: 0, segment: -1, openedAt: null } } });
    const bal = await balance(ali);
    const lucky = vi.spyOn(Math, "random").mockReturnValue(0.01);
    const gift = await live.openLivePrizeAction(id, 99);
    lucky.mockRestore();
    expect(gift.success && gift.data.gift?.kind).toBe("item");
    const key = gift.success ? gift.data.gift!.key : "";
    expect((await User.findById(ali._id).lean())?.character?.owned).toContain(key);
    expect(await balance(ali)).toBe(bal);
    await live.openLivePrizeAction(id, 99);
    expect((await User.findById(ali._id).lean())?.character?.owned?.filter((k) => k === key)).toHaveLength(1);
    // Boshqa o'quvchining sovg'asini ocholmaydi (o'ziniki bo'lmagan round)
    expect((await live.openLivePrizeAction(id, 5)).success).toBe(false);

    // Oldin berilmay qolgan sovg'a (yakunlangan o'yin, ochilmagan): kirishda beriladi, bir marta
    await LiveGamePlayer.updateOne({ studentId: ali._id, gameId: id }, { $push: { prizes: { round: 77, kind: "box", coins: 0, segment: -1, openedAt: null } } });
    const { settleStudentLivePrizes } = await import("@/lib/live-game/prizes");
    const b0 = await balance(ali);
    const late = vi.spyOn(Math, "random").mockReturnValue(0.9);
    const r = await settleStudentLivePrizes(ali._id);
    late.mockRestore();
    expect(r.count).toBe(1);
    expect(await balance(ali)).toBe(b0 + r.coins);
    expect((await settleStudentLivePrizes(ali._id)).count).toBe(0);
    expect(await balance(ali)).toBe(b0 + r.coins);
  });
});
