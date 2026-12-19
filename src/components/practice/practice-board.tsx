"use client";

import { useMemo, useState } from "react";
import { Crown, Star, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { PracticeBoardResult } from "@/actions/practice.actions";
import type { PracticeBoardRow } from "@/lib/practice/leaderboard";
import { cn } from "@/lib/utils";

const MEDAL = ["text-amber-500", "text-slate-400", "text-orange-500"];
const SHOW = 10;

function readinessTone(v: number) {
  if (v >= 80) return "bg-emerald-500";
  if (v >= 50) return "bg-teal-500";
  if (v >= 25) return "bg-amber-400";
  return "bg-rose-400";
}

/** «Testlar» reytingi: guruhim / butun sinf; tayyorlik, yulduzlar, sinov imtihoni va haftalik faollik */
export function PracticeBoardCard({ data }: { data: NonNullable<PracticeBoardResult> }) {
  const { board, meId, myGroupId, grade } = data;
  const [scope, setScope] = useState<"group" | "all">("group");
  const [all, setAll] = useState(false);

  const rows = useMemo(() => (scope === "group" ? board.rows.filter((r) => r.groupId === myGroupId) : board.rows), [board.rows, scope, myGroupId]);
  const ranked = useMemo(() => rows.map((r, i) => ({ ...r, rank: i + 1 })), [rows]);
  const meIndex = ranked.findIndex((r) => r.id === meId);
  const shown = all ? ranked : ranked.slice(0, SHOW);
  const pinMe = !all && meIndex >= SHOW ? ranked[meIndex] : null;
  const multiGroup = new Set(board.rows.map((r) => r.groupId)).size > 1;

  if (board.rows.length === 0) return null;

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-bold">
            <Trophy className="h-4 w-4 text-amber-500" /> Tayyorlik reytingi
          </h3>
          <p className="text-xs text-slate-500">
            {board.courseTitle}
            {meIndex >= 0 && (
              <>
                {" "}
                · siz <b className="text-teal-700 dark:text-teal-300">{meIndex + 1}-o&apos;rindasiz</b> ({ranked.length} tadan)
              </>
            )}
          </p>
        </div>
        {multiGroup && (
          <div role="tablist" aria-label="Reyting doirasi" className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs font-bold dark:bg-slate-800">
            {(
              [
                ["group", "Guruhim"],
                ["all", grade ? `${grade}-sinflar` : "Hammasi"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={scope === k}
                onClick={() => {
                  setScope(k);
                  setAll(false);
                }}
                className={cn("min-h-[32px] rounded-full px-3 transition-colors", scope === k ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500")}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mb-1.5 hidden grid-cols-[2rem_1fr_7rem_3.5rem_3.5rem_3.5rem] items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wide text-slate-400 sm:grid">
        <span />
        <span>O&apos;quvchi</span>
        <span>Tayyorlik</span>
        <span className="text-center">Yulduz</span>
        <span className="text-center" title="Imtihon sinovidagi eng yaxshi ball">Sinov</span>
        <span className="text-center" title="Oxirgi 7 kunda yechilgan savollar">Hafta</span>
      </div>
      <ol className="space-y-1">
        {shown.map((r) => (
          <BoardRow key={r.id} r={r} me={r.id === meId} showGroup={scope === "all"} />
        ))}
        {pinMe && (
          <>
            <li aria-hidden className="py-0.5 text-center text-xs text-slate-400">
              ⋯
            </li>
            <BoardRow r={pinMe} me showGroup={scope === "all"} />
          </>
        )}
      </ol>
      {ranked.length > SHOW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 min-h-[36px] w-full rounded-xl text-xs font-bold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/10">
          {all ? "Qisqartirish" : `Hammasini ko'rsatish (${ranked.length})`}
        </button>
      )}
    </Card>
  );
}

function BoardRow({ r, me, showGroup }: { r: PracticeBoardRow & { rank: number }; me: boolean; showGroup: boolean }) {
  return (
    <li
      className={cn(
        "grid grid-cols-[2rem_1fr_auto] items-center gap-2 rounded-xl px-2 py-2 sm:grid-cols-[2rem_1fr_7rem_3.5rem_3.5rem_3.5rem]",
        me ? "bg-teal-500/10 ring-1 ring-teal-500/40" : "bg-slate-50 dark:bg-slate-800/40"
      )}
    >
      <span className={cn("text-center font-mono text-sm font-black tabular-nums", MEDAL[r.rank - 1] ?? "text-slate-500")}>
        {r.rank <= 3 ? <Crown className={cn("mx-auto h-4 w-4", MEDAL[r.rank - 1])} aria-label={`${r.rank}-o'rin`} /> : r.rank}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
          {r.name}
          {me && <span className="ml-1 text-xs font-bold text-teal-700 dark:text-teal-300">(siz)</span>}
        </span>
        <span className="flex flex-wrap gap-x-2 text-[11px] text-slate-500 sm:hidden">
          {showGroup && <span className="font-mono">{r.group}</span>}
          <span>⭐ {r.stars}</span>
          {r.bestExam !== null && <span>sinov {r.bestExam}</span>}
          <span>hafta {r.week}</span>
        </span>
        {showGroup && <span className="hidden font-mono text-[11px] text-slate-500 sm:block">{r.group}</span>}
      </span>
      <span className="flex items-center gap-2">
        <span className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 sm:block">
          <span className={cn("block h-full rounded-full", readinessTone(r.readiness))} style={{ width: `${r.readiness}%` }} />
        </span>
        <span className="w-10 text-right text-sm font-black tabular-nums text-slate-900 dark:text-slate-100">{r.readiness}%</span>
      </span>
      <span className="hidden items-center justify-center gap-0.5 text-sm font-bold tabular-nums sm:flex">
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
        {r.stars}
      </span>
      <span className="hidden text-center text-sm font-bold tabular-nums text-slate-700 dark:text-slate-300 sm:block">{r.bestExam ?? "—"}</span>
      <span className="hidden text-center text-sm tabular-nums text-slate-600 dark:text-slate-400 sm:block">{r.week}</span>
    </li>
  );
}
