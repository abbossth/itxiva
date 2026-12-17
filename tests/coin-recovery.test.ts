import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: vi.fn() }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyGroup: vi.fn(), notifyUser: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { Quest } = await import("@/lib/db/models/quest.model");
const { LiveGame } = await import("@/lib/db/models/live-game.model");
const { LiveGamePlayer } = await import("@/lib/db/models/live-game-player.model");
const { QuizSubmission } = await import("@/lib/db/models/quiz-submission.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");
const live = await import("@/actions/live-game.actions");
const { recoverLostCoins, runOneTimeCoinRecovery, QUIZ_FINISH_SINCE } = await import("@/lib/coin-recovery");
const { dayKey } = await import("@/lib/gamification/periods");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const bal = async (id: unknown) => (await User.findById(id).lean())?.spendableBalance ?? 0;

describe("berilmay qolgan coinlarni tiklash", () => {
  it("jonli o'yin sovrini, test coini, kirish bonusi tiklanadi; qayta ishga tushirish ikki marta bermaydi", async () => {
    await AppSettings.create({ key: "global", gamification: { enabled: true, levelUpBonus: 0 } });
    const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const group = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: group._id, spendableBalance: 0, totalCoins: 0 });
    const lesson = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "D", isPublished: true, date: new Date() });
    const quiz = await Quiz.create({ lessonId: lesson._id, title: "T", isPublished: true, questions: [{ type: "single_choice", prompt: "?", options: ["a", "b"], correctAnswers: ["a"], points: 1, timeLimit: 20 }] });

    // 1) Jonli o'yin: yakunlangan, sovrin berilmagan (rewardedAt yo'q) — Ali 1-o'rinda
    actAs(sessionFor(mentor));
    const g = await live.createLiveGameAction({ groupId: group._id.toString(), mode: "classic", source: "all", count: 5, minigames: false });
    if (!g.success) throw new Error(g.error);
    actAs(sessionFor(ali));
    await live.joinLiveGameAction(g.data.gameId);
    await LiveGamePlayer.updateOne({ gameId: g.data.gameId }, { $set: { score: 900 } });
    await LiveGame.updateOne({ _id: g.data.gameId }, { $set: { status: "finished", finishedAt: new Date(), rewardedAt: null } });

    // 2) Test yakunlangan (yangi qoida — yakunlash mukofoti), coini yo'q
    const qid = String(quiz.questions[0]._id);
    const submittedAt = new Date(Math.max(Date.now(), QUIZ_FINISH_SINCE.getTime() + 60_000));
    await QuizSubmission.create({ quizId: quiz._id, lessonId: lesson._id, studentId: ali._id, answers: [{ questionId: qid, value: "a", isCorrect: true, pointsEarned: 1 }], totalScore: 1, maxScore: 1, status: "graded", submittedAt });

    // 3) Kirish: seriya "bugun kirdi", kirish voqeasi va bonus yo'q
    await Quest.create({ title: "Kunlik kirish", verify: "auto", autoRule: { kind: "login", target: 1 }, reward: { coinsMin: 2, coinsMax: 2 }, repeat: "daily", status: "published", isActive: true });
    await User.updateOne({ _id: ali._id }, { $set: { streak: { current: 1, best: 1, lastDayKey: dayKey() } } });

    const since = new Date(Date.now() - 86_400_000);
    const r = await recoverLostCoins(since);
    expect(r.liveGames).toBe(1);
    expect(r.quizCoins).toBeGreaterThanOrEqual(1);
    expect(r.logins).toBe(1);
    const after1 = await bal(ali._id);
    expect(after1).toBeGreaterThan(3);
    expect(await CoinLedger.countDocuments({ studentId: ali._id, type: "login" })).toBe(1);
    expect((await LiveGame.findById(g.data.gameId).lean())?.rewardedAt).toBeTruthy();

    // Qayta ishga tushirish — hech narsa qo'shilmaydi
    const r2 = await recoverLostCoins(since);
    expect(r2).toMatchObject({ liveGames: 0, quizCoins: 0, logins: 0, questCoins: 0, livePrizes: 0, quizPlaces: 0, refunds: 0, attendance: 0 });
    expect(await bal(ali._id)).toBe(after1);
  });

  it("boshlanmagan o'quvchi o'yini: qo'shilgan coinlar qaytariladi; ustoz 'coinsiz' to'xtatgani — qaytarilmaydi", async () => {
    const group = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: group._id, spendableBalance: 0, totalCoins: 0 });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: group._id, spendableBalance: 0, totalCoins: 0 });
    const base = { groupId: group._id, mentorId: ali._id, source: "all" as const, mode: "classic" as const, status: "finished" as const, studentGame: true, index: -1, finishedAt: new Date(), questions: [] };
    await LiveGame.create({ ...base, contributions: [{ studentId: ali._id, name: "Ali", amount: 7 }, { studentId: vali._id, name: "Vali", amount: 3 }, { studentId: ali._id, name: "Ali", amount: 2 }] });
    await LiveGame.create({ ...base, noRefund: true, contributions: [{ studentId: vali._id, name: "Vali", amount: 50 }] });
    const r = await recoverLostCoins(new Date(Date.now() - 86_400_000));
    expect(r.refunds).toBe(2);
    expect(await bal(ali._id)).toBe(9);
    expect(await bal(vali._id)).toBe(3);
    const r2 = await recoverLostCoins(new Date(Date.now() - 86_400_000));
    expect(r2.refunds).toBe(0);
    expect(await bal(ali._id)).toBe(9);
  });

  it("bir martalik tiklash kalit bo'yicha faqat bir marta bajariladi", async () => {
    expect(await runOneTimeCoinRecovery("t-key", new Date())).not.toBeNull();
    expect(await runOneTimeCoinRecovery("t-key", new Date())).toBeNull();
  });
});
