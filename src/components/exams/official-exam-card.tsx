"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, DoorOpen, Footprints, GraduationCap, Target } from "lucide-react";
import type { OfficialExamView } from "@/lib/official-exam";
import { cn } from "@/lib/utils";

// Rasmiy imtihon: o'quvchining bosh sahifasi va «Imtihonlar» sahifasi tepasida — qachon, qayerga, nechida kelish,
// o'tish bali va qolgan vaqt. Ustozda — hamma guruhlar jadvali.

function useNow(stepMs = 30_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, stepMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [stepMs]);
  return now;
}

function left(ms: number): string {
  const min = Math.max(0, Math.ceil(ms / 60_000));
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d > 0) return `${d} kun ${h} soat`;
  if (h > 0) return `${h} soat ${m} daqiqa`;
  return `${m} daqiqa`;
}

function status(v: OfficialExamView, now: number | null): { text: string; tone: "calm" | "soon" | "now" | "done" } {
  if (now === null) return { text: v.dateLabel, tone: "calm" };
  const arrive = new Date(v.arriveAt).getTime();
  const start = new Date(v.startAt).getTime();
  const end = new Date(v.endAt).getTime();
  if (now >= end) return { text: "Imtihon tugadi", tone: "done" };
  if (now >= start) return { text: "Imtihon ketmoqda", tone: "now" };
  if (now >= arrive) return { text: `Kelish vaqti! Imtihon ${left(start - now)}dan keyin`, tone: "now" };
  if (arrive - now <= 24 * 3_600_000) return { text: `Kelishga ${left(arrive - now)} qoldi`, tone: "soon" };
  return { text: `Imtihongacha ${left(start - now)} qoldi`, tone: "calm" };
}

export function OfficialExamCard({ view, className }: { view: OfficialExamView; className?: string }) {
  const now = useNow();
  const st = status(view, now);
  if (st.tone === "done") return null;
  const facts = [
    { icon: CalendarDays, label: "Sana", value: view.dateLabel },
    { icon: Footprints, label: "Kelish", value: `${view.arriveBy} gacha`, strong: true },
    { icon: Clock, label: "Imtihon", value: `${view.start}–${view.end}` },
    { icon: DoorOpen, label: "Xona", value: view.room },
  ];
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-3xl border border-violet-300/70 bg-gradient-to-br from-violet-50 via-white to-amber-50 p-4 shadow-xs dark:border-violet-500/30 dark:from-violet-500/15 dark:via-surface dark:to-amber-500/10 sm:p-5",
        className
      )}
      aria-label="Rasmiy imtihon"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violet-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">Rasmiy imtihon · {view.groupLabel} guruhi</p>
            <h2 className="text-lg font-black leading-tight text-slate-900 dark:text-slate-100 sm:text-xl">{view.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">«{view.project}» loyihasi</p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold",
            st.tone === "now" ? "animate-pulse bg-rose-600 text-white" : st.tone === "soon" ? "bg-amber-500 text-slate-950" : "bg-violet-600/10 text-violet-700 dark:text-violet-300"
          )}
        >
          {st.text}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {facts.map((f) => (
          <div
            key={f.label}
            className={cn(
              "rounded-2xl border bg-white/80 p-3 dark:bg-slate-900/60",
              f.strong ? "border-amber-400/70 ring-1 ring-amber-400/40 dark:border-amber-500/50" : "border-slate-200/80 dark:border-slate-800"
            )}
          >
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <f.icon className="h-3.5 w-3.5" />
              {f.label}
            </dt>
            <dd className={cn("mt-0.5 font-black tabular-nums text-slate-900 dark:text-slate-100", f.strong ? "text-lg text-amber-700 dark:text-amber-300" : "text-base")}>{f.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 flex items-start gap-2 rounded-2xl bg-violet-600/10 p-3 text-sm text-slate-800 dark:text-slate-200">
        <Target className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
        <span>
          Imtihon boshlanishidan <b>1 soat oldin</b> ({view.arriveBy} gacha) <b>{view.room}-xonaga</b> keling. O&apos;tish uchun <b>{view.passPct}% dan yuqori</b> ball
          olish kerak — barcha o&apos;quvchilar o&apos;tishi shart.
        </span>
      </p>
    </section>
  );
}

/** Ustoz: platformadagi guruhlar grafigi */
export function OfficialExamMentorCard({ rows, unmatched = [] }: { rows: OfficialExamView[]; unmatched?: string[] }) {
  const now = useNow();
  if (rows.length === 0) return null;
  const first = rows[0];
  return (
    <section className="rounded-3xl border border-violet-300/70 bg-gradient-to-br from-violet-50 to-white p-4 shadow-xs dark:border-violet-500/30 dark:from-violet-500/15 dark:to-surface sm:p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-600 text-white">
          <GraduationCap className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-black text-slate-900 dark:text-slate-100">
            {first.title} — {first.dateLabel}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            «{first.project}» · o&apos;tish {first.passPct}% dan yuqori · o&apos;quvchilar 1 soat oldin chaqiriladi (Telegram guruhlari va ITXiva xabari)
          </p>
        </div>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="py-1.5 pr-3">Guruh</th>
              <th className="py-1.5 pr-3">Kelish</th>
              <th className="py-1.5 pr-3">Imtihon</th>
              <th className="py-1.5 pr-3">Xona</th>
              <th className="py-1.5">Holat</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const st = status(v, now);
              return (
                <tr key={v.groupCode} className="border-t border-slate-200/70 dark:border-slate-800">
                  <td className="py-2 pr-3 font-bold text-slate-900 dark:text-slate-100">
                    {v.groupLabel} <span className="font-mono text-[11px] font-normal text-slate-500">{v.groupCode}</span>
                  </td>
                  <td className="py-2 pr-3 font-semibold tabular-nums text-amber-700 dark:text-amber-300">{v.arriveBy}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {v.start}–{v.end}
                  </td>
                  <td className="py-2 pr-3">{v.room}</td>
                  <td className="py-2 text-xs text-slate-600 dark:text-slate-400">{st.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {unmatched.length > 0 && (
        <p className="mt-3 rounded-2xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
          <b>Grafikda topilmadi:</b> {unmatched.join(", ")}. Bu guruhlarda imtihon vaqti ko&apos;rinmaydi va eslatma bormaydi. Guruh nomi grafikdagi kod bilan bir
          xil bo&apos;lishi kerak (masalan, XSH-25I0802), yoki bu guruh rasmiy imtihonda qatnashmaydi.
        </p>
      )}
    </section>
  );
}
