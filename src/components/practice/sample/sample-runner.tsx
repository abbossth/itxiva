"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, FileText, RotateCcw, Send } from "lucide-react";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { submitSampleAction } from "@/actions/sample.actions";
import { cn } from "@/lib/utils";
import { useExamMode } from "@/lib/exam-focus";
import { runAction } from "@/lib/stale-action";
// Faqat tur: samples.ts javoblarni saqlaydi va brauzerga tushmasligi kerak
import type { SampleView } from "@/lib/practice/samples";

const LETTERS = ["A", "B", "C", "D"];
const LEVEL: Record<string, string> = { easy: "oson", medium: "o‘rta", medium_plus: "o‘rta+" };
const draftKey = (id: string) => `itxiva:sample-draft:${id}`;

type Draft = { picks: (number | null)[]; texts: string[]; startedAt: number };

function readDraft(s: SampleView): Draft {
  const empty: Draft = { picks: s.choice.map(() => null), texts: s.tasks.map(() => ""), startedAt: Date.now() };
  if (typeof window === "undefined") return empty;
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(s.id)) ?? "null") as Draft | null;
    if (!d || d.picks?.length !== s.choice.length || d.texts?.length !== s.tasks.length) return empty;
    return d;
  } catch {
    return empty;
  }
}

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

/** Namuna testni yechish: 25 ta test va 5 ta amaliy topshiriq bitta varaqda (PDF tartibida); qoralama brauzerda saqlanadi */
export function SampleRunner({
  sample,
  minutes,
  pending = null,
  attempts = 0,
  best = null,
}: {
  sample: SampleView;
  minutes: number;
  /** Amaliy qismi hali baholanmagan oldingi urinish */
  pending?: string | null;
  attempts?: number;
  best?: number | null;
}) {
  // Namuna test davomida: e'lon, yangiliklar, tabriklar va «Sayt yangilandi» chiqmaydi — topshirgach chiqadi
  useExamMode();
  const router = useRouter();
  const { toast } = useToast();
  const [draft, setDraft] = useState<Draft>(() => readDraft(sample));
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!sent.current) localStorage.setItem(draftKey(sample.id), JSON.stringify(draft));
  }, [draft, sample.id]);

  const elapsed = Math.max(0, Math.floor((now - draft.startedAt) / 1000));
  const over = elapsed > minutes * 60;
  const answered = draft.picks.filter((p) => p !== null).length;
  const written = draft.texts.filter((t) => t.trim()).length;
  const total = sample.choice.length + sample.tasks.length;
  const missing = useMemo(() => draft.picks.map((p, i) => (p === null ? i + 1 : 0)).filter(Boolean), [draft.picks]);

  const restart = () => setDraft({ picks: sample.choice.map(() => null), texts: sample.tasks.map(() => ""), startedAt: Date.now() });
  const touched = draft.picks.some((p) => p !== null) || draft.texts.some((t) => t.trim());

  const pick = (i: number, v: number) => setDraft((d) => ({ ...d, picks: d.picks.map((p, j) => (j === i ? v : p)) }));
  const write = (i: number, v: string) => setDraft((d) => ({ ...d, texts: d.texts.map((t, j) => (j === i ? v : t)) }));

  const submit = async () => {
    setBusy(true);
    const r = await runAction(() => submitSampleAction(sample.id, draft.picks, draft.texts, elapsed), (m) => toast.error(m));
    if (!r?.success || !r.data) {
      setBusy(false);
      setConfirm(false);
      if (r) toast.error(r.message ?? "Topshirib bo'lmadi");
      return;
    }
    sent.current = true;
    localStorage.removeItem(draftKey(sample.id));
    router.push(`/practice/namuna/${r.data.attemptId}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      <div className="flex items-center gap-3">
        <Link href="/practice" aria-label="Testlarga qaytish" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-wider text-orange-600">{sample.quarter}-chorak · Namuna mashq testi</p>
          <h1 className="truncate text-lg font-black sm:text-xl">
            {sample.emoji} {sample.grade}-sinf · {sample.subject}
          </h1>
        </div>
      </div>

      {(attempts > 0 || pending) && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-900 dark:bg-orange-500/10 dark:text-orange-200">
          <RotateCcw className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">
            Qayta yechish{attempts > 0 && <> · {attempts}-urinishdan keyin{best !== null && <>, eng yaxshi natija <b>{best}</b> ball</>}</>}. Eng yaxshi natija saqlanib qoladi.
          </span>
          {touched && (
            <button type="button" onClick={restart} className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-orange-100 dark:hover:bg-orange-500/20">
              Javoblarni tozalash
            </button>
          )}
        </div>
      )}
      {pending && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">Oldingi urinishning amaliy qismi baholanmagan. Yangisini topshirsangiz, u faqat test bali bilan saqlanadi.</span>
          <Link href={`/practice/namuna/${pending}`} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700">
            Baholashga o‘tish
          </Link>
        </div>
      )}

      {/* Yopishqoq holat paneli: vaqt, javoblar, topshirish */}
      <div className="sticky top-16 z-20 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 pl-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-surface/95">
        <span className={cn("inline-flex items-center gap-1.5 text-sm font-bold tabular-nums", over ? "text-rose-600" : "text-slate-700 dark:text-slate-200")} title={`Tavsiya etilgan vaqt: ${minutes} daqiqa`}>
          <Clock className="h-4 w-4" /> {fmt(elapsed)}
          <span className="hidden font-semibold text-slate-400 sm:inline">/ {minutes}:00</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-teal-600" />
          <b className="tabular-nums text-slate-800 dark:text-slate-100">{answered + written}</b>/{total}
        </span>
        <Button className="ml-auto gap-2" onClick={() => setConfirm(true)}>
          <Send className="h-4 w-4" /> Topshirish
        </Button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-600 transition-all duration-500" style={{ width: `${((answered + written) / total) * 100}%` }} />
      </div>

      <h2 className="pt-2 text-sm font-black uppercase tracking-wide text-slate-500">Nazariy qism · 25 × 3 = 75 ball</h2>
      <ol className="space-y-3">
        {sample.choice.map((q, i) => (
          <li key={i} id={`q-${i + 1}`} className="scroll-mt-36 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-surface">
            <div className="mb-3 flex items-start gap-2">
              <p className="flex-1 font-bold leading-snug">
                <span className="text-orange-600">{i + 1}.</span> {q.prompt}
              </p>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800">{LEVEL[q.level]}</span>
            </div>
            <div role="radiogroup" aria-label={`${i + 1}-savol`} className="grid grid-cols-1 gap-2">
              {q.options.map((o, j) => {
                const on = draft.picks[i] === j;
                return (
                  <button
                    key={j}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pick(i, j)}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                      on ? "border-orange-500 bg-orange-50 font-semibold dark:bg-orange-500/15" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60"
                    )}
                  >
                    <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black", on ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-500 dark:bg-slate-800")}>{LETTERS[j]}</span>
                    <span className="min-w-0 flex-1">{o}</span>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <h2 className="pt-4 text-sm font-black uppercase tracking-wide text-slate-500">Amaliy qism · 5 × 5 = 25 ball</h2>
      <p className="-mt-2 text-xs text-slate-500">Javobni shu maydonga o‘zingiz yozing (nusxalab qo‘yish cheklangan). Topshirgandan keyin baholash mezoni ochiladi.</p>
      <ol className="space-y-3">
        {sample.tasks.map((t, i) => (
          <li key={i} className="rounded-2xl border-l-4 border-l-slate-300 bg-white p-4 shadow-xs dark:border-l-slate-600 dark:bg-surface">
            <p className="mb-2 font-bold leading-snug">
              <span className="text-slate-600 dark:text-slate-300">{i + 1}-topshiriq ({t.points} ball).</span> {t.prompt}
            </p>
            {t.code && <pre className="mb-3 overflow-x-auto rounded-xl bg-slate-900 p-3 text-[13px] leading-relaxed text-slate-100">{t.code}</pre>}
            <textarea
              value={draft.texts[i]}
              onChange={(e) => write(i, e.target.value)}
              rows={5}
              maxLength={3000}
              spellCheck={false}
              placeholder="Javobingizni yozing…"
              aria-label={`${i + 1}-topshiriq javobi`}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 dark:border-slate-700 dark:bg-slate-900"
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-center gap-2 pt-2">
        <Button size="lg" className="gap-2" onClick={() => setConfirm(true)}>
          <Send className="h-4 w-4" /> Topshirish va natijani ko‘rish
        </Button>
        <a href={`/api/samples?id=${sample.id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-orange-600">
          <FileText className="h-3.5 w-3.5" /> PDF ko‘rinishi
        </a>
      </div>

      <ConfirmDialog
        isOpen={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={submit}
        isLoading={busy}
        title="Topshirasizmi?"
        confirmText="Topshirish"
        description={
          <span className="space-y-1">
            <span className="block">
              Testlar: <b>{answered}</b>/{sample.choice.length}, amaliy: <b>{written}</b>/{sample.tasks.length}.
            </span>
            {missing.length > 0 && (
              <span className="block text-amber-700 dark:text-amber-400">
                Javobsiz savollar: {missing.slice(0, 12).join(", ")}
                {missing.length > 12 && "…"}
              </span>
            )}
            <span className="block">Topshirgandan keyin to‘g‘ri javoblar va amaliy qism mezonlari ochiladi.</span>
          </span>
        }
      />
    </div>
  );
}
