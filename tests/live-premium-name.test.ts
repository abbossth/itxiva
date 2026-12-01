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
const live = await import("@/actions/live-game.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("jonli o'yin: Premium ism uslubi", () => {
  it("Premium o'quvchining shrifti, belgisi va aurasi proyektorga va jangga boradi; oddiy o'quvchida — yo'q", async () => {
    const mentor = await User.create({ login: "u", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const group = await Group.create({ name: "8-A", grade: 8 });
    const ali = await User.create({
      login: "ali",
      fullName: "Ali Valiyev",
      role: "student",
      passwordHash: "x",
      groupId: group._id,
      premiumUntil: new Date(Date.now() + 86_400_000),
      premiumStyle: { v: 2, font: "orbitron", badge: "v:blue", color: "ocean", bubble: "none", effect: "glow", aura: "fire" },
    });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId: group._id });
    const lesson = await Lesson.create({ groupId: group._id, quarter: 1, order: 1, title: "D", isPublished: true, date: new Date() });
    await Quiz.create({ lessonId: lesson._id, title: "T", isPublished: true, questions: [{ type: "single_choice", prompt: "?", options: ["a", "b"], correctAnswers: ["a"], points: 1, timeLimit: 20 }] });
    actAs(sessionFor(mentor));
    const res = await live.createLiveGameAction({ groupId: group._id.toString(), mode: "classic", source: "all", count: 5, minigames: false });
    if (!res.success) throw new Error(res.error);
    const id = res.data.gameId;
    for (const u of [ali, vali]) {
      actAs(sessionFor(u));
      await live.joinLiveGameAction(id);
    }
    actAs(sessionFor(mentor));
    const host = await live.getLiveHostStateAction(id);
    if (!host.success) throw new Error(host.error);
    const byName = Object.fromEntries(host.data.players.map((p) => [p.name, p.style]));
    expect(byName["Ali Valiyev"]).toEqual({ font: "orbitron", badge: "v:blue", color: "ocean", effect: "glow", aura: "fire" });
    expect(byName["Vali"]).toBeNull();
    actAs(sessionFor(vali));
    const styles = await live.getGameNameStylesAction(id);
    expect(styles.success && Object.values(styles.data)).toEqual([expect.objectContaining({ font: "orbitron" })]);
  });
});
