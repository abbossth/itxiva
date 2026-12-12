"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Brain, Check, Clock, Flag, Flame, Loader2, Volume2, VolumeX, X } from "lucide-react";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { useSfxMuted } from "@/components/game/sfx-toggle";
import { setSfxMuted } from "@/lib/game/sfx";
import { playCorrectSound, playWrongSound, unlockSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { answerPracticeAction, finishPracticeAction } from "@/actions/practice.actions";
import type { RunnerQuestion, RunnerView } from "@/lib/practice/views";
import { QuestionText } from "./question-text";
import { PracticeResult } from "./practice-result";

const LETTERS = ["A", "B", "C", "D"];

export function PracticeRunner({ initial }: { initial: RunnerView }) {
  const [view, setView] = useState(initial);
  // Yangi test va natija ochilganda — sahifa boshidan
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view.status]);
  if (view.status === "finished" && view.result) return <PracticeResult view={view} />;
  return view.kind === "exam" ? <ExamRunner view={view} onFinished={setView} /> : <DrillRunner view={view} onFinished={setView} />;
}

function SoundToggle() {
  const muted = useSfxMuted();
  return (
    <button
      type="button"
      onClick={() => {
        unlockSound();
        setSfxMuted(!muted);
      }}
      className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
      aria-label={muted ? "Ovozni yoqish" : "Ovozni o'chirish"}
      title={muted ? "Ovozni yoqish" : "Ovozni o'chirish"}
    >
      {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
    </button>
  );
}

function TopBar({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <Link href="/practice" className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Testlar bosh sahifasi">
        <ArrowLeft className="w-5 h-5" />
      </Link>
      <h1 className="font-black text-base sm:text-lg truncate flex-1 min-w-0">{title}</h1>
      {children}
      <SoundToggle />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Mashq (bosqich, takrorlash, aralash): bittadan savol, javobdan keyin darhol izoh
// ---------------------------------------------------------------------------------------------

function DrillRunner({ view, onFinished }: { view: RunnerView; onFinished: (v: RunnerView) => void }) {
  const { toast } = useToast();
  const router = useRouter();
  const muted = useSfxMuted();
  const [qs, setQs] = useState<RunnerQuestion[]>(view.questions);
  const firstOpen = qs.findIndex((q) => q.given === null);
  const [cur, setCur] = useState(firstOpen === -1 ? qs.length - 1 : firstOpen);
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [text, setText] = useState("");
  const [combo, setCombo] = useState(() => {
    let c = 0;
    for (const q of view.questions) if (q.feedback) c = q.feedback.correct ? c + 1 : 0;
    return c;
  });
  const [anim, setAnim] = useState<"pop" | "shake" | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const q = qs[cur];
  const answered = qs.filter((x) => x.given !== null).length;
  const allDone = answered === qs.length;
  const correctSoFar = qs.filter((x) => x.feedback?.correct).length;

  const finish = useCallback(async () => {
    setFinishing(true);
    const r = await finishPracticeAction(view.id);
    if (!r.success || !r.data) {
      setFinishing(false);
      toast.error(r.message || "Yakunlab bo'lmadi");
      return;
    }
    onFinished(r.data);
    router.refresh();
  }, [view.id, onFinished, router, toast]);

  const submit = useCallback(
    async (answer: number | string) => {
      if (sending || !q || q.given !== null) return;
      if (typeof answer === "string" && !answer.trim()) return;
      unlockSound();
      setSending(true);
      const r = await answerPracticeAction(view.id, q.index, answer);
      setSending(false);
      if (!r.success || !r.data) {
        toast.error(r.message || "Javob saqlanmadi");
        return;
      }
      const fb = r.data.feedback;
      setQs((list) => list.map((x) => (x.index === q.index ? { ...x, given: answer, feedback: fb } : x)));
      if (fb) {
        if (!muted) (fb.correct ? playCorrectSound : playWrongSound)();
        setCombo((c) => (fb.correct ? c + 1 : 0));
        setAnim(fb.correct ? "pop" : "shake");
        setTimeout(() => setAnim(null), 450);
      }
      setText("");
      setTimeout(() => nextRef.current?.focus(), 50);
    },
    [sending, q, view.id, toast, muted]
  );

  const goNext = useCallback(() => {
    if (!q || q.given === null) return;
    const nextOpen = qs.findIndex((x, i) => i > cur && x.given === null);
    const anyOpen = nextOpen !== -1 ? nextOpen : qs.findIndex((x) => x.given === null);
    if (anyOpen === -1) {
      void finish();
      return;
    }
    setCur(anyOpen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [q, qs, cur, finish]);

  useEffect(() => {
    if (q?.type === "text" && q.given === null) inputRef.current?.focus();
  }, [q]);

  // Klaviatura: 1–4 / A–D — variant, Enter — keyingi
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (q.given === null && q.type === "choice") {
        const k = e.key.toUpperCase();
        const idx = /^[1-4]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault();
          void submit(idx);
        }
      } else if (q.given !== null && e.key === "Enter" && target.tagName !== "BUTTON") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, submit, goNext]);

  if (!q) return null;
  const fb = q.feedback;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <TopBar title={view.title}>
        {combo >= 2 && (
          <span key={combo} className="practice-pop inline-flex items-center gap-1 rounded-full bg-orange-100 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 px-2.5 py-1 text-xs font-black">
            <Flame className="w-3.5 h-3.5" /> {combo}
          </span>
        )}
      </TopBar>

      {/* Har bir savol — bitta bo'lak: yashil/qizil/kulrang */}
      <div className="flex gap-1" aria-label={`${answered}/${qs.length} javob berildi`}>
        {qs.map((x, i) => (
          <button
            key={x.index}
            type="button"
            onClick={() => (x.given !== null || i === firstOpenIndex(qs) ? setCur(i) : undefined)}
            className={cn(
              "h-2 flex-1 rounded-full transition-all",
              x.feedback ? (x.feedback.correct ? "bg-emerald-500" : "bg-rose-500") : "bg-slate-200 dark:bg-slate-700",
              i === cur && "ring-2 ring-offset-2 ring-teal-500 dark:ring-offset-bg"
            )}
            aria-label={`${i + 1}-savol`}
          />
        ))}
      </div>

      <Card className={cn("p-4 sm:p-6 space-y-5", anim === "shake" && "practice-shake", anim === "pop" && "practice-pop")}>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">
            {cur + 1}/{qs.length}
          </span>
          <span className="truncate">{q.topicTitle}</span>
          <span className="ml-auto shrink-0">{"●".repeat(q.level)}{"○".repeat(3 - q.level)}</span>
        </div>

        <QuestionText text={q.prompt} className="text-[17px] sm:text-lg font-semibold leading-snug" />

        {q.type === "choice" ? (
          <div className="grid gap-2.5">
            {q.options.map((opt, i) => {
              const chosen = q.given === i;
              const isRight = fb?.correctIndex === i;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={q.given !== null || sending}
                  onClick={() => submit(i)}
                  className={cn(
                    "group flex items-start gap-3 rounded-xl border-2 p-3 sm:p-3.5 text-left transition-all min-h-[52px]",
                    !fb && "border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:bg-teal-50/60 dark:hover:bg-teal-500/10 active:scale-[0.99]",
                    fb && isRight && "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10",
                    fb && chosen && !isRight && "border-rose-500 bg-rose-50 dark:bg-rose-500/10",
                    fb && !chosen && !isRight && "border-slate-200 dark:border-slate-800 opacity-60"
                  )}
                >
                  <span
                    className={cn(
                      "shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black",
                      fb && isRight ? "bg-emerald-500 text-white" : fb && chosen ? "bg-rose-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-teal-500 group-hover:text-white"
                    )}
                  >
                    {fb && isRight ? <Check className="w-4 h-4" /> : fb && chosen ? <X className="w-4 h-4" /> : LETTERS[i]}
                  </span>
                  <QuestionText text={opt} compact className="text-[15px] pt-0.5 flex-1" />
                  {sending && chosen && <Loader2 className="w-4 h-4 animate-spin text-teal-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(text);
            }}
            className="space-y-2"
          >
            {q.given === null ? (
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Javobingizni yozing…"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={200}
                  className="flex-1 min-w-0 h-12 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base font-medium outline-none focus:border-teal-500"
                />
                <Button type="submit" size="lg" isLoading={sending} disabled={!text.trim()}>
                  Tekshirish
                </Button>
              </div>
            ) : (
              <div className={cn("rounded-xl border-2 px-3.5 py-3 font-mono text-[15px]", fb?.correct ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10" : "border-rose-500 bg-rose-50 dark:bg-rose-500/10")}>
                {String(q.given)}
              </div>
            )}
          </form>
        )}

        {fb && (
          <div className={cn("rounded-xl p-4 space-y-2 animate-in fade-in", fb.correct ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-rose-50 dark:bg-rose-500/10")}>
            <p className={cn("font-black flex items-center gap-1.5", fb.correct ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>
              {fb.correct ? (
                <>
                  <Check className="w-5 h-5" /> {praise(combo)}
                </>
              ) : (
                <>
                  <X className="w-5 h-5" /> Xato. To&apos;g&apos;ri javob:
                </>
              )}
            </p>
            {!fb.correct && <QuestionText text={fb.correctText} compact className="font-semibold text-[15px]" />}
            {fb.explanation && <QuestionText text={fb.explanation} compact className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed" />}
            {fb.tip && (
              <p className="flex gap-2 text-sm rounded-lg bg-white/70 dark:bg-black/20 p-2.5 text-violet-800 dark:text-violet-300">
                <Brain className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <b>Eslab qol:</b> {fb.tip}
                </span>
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Pastki panel: keyingi / yakunlash */}
      <div className="sticky z-30 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-surface/95 backdrop-blur shadow-lg px-3 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500 tabular-nums">
            ✅ {correctSoFar} · ❌ {answered - correctSoFar}
          </span>
          <div className="ml-auto flex gap-2">
            {allDone ? (
              <Button ref={nextRef} size="lg" onClick={finish} isLoading={finishing}>
                <Flag className="w-4 h-4" /> Natijani ko&apos;rish
              </Button>
            ) : (
              <Button ref={nextRef} size="lg" onClick={goNext} disabled={q.given === null}>
                Keyingi <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function firstOpenIndex(qs: RunnerQuestion[]): number {
  return qs.findIndex((q) => q.given === null);
}

function praise(combo: number): string {
  if (combo >= 10) return "Mukammal! 10 ta ketma-ket! 🏆";
  if (combo >= 5) return `Zo'r! ${combo} ta ketma-ket 🔥`;
  if (combo >= 3) return `To'g'ri! ${combo} ta ketma-ket`;
  return ["To'g'ri!", "Barakalla!", "Ajoyib!", "Aynan shunday!"][combo % 4];
}

// ---------------------------------------------------------------------------------------------
// Imtihon sinovi: vaqt, savollar xaritasi, javobni o'zgartirish mumkin, izoh — faqat oxirida
// ---------------------------------------------------------------------------------------------

function ExamRunner({ view, onFinished }: { view: RunnerView; onFinished: (v: RunnerView) => void }) {
  const { toast } = useToast();
  const router = useRouter();
  const [qs, setQs] = useState<RunnerQuestion[]>(view.questions);
  const [cur, setCur] = useState(() => Math.max(0, view.questions.findIndex((q) => q.given === null)));
  const [drafts, setDrafts] = useState<Record<number, string>>(() =>
    Object.fromEntries(view.questions.filter((q) => q.type === "text" && typeof q.given === "string").map((q) => [q.index, q.given as string]))
  );
  const [saving, setSaving] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const finishedRef = useRef(false);

  // Server vaqti bilan farq: telefon soati noto'g'ri bo'lsa ham taymer to'g'ri ishlaydi
  const [offset] = useState(() => new Date(view.serverNow).getTime() - Date.now());
  const deadline = view.deadline ? new Date(view.deadline).getTime() : null;
  const [left, setLeft] = useState(() => (deadline ? deadline - (Date.now() + offset) : 0));

  const q = qs[cur];
  const answered = qs.filter((x) => x.given !== null && x.given !== "").length;

  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinishing(true);
    const r = await finishPracticeAction(view.id);
    if (!r.success || !r.data) {
      finishedRef.current = false;
      setFinishing(false);
      toast.error(r.message || "Yakunlab bo'lmadi");
      return;
    }
    onFinished(r.data);
    router.refresh();
  }, [view.id, onFinished, router, toast]);

  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => {
      const ms = deadline - (Date.now() + offset);
      setLeft(ms);
      if (ms <= 0) {
        clearInterval(t);
        void finish();
      }
    }, 500);
    return () => clearInterval(t);
  }, [deadline, offset, finish]);

  const save = useCallback(
    async (index: number, answer: number | string) => {
      setSaving(index);
      const r = await answerPracticeAction(view.id, index, answer);
      setSaving(null);
      if (!r.success || !r.data) {
        toast.error(r.message || "Javob saqlanmadi");
        return false;
      }
      if (r.data.expired) {
        toast.info("Vaqt tugadi — imtihon yakunlandi");
        void finish();
        return false;
      }
      setQs((list) => list.map((x) => (x.index === index ? { ...x, given: answer } : x)));
      return true;
    },
    [view.id, toast, finish]
  );

  const saveDraft = useCallback(
    async (index: number) => {
      const d = (drafts[index] ?? "").trim();
      const qq = qs.find((x) => x.index === index);
      if (!qq || !d || d === qq.given) return true;
      return save(index, d);
    },
    [drafts, qs, save]
  );

  const go = useCallback(
    async (to: number) => {
      if (to < 0 || to >= qs.length) return;
      if (q?.type === "text") await saveDraft(q.index);
      setCur(to);
    },
    [q, qs.length, saveDraft]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!q || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      const k = e.key.toUpperCase();
      if (q.type === "choice") {
        const idx = /^[1-4]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault();
          void save(q.index, idx);
          return;
        }
      }
      if (e.key === "ArrowRight") void go(cur + 1);
      if (e.key === "ArrowLeft") void go(cur - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, cur, save, go]);

  if (!q) return null;
  const mm = Math.max(0, Math.floor(left / 60_000));
  const ss = Math.max(0, Math.floor((left % 60_000) / 1000));
  const low = left < 5 * 60_000;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <TopBar title={view.title}>
        <span className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-black tabular-nums text-sm", low ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 animate-pulse" : "bg-slate-100 dark:bg-slate-800")}>
          <Clock className="w-4 h-4" />
          {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
        </span>
      </TopBar>

      <Card className="p-3">
        <div className="grid grid-cols-10 gap-1.5">
          {qs.map((x, i) => {
            const done = x.given !== null && x.given !== "";
            return (
              <button
                key={x.index}
                type="button"
                onClick={() => go(i)}
                className={cn(
                  "h-8 rounded-lg text-xs font-bold tabular-nums transition-all",
                  done ? "bg-teal-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500",
                  x.type === "text" && !done && "ring-1 ring-inset ring-violet-300 dark:ring-violet-500/40",
                  i === cur && "ring-2 ring-offset-1 ring-indigo-500 dark:ring-offset-bg"
                )}
                aria-label={`${i + 1}-savol${done ? ", javob berilgan" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 mt-2 px-0.5">
          Javob berildi: <b className="tabular-nums">{answered}</b>/{qs.length} · 1–25 test (3 ball), 26–30 yozma (5 ball)
        </p>
      </Card>

      <Card className="p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5">{cur + 1}-savol</span>
          <span className="truncate">{q.topicTitle}</span>
          <span className="ml-auto shrink-0">{q.type === "choice" ? "3 ball" : "5 ball"}</span>
        </div>
        <QuestionText text={q.prompt} className="text-[17px] sm:text-lg font-semibold leading-snug" />
        {q.type === "choice" ? (
          <div className="grid gap-2.5">
            {q.options.map((opt, i) => {
              const chosen = q.given === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => save(q.index, i)}
                  disabled={saving === q.index}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border-2 p-3 sm:p-3.5 text-left transition-all min-h-[52px] active:scale-[0.99]",
                    chosen ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10" : "border-slate-200 dark:border-slate-700 hover:border-indigo-300"
                  )}
                >
                  <span className={cn("shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black", chosen ? "bg-indigo-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300")}>
                    {LETTERS[i]}
                  </span>
                  <QuestionText text={opt} compact className="text-[15px] pt-0.5 flex-1" />
                  {saving === q.index && chosen && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
                </button>
              );
            })}
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await saveDraft(q.index)) void go(cur + 1);
            }}
            className="space-y-2"
          >
            <input
              value={drafts[q.index] ?? ""}
              onChange={(e) => setDrafts((d) => ({ ...d, [q.index]: e.target.value }))}
              onBlur={() => void saveDraft(q.index)}
              placeholder="Javobingizni yozing…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={200}
              className="w-full h-12 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-base font-medium outline-none focus:border-indigo-500"
            />
            <p className="text-xs text-slate-500 h-4">
              {saving === q.index ? "Saqlanmoqda…" : typeof q.given === "string" && q.given && q.given === (drafts[q.index] ?? "").trim() ? "✓ Saqlandi" : "Enter — saqlash va keyingi savol"}
            </p>
          </form>
        )}
      </Card>

      <div className="sticky z-30 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-surface/95 backdrop-blur shadow-lg px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => go(cur - 1)} disabled={cur === 0} aria-label="Oldingi savol">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" onClick={() => go(cur + 1)} disabled={cur === qs.length - 1} aria-label="Keyingi savol">
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button
            className="ml-auto"
            size="lg"
            isLoading={finishing}
            onClick={async () => {
              if (q.type === "text") await saveDraft(q.index);
              setConfirm(true);
            }}
          >
            <Flag className="w-4 h-4" /> Yakunlash
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setConfirm(false);
          await finish();
        }}
        title="Imtihonni yakunlaysizmi?"
        description={answered < qs.length ? `${qs.length - answered} ta savolga javob berilmagan. Yakunlangach javoblarni o'zgartirib bo'lmaydi.` : "Barcha savollarga javob berdingiz. Natijani ko'ramizmi?"}
        confirmText="Yakunlash"
        isLoading={finishing}
      />
    </div>
  );
}
