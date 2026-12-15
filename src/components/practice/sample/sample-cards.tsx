import { CheckCircle2, ClipboardList, Download, FileText, History, PenLine, Play, RotateCcw, Trophy } from "lucide-react";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";
import { SAMPLE_MINUTES, SAMPLE_TESTS, samplePdfUrl, sampleTitle, type SampleTest } from "@/lib/practice/samples";
import type { SampleHome } from "@/lib/practice/sample-service";

// Namuna (mashq) test kartalari: «Testlar» sahifasining tepasida (yechish) va «Darslar» sahifasining tepasida (PDF).
// Server komponentlar — holat yo'q.

const btn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

function Structure({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5 text-[11px] font-bold", className)}>
      <li className="rounded-full bg-white/15 px-2.5 py-1">25 test × 3 ball</li>
      <li className="rounded-full bg-white/15 px-2.5 py-1">5 amaliy × 5 ball</li>
      <li className="rounded-full bg-white/15 px-2.5 py-1">
        {SAMPLE_MINUTES.choice} + {SAMPLE_MINUTES.tasks} daqiqa
      </li>
      <li className="rounded-full bg-white/15 px-2.5 py-1">O‘tish — 60 ball</li>
    </ul>
  );
}

/** «Testlar» sahifasi: o'z sinfining namuna testi — yechish, PDF va oxirgi natija */
export function SamplePracticeCard({ home }: { home: SampleHome }) {
  const s = home.sample;
  const reviewing = home.last?.status === "review";
  return (
    <section
      aria-label="Namuna mashq testi"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500 via-orange-600 to-rose-700 p-5 text-white shadow-lg shadow-orange-900/20 sm:p-6"
    >
      {/* Orqa fondagi «qog'oz varag'i» bezagi */}
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 rotate-12 select-none text-[150px] leading-none opacity-15">
        📝
      </span>
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider">
            <ClipboardList className="h-3.5 w-3.5" /> {s.quarter}-chorak · Namuna mashq testi
          </p>
          <h2 className="text-lg font-black leading-tight sm:text-2xl">
            {s.emoji} {s.grade}-sinf · {s.subject}
          </h2>
          <p className="max-w-2xl text-sm text-orange-50/90">
            Maktab bergan rasmiy namuna: haqiqiy imtihon savollari boshqacha bo‘ladi, lekin mavzu va format aynan shunday. Platformada yeching —
            testlar darhol tekshiriladi, amaliy topshiriqlarni baholash mezoni bo‘yicha o‘zingiz baholaysiz.
          </p>
          <Structure />
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:w-64 lg:flex-col">
          {home.best !== null && (
            <div className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2 text-sm">
              <Trophy className="h-5 w-5 text-amber-200" />
              <span>
                Eng yaxshi: <b className="tabular-nums">{home.best}</b>/{home.max} · {home.attempts} marta
              </span>
            </div>
          )}
          {reviewing ? (
            <Link href={`/practice/namuna/${home.last!.id}`} className={cn(btn, "bg-white text-orange-700 shadow-md hover:bg-orange-50")}>
              <PenLine className="h-4 w-4" /> Amaliy qismni baholash
            </Link>
          ) : (
            <Link href={`/practice/namuna?id=${s.id}`} className={cn(btn, "bg-white text-orange-700 shadow-md hover:bg-orange-50")}>
              <Play className="h-4 w-4" /> {home.attempts > 0 ? "Qayta yechish" : "Yechishni boshlash"}
            </Link>
          )}
          <div className="flex gap-2">
            {reviewing && (
              <Link href={`/practice/namuna?id=${s.id}`} className={cn(btn, "flex-1 bg-white/15 hover:bg-white/25")}>
                <RotateCcw className="h-4 w-4" /> Qayta
              </Link>
            )}
            <a href={samplePdfUrl(s.id)} target="_blank" rel="noopener" className={cn(btn, "flex-1 bg-white/15 hover:bg-white/25")}>
              <FileText className="h-4 w-4" /> PDF
            </a>
            {home.last && !reviewing && (
              <Link href={`/practice/namuna/${home.last.id}`} className={cn(btn, "flex-1 bg-white/15 hover:bg-white/25")}>
                <History className="h-4 w-4" /> Natija
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** «Darslar» sahifasi (o'quvchi): o'z sinfining namuna PDF'i — boshqacha, «hujjat» ko'rinishida */
export function SampleLessonBanner({ sample }: { sample: SampleTest }) {
  return (
    <section
      aria-label="Namuna mashq testi"
      className="relative overflow-hidden rounded-3xl border border-amber-200 bg-[linear-gradient(135deg,#fffbeb,#fff7ed_55%,#ffe4e6)] p-4 shadow-sm dark:border-amber-500/30 dark:bg-[linear-gradient(135deg,rgba(245,158,11,0.12),rgba(249,115,22,0.08)_55%,rgba(244,63,94,0.1))] sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* PDF «varag'i» */}
        <div aria-hidden className="relative mx-auto h-24 w-20 shrink-0 rotate-[-4deg] rounded-lg bg-white shadow-md ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700 sm:mx-0">
          <span className="absolute left-2 top-2 h-1.5 w-10 rounded-full bg-orange-400" />
          <span className="absolute left-2 top-5 h-1 w-14 rounded-full bg-slate-200 dark:bg-slate-700" />
          <span className="absolute left-2 top-7 h-1 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
          <span className="absolute left-2 top-9 h-1 w-14 rounded-full bg-slate-200 dark:bg-slate-700" />
          <span className="absolute bottom-2 right-2 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">PDF</span>
        </div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-[11px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300">
            📌 {sample.quarter}-chorak · Namuna mashq testi
          </p>
          <h2 className="mt-0.5 text-base font-black text-slate-900 dark:text-slate-100 sm:text-lg">
            {sample.emoji} {sampleTitle(sample)}
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            25 ta test + 5 ta amaliy topshiriq · 100 ball. Imtihon formatini oldindan ko‘ring va platformada yechib chiqing.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-center gap-2">
          <a href={samplePdfUrl(sample.id)} target="_blank" rel="noopener" className={cn(btn, "bg-orange-600 text-white shadow-md shadow-orange-600/20 hover:bg-orange-700")}>
            <FileText className="h-4 w-4" /> Ochish
          </a>
          <a href={samplePdfUrl(sample.id, true)} className={cn(btn, "border border-orange-200 bg-white text-orange-700 hover:bg-orange-50 dark:border-orange-500/30 dark:bg-slate-900 dark:text-orange-300")} aria-label="PDF'ni yuklab olish">
            <Download className="h-4 w-4" />
          </a>
          <Link href={`/practice/namuna?id=${sample.id}`} className={cn(btn, "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900")}>
            <Play className="h-4 w-4" /> Yechish
          </Link>
        </div>
      </div>
    </section>
  );
}

/** «Darslar» sahifasi (ustoz): barcha sinflarning namuna PDF'lari — javob kaliti bilan */
export function SampleLessonShelf() {
  return (
    <section aria-label="Namuna mashq testlari" className="rounded-3xl border border-amber-200 bg-[linear-gradient(135deg,#fffbeb,#fff7ed_60%,#ffe4e6)] p-4 dark:border-amber-500/30 dark:bg-[linear-gradient(135deg,rgba(245,158,11,0.12),rgba(244,63,94,0.08))] sm:p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300">📌 1-chorak · Namuna mashq testlari</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Ustozga — javob kaliti bilan. O‘quvchilar o‘z sinfinikini kalitsiz ko‘radi va «Testlar» bo‘limida yechadi.
          </p>
        </div>
        <Link href="/mentor/practice#namuna" className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:underline dark:text-orange-300">
          <CheckCircle2 className="h-3.5 w-3.5" /> Natijalar
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 2xl:grid-cols-4">
        {SAMPLE_TESTS.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-orange-100 dark:bg-slate-900/60 dark:ring-orange-500/20">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xl dark:bg-orange-500/20">{s.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black">{s.grade}-sinf</p>
              <p className="truncate text-xs text-slate-500" title={s.subject}>
                {s.subject}
              </p>
            </div>
            <a href={samplePdfUrl(s.id)} target="_blank" rel="noopener" aria-label={`${sampleTitle(s)} — PDF`} className="flex h-9 w-9 items-center justify-center rounded-lg text-orange-700 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-500/20">
              <FileText className="h-4 w-4" />
            </a>
            <a href={samplePdfUrl(s.id, true)} aria-label={`${sampleTitle(s)} — yuklab olish`} className="flex h-9 w-9 items-center justify-center rounded-lg text-orange-700 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-orange-500/20">
              <Download className="h-4 w-4" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
