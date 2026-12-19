import { CheckCircle2, ChevronRight, Clock3, GraduationCap, Target, XCircle } from "lucide-react";
import Link from "@/components/ui/link";
import { ReadinessRing } from "@/components/practice/stars";
import type { ExamPrepSummary } from "@/lib/exam-prep-summary";
import { cn } from "@/lib/utils";

const fmtEnd = (iso: string) => new Intl.DateTimeFormat("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Sarlavhadan sinf/fan qismini olib tashlash: «1-chorak, 2-imtihon — 8-sinf (…)» → «2-imtihon» */
const shortTitle = (t: string) => t.replace(/^\d+-chorak,\s*/i, "").replace(/\s+—\s+\d+-sinf.*$/i, "");

/**
 * Imtihonga tayyorgarlik (profil): chapda — «Testlar»dagi tayyorlik, sinov imtihoni va tayyorlik mukofotlari;
 * o'ngda — «Imtihonlar» bo'limidagi joriy chorak imtihonlari (topshirilgani, natijasi e'lon qilingan bo'lsa — ball).
 * `links` — o'quvchining o'zi ko'rganda bo'limlarga havolalar.
 */
export function ExamPrepCard({
  data,
  links = { practice: "/practice", exams: "/exams" },
  title = "Imtihonga tayyorgarlik",
}: {
  data: ExamPrepSummary;
  /** Bo'limlarga havolalar (null — havolasiz) */
  links?: { practice: string; exams: string } | null;
  title?: string;
}) {
  const { practice: p, exams: e } = data;
  if (!p && e.total === 0) return null;
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Target className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          {title}
        </h2>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{data.quarter}-chorak</span>
      </div>
      <div className={cn("grid gap-0", p && e.total > 0 && "lg:grid-cols-2")}>
        {p && (
          <div className="flex flex-col gap-4 bg-gradient-to-br from-teal-600 via-teal-700 to-indigo-800 p-5 text-white sm:flex-row sm:items-center">
            <ReadinessRing value={p.readiness} label="tayyorlik" size={104} stroke={9} />
            <div className="min-w-0 flex-1 space-y-2.5">
              <div>
                <p className="text-sm font-bold">{p.examTitle}</p>
                <p className="text-xs text-white/75">
                  «Testlar»: {p.seen} / {p.total} savol ko&apos;rilgan
                </p>
              </div>
              <p className="text-xs text-white/85">
                Imtihon sinovi:{" "}
                {p.bestTrial === null ? (
                  <span className="text-white/70">hali ishlanmagan</span>
                ) : (
                  <>
                    eng yaxshisi <b className="tabular-nums">{p.bestTrial}/100</b> · {p.trials} ta
                  </>
                )}
              </p>
              {p.tiers.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Tayyorlik mukofotlari">
                  {p.tiers.map((t) => (
                    <span
                      key={t.pct}
                      title={`${t.pct}% — +${t.coin} coin`}
                      className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums", t.got ? "bg-white text-teal-800" : "bg-white/15 text-white/70")}
                    >
                      {t.got ? "✓ " : ""}
                      {t.pct}%
                    </span>
                  ))}
                </div>
              )}
              {links && (
                <Link href={links.practice} className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-white hover:underline">
                  Testlar natijalari <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
        {e.total > 0 && (
          <div className="space-y-3 p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <GraduationCap className="h-3.5 w-3.5" /> Imtihonlar
                </p>
                <p className="text-2xl font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {e.done} <span className="text-base font-bold text-slate-400">/ {e.total}</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">topshirilgan</p>
              </div>
              <div className="text-right text-xs">
                {e.avg !== null && (
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    O&apos;rtacha: <span className="tabular-nums">{e.avg}%</span>
                  </p>
                )}
                {e.open > 0 && <p className="mt-0.5 font-bold text-amber-600 dark:text-amber-400">{e.open} ta kutmoqda</p>}
              </div>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${Math.round((e.done / e.total) * 100)}%` }} />
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {e.list.map((x) => (
                <li key={x.id} className="flex items-center gap-2.5 py-2 text-sm">
                  {x.status === "done" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Topshirilgan" />
                  ) : x.status === "open" ? (
                    <Clock3 className="h-4 w-4 shrink-0 text-amber-500" aria-label="Ochiq" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" aria-label="Topshirilmagan" />
                  )}
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-200" title={x.title}>
                    {shortTitle(x.title)}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {x.status === "done"
                      ? x.score !== null
                        ? `${x.score} / ${x.max}`
                        : "natija kutilmoqda"
                      : x.status === "open"
                        ? `${fmtEnd(x.endTime)} gacha`
                        : "o'tkazib yuborilgan"}
                  </span>
                </li>
              ))}
            </ul>
            {links && (
              <Link href={links.exams} className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-teal-700 hover:underline dark:text-teal-400">
                Imtihonlar bo&apos;limi <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
