import { Download, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { samplePdfUrl } from "@/lib/practice/samples";
import type { SampleGroupResult } from "@/lib/practice/sample-service";

const date = (iso: string) => new Date(iso).toLocaleDateString("uz-UZ", { day: "numeric", month: "short", timeZone: "Asia/Tashkent" });

/** Ustoz: guruhning namuna test natijalari (o'quvchi yakunlagan urinishlar; amaliy qism — o'zini baholash) */
export function SampleGroupResults({ data }: { data: SampleGroupResult }) {
  if (!data.sample) return null;
  const s = data.sample;
  const done = data.rows.filter((r) => r.best !== null);
  const avg = done.length ? Math.round(done.reduce((n, r) => n + (r.best ?? 0), 0) / done.length) : null;
  const passed = done.filter((r) => (r.best ?? 0) >= s.pass).length;
  return (
    <section id="namuna" className="scroll-mt-20 overflow-hidden rounded-2xl border border-amber-200 bg-white dark:border-amber-500/30 dark:bg-surface">
      <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-amber-50 to-rose-50 p-4 dark:from-amber-500/10 dark:to-rose-500/10">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xl dark:bg-orange-500/20">{s.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300">1-chorak · Namuna mashq testi</p>
          <h3 className="font-bold">{s.title}</h3>
          <p className="text-xs text-slate-500">
            Yechgan: <b>{done.length}</b>/{data.rows.length} · o‘rtacha (eng yaxshi): <b>{avg ?? "—"}</b> · 60+ ball: <b>{passed}</b>. Amaliy qismni o‘quvchi mezon bo‘yicha o‘zi baholaydi.
          </p>
        </div>
        <div className="flex gap-1">
          <a href={samplePdfUrl(s.id)} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-3 text-xs font-bold text-white hover:bg-orange-700">
            <FileText className="h-4 w-4" /> PDF (kalit bilan)
          </a>
          <a href={samplePdfUrl(s.id, true)} aria-label="PDF'ni yuklab olish" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-orange-700 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-500/20">
            <Download className="h-4 w-4" />
          </a>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] text-slate-500">
              <th className="px-4 py-2 font-semibold">O‘quvchi</th>
              <th className="px-2 py-2 text-center font-semibold">Eng yaxshi</th>
              <th className="px-2 py-2 text-center font-semibold">Oxirgi</th>
              <th className="px-2 py-2 text-center font-semibold">Urinish</th>
              <th className="px-4 py-2 text-right font-semibold">Sana</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-2 font-semibold">{r.name}</td>
                <td className="px-2 py-2 text-center">
                  {r.best === null ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <span className={cn("inline-block min-w-12 rounded-lg px-1.5 py-1 text-xs font-black tabular-nums", r.best >= s.pass ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300")}>
                      {r.best}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2 text-center tabular-nums text-xs">{r.last ?? "—"}</td>
                <td className="px-2 py-2 text-center tabular-nums text-xs">{r.attempts || "—"}</td>
                <td className="px-4 py-2 text-right text-xs text-slate-500">{r.lastAt ? date(r.lastAt) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
