import Link from "next/link";
import { ListChecks } from "lucide-react";
import type { PracticeHomeSummary } from "@/actions/practice.actions";

/** O'quvchi bosh sahifasi: imtihonga tayyorgarlik holati va "Testlar" bo'limiga havola */
export function PracticeHomeCard({ summary }: { summary: PracticeHomeSummary | null }) {
  if (!summary) return null;
  const fresh = summary.seen === 0;
  return (
    <section aria-label="Imtihonga tayyorgarlik" className="stagger-item overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 to-indigo-700 p-4 text-white shadow-lg">
      <div className="flex flex-wrap items-center gap-3">
        <ListChecks className="h-8 w-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-white/70">Testlar · {summary.examTitle}</p>
          <h2 className="text-lg font-black">{fresh ? "Imtihonga tayyorgarlikni boshlang! 🚀" : `Imtihonga tayyorlik: ${summary.readiness}%`}</h2>
          <p className="mt-0.5 text-sm text-white/85">
            {fresh
              ? "1000+ savol, 3 darajali bosqichlar, xatolar ustida ishlash va haqiqiy formatdagi imtihon sinovi."
              : summary.due > 0
                ? `${summary.due} ta savol takrorlashni kutyapti — xatolarni tuzatish uchun eng yaxshi vaqt.`
                : `${summary.seen} ta savol ishlangan. Davom eting — har kuni 20 ta savol!`}
          </p>
        </div>
        <Link href="/practice" className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 text-sm font-black text-teal-700 shadow transition active:scale-95">
          {fresh ? "Boshlash" : "Davom etish"}
        </Link>
      </div>
    </section>
  );
}
