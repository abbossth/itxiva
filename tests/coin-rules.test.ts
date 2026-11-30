import { describe, expect, it } from "vitest";
import { HOMEWORK_PENALTY, PENALTY_LADDER_LABEL, penaltyAmount } from "@/lib/penalty-ladder";
import { ATTENDANCE_COINS, coinRuleLabel } from "@/lib/attendance-status";
import { DEFAULT_HOMEWORK_COINS, homeworkXpFor, maxHomeworkCoins, suggestHomeworkCoins } from "@/lib/homework-status";

describe("coin qoidalari (2026-11-30)", () => {
  it("darsga kelgan +50, kechikkan +20", () => {
    expect(ATTENDANCE_COINS).toMatchObject({ present: 50, late: 20, excused: 0, absentLadder: true });
  });
  it("sababsiz qoldirish: oy ichida 1-marta −50, keyingilari −100", () => {
    expect([1, 2, 3, 5].map(penaltyAmount)).toEqual([50, 100, 100, 100]);
    expect(PENALTY_LADDER_LABEL).toBe("−50 / −100");
    expect(coinRuleLabel(ATTENDANCE_COINS, "absent")).toBe("−50 / −100");
  });
  it("uyga vazifa muddatida topshirilmasa −45", () => {
    expect(HOMEWORK_PENALTY).toBe(45);
  });
  it("uyga vazifa: sukut bo'yicha +40 coin, XP — yarmi", () => {
    expect(DEFAULT_HOMEWORK_COINS).toBe(40);
    expect([40, 17, 0].map(homeworkXpFor)).toEqual([20, 9, 0]);
  });
  it("muddatdan keyin topshirilgan vazifa: vaqtida topshirilganga nisbatan 20% kam coin", () => {
    expect(maxHomeworkCoins(40, false)).toBe(40);
    expect(maxHomeworkCoins(40, true)).toBe(32);
    expect(suggestHomeworkCoins(100, 40, false)).toBe(40);
    expect(suggestHomeworkCoins(100, 40, true)).toBe(32);
    expect(suggestHomeworkCoins(50, 40, true)).toBe(16);
  });
});
