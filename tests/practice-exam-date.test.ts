import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/connect", () => ({ connectToDatabase: vi.fn() }));

import { normalizeSettings, DEFAULT_PRACTICE_SETTINGS } from "@/lib/practice/settings";
import { daysUntil } from "@/lib/practice/service";

describe("imtihon sanasi", () => {
  it("sozlamada sana tekshiriladi, noto'g'risi standartga qaytadi", () => {
    expect(normalizeSettings({ examDate: "2026-12-20" }).examDate).toBe("2026-12-20");
    expect(normalizeSettings({ examDate: "" }).examDate).toBe("");
    expect(normalizeSettings({ examDate: "20.12.2026" }).examDate).toBe(DEFAULT_PRACTICE_SETTINGS.examDate);
    expect(normalizeSettings({}).examDate).toBe(DEFAULT_PRACTICE_SETTINGS.examDate);
  });

  it("qolgan kunlar Toshkent sanasi bo'yicha hisoblanadi", () => {
    // 14-dekabr, Toshkentda 17:00 (UTC 12:00)
    const now = new Date("2026-12-14T12:00:00Z");
    expect(daysUntil("2026-12-20", now)).toBe(6);
    expect(daysUntil("2026-12-14", now)).toBe(0);
    expect(daysUntil("2026-12-13", now)).toBeNull();
    expect(daysUntil("", now)).toBeNull();
    // Toshkentda 15-dekabr 01:00 (UTC 14-dekabr 20:00) — allaqachon 5 kun
    expect(daysUntil("2026-12-20", new Date("2026-12-14T20:00:00Z"))).toBe(5);
  });
});
