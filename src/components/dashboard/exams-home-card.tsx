import { ChevronRight, GraduationCap } from "lucide-react";
import Link from "@/components/ui/link";
import type { ExamPrepSummary } from "@/lib/exam-prep-summary";

const fmtEnd = (iso: string) => new Intl.DateTimeFormat("uz-UZ", { timeZone: "Asia/Tashkent", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const shortTitle = (t: string) => t.replace(/^\d+-chorak,\s*/i, "").replace(/\s+—\s+\d+-sinf.*$/i, "");

/** Bosh sahifa: topshirilmagan ochiq imtihonlar (bo'lsa) — «Imtihonlar» bo'limiga bir bosishda */
export function ExamsHomeCard({ exams }: { exams: ExamPrepSummary["exams"] | null }) {
  if (!exams || exams.open === 0) return null;
  const open = exams.list.filter((x) => x.status === "open");
  return (
    <Link
      href="/exams"
      className="block rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50 p-4 shadow-xs transition-shadow hover:shadow-card dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/5"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
          <GraduationCap className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">{exams.open} ta imtihon kutmoqda</span>
          <span className="block text-xs text-slate-600 dark:text-slate-400">
            Topshirilgan: {exams.done} / {exams.total}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </div>
      <ul className="mt-3 space-y-1">
        {open.slice(0, 3).map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="min-w-0 truncate font-semibold text-slate-800 dark:text-slate-200">{shortTitle(x.title)}</span>
            <span className="shrink-0 tabular-nums text-amber-700 dark:text-amber-300">{fmtEnd(x.endTime)} gacha</span>
          </li>
        ))}
      </ul>
    </Link>
  );
}
