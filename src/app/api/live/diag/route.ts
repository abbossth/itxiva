import os from "node:os";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { snapshotStats } from "@/lib/live-game/live-cache";
import { requestStats } from "@/lib/live-game/diag";

// Ustoz uchun: jonli o'yin paytida server holati (protsessor, xotira, kechikishlar, o'yin yuklanish vaqti).
// Faqat raqamlar — o'quvchilar ma'lumoti yo'q.
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "mentor") return NextResponse.json({ error: "Faqat ustoz uchun" }, { status: 403 });
  const mem = process.memoryUsage();
  const since = Date.now() - 60_000;
  const snaps = snapshotStats().filter((s) => s.at >= since);
  const games = new Map<string, { loads: number; players: number; avgMs: number; maxMs: number }>();
  for (const s of snaps) {
    const g = games.get(s.gameId) ?? { loads: 0, players: 0, avgMs: 0, maxMs: 0 };
    g.avgMs = Math.round((g.avgMs * g.loads + s.ms) / (g.loads + 1));
    g.loads++;
    g.players = s.players;
    g.maxMs = Math.max(g.maxMs, s.ms);
    games.set(s.gameId, g);
  }
  return NextResponse.json(
    {
      at: new Date().toISOString(),
      build: process.env.GIT_SHA ?? null,
      server: {
        uptimeMin: Math.round(process.uptime() / 60),
        cpus: os.cpus().length,
        loadAvg: os.loadavg().map((x) => +x.toFixed(2)),
        memFreeMb: Math.round(os.freemem() / 1048576),
        memTotalMb: Math.round(os.totalmem() / 1048576),
        processRssMb: Math.round(mem.rss / 1048576),
        heapUsedMb: Math.round(mem.heapUsed / 1048576),
      },
      lastMinute: requestStats(),
      games: [...games.entries()].map(([id, g]) => ({ id, ...g })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
