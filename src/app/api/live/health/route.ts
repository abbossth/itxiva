import os from "node:os";
import { NextResponse } from "next/server";
import { requestStats } from "@/lib/live-game/diag";
import { snapshotStats } from "@/lib/live-game/live-cache";

// Ochiq sog'liq ko'rsatkichlari (faqat raqamlar, hech qanday foydalanuvchi ma'lumoti yo'q): qaysi server nusxasi,
// band-bo'shligi, xotira, o'yin yurituvchisi ishlayaptimi. Jonli o'yin qotishini tashqaridan tekshirish uchun.
export const dynamic = "force-dynamic";

export async function GET() {
  // Bir martalik coin tiklash natijasi (faqat sonlar)
  let recovery: unknown = null;
  try {
    const { connectToDatabase } = await import("@/lib/db/connect");
    const { MaintenanceRun } = await import("@/lib/db/models/maintenance-run.model");
    await connectToDatabase();
    const { ONE_TIME_RECOVERY_KEY } = await import("@/lib/coin-recovery");
    const r = await MaintenanceRun.findOne({ key: ONE_TIME_RECOVERY_KEY }).select("at result").lean();
    recovery = r ? { at: r.at, result: r.result } : null;
  } catch {
    recovery = "unavailable";
  }
  const g = globalThis as { __itxivaLiveDriverStat?: { at: number; ms: number; active: number } };
  const d = g.__itxivaLiveDriverStat;
  const since = Date.now() - 60_000;
  const snaps = snapshotStats().filter((s) => s.at >= since);
  const ms = snaps.map((s) => s.ms).sort((a, b) => a - b);
  return NextResponse.json(
    {
      instance: os.hostname().slice(-4),
      build: (process.env.GIT_SHA ?? "dev").slice(0, 7),
      uptimeMin: Math.round(process.uptime() / 60),
      loadAvg: os.loadavg().map((x) => +x.toFixed(2)),
      cpus: os.cpus().length,
      memFreeMb: Math.round(os.freemem() / 1048576),
      rssMb: Math.round(process.memoryUsage().rss / 1048576),
      driver: d ? { lastTickAgoS: Math.round((Date.now() - d.at) / 1000), tickMs: d.ms, activeGames: d.active } : null,
      // So'nggi 2 daqiqada o'quvchilar holat so'ragan o'yinlar soni — avtomatik deploy shu 0 bo'lguncha kutadi
      liveNow: new Set(snapshotStats().filter((x) => x.at >= Date.now() - 120_000).map((x) => x.gameId)).size,
      snapshots: { loadsPerMin: ms.length, p50: ms[Math.floor(ms.length / 2)] ?? 0, max: ms[ms.length - 1] ?? 0, maxPlayers: Math.max(0, ...snaps.map((s) => s.players)) },
      ...requestStats(),
      recovery,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
