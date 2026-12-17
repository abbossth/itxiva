import { describe, expect, it } from "vitest";
import { RATES, applyRate, cycleRate, rateLabel } from "@/components/chat/playback-rate";

describe("ovozli/video xabar tezligi", () => {
  it("1x → 1.25x → 1.5x → 2x → 1x; elementga qo'yiladi (ohang saqlanadi)", () => {
    const el = { defaultPlaybackRate: 1, playbackRate: 1, preservesPitch: false } as unknown as HTMLMediaElement;
    const seen: string[] = [];
    for (let i = 0; i < RATES.length; i++) {
      cycleRate();
      const r = RATES[(i + 1) % RATES.length];
      applyRate(el, r);
      seen.push(rateLabel(el.playbackRate));
    }
    expect(seen).toEqual(["1.25x", "1.5x", "2x", "1x"]);
    expect(el.preservesPitch).toBe(true);
  });
});
