import { afterEach, describe, expect, it, vi } from "vitest";
import { isStaleActionError, runAction } from "@/lib/stale-action";

// Deploydan keyin eski sahifadagi server action rad etilsa — imtihon sinovi qotib qolmaydi: xabar va qayta ochish
describe("Eskirgan server action", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("«Failed to find Server Action» — eskirgan; oddiy tarmoq xatosi — yo'q", () => {
    expect(isStaleActionError(new Error('Failed to find Server Action "7f3a". This request might be from an older or newer deployment.'))).toBe(true);
    expect(isStaleActionError(new TypeError("Failed to fetch"))).toBe(false);
  });

  it("eskirgan: xabar va 1,5 soniyadan keyin qayta ochiladi; tarmoq xatosi: qayta urinish xabari", async () => {
    vi.useFakeTimers();
    const reload = vi.fn();
    vi.stubGlobal("window", { location: { reload } });
    const errors: string[] = [];
    expect(await runAction(() => Promise.reject(new Error("Server Action not found")), (m) => errors.push(m))).toBeNull();
    expect(errors[0]).toContain("Sayt yangilandi");
    vi.advanceTimersByTime(1500);
    expect(reload).toHaveBeenCalledOnce();
    expect(await runAction(() => Promise.reject(new TypeError("Failed to fetch")), (m) => errors.push(m))).toBeNull();
    expect(errors[1]).toContain("Internet");
    expect(await runAction(async () => 5, () => {})).toBe(5);
  });
});
