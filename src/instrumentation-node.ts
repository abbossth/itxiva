import { randomUUID } from "node:crypto";

// Jonli o'yin yurituvchisi: har 2 soniyada faol o'yinlarni tekshiradi va vaqti kelgan qadamni bajaradi (natija,
// keyingi savol, arena, g'oliblar). Shunda o'yin hech kim so'rov yubormasa ham to'xtab qolmaydi.
// Kalit — shu jarayonning ichida: server action'ni brauzerdan chaqirib bo'lmaydi.

const TICK_MS = 2000;
const g = globalThis as { __itxivaLiveDriverKey?: string; __itxivaLiveDriver?: ReturnType<typeof setInterval> };

// Faqat production serverda (mahalliy `next dev` ham production bazasiga ulanadi — u yerdagi o'yinlarga aralashmasin)
const enabled = process.env.NODE_ENV === "production" && process.env.LIVE_DRIVER !== "off" && !process.env.VITEST;

if (enabled && !g.__itxivaLiveDriver) {
  g.__itxivaLiveDriverKey = randomUUID();
  let running = false;
  // Faol o'yin yo'q bo'lsa — keyingi 4 tekshiruv o'tkazib yuboriladi (bazaga ~10 s da bir so'rov)
  let idle = 0;
  g.__itxivaLiveDriver = setInterval(async () => {
    if (running) return;
    if (idle > 0) {
      idle--;
      return;
    }
    running = true;
    try {
      const { driveLiveGamesAction } = await import("@/actions/live-game.actions");
      const active = await driveLiveGamesAction(g.__itxivaLiveDriverKey!);
      if (active === 0) idle = 4;
    } catch (error) {
      console.error("Live driver tick error:", error);
    } finally {
      running = false;
    }
  }, TICK_MS);
  g.__itxivaLiveDriver.unref?.();
}
