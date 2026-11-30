import { describe, expect, it } from "vitest";
import { PvpRoom } from "@/lib/live-game/pvp-room";
import { ARENA_MAPS, TEAM_PICKUP_EVERY_MS, inWall, livingTeams, teamHomeSpots, teamPickupWave, teamStartPickups } from "@/lib/live-game/pvp";

const START = 1_000_000;

describe("jamoaviy arena: teng sovg'alar", () => {
  it("har xaritada uy joylari devorda emas va har jamoa bazasidan bir xil uzoqlikda", () => {
    for (const map of Object.values(ARENA_MAPS)) {
      const dists = [0, 1, 2, 3].map((t) => {
        const b = map.bases[t];
        return teamHomeSpots(t, map).map((s) => {
          expect(inWall(s.x, s.y, map)).toBe(false);
          return Math.hypot(s.x - b.x, s.y - b.y);
        });
      });
      // Devor sababli biroz siljigan bo'lishi mumkin — lekin farq katta emas
      const avg = dists.map((d) => d.reduce((a, b) => a + b, 0) / d.length);
      expect(Math.max(...avg) - Math.min(...avg)).toBeLessThan(160);
    }
  });

  it("boshida har jamoaga qalqon va jon; to'lqinda har jamoaga bir xil tur", () => {
    const start = teamStartPickups([0, 1]);
    expect(start.filter((p) => p.kind === "shield")).toHaveLength(2);
    expect(start.filter((p) => p.kind === "heart")).toHaveLength(2);
    const wave = teamPickupWave(start, [0, 1], () => 0.1);
    expect(wave).toHaveLength(2);
    expect(new Set(wave.map((w) => w.kind)).size).toBe(1);
    // Uy to'lgach — shu jamoaga yangi chiqmaydi
    const full = [...start, ...wave];
    expect(teamPickupWave(full, [0, 1], () => 0.1)).toHaveLength(0);
    expect(livingTeams([{ team: 1 }, { team: 0, out: true }, { team: -1 }, { team: 1 }])).toEqual([1]);
  });

  it("real vaqt xonasi jamoaviy jangda uy sovg'alarini qo'yadi va to'lqinlab to'ldiradi", () => {
    const room = new PvpRoom("g", 1, START, START + 120_000, () => 0.3);
    const join = (p: string, team: number) =>
      room.join({ p, n: p, skin: "bolt", weapon: "Lazer-1", cooldown: 0.36, lives: 100, maxLives: 100, x: 400, y: 400, shieldUntil: START, team });
    join("a", 0);
    join("b", 1);
    room.step(START + 10);
    const home0 = teamHomeSpots(0, room.map);
    const home1 = teamHomeSpots(1, room.map);
    const at = (s: { x: number; y: number }) => room.pickups.find((p) => p.x === s.x && p.y === s.y)?.kind;
    expect([at(home0[0]), at(home0[1])]).toEqual(["shield", "heart"]);
    expect([at(home1[0]), at(home1[1])]).toEqual(["shield", "heart"]);
    room.step(START + 10 + TEAM_PICKUP_EVERY_MS);
    expect(at(home0[2])).toBeDefined();
    expect(at(home0[2])).toBe(at(home1[2]));
  });
});
