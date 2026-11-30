import Link from "next/link";
import { Gamepad2, Trophy } from "lucide-react";
import { LIVE_MODES } from "@/lib/live-game/modes";
import type { LiveGameMode, LiveGameStatus } from "@/lib/db/models/live-game.model";
import { DAILY_GAME_HOUR, DAILY_PRIZES, DAILY_TEAM_PRIZE } from "@/lib/live-game/daily";

export type DailyGameInfo = { id: string; mode: LiveGameMode; status: LiveGameStatus } | null;

/** O'quvchi bosh sahifasi: har kuni 21:00 dagi barcha sinflar uchun katta jonli o'yin */
export function DailyGameCard({ game }: { game: DailyGameInfo }) {
  const live = game && game.status !== "finished";
  return (
    <section
      aria-label="Kechki katta o'yin"
      className="stagger-item overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 p-4 text-white shadow-lg"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Gamepad2 className="h-8 w-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-white/70">Har kuni {DAILY_GAME_HOUR}:00 · barcha sinflar</p>
          <h2 className="text-lg font-black">
            {live ? `Kechki katta o'yin boshlandi: ${LIVE_MODES[game.mode].title}!` : game ? "Bugungi katta o'yin tugadi — ertaga yana!" : `Bugun ${DAILY_GAME_HOUR}:00 da katta jonli o'yin`}
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-white/85">
            <Trophy className="h-4 w-4" /> 🥇 {DAILY_PRIZES[0]} · 🥈 {DAILY_PRIZES[1]} · 🥉 {DAILY_PRIZES[2]} coin · jamoaviyda g&apos;olib jamoaning har biriga {DAILY_TEAM_PRIZE} coin.
            Har kimga o&apos;z sinfi savollari, oxirida final arena.
          </p>
        </div>
        {live && (
          <Link
            href={`/live/${game.id}`}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 text-sm font-black text-violet-700 shadow transition active:scale-95"
          >
            Qo&apos;shilish
          </Link>
        )}
      </div>
    </section>
  );
}
