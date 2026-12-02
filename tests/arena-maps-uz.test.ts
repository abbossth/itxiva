import { describe, expect, it } from "vitest";
import { ARENA_MAPS, MAP_PACKS, PLAYER_R, resolve, teamHomeSpots, teamSpawn, zonePlan, type ArenaMap } from "@/lib/live-game/pvp";

const NEW = ["khiva", "bukhara", "tashcity", "magic", "arda"] as const;

/** Is a player circle at (x, y) free of walls/voids/pools and inside the map */
const free = (m: ArenaMap, x: number, y: number, r = PLAYER_R) =>
  x >= r && y >= r && x <= m.w - r && y <= m.h - r && !m.walls.some((w) => x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h);

/** Cells reachable on foot from the map centre (teleports count as links) */
function reachable(m: ArenaMap) {
  const S = 20;
  const cols = Math.ceil(m.w / S);
  const rows = Math.ceil(m.h / S);
  const ok = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && free(m, c * S + S / 2, r * S + S / 2, PLAYER_R - 2);
  const seen = new Uint8Array(cols * rows);
  const cell = (x: number, y: number) => [Math.floor(x / S), Math.floor(y / S)] as const;
  const near = (x: number, y: number) => {
    const [c0, r0] = cell(x, y);
    for (let d = 0; d < 6; d++) for (let dc = -d; dc <= d; dc++) for (let dr = -d; dr <= d; dr++) if (ok(c0 + dc, r0 + dr)) return [c0 + dc, r0 + dr] as const;
    return null;
  };
  const start = near(m.w / 2, m.h / 2)!;
  const q: number[] = [start[0] + start[1] * cols];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop()!;
    const c = i % cols;
    const r = (i - c) / cols;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nc = c + dc;
      const nr = r + dr;
      const j = nc + nr * cols;
      if (ok(nc, nr) && !seen[j]) {
        seen[j] = 1;
        q.push(j);
      }
    }
  }
  return (x: number, y: number) => {
    const n = near(x, y);
    return Boolean(n && seen[n[0] + n[1] * cols]);
  };
}

describe("O'zbekiston xaritalari", () => {
  it("yangi to'plamda 5 xarita, shakli to'rtburchak emas, o'lchamlari har xil", () => {
    expect(MAP_PACKS.find((p) => p.id === "uzbek")?.maps).toEqual([...NEW]);
    for (const id of NEW) expect(ARENA_MAPS[id].voids.length + ARENA_MAPS[id].pools.length).toBeGreaterThan(0);
    expect(new Set(NEW.map((id) => `${ARENA_MAPS[id].w}x${ARENA_MAPS[id].h}`)).size).toBeGreaterThanOrEqual(4);
  });

  for (const id of NEW) {
    it(`${id}: paydo bo'lish, sovg'a, baza, teleport va jamoa uylari — bo'sh joyda va markazdan yetib boriladi`, () => {
      const m = ARENA_MAPS[id];
      const reach = reachable(m);
      const pts = [
        ...m.spawns.map((p) => ["spawn", p] as const),
        ...m.pickups.map((p) => ["pickup", p] as const),
        ...m.bases.map((p) => ["base", p] as const),
        ...m.teleports.flatMap((t) => [["tp", t.a] as const, ["tp", t.b] as const]),
        ...[0, 1, 2, 3].flatMap((t) => teamHomeSpots(t, m).map((p) => ["home", p] as const)),
        ...[0, 1, 2, 3].flatMap((t) => [0, 3, 7].map((i) => ["teamSpawn", teamSpawn(t, i, m)] as const)),
      ];
      for (const [kind, p] of pts) {
        expect(free(m, p.x, p.y, kind === "pickup" || kind === "home" ? 20 : PLAYER_R - 1), `${kind} ${p.x},${p.y}`).toBe(true);
        expect(reach(p.x, p.y), `${kind} ${p.x},${p.y} yetib bo'lmaydi`).toBe(true);
      }
      expect(m.spawns.length).toBeGreaterThanOrEqual(8);
      // Markaziy (umumiy) sovg'a — aynan markazda; zona oxiri ham bo'sh joyda
      expect(m.pickups[0]).toEqual({ x: m.w / 2, y: m.h / 2 });
      const z = zonePlan(m, 7);
      expect(free(m, z.fx, z.fy, 10) || reach(z.fx, z.fy)).toBe(true);
      // resolve() o'yinchini hech qachon tashqariga chiqarib yubormaydi
      const r = resolve(5, 5, PLAYER_R, m);
      expect(r.x).toBeGreaterThanOrEqual(PLAYER_R);
    });

    it(`${id}: to'rt chorakka simmetrik (jamoalar teng)`, () => {
      const m = ARENA_MAPS[id];
      const key = (r: { x: number; y: number; w: number; h: number }) => `${Math.round(r.x)}:${Math.round(r.y)}:${r.w}:${r.h}`;
      const all = new Set(m.walls.map(key));
      for (const w of m.walls) {
        expect(all.has(key({ x: m.w - w.x - w.w, y: w.y, w: w.w, h: w.h })), `x-ko'zgu ${key(w)}`).toBe(true);
        expect(all.has(key({ x: w.x, y: m.h - w.y - w.h, w: w.w, h: w.h })), `y-ko'zgu ${key(w)}`).toBe(true);
      }
    });
  }
});

describe("O'zbekiston xaritalari o'lchami", () => {
  const playable = (m: ArenaMap) => {
    let free = 0;
    let n = 0;
    for (let x = 10; x < m.w; x += 25) for (let y = 10; y < m.h; y += 25) {
      n++;
      if (!m.walls.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)) free++;
    }
    return (free / n) * m.w * m.h;
  };
  it("o'ynaladigan maydoni klassik xaritalardan kamida 1,5 baravar katta (shaklli chetlari bilan ham)", () => {
    const classic = Math.max(...MAP_PACKS[0].maps.map((id) => playable(ARENA_MAPS[id])));
    for (const id of NEW) expect(playable(ARENA_MAPS[id]) / classic, id).toBeGreaterThanOrEqual(1.5);
  });
});
