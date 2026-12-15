"use client";

import { useState } from "react";
import { ArrowLeft, Check, CheckCircle2, RotateCcw, Trophy, X, XCircle } from "lucide-react";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { finishSampleAction } from "@/actions/sample.actions";
import { cn } from "@/lib/utils";
import type { SampleReview } from "@/lib/practice/sample-service";

const LETTERS = ["A", "B", "C", "D"];

/** Amaliy topshiriq kartasi rangi: olingan ballga qarab */
const TONE = {
  ok: { border: "border-l-emerald-500", text: "text-emerald-700 dark:text-emerald-400", chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300" },
  part: { border: "border-l-amber-400", text: "text-amber-700 dark:text-amber-400", chip: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" },
  bad: { border: "border-l-rose-500", text: "text-rose-700 dark:text-rose-400", chip: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300" },
  none: { border: "border-l-slate-300 dark:border-l-slate-600", text: "text-slate-600 dark:text-slate-300", chip: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
};

/** Namuna test natijasi: testlar tekshirilgan, amaliy qismni o'quvchi mezon bo'yicha o'zi belgilab yakunlaydi */
export function SampleReviewView({ initial }: { initial: SampleReview }) {
  const { toast } = useToast();
  const [r, setR] = useState(initial);
  const [checks, setChecks] = useState(initial.checks);
  const [busy, setBusy] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  /** Xatolarni qayta ishlash: savol raqami → yangi tanlov (null — hali tanlanmagan) */
  const [redo, setRedo] = useState<Record<number, number | null> | null>(null);
  const done = r.status === "done";
  const taskNow = r.rubrics.reduce((n, rub, i) => n + rub.reduce((m, it, j) => m + (checks[i]?.[j] ? it.points : 0), 0), 0);
  const total = done ? r.score : r.choiceScore + taskNow;
  const passed = total >= r.pass;
  const right = r.correct.filter(Boolean).length;

  const toggle = (i: number, j: number) => {
    if (done) return;
    setChecks((c) => c.map((row, x) => (x === i ? row.map((v, y) => (y === j ? !v : v)) : row)));
  };
  const finish = async () => {
    setBusy(true);
    const res = await finishSampleAction(r.attemptId, checks);
    setBusy(false);
    if (!res.success || !res.data) return toast.error(res.message ?? "Saqlab bo'lmadi");
    setR(res.data);
    setChecks(res.data.checks);
    toast.success(res.data.score >= res.data.pass ? `Barakalla! ${res.data.score} ball 🎉` : `${res.data.score} ball — yana mashq qiling 💪`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
      <div className="flex items-center gap-3">
        <Link href="/practice" aria-label="Testlarga qaytish" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-wider text-orange-600">Namuna mashq testi · natija</p>
          <h1 className="truncate text-lg font-black sm:text-xl">
            {r.sample.emoji} {r.sample.grade}-sinf · {r.sample.subject}
          </h1>
        </div>
      </div>

      {/* Ball kartasi */}
      <section
        className={cn(
          "rounded-3xl p-5 text-white shadow-lg sm:p-6",
          !done ? "bg-gradient-to-br from-slate-700 to-slate-900" : passed ? "bg-gradient-to-br from-emerald-500 to-teal-700" : "bg-gradient-to-br from-rose-500 to-orange-600"
        )}
      >
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full bg-white/15 ring-4 ring-white/25">
            <span className="text-2xl font-black tabular-nums leading-none">{total}</span>
            <span className="text-[10px] font-bold opacity-80">/ {r.max}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-black">
              {!done ? "Amaliy qismni baholang" : passed ? "O‘tdingiz! 🎉" : "Hali o‘tish baliga yetmadi"}
            </p>
            <p className="text-sm opacity-90">
              Testlar: <b>{right}</b>/{r.correct.length} to‘g‘ri → <b>{r.choiceScore}</b> ball · Amaliy: <b>{done ? r.taskScore : taskNow}</b>/25
              {!done && " (belgilashingizga qarab)"} · O‘tish — {r.pass}
            </p>
          </div>
          {done && (
            <Link href={`/practice/namuna?id=${r.sample.id}`} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-100">
              <RotateCcw className="h-4 w-4" /> Qayta yechish
            </Link>
          )}
        </div>
      </section>

      {/* Amaliy qism: o'zini baholash */}
      <section className="space-y-3">
        <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Amaliy qism · baholash mezoni</h2>
        {!done && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            Javobingizni mezon bilan solishtiring va bajarilgan bandlarni belgilang — halol baholang, bu o‘zingiz uchun mashq. Keyin «Yakunlash»ni bosing.
          </p>
        )}
        {r.sample.tasks.map((t, i) => {
          const got = r.rubrics[i].reduce((n, it, j) => n + (checks[i]?.[j] ? it.points : 0), 0);
          // To'liq ball — yashil, qisman — sariq, 0 — qizil; baholash davomida hali hech narsa belgilanmagan bo'lsa — neytral
          const tone = got >= t.points ? TONE.ok : got > 0 ? TONE.part : done ? TONE.bad : TONE.none;
          return (
            <article key={i} className={cn("rounded-2xl border-l-4 bg-white p-4 shadow-xs transition-colors dark:bg-surface", tone.border)}>
              <div className="mb-2 flex items-start gap-2">
                <p className="flex-1 font-bold leading-snug">
                  <span className={tone.text}>{i + 1}-topshiriq.</span> {t.prompt}
                </p>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-black tabular-nums", tone.chip)}>
                  {got}/{t.points}
                </span>
              </div>
              {t.code && <pre className="mb-2 overflow-x-auto rounded-xl bg-slate-900 p-3 text-[13px] text-slate-100">{t.code}</pre>}
              <p className="mb-1 text-[11px] font-bold uppercase text-slate-400">Sizning javobingiz</p>
              <pre className="mb-3 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 font-mono text-sm dark:bg-slate-900">
                {r.texts[i].trim() || <span className="italic text-slate-400">Javob yozilmagan</span>}
              </pre>
              <ul className="space-y-1.5">
                {r.rubrics[i].map((it, j) => {
                  const on = Boolean(checks[i]?.[j]);
                  return (
                    <li key={j}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        disabled={done}
                        onClick={() => toggle(i, j)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                          on
                            ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10"
                            : done
                              ? "border-rose-200 bg-rose-50/60 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                              : "border-slate-200 dark:border-slate-700",
                          !done && "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2",
                            on ? "border-emerald-600 bg-emerald-600 text-white" : done ? "border-rose-500 bg-rose-500 text-white" : "border-slate-300 dark:border-slate-600"
                          )}
                        >
                          {on ? <Check className="h-3.5 w-3.5" /> : done && <X className="h-3.5 w-3.5" />}
                        </span>
                        <span className="flex-1">{it.text}</span>
                        <span className="shrink-0 text-xs font-black tabular-nums text-slate-500">+{it.points}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
        {!done && (
          <div className="flex justify-center">
            <Button size="lg" isLoading={busy} onClick={() => void finish()} className="gap-2">
              <Trophy className="h-4 w-4" /> Yakunlash — {r.choiceScore + taskNow} ball
            </Button>
          </div>
        )}
      </section>

      {/* Testlar: javoblar va kalit */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Nazariy qism · javoblar</h2>
          <div className="flex flex-wrap items-center gap-3">
            {done && right < r.correct.length && (
              <button
                type="button"
                onClick={() => setRedo(redo ? null : Object.fromEntries(r.correct.map((ok, i) => [i, ok ? -1 : null]).filter(([, v]) => v === null)))}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold", redo ? "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-100" : "bg-orange-600 text-white hover:bg-orange-700")}
              >
                <RotateCcw className="h-3.5 w-3.5" /> {redo ? "Javoblarni ko‘rsatish" : "Xatolarni qayta ishlash"}
              </button>
            )}
            {!redo && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} className="h-4 w-4 accent-orange-600" />
                Faqat xatolar ({r.correct.length - right})
              </label>
            )}
          </div>
        </div>
        {redo ? (
          <RedoWrong r={r} redo={redo} onPick={(i, j) => setRedo((m) => (m && m[i] === null ? { ...m, [i]: j } : m))} onReset={() => setRedo(Object.fromEntries(Object.keys(redo).map((k) => [k, null])))} />
        ) : (
        <>
        <div className="flex flex-wrap gap-1.5" aria-label="Javoblar xaritasi">
          {r.correct.map((ok, i) => (
            <a key={i} href={`#a-${i + 1}`} className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black tabular-nums", ok ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300")}>
              {i + 1}
            </a>
          ))}
        </div>
        <ol className="space-y-2">
          {r.sample.choice.map((q, i) =>
            onlyWrong && r.correct[i] ? null : (
              <li key={i} id={`a-${i + 1}`} className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-surface">
                <p className="mb-2 flex items-start gap-2 font-bold leading-snug">
                  {r.correct[i] ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
                  <span>
                    {i + 1}. {q.prompt}
                  </span>
                </p>
                <ul className="space-y-1">
                  {q.options.map((o, j) => {
                    const isAnswer = r.answers[i] === j;
                    const isPick = r.picks[i] === j;
                    return (
                      <li
                        key={j}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm",
                          isAnswer ? "bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200" : isPick ? "bg-rose-50 text-rose-900 line-through decoration-rose-400 dark:bg-rose-500/10 dark:text-rose-200" : "text-slate-600 dark:text-slate-400"
                        )}
                      >
                        <b className="w-4 shrink-0">{LETTERS[j]})</b>
                        <span className="flex-1">{o}</span>
                        {isAnswer && <Check className="h-4 w-4 shrink-0 text-emerald-600" />}
                        {isPick && !isAnswer && <X className="h-4 w-4 shrink-0 text-rose-600" />}
                      </li>
                    );
                  })}
                </ul>
                {r.picks[i] === null && <p className="mt-1 text-xs italic text-slate-400">Javob berilmagan</p>}
              </li>
            )
          )}
        </ol>
        </>
        )}
      </section>
    </div>
  );
}

/** Xato qilingan savollarni javobsiz qayta yechish: tanlagach to'g'risi ochiladi (natija saqlanmaydi) */
function RedoWrong({ r, redo, onPick, onReset }: { r: SampleReview; redo: Record<number, number | null>; onPick: (i: number, j: number) => void; onReset: () => void }) {
  const ids = Object.keys(redo).map(Number);
  const answered = ids.filter((i) => redo[i] !== null);
  const fixed = answered.filter((i) => redo[i] === r.answers[i]).length;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-orange-50 px-4 py-3 text-sm text-orange-900 dark:bg-orange-500/10 dark:text-orange-200">
        <span className="min-w-0 flex-1">
          Xato qilingan <b>{ids.length}</b> ta savol — javobni qayta tanlang. To‘g‘ri: <b>{fixed}</b>/{answered.length}
          {answered.length === ids.length && (fixed === ids.length ? " · Hammasi tuzatildi! 🎉" : " · Qolganlarini yana bir bor ko‘rib chiqing")}
        </span>
        {answered.length > 0 && (
          <button type="button" onClick={onReset} className="rounded-lg px-2 py-1 text-xs font-bold hover:bg-orange-100 dark:hover:bg-orange-500/20">
            Boshidan
          </button>
        )}
      </div>
      <ol className="space-y-2">
        {ids.map((i) => {
          const q = r.sample.choice[i];
          const pick = redo[i];
          return (
            <li key={i} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-surface">
              <p className="mb-2 font-bold leading-snug">
                {i + 1}. {q.prompt}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {q.options.map((o, j) => {
                  const shown = pick !== null;
                  const isAnswer = r.answers[i] === j;
                  return (
                    <button
                      key={j}
                      type="button"
                      disabled={shown}
                      onClick={() => onPick(i, j)}
                      className={cn(
                        "flex min-h-10 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-colors",
                        !shown && "cursor-pointer border-slate-200 hover:border-orange-400 hover:bg-orange-50 dark:border-slate-700 dark:hover:bg-orange-500/10",
                        shown && isAnswer && "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200",
                        shown && !isAnswer && pick === j && "border-rose-300 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200",
                        shown && !isAnswer && pick !== j && "border-transparent text-slate-500"
                      )}
                    >
                      <b className="w-4 shrink-0">{LETTERS[j]})</b>
                      <span className="flex-1">{o}</span>
                      {shown && isAnswer && <Check className="h-4 w-4 shrink-0 text-emerald-600" />}
                      {shown && !isAnswer && pick === j && <X className="h-4 w-4 shrink-0 text-rose-600" />}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
