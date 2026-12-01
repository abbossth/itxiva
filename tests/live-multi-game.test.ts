import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: vi.fn() }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ sendNotifications: vi.fn(), notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyGroup: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { Quiz } = await import("@/lib/db/models/quiz.model");
const { LiveGame } = await import("@/lib/db/models/live-game.model");
const { AttendanceSession } = await import("@/lib/db/models/attendance-session.model");
const live = await import("@/actions/live-game.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);


describe("jonli o'yin: bir vaqtda bir nechta o'yin", () => {
  it("o'quvchi ikkala o'yinga ham kiradi; header qo'shilgan o'yinni va o'yinlar sonini ko'rsatadi", async () => {
    const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const group = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: group._id });
    const lesson = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "D", isPublished: true, date: new Date() });
    await Quiz.create({ lessonId: lesson._id, title: "T", isPublished: true, questions: [{ type: "single_choice", prompt: "?", options: ["a", "b"], correctAnswers: ["a"], points: 1, timeLimit: 20 }] });
    actAs(sessionFor(mentor));
    const mk = async (mode: "classic") => {
      const r = await live.createLiveGameAction({ groupId: group._id.toString(), mode, source: "all", count: 5, minigames: false });
      if (!r.success) throw new Error(r.error);
      return r.data.gameId;
    };
    const a = await mk("classic");
    // Ikkinchisi — o'quvchilar ochgan o'yin (shu guruhga ham ochiq)
    const { _id, ...copy } = (await LiveGame.findById(a).lean())!;
    void _id;
    const b = String((await LiveGame.create({ ...copy, mode: "survival", studentGame: true, createdAt: new Date() }))._id);
    actAs(sessionFor(ali));
    expect((await live.getMyActiveLiveGameAction())?.count).toBe(2);
    expect((await live.joinLiveGameAction(b)).success).toBe(true);
    expect(await live.getMyActiveLiveGameAction()).toMatchObject({ id: b, joined: true, count: 2 });
    expect((await live.joinLiveGameAction(a)).success).toBe(true);
    const st = await live.getLivePlayerStateAction(a);
    expect(st.success && st.data.joined).toBe(true);
    const list = await live.getPlayableGamesAction();
    expect(list.success && list.data.map((g) => g.joined)).toEqual([true, true]);
  });

  it("dars vaqtida boshqa o'quvchi ochgan o'yinga qo'shilib bo'lmaydi; mentor o'yiniga — mumkin", async () => {
    const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const group = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId: group._id });
    const lesson = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "D", isPublished: true, date: new Date() });
    await Quiz.create({ lessonId: lesson._id, title: "T", isPublished: true, questions: [{ type: "single_choice", prompt: "?", options: ["a", "b"], correctAnswers: ["a"], points: 1, timeLimit: 20 }] });
    actAs(sessionFor(mentor));
    const r = await live.createLiveGameAction({ groupId: group._id.toString(), mode: "classic", source: "all", count: 5, minigames: false });
    if (!r.success) throw new Error(r.error);
    const { _id, ...copy } = (await LiveGame.findById(r.data.gameId).lean())!;
    void _id;
    const sg = String((await LiveGame.create({ ...copy, studentGame: true, creatorId: mentor._id, createdAt: new Date() }))._id);
    await AttendanceSession.create({ groupId: group._id, mentorId: mentor._id, status: "active", currentCode: "ABC123", currentToken: "tok-1" });
    actAs(sessionFor(ali));
    expect(await live.joinLiveGameAction(sg)).toMatchObject({ success: false });
    const list = await live.getPlayableGamesAction();
    expect(list.success && list.data.find((g) => g.id === sg)?.lessonLock).toBe(true);
    expect((await live.joinLiveGameAction(r.data.gameId)).success).toBe(true);
    await AttendanceSession.updateMany({}, { $set: { status: "closed" } });
    expect((await live.joinLiveGameAction(sg)).success).toBe(true);
  });
});
