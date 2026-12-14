"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Brain, Check, ChevronDown, Home, RotateCcw, Sparkles, X } from "lucide-react";
import Link from "@/components/ui/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GoldCoin } from "@/components/ui/gold-coin";
import { useToast } from "@/components/ui/toast";
import { useSfxMuted } from "@/components/game/sfx-toggle";
import { playFanfare, playRewardSound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { EXAM_PASS } from "@/lib/practice/engine";
import { practiceAdviceAction, startPracticeAction } from "@/actions/practice.actions";
import type { AdviceView, RunnerView } from "@/lib/practice/views";
import type { PracticeLevel } from "@/lib/practice/types";
import { QuestionText } from "./question-text";
import { Stars, scoreTone } from "./stars";
import { AdviceCard } from "./advice-card";

const LETTERS = ["A", "B", "C", "D"];

/** Natija: o'quvchi uchun (mentor=false) — tugmalar, ovoz, AI; mentor uchun — faqat ko'rish */
export function PracticeResult({ view, mentor = false, backHref }: { view: RunnerView; mentor?: boolean; backHref?: string }) {
  const r = view.result!;
  const router = useRouter();
  const { toast } = useToast();
  const muted = useSfxMuted();
  const [pending, startTransition] = useTransition();
  const [advice, setAdvice] = useState<AdviceView>(r.advice);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  // Uzun sinovda (imtihon) avval xatolar ko'rsatiladi — 30 ta savolni varaqlab chiqish shart emas
  const [show, setShow] = useState<"all" | "wrong" | "right">(() =>
    view.questions.length > 12 && view.questions.some((q) => !q.feedback?.correct) && view.questions.some((q) => q.feedback?.correct) ? "wrong" : "all"
  );
  const [openRight, setOpenRight] = useState<Set<number>>(new Set());
  const played = useRef(false);

  const isExam = view.kind === "exam";
  const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
  const great = isExam ? r.passed : view.kind === "stage" ? r.stars === 3 : pct >= 80;

  // Natija ochilganda bir marta: yaxshi natija — fanfara, coin — tanga ovozi
  useEffect(() => {
    if (mentor || played.current || muted) return;
    played.current = true;
    const fresh = Date.now() - new Date(view.serverNow).getTime() < 15_000;
    if (!fresh) return;
    if (great) playFanfare(isExam || r.stars === 3);
    if (r.coins > 0) setTimeout(() => playRewardSound(), great ? 1200 : 200);
  }, [mentor, muted, great, isExam, r.stars, r.coins, view.serverNow]);

  async function askAi() {
    setAiLoading(true);
    setAiError(null);
    const res = await practiceAdviceAction(view.id);
    setAiLoading(false);
    if (res.data) setAdvice(res.data);
    if (!res.success) setAiError(res.message || "AI javob bera olmadi");
  }

  function again(level?: PracticeLevel, kind: RunnerView["kind"] = view.kind) {
    startTransition(async () => {
      const res = await startPracticeAction(kind === "review" ? { kind: "review", topic: null, level: null } : { kind, topic: view.topic, level: level ?? view.level });
      if (!res.success || !res.data) {
        toast.error(res.message || "Boshlab bo'lmadi");
        return;
      }
      router.push(`/practice/${res.data.id}`);
    });
  }

  const nextLevel = view.kind === "stage" && view.level && view.level < 3 && r.stars >= 1 ? ((view.level + 1) as PracticeLevel) : null;
  const shown = view.questions.filter((q) => (show === "all" ? true : show === "wrong" ? !q.feedback?.correct : !!q.feedback?.correct));
  const wrongCount = view.questions.filter((q) => !q.feedback?.correct).length;
  const rightCount = view.questions.length - wrongCount;

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-16">
      <div className="flex items-center gap-2">
        <Link href={backHref ?? "/practice"} className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Orqaga">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="font-black text-base sm:text-lg truncate">
          {view.studentName ? `${view.studentName} · ` : ""}
          {view.title}
        </h1>
      </div>

      {/* Asosiy natija */}
      <Card className={cn("p-6 text-center space-y-3 overflow-hidden relative", great ? "bg-gradient-to-b from-amber-50 to-white dark:from-amber-500/10 dark:to-surface" : "")}>
        {isExam ? (
          <>
            <p className="text-sm font-semibold text-slate-500">Imtihon sinovi natijasi</p>
            <ScoreRing value={r.score ?? 0} good={!!r.passed} pass={EXAM_PASS} />
            <p className="text-sm text-slate-500">100 balldan · o&apos;tish bali {EXAM_PASS}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              Test: <b>{view.questions.filter((q) => q.type === "choice" && q.feedback?.correct).length}</b>/{view.questions.filter((q) => q.type === "choice").length} · Yozma:{" "}
              <b>{view.questions.filter((q) => q.type === "text" && q.feedback?.correct).length}</b>/{view.questions.filter((q) => q.type === "text").length}
            </p>
            <p className={cn("text-lg font-black", r.passed ? "text-emerald-600" : "text-rose-600")}>{r.passed ? "🎉 Imtihondan o'tdingiz!" : "Hali biroz mashq kerak 💪"}</p>
          </>
        ) : (
          <>
            {view.kind === "stage" ? <Stars value={r.stars} size="lg" className="justify-center" /> : <ScoreRing value={pct} good={pct >= 80} suffix="%" />}
            <p className="text-2xl font-black">{headline(view.kind, r.stars, pct)}</p>
            <p className="text-slate-500">
              <b className="text-slate-900 dark:text-slate-100 tabular-nums">{r.correct}</b> / {r.total} to&apos;g&apos;ri ({pct}%)
            </p>
          </>
        )}
        {r.coins > 0 && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 px-3 py-1 font-black">
            +{r.coins} <GoldCoin className="w-4 h-4" />
          </p>
        )}

        {!mentor && (
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {nextLevel && (
              <Button onClick={() => again(nextLevel)} isLoading={pending}>
                {nextLevel}-darajaga o&apos;tish <ArrowRight className="w-4 h-4" />
              </Button>
            )}
            {wrongCount > 0 && view.kind !== "review" && (
              <Button variant="outline" onClick={() => again(undefined, "review")} isLoading={false} disabled={pending} title="Xato qilingan savollarni qayta ishlash">
                <RotateCcw className="w-4 h-4" /> Xatolar ustida ishlash
              </Button>
            )}
            {view.kind !== "review" && (
              <Button variant={nextLevel ? "outline" : "primary"} onClick={() => again()} isLoading={pending && !nextLevel}>
                <RotateCcw className="w-4 h-4" /> {view.kind === "exam" ? "Yangi sinov" : "Yana urinish"}
              </Button>
            )}
            <Link href="/practice" className={buttonVariants({ variant: "outline" })}>
              <Home className="w-4 h-4" /> Bosh sahifa
            </Link>
          </div>
        )}
      </Card>

      {/* Mavzular bo'yicha */}
      {r.byTopic.length > 1 && (
        <Card className="p-4 sm:p-5">
          <h3 className="font-bold mb-3">Mavzular bo&apos;yicha</h3>
          <div className="space-y-2">
            {r.byTopic.map((t) => {
              const p = t.total ? Math.round((t.correct / t.total) * 100) : 0;
              return (
                <div key={t.topic} className="flex items-center gap-3 text-sm">
                  <span className="w-6 text-center">{t.emoji}</span>
                  <span className="flex-1 min-w-0 truncate">{t.title}</span>
                  <span className="w-24 sm:w-40 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <span className={cn("block h-full rounded-full", scoreTone(p).split(" ")[0])} style={{ width: `${Math.max(4, p)}%` }} />
                  </span>
                  <span className="w-12 text-right tabular-nums font-semibold">
                    {t.correct}/{t.total}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Tavsiya */}
      <AdviceCard advice={advice} title={mentor ? "Tavsiya" : advice.source === "ai" ? "AI tahlili: nimani o'qish kerak" : "Nimani o'qish kerak"} error={aiError} />
      {!mentor && advice.source !== "ai" && wrongCount > 0 && (
        <Button variant="outline" className="w-full border-violet-300 text-violet-700 dark:text-violet-300 dark:border-violet-500/40" onClick={askAi} isLoading={aiLoading}>
          <Sparkles className="w-4 h-4" /> {aiLoading ? "AI tahlil qilyapti… (10–20 soniya)" : "AI'dan batafsil tahlil so'rash"}
        </Button>
      )}

      {/* Savollar tahlili */}
      <div className="flex items-center gap-2 pt-2">
        <h3 className="font-bold flex-1">Savollar tahlili</h3>
        {wrongCount > 0 && rightCount > 0 && (
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold" role="tablist" aria-label="Savollar filtri">
            {(
              [
                ["all", `Hammasi ${view.questions.length}`],
                ["wrong", `Xatolar ${wrongCount}`],
                ["right", `To'g'ri ${rightCount}`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={show === id}
                onClick={() => setShow(id)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 transition-colors tabular-nums",
                  show === id ? (id === "wrong" ? "bg-rose-500 text-white" : id === "right" ? "bg-emerald-500 text-white" : "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white") : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Savollar xaritasi: bir qarashda qaysi savol to'g'ri/xato; bosilsa shu savolga o'tadi */}
      {view.questions.length > 5 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Savollar xaritasi">
          {view.questions.map((q) => {
            const ok = !!q.feedback?.correct;
            return (
              <button
                key={q.index}
                type="button"
                onClick={() => {
                  if (show !== "all" && (show === "wrong") === ok) setShow("all");
                  if (ok) setOpenRight((p) => new Set(p).add(q.index));
                  requestAnimationFrame(() => document.getElementById(`q-${q.index}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
                }}
                className={cn(
                  "h-8 w-8 rounded-lg text-xs font-black tabular-nums transition-transform hover:scale-110",
                  ok ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-rose-500 text-white"
                )}
                title={`${q.index + 1}-savol · ${ok ? "to'g'ri" : "xato"}`}
              >
                {q.index + 1}
              </button>
            );
          })}
        </div>
      )}
      <div className="space-y-3">
        {shown.map((q) => {
          const fb = q.feedback;
          const ok = !!fb?.correct;
          const empty = q.given === null || q.given === "";
          // To'g'ri javob berilgan savollar «Hammasi»da ixcham: bir qator, bosilsa ochiladi
          if (ok && show === "all" && !openRight.has(q.index) && view.questions.length > 5) {
            return (
              <button
                key={q.index}
                id={`q-${q.index}`}
                type="button"
                onClick={() => setOpenRight((p) => new Set(p).add(q.index))}
                className="flex w-full items-center gap-2 rounded-2xl border border-l-4 border-slate-200 border-l-emerald-500 bg-white px-4 py-3 text-left text-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:border-l-emerald-500 dark:bg-surface dark:hover:bg-slate-800/50"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-3.5 w-3.5" /></span>
                <span className="shrink-0 text-xs font-semibold text-slate-500">{q.index + 1}.</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{q.prompt.split("\n")[0].replace(/```/g, "")}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            );
          }
          return (
            <Card key={q.index} id={`q-${q.index}`} className={cn("p-4 space-y-3 border-l-4 scroll-mt-24", ok ? "border-l-emerald-500" : "border-l-rose-500")}>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span className={cn("w-6 h-6 rounded-full flex items-center justify-center text-white", ok ? "bg-emerald-500" : "bg-rose-500")}>{ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}</span>
                <span>{q.index + 1}-savol</span>
                <span className="truncate">· {q.topicTitle}</span>
              </div>
              <QuestionText text={q.prompt} className="font-semibold text-[15px]" compact />
              {q.type === "choice" ? (
                <div className="grid gap-1.5">
                  {q.options.map((opt, i) => {
                    const right = fb?.correctIndex === i;
                    const chosen = q.given === i;
                    if (!right && !chosen) return null;
                    return (
                      <div key={i} className={cn("flex items-start gap-2 rounded-lg px-2.5 py-2 text-sm", right ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-rose-50 dark:bg-rose-500/10")}>
                        <span className={cn("shrink-0 w-5 h-5 rounded text-[10px] font-black flex items-center justify-center text-white", right ? "bg-emerald-500" : "bg-rose-500")}>{LETTERS[i]}</span>
                        <QuestionText text={opt} compact className="flex-1" />
                        <span className="text-[10px] font-semibold text-slate-500 shrink-0">{right && chosen ? "javobingiz ✓" : right ? "to'g'ri" : "javobingiz"}</span>
                      </div>
                    );
                  })}
                  {empty && <p className="text-xs text-rose-600">Javob berilmagan</p>}
                </div>
              ) : (
                <div className="grid gap-1.5 text-sm">
                  <div className={cn("rounded-lg px-2.5 py-2 font-mono", ok ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-rose-50 dark:bg-rose-500/10")}>
                    <span className="font-sans text-[10px] font-semibold text-slate-500 block">Javob</span>
                    {empty ? <i className="font-sans text-rose-600">berilmagan</i> : String(q.given)}
                  </div>
                  {!ok && fb && (
                    <div className="rounded-lg px-2.5 py-2 bg-emerald-50 dark:bg-emerald-500/10 font-mono">
                      <span className="font-sans text-[10px] font-semibold text-slate-500 block">To&apos;g&apos;ri javob</span>
                      {fb.correctText}
                    </div>
                  )}
                </div>
              )}
              {fb?.explanation && <QuestionText text={fb.explanation} compact className="text-sm text-slate-600 dark:text-slate-400" />}
              {fb?.tip && !ok && (
                <p className="flex gap-2 text-xs text-violet-800 dark:text-violet-300">
                  <Brain className="w-4 h-4 shrink-0" />
                  <span>
                    <b>Eslab qol:</b> {fb.tip}
                  </span>
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function headline(kind: RunnerView["kind"], stars: number, pct: number): string {
  if (kind === "stage") return stars === 3 ? "Mukammal! 🏆" : stars === 2 ? "Zo'r natija!" : stars === 1 ? "Bosqich o'tildi!" : "Yana bir urinib ko'ring";
  if (kind === "review") return pct >= 80 ? "Xatolar tuzatildi!" : "Takrorlash davom etadi";
  return pct >= 80 ? "Ajoyib!" : pct >= 50 ? "Yaxshi!" : "Mashq qilishda davom eting";
}

/** Natija halqasi: ball yoki foiz, o'tish chizig'i bilan */
function ScoreRing({ value, good, pass, suffix = "" }: { value: number; good: boolean; pass?: number; suffix?: string }) {
  const size = 132;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const passAngle = pass !== undefined ? (pass / 100) * 2 * Math.PI - Math.PI / 2 : null;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-slate-100 dark:stroke-slate-800" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className={cn("fill-none transition-[stroke-dashoffset] duration-1000", good ? "stroke-emerald-500" : v >= 50 ? "stroke-amber-400" : "stroke-rose-500")}
          style={{ animation: "practice-ring 1.1s ease-out both", ["--ring-c" as string]: c }}
        />
      </svg>
      {passAngle !== null && (
        <span
          className="absolute w-1 h-4 rounded-full bg-slate-400 dark:bg-slate-500"
          style={{ left: size / 2 + Math.cos(passAngle) * r - 2, top: size / 2 + Math.sin(passAngle) * r - 8, transform: `rotate(${(passAngle * 180) / Math.PI + 90}deg)` }}
          title={`O'tish bali ${pass}`}
        />
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-4xl font-black tabular-nums leading-none", good ? "text-emerald-600" : v >= 50 ? "text-amber-600" : "text-rose-600")}>
          {value}
          {suffix && <span className="text-xl">{suffix}</span>}
        </span>
        {pass !== undefined && <span className="text-[11px] font-semibold text-slate-400 mt-1">/ 100 ball</span>}
      </div>
    </div>
  );
}
