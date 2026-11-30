import { describe, expect, it } from "vitest";
import { HOMEWORK_PENALTY, PENALTY_LADDER_LABEL, penaltyAmount } from "@/lib/penalty-ladder";
import { ATTENDANCE_COINS, coinRuleLabel } from "@/lib/attendance-status";

describe("coin qoidalari (2026-11-30)", () => {
  it("darsga kelgan +20, kechikkan +10", () => {
    expect(ATTENDANCE_COINS).toMatchObject({ present: 20, late: 10, excused: 0, absentLadder: true });
  });
  it("sababsiz qoldirish: oy ichida 1-marta −50, keyingilari −100", () => {
    expect([1, 2, 3, 5].map(penaltyAmount)).toEqual([50, 100, 100, 100]);
    expect(PENALTY_LADDER_LABEL).toBe("−50 / −100");
    expect(coinRuleLabel(ATTENDANCE_COINS, "absent")).toBe("−50 / −100");
  });
  it("uyga vazifa muddatida topshirilmasa −45", () => {
    expect(HOMEWORK_PENALTY).toBe(45);
  });
});
