import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

const { topTitles, forgetTitles } = await import("@/lib/titles");
const { User } = await import("@/lib/db/models/user.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  forgetTitles();
});

describe("faxriy unvonlar", () => {
  it("coin balansi top-3 (1-o'rin — Millioner), eng ko'p XP; ustoz va reytingdan yashirilgan hisobga olinmaydi", async () => {
    const mk = (login: string, spendableBalance: number, xp: number, extra: Record<string, unknown> = {}) =>
      User.create({ login, fullName: login, role: "student", passwordHash: "x", spendableBalance, xp, ...extra });
    const a = await mk("a", 900, 10);
    const b = await mk("b", 500, 700);
    const c = await mk("c", 300, 5);
    const d = await mk("d", 200, 5);
    await mk("hidden", 5000, 9000, { isHiddenFromLeaderboard: true });
    await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x", spendableBalance: 99999, xp: 99999 });
    const t = await topTitles();
    expect(t.get(String(a._id))).toEqual({ coin: 1 });
    expect(t.get(String(b._id))).toEqual({ coin: 2, xp: true });
    expect(t.get(String(c._id))).toEqual({ coin: 3 });
    expect(t.has(String(d._id))).toBe(false);
    expect(t.size).toBe(3);
  });
});
