import { expect, it } from "vitest";
import { ARENA_MAPS, inWall, resolve, PLAYER_R } from "@/lib/live-game/pvp";
// Devorlar to'ri (tezlik uchun) to'liq tekshiruv bilan aynan bir xil natija berishi shart
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
it("devorlar to'ri: inWall to'liq tekshiruv bilan bir xil, resolve o'yinchini devor ichida qoldirmaydi", () => {
  let checks = 0;
  for (const m of Object.values(ARENA_MAPS)) {
    const brute = (x: number, y: number) => m.walls.some((w) => x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h);
    for (let i = 0; i < 20000; i++) {
      const x = rnd() * m.w, y = rnd() * m.h;
      expect(inWall(x, y, m)).toBe(brute(x, y));
      checks++;
    }
    for (let x = 0; x <= m.w; x += 80) for (let y = 0; y <= m.h; y += 80) expect(inWall(x, y, m)).toBe(brute(x, y));
    // resolve never leaves a player inside a wall
    for (let i = 0; i < 3000; i++) {
      const p = resolve(rnd() * m.w, rnd() * m.h, PLAYER_R, m);
      expect(inWall(p.x, p.y, m)).toBe(false);
    }
  }
  expect(checks).toBeGreaterThan(0);
});
