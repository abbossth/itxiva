import { describe, expect, it } from "vitest";
import { computeAwards, gameHasTeams } from "@/lib/live-game/modes";

// Jamoaviy qilib yaratilgan Kiber arena: mukofot jamoaviy — g'olib jamoaning har a'zosiga
describe("jamoaviy Kiber arena taqdirlash", () => {
  const players = [
    { id: "a1", score: 900, eliminated: false, eliminatedAt: null, team: 0, joinedAt: 1 },
    { id: "a2", score: 300, eliminated: false, eliminatedAt: null, team: 0, joinedAt: 2 },
    { id: "b1", score: 1000, eliminated: false, eliminatedAt: null, team: 1, joinedAt: 3 },
    { id: "b2", score: 100, eliminated: false, eliminatedAt: null, team: 1, joinedAt: 4 },
  ];
  it("arena + teamArena — jamoaviy deb hisoblanadi", () => {
    expect(gameHasTeams("arena", { teamArena: true })).toBe(true);
    expect(gameHasTeams("arena", { teamArena: false })).toBe(false);
  });
  it("g'olib jamoa (o'rtacha ochko) a'zolarining hammasi 1-o'rin mukofotini oladi", () => {
    const awards = computeAwards("arena", players, [30, 20, 10], 2, [], true);
    expect(awards.map((a) => a.id).sort()).toEqual(["a1", "a2"]);
    expect(awards.every((a) => a.place === 1 && a.coins === 30)).toBe(true);
  });
  it("yakka arena — avvalgidek 1/2/3-o'rinlar", () => {
    const awards = computeAwards("arena", players, [30, 20, 10], 2, [], false);
    expect(awards.map((a) => [a.id, a.coins])).toEqual([["b1", 30], ["a1", 20], ["a2", 10]]);
  });
});

// Jamoaviy sarguzasht: g'olib maqsad bo'yicha (penaltida — gollar), ochko o'rtachasi emas; jadvalda ham shu ko'rsatiladi
describe("jamoaviy sarguzasht: g'olib va natija yozuvi", () => {
  it("penaltida gol ko'p urgan jamoa ochkosi kam bo'lsa ham g'olib; natijada gollar ko'rinadi", async () => {
    const { teamStandingsFor } = await import("@/lib/live-game/modes");
    const { teamAdventureMetric } = await import("@/lib/live-game/team-adventures");
    const players = [
      { id: "r1", score: 2320, eliminated: false, eliminatedAt: null, team: 0, joinedAt: 1 },
      { id: "b1", score: 3040, eliminated: false, eliminatedAt: null, team: 1, joinedAt: 2 },
    ];
    const cells = [4, 2, 0, 0];
    expect(teamStandingsFor("football", players, 2, cells).map((s) => s.team)).toEqual([0, 1]);
    expect(computeAwards("football", players, [30], 2, cells).map((a) => a.id)).toEqual(["r1"]);
    expect(teamAdventureMetric("football", cells, 0)).toBe("⚽ 4 gol");
    expect(teamAdventureMetric("siege", [0, 640, 0, 0], 1)).toBe("🏰 640 HP");
    expect(teamAdventureMetric("island", [36, 20, 0, 0, 1, 0, 0, 0], 0)).toBe("🏁 1-bo'lib yetdi");
    expect(teamAdventureMetric("island", [36, 20, 0, 0, 1, 0, 0, 0], 1)).toBe("🏝 20/36 katak");
  });
});
