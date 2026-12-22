import { randomUUID } from "node:crypto";

// Jonli o'yin yurituvchisi: har 2 soniyada faol o'yinlarni tekshiradi va vaqti kelgan qadamni bajaradi (natija,
// keyingi savol, arena, g'oliblar). Shunda o'yin hech kim so'rov yubormasa ham to'xtab qolmaydi.
// Kalit — shu jarayonning ichida: server action'ni brauzerdan chaqirib bo'lmaydi.

const TICK_MS = 2000;
const g = globalThis as {
  __itxivaLiveDriverKey?: string;
  __itxivaLiveDriver?: ReturnType<typeof setInterval>;
  /** Sog'liq sahifasi uchun: oxirgi tekshiruv vaqti, davomiyligi va faol o'yinlar soni */
  __itxivaLiveDriverStat?: { at: number; ms: number; active: number };
};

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
      const t0 = Date.now();
      const { driveLiveGamesAction } = await import("@/actions/live-game.actions");
      const active = await driveLiveGamesAction(g.__itxivaLiveDriverKey!);
      g.__itxivaLiveDriverStat = { at: Date.now(), ms: Date.now() - t0, active };
      if (active === 0) idle = 4;
    } catch (error) {
      console.error("Live driver tick error:", error);
    } finally {
      running = false;
    }
  }, TICK_MS);
  g.__itxivaLiveDriver.unref?.();
}

// «Testlar» tayyorlik jarimasi: aniq muddatda (23:59:59) qo'llanadi — 5 daqiqalik cron faqat zaxira.
// Server qayta ishga tushsa taymer yangidan qo'yiladi; jarima kalitlari takror qo'llashga yo'l qo'ymaydi.
if (enabled && !(globalThis as { __itxivaReadyPenaltyTimer?: boolean }).__itxivaReadyPenaltyTimer) {
  (globalThis as { __itxivaReadyPenaltyTimer?: boolean }).__itxivaReadyPenaltyTimer = true;
  void (async () => {
    try {
      const { READY_PENALTY } = await import("@/lib/practice/ready-tiers");
      const wait = READY_PENALTY.deadline.getTime() + 50 - Date.now();
      if (wait <= 0 || wait > 2 * 86_400_000) return;
      const t = setTimeout(async () => {
        try {
          const { connectToDatabase } = await import("@/lib/db/connect");
          await connectToDatabase();
          const { applyReadyPenalty } = await import("@/lib/practice/ready-penalty");
          const r = await applyReadyPenalty();
          console.log("Ready penalty applied at deadline:", r);
        } catch (error) {
          console.error("Ready penalty timer error:", error);
        }
      }, wait);
      t.unref?.();
    } catch (error) {
      console.error("Ready penalty timer setup error:", error);
    }
  })();
}

// Bir martalik texnik ishlar: server ishga tushgach (baza tayyor bo'lgach) — kalit bo'yicha faqat bir marta
if (enabled && !(globalThis as { __itxivaMaintenance?: boolean }).__itxivaMaintenance) {
  (globalThis as { __itxivaMaintenance?: boolean }).__itxivaMaintenance = true;
  const t = setTimeout(async () => {
    try {
      const { runOneTimeCoinRecovery } = await import("@/lib/coin-recovery");
      await runOneTimeCoinRecovery();
    } catch (error) {
      console.error("One-time coin recovery error:", error);
    }
    // Imtihon mukofoti (o'tgan — 100, 90+ — 200 coin): deploydan oldin topshirganlar ham oladi (bir marta, takror berilmaydi)
    try {
      const { settleRecentExamRewards } = await import("@/lib/exam-rewards");
      const { dateFromKey } = await import("@/lib/schedule");
      const { dayKey } = await import("@/lib/gamification/periods");
      const n = await settleRecentExamRewards(dateFromKey(dayKey()));
      if (n > 0) console.log(`Exam rewards settled on start: ${n} coin`);
    } catch (error) {
      console.error("Exam rewards on start error:", error);
    }
    // Telegram guruhlari: webhook guruh hodisalarini (bot qo'shildi/chiqarildi) ham olsin
    try {
      const { ensureTelegramWebhookUpdates } = await import("@/lib/telegram/webhook-setup");
      await ensureTelegramWebhookUpdates();
    } catch (error) {
      console.error("Telegram webhook setup error:", error);
    }
  }, 20_000);
  t.unref?.();
}
