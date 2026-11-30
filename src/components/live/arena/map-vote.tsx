"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { ARENA_MAPS, MAP_PACKS, packById, type MapId, type MapPack, type PackId } from "@/lib/live-game/pvp";
import { drawMapPreview } from "./pvp-draw";
import { useCountdown } from "../live-ui";
import { cn } from "@/lib/utils";

// Jang oldidan ikki bosqichli ovoz:
//  1) xaritalar to'plami (Klassik olamlar, Yovvoyi dunyolar, O'zbekiston) — proyektorda kim qaysisini tanlagani ko'rinadi;
//  2) g'olib to'plam ichidan xarita — hamma faqat shu to'plam xaritalaridan tanlaydi.

export interface MapVoteView {
  stage: "pack" | "map";
  pack: PackId | null;
  endsInMs: number;
  counts: Record<MapId, number>;
  packCounts: Record<PackId, number>;
  packVoters: Record<PackId, string[]>;
  voted: number;
  total: number;
}

function Preview({ id, className }: { id: MapId; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => drawMapPreview(c, ARENA_MAPS[id]);
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => ro.disconnect();
  }, [id]);
  return <canvas ref={ref} className={cn("block aspect-[16/9] w-full rounded-lg bg-black/40", className)} aria-hidden />;
}

function Header({ vote, title, sub, big }: { vote: MapVoteView; title: string; sub?: string; big: boolean }) {
  const left = useCountdown(vote.endsInMs, vote.endsInMs > 0);
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className={cn("font-black uppercase tracking-[0.3em] text-fuchsia-300", big ? "text-sm" : "text-[10px] sm:text-xs")}>
          Kiber jang · {vote.stage === "pack" ? "1-bosqich" : "2-bosqich"}
        </p>
        <p className={cn("font-black leading-tight", big ? "text-3xl lg:text-4xl" : "text-xl sm:text-2xl")}>{title}</p>
        <p className={cn("text-slate-300", big ? "text-base" : "text-xs sm:text-sm")}>
          {sub ? <>{sub} · </> : null}
          Ovoz berdi: <b className="text-white">{vote.voted}</b> / {vote.total}
        </p>
      </div>
      <span key={Math.ceil(left / 1000)} className={cn("quiz-count shrink-0 font-mono font-black tabular-nums", big ? "text-5xl lg:text-6xl" : "text-3xl sm:text-4xl", left <= 3000 && "text-rose-400")}>
        {Math.ceil(left / 1000)}
      </span>
    </div>
  );
}

function Bar({ n, max, big }: { n: number; max: number; big: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-full bg-white/10", big ? "h-2" : "h-1")}>
      <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-300 transition-[width] duration-500" style={{ width: `${(n / Math.max(1, max)) * 100}%` }} />
    </div>
  );
}

/** To'plam kartasi: xaritalari (kichik), ovozlar soni va — proyektorda — kim tanlagani */
function PackCard({
  p,
  n,
  max,
  voters,
  mine,
  lead,
  big,
  onPick,
}: {
  p: MapPack;
  n: number;
  max: number;
  voters?: string[];
  mine: boolean;
  lead: boolean;
  big: boolean;
  onPick?: () => void;
}) {
  const Card = onPick ? "button" : "div";
  return (
    <Card
      {...(onPick ? { type: "button" as const, onClick: onPick, "aria-pressed": mine } : {})}
      className={cn(
        "relative flex min-w-0 flex-col gap-2 rounded-2xl p-2.5 text-left ring-2 transition-all",
        onPick && "cursor-pointer active:scale-[0.98]",
        mine ? "bg-white/15 ring-amber-300" : lead ? "bg-white/10 ring-fuchsia-400/70" : "bg-white/5 ring-white/10"
      )}
    >
      <div className={cn("grid gap-1", p.maps.length > 4 ? "grid-cols-5 lg:grid-cols-3" : "grid-cols-4 lg:grid-cols-2")}>
        {p.maps.map((id) => (
          <Preview key={id} id={id} className="rounded-md" />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className={big ? "text-3xl" : "text-2xl"}>{p.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className={cn("block font-black leading-tight", big ? "text-lg lg:text-xl" : "")}>{p.name}</span>
          <span className={cn("block leading-snug text-slate-300", big ? "text-sm" : "text-xs")}>{p.tagline}</span>
        </span>
        <span className={cn("shrink-0 font-mono font-black tabular-nums", big ? "text-3xl" : "text-lg")}>{n}</span>
      </div>
      <Bar n={n} max={max} big={big} />
      {voters && voters.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {voters.map((name, i) => (
            <span key={`${name}${i}`} className="live-pop rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-white">
              {name}
            </span>
          ))}
          {n > voters.length && <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs font-bold text-slate-300">+{n - voters.length}</span>}
        </div>
      )}
      {mine && (
        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-900 shadow-lg">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      )}
    </Card>
  );
}

/** Bitta xarita kartasi */
function MapCard({ id, n, max, mine, lead, big, onPick, busy }: { id: MapId; n: number; max: number; mine: boolean; lead: boolean; big: boolean; onPick?: () => void; busy?: boolean }) {
  const m = ARENA_MAPS[id];
  const Card = onPick ? "button" : "div";
  return (
    <Card
      {...(onPick ? { type: "button" as const, onClick: onPick, disabled: busy, "aria-pressed": mine } : {})}
      className={cn(
        "relative flex min-w-0 flex-col rounded-xl text-left ring-2 transition-all",
        big ? "gap-1.5 p-2" : "gap-1 p-1 sm:gap-1.5 sm:p-2",
        onPick && "cursor-pointer active:scale-[0.97]",
        mine ? "bg-white/15 ring-amber-300" : lead ? "bg-white/10 ring-fuchsia-400/70" : "bg-white/5 ring-white/10"
      )}
    >
      {/* Proyektorda ikki qator ham ekranga sig'sin */}
      <Preview id={id} className={big ? "max-h-[30vh]" : undefined} />
      <div className="flex min-w-0 items-center gap-1">
        <span className={cn("shrink-0", big ? "text-2xl" : "text-sm sm:text-lg")}>{m.emoji}</span>
        <span className={cn("min-w-0 flex-1 font-black leading-tight", big ? "truncate text-base lg:text-lg" : "line-clamp-2 text-[11px] sm:text-sm")}>{m.name}</span>
        <span className={cn("shrink-0 font-mono font-black tabular-nums", big ? "text-2xl" : "text-sm sm:text-lg")}>{n}</span>
      </div>
      {big && <p className="line-clamp-2 text-xs text-slate-300">{m.tagline}</p>}
      <Bar n={n} max={max} big={big} />
      {mine && (
        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-900 shadow-lg sm:h-6 sm:w-6">
          <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={3} />
        </span>
      )}
    </Card>
  );
}

const leaderOf = <K extends string>(ids: K[], counts: Record<K, number>): K | null => {
  let best: K | null = null;
  for (const id of ids) if ((counts[id] ?? 0) > 0 && (best === null || counts[id] > counts[best])) best = id;
  return best;
};

export function MapVote({
  vote,
  myVote = null,
  myPack = null,
  onVote,
  onPack,
  big = false,
  busy = false,
}: {
  vote: MapVoteView;
  myVote?: MapId | null;
  myPack?: PackId | null;
  /** O'quvchi: bosib ovoz berish; berilmasa — faqat ko'rish (proyektor) */
  onVote?: (id: MapId) => void;
  onPack?: (id: PackId) => void;
  big?: boolean;
  busy?: boolean;
}) {
  const host = !onVote;
  // ---- 1-bosqich: to'plam ----
  if (vote.stage === "pack" || !vote.pack) {
    const ids = MAP_PACKS.map((p) => p.id);
    const max = Math.max(1, ...ids.map((id) => vote.packCounts[id] ?? 0));
    const lead = leaderOf(ids, vote.packCounts);
    return (
      <div className={cn("mx-auto flex min-h-0 w-full flex-col gap-3", host ? "max-w-7xl" : "max-w-3xl")}>
        <Header vote={vote} title={host ? "Xaritalar to'plamini tanlang" : "Qaysi to'plamda o'ynaymiz?"} big={big} />
        <div className={cn("grid gap-3", host ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 sm:grid-cols-3")}>
          {MAP_PACKS.map((p) => (
            <PackCard
              key={p.id}
              p={p}
              n={vote.packCounts[p.id] ?? 0}
              max={max}
              voters={host ? vote.packVoters[p.id] : undefined}
              mine={myPack === p.id}
              lead={lead === p.id}
              big={big}
              onPick={onPack ? () => onPack(p.id) : undefined}
            />
          ))}
        </div>
        <p className="text-center text-xs text-slate-400 lg:text-sm">
          {host ? "Eng ko'p ovoz olgan to'plam tanlanadi, keyin hamma shu to'plamdan xarita tanlaydi" : "To'plamni tanlang — keyin shu to'plamdan xarita tanlanadi. Ovoz tugaguncha o'zgartirish mumkin"}
        </p>
      </div>
    );
  }

  // ---- 2-bosqich: tanlangan to'plamdan xarita ----
  const pack = packById(vote.pack)!;
  const max = Math.max(1, ...pack.maps.map((id) => vote.counts[id] ?? 0));
  const lead = leaderOf(pack.maps, vote.counts);
  return (
    <div className={cn("mx-auto flex min-h-0 w-full flex-col gap-3", host ? "max-w-7xl" : "max-w-3xl")}>
      <Header vote={vote} title="Xaritani tanlang!" sub={`${pack.emoji} ${pack.name}`} big={big} />
      <div
        className={cn("grid gap-2 sm:gap-3", !host && (pack.maps.length > 4 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"))}
        style={host ? { gridTemplateColumns: `repeat(${pack.maps.length === 4 ? 4 : Math.min(pack.maps.length, 3)}, minmax(0, 1fr))` } : undefined}
      >
        {pack.maps.map((id) => (
          <MapCard key={id} id={id} n={vote.counts[id] ?? 0} max={max} mine={myVote === id} lead={lead === id} big={big} onPick={onVote ? () => onVote(id) : undefined} busy={busy} />
        ))}
      </div>
      {!host && myVote && (
        <p className="text-center text-xs font-semibold text-amber-200">
          Sizning ovozingiz: {ARENA_MAPS[myVote].emoji} {ARENA_MAPS[myVote].name}
        </p>
      )}
      <p className="text-center text-xs text-slate-400 lg:text-sm">
        {host ? "Telefonlarda xaritani tanlang — eng ko'p ovoz olgan xaritada jang boshlanadi" : "Ovoz tugaguncha boshqasini tanlash mumkin. Ovozi teng chiqsa — tasodifiy."}
      </p>
    </div>
  );
}
