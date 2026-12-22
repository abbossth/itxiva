"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flame,
  GraduationCap,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Search,
  X,
  Shuffle,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import Link from "@/components/ui/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useToast } from "@/components/ui/toast";
import { cn, formatDateTimeUz, formatDateUz } from "@/lib/utils";
import { isLevelUnlocked, EXAM_CHOICE, EXAM_TEXT, EXAM_MINUTES, EXAM_PASS, TOPIC_MIN_ANSWERS } from "@/lib/practice/engine";
import { practiceCoachAction, startPracticeAction } from "@/actions/practice.actions";
import type { AdviceView, HubTopic, PracticeHub as Hub } from "@/lib/practice/views";
import type { PracticeAttemptKind, PracticeLevel } from "@/lib/practice/types";
import { ReadinessRing, Stars, scoreTone } from "./stars";
import { AdviceCard } from "./advice-card";

const LEVEL_NAMES: Record<PracticeLevel, string> = { 1: "Tanishuv", 2: "Mustahkamlash", 3: "Imtihon darajasi" };

type TopicFilter = "all" | "progress" | "due" | "new" | "done";
const LEVELS: PracticeLevel[] = [1, 2, 3];

const CHAPTERS_EVENT = "practice-chapters";
function subscribeChapters(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(CHAPTERS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHAPTERS_EVENT, cb);
  };
}

/** Mavzu holati: tugallangan (hamma darajada 3 yulduz), boshlangan, yangi */
function topicDone(t: HubTopic): boolean {
  return LEVELS.every((l) => t.stars[l] >= 3 || t.counts[l] === 0);
}
function topicStars(t: HubTopic): { got: number; max: number } {
  const open = LEVELS.filter((l) => t.counts[l] > 0);
  return { got: open.reduce((s, l) => s + t.stars[l], 0), max: open.length * 3 };
}
/** Mavzuda keyingi o'tish kerak bo'lgan daraja */
export function bestLevel(t: HubTopic): PracticeLevel {
  return LEVELS.filter((l) => isLevelUnlocked(l, t.stars) && t.counts[l] > 0).find((l) => t.stars[l] < 3) ?? 1;
}
function matchFilter(t: HubTopic, f: TopicFilter): boolean {
  if (f === "progress") return t.answered > 0 && !topicDone(t);
  if (f === "due") return t.due > 0;
  if (f === "new") return t.answered === 0;
  if (f === "done") return topicDone(t);
  return true;
}

export function PracticeHub({ hub }: { hub: Hub }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [sheet, setSheet] = useState<HubTopic | null>(null);
  const [examOpen, setExamOpen] = useState(false);
  const [filter, setFilter] = useState<TopicFilter>("all");
  const [query, setQuery] = useState("");
  // Boblar: joriy (keyingi bosqich yoki davom etilayotgan mavzu joylashgan) bob ochiq, qolganlari yig'ilgan; tanlov eslab qolinadi
  const focusChapter = useMemo(() => {
    const id = hub.next?.topic;
    return hub.chapters.find((c) => c.topics.some((t) => t.id === id))?.chapter ?? hub.chapters[0]?.chapter ?? "";
  }, [hub]);
  const storeKey = `practice-chapters:${hub.course.id}`;
  const saved = useSyncExternalStore(subscribeChapters, () => localStorage.getItem(storeKey), () => null);
  // Saqlanadi: o'quvchi o'zi ochgan va o'zi yopgan boblar; joriy bob — yopilmagan bo'lsa doim ochiq
  const { opened, closed } = useMemo(() => {
    const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    try {
      const v = JSON.parse(saved ?? "{}") as { opened?: unknown; closed?: unknown };
      return { opened: new Set(strs(v.opened)), closed: new Set(strs(v.closed)) };
    } catch {
      return { opened: new Set<string>(), closed: new Set<string>() };
    }
  }, [saved]);
  const isOpen = (ch: string) => opened.has(ch) || (ch === focusChapter && !closed.has(ch));
  function toggleChapter(ch: string) {
    const o = new Set(opened);
    const c = new Set(closed);
    if (isOpen(ch)) {
      o.delete(ch);
      c.add(ch);
    } else {
      c.delete(ch);
      o.add(ch);
    }
    try {
      localStorage.setItem(storeKey, JSON.stringify({ opened: [...o], closed: [...c] }));
      window.dispatchEvent(new Event(CHAPTERS_EVENT));
    } catch {}
  }
  const searching = filter !== "all" || query.trim() !== "";

  const allTopics = hub.chapters.flatMap((c) => c.topics);
  const nextTopic = hub.next ? allTopics.find((t) => t.id === hub.next!.topic) : null;
  const goalPct = Math.min(100, Math.round((hub.today / hub.dailyGoal) * 100));
  const counts = useMemo(
    () => Object.fromEntries((["all", "progress", "due", "new", "done"] as TopicFilter[]).map((f) => [f, allTopics.filter((t) => matchFilter(t, f)).length])) as Record<TopicFilter, number>,
    [allTopics]
  );
  const q = query.trim().toLowerCase();
  const chapters = hub.chapters
    .map((c) => ({ ...c, all: c.topics, topics: c.topics.filter((t) => matchFilter(t, filter) && (!q || t.title.toLowerCase().includes(q) || t.short.toLowerCase().includes(q))) }))
    .filter((c) => c.topics.length > 0);

  function start(kind: PracticeAttemptKind, topic?: string, level?: PracticeLevel) {
    const key = `${kind}:${topic ?? ""}:${level ?? ""}`;
    setBusy(key);
    startTransition(async () => {
      const r = await startPracticeAction({ kind, topic: topic ?? null, level: level ?? null });
      if (!r.success || !r.data) {
        toast.error(r.message || "Boshlab bo'lmadi");
        setBusy(null);
        return;
      }
      router.push(`/practice/${r.data.id}`);
    });
  }
  const isBusy = (kind: string, topic?: string, level?: number) => pending && busy === `${kind}:${topic ?? ""}:${level ?? ""}`;

  return (
    <div className="space-y-5">
      {/* Bosh blok: tayyorlik va asosiy tugmalar */}
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-teal-600 via-teal-700 to-indigo-800 text-white shadow-lg shadow-teal-900/20">
        <div className="p-5 sm:p-6 flex flex-col md:flex-row gap-5 md:items-center">
          <div className="flex items-center gap-4">
            <span className="sm:hidden"><ReadinessRing value={hub.readiness} label="tayyor" size={84} stroke={8} /></span>
            <span className="hidden sm:inline-flex"><ReadinessRing value={hub.readiness} label="tayyorlik" /></span>
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider font-bold text-teal-100/80">{hub.course.title}</p>
              <h2 className="text-base sm:text-xl font-black leading-tight mt-0.5">{hub.course.examTitle}ga tayyorgarlik</h2>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-teal-50/90">
                <span className="inline-flex items-center gap-1" title="Ketma-ket kunlar">
                  <Flame className={cn("w-4 h-4", hub.streak > 0 ? "text-orange-300" : "opacity-60")} />
                  <b className="tabular-nums">{hub.streak}</b> kun
                </span>
                <span className="inline-flex items-center gap-1" title="Ishlangan savollar">
                  <BookOpen className="w-4 h-4 opacity-80" />
                  <b className="tabular-nums">{hub.seenQuestions}</b>/{hub.totalQuestions}
                </span>
                {hub.seenQuestions > 0 && (
                  <span className="inline-flex items-center gap-1" title="To'g'ri javoblar ulushi">
                    <Target className="w-4 h-4 opacity-80" />
                    <b className="tabular-nums">{hub.accuracy}%</b>
                  </span>
                )}
                {hub.examDaysLeft !== null && hub.examDaysLeft <= 30 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 font-bold" title="Yakuniy nazoratgacha">
                    ⏳ {hub.examDaysLeft === 0 ? "Imtihon bugun" : `${hub.examDaysLeft} kun qoldi`}
                  </span>
                )}
                {hub.bestExam !== null && (
                  <span className="inline-flex items-center gap-1" title="Eng yaxshi imtihon sinovi">
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <b className="tabular-nums">{hub.bestExam}</b> ball
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="md:ml-auto w-full md:w-72 space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-teal-50/90">
              <span>Bugungi maqsad</span>
              <span className="tabular-nums">
                {hub.today}/{hub.dailyGoal} javob {goalPct >= 100 && "✅"}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all duration-700" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-4 gap-2 p-3 sm:p-4 pt-0 sm:pt-0 [&>*:first-child]:col-span-3 lg:[&>*:first-child]:col-span-1">
          {hub.active.length > 0 ? (
            <HeroButton href={`/practice/${hub.active[0].id}`} icon={Play} title="Davom etish" sub={`${hub.active[0].title} · ${hub.active[0].answered}/${hub.active[0].total}`} primary />
          ) : nextTopic && hub.next ? (
            <HeroButton
              onClick={() => start("stage", hub.next!.topic, hub.next!.level)}
              loading={isBusy("stage", hub.next.topic, hub.next.level)}
              icon={Play}
              title={hub.seenQuestions === 0 ? "Boshlash" : "Keyingi bosqich"}
              sub={`${nextTopic.emoji} ${nextTopic.short} · ${hub.next.level}-daraja`}
              primary
            />
          ) : (
            <HeroButton onClick={() => start("mix")} loading={isBusy("mix")} icon={Play} title="Mashq" sub="Hamma bosqichlar ochiq" primary />
          )}
          <HeroButton
            onClick={() => start("review")}
            loading={isBusy("review")}
            disabled={hub.dueCount === 0}
            icon={RotateCcw}
            title="Xatolar ustida ishlash"
            badge={hub.dueCount > 0 ? hub.dueCount : undefined}
            sub={hub.dueCount > 0 ? `${hub.dueCount} ta savol kutyapti` : "Hozircha takrorlash yo'q"}
          />
          <HeroButton onClick={() => start("mix")} loading={isBusy("mix")} icon={Shuffle} title="Aralash mashq" sub={hub.weakTopics.length > 0 ? "Zaif mavzulardan 12 ta" : "Barcha mavzulardan 12 ta"} />
          <HeroButton onClick={() => setExamOpen(true)} icon={GraduationCap} title="Imtihon sinovi" sub={`${EXAM_CHOICE + EXAM_TEXT} savol · ${EXAM_MINUTES} daqiqa`} />
        </div>
        {hub.readyTiers && hub.readyTiers.length > 0 && (
          <div className="border-t border-white/10 px-5 pb-5 pt-4 sm:px-6">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-teal-100/80">Tayyorlik mukofotlari</p>
            <p className="mb-2 text-xs text-teal-50/80">
              {hub.readyOpen !== false
                ? "30%, 50%, 70% va 100% mukofotlari — 21-dekabr soat 23:59 gacha. Keyin faqat 100% uchun: +250 coin va +100 XP."
                : "Bosqich mukofotlari muddati tugadi. 100% tayyorlikka yetsangiz: +250 coin va +100 XP (bir marta)."}
            </p>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${hub.readyTiers.length}, minmax(0, 1fr))` }}>
              {hub.readyTiers.map((t) => {
                const reached = t.got || hub.readiness >= t.pct;
                return (
                  <div
                    key={t.pct}
                    className={cn(
                      "rounded-xl px-2 py-2 text-center ring-1 transition-colors",
                      t.got ? "bg-amber-300 text-amber-950 ring-amber-200" : reached ? "bg-white/20 ring-white/40" : "bg-white/5 ring-white/10 text-teal-50/70"
                    )}
                    title={t.got ? "Olingan" : `${t.pct}% tayyorlikka yetganda`}
                  >
                    <p className="text-sm font-black tabular-nums">{t.pct}%</p>
                    <p className="text-[11px] font-bold tabular-nums">{t.got ? `✓ +${t.coin}` : `+${t.coin} coin`}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {hub.readyPenalty && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10">
          <span className="text-2xl leading-none" aria-hidden>
            ⚠️
          </span>
          <div className="min-w-0 text-sm">
            <p className="font-black text-rose-900 dark:text-rose-100">
              22-dekabr soat 23:59:59 gacha tayyorlik {hub.readyPenalty.pct}% ga yetmasa — −{hub.readyPenalty.coin} coin jarima
            </p>
            <p className="text-rose-800/90 dark:text-rose-200/90">
              Hozir sizda {hub.readiness}%. Yetishmayotgan mavzularni pastdagi ro&apos;yxatdan ishlang — har mavzu tayyorlikni oshiradi.
            </p>
          </div>
        </div>
      )}

      <ToFullCard hub={hub} onReview={() => start("review")} reviewBusy={isBusy("review")} onTopic={setSheet} />

      <TodayPlan hub={hub} start={start} isBusy={isBusy} onExam={() => setExamOpen(true)} />

      <CoachCard enabled={hub.seenQuestions >= 10} />

      {/* Mavzular: qidiruv va filtrlar (yopishqoq panel) */}
      <div className="sticky top-16 z-20 -mx-2 px-2 py-2 bg-bg/85 backdrop-blur-md">
        <div className="flex gap-2 items-center">
          <label className="relative w-32 focus-within:w-48 sm:w-64 sm:focus-within:w-64 shrink-0 transition-[width]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Qidirish"
              aria-label="Mavzuni qidirish"
              className="w-full h-9 sm:h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-9 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Tozalash" className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </label>
          <div className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-1 px-1 pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] sm:pr-1 sm:[mask-image:none]" role="tablist" aria-label="Mavzular filtri">
            {(
              [
                ["all", "Hammasi"],
                ["progress", "Davom etilmoqda"],
                ["due", "Takrorlash kerak"],
                ["new", "Yangi"],
                ["done", "Tugallangan"],
              ] as [TopicFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                disabled={id !== "all" && counts[id] === 0}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 h-9 rounded-full px-3.5 text-[13px] font-bold transition-colors disabled:opacity-40",
                  filter === id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-800"
                )}
              >
                {label}
                <span className={cn("tabular-nums text-[11px] rounded-full px-1.5", filter === id ? "bg-white/20 dark:bg-slate-900/10" : id === "due" && counts.due > 0 ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300" : "bg-slate-100 dark:bg-slate-800")}>{counts[id]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {chapters.length === 0 && (
        <Card className="p-8 text-center space-y-2">
          <p className="text-3xl">🔎</p>
          <p className="font-bold">Hech narsa topilmadi</p>
          <button type="button" className="text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline" onClick={() => { setQuery(""); setFilter("all"); }}>
            Filtrni tozalash
          </button>
        </Card>
      )}

      {/* Mavzular yo'li */}
      {chapters.map((ch) => {
        const st = ch.all.reduce((a, t) => { const x = topicStars(t); return { got: a.got + x.got, max: a.max + x.max }; }, { got: 0, max: 0 });
        const pct = st.max ? Math.round((st.got / st.max) * 100) : 0;
        const open = searching || isOpen(ch.chapter);
        const due = ch.all.reduce((n, t) => n + t.due, 0);
        const doneN = ch.all.filter(topicDone).length;
        return (
        <section key={ch.chapter} className="space-y-2.5">
          <button
            type="button"
            onClick={() => toggleChapter(ch.chapter)}
            disabled={searching}
            aria-expanded={open}
            className="group flex w-full items-center gap-2.5 rounded-xl px-1 py-1 text-left disabled:cursor-default"
          >
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", !open && "-rotate-90", searching && "hidden")} />
            <h3 className="min-w-0 truncate text-sm font-black uppercase tracking-wide text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200">{ch.chapter}</h3>
            {due > 0 && !open && <span className="shrink-0 rounded-full bg-rose-100 px-1.5 text-[11px] font-bold tabular-nums text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">{due} takror</span>}
            <span className="ml-auto shrink-0 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 tabular-nums" title="Bobda yig'ilgan yulduzlar">
              <span className="hidden sm:block w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
              </span>
              ⭐ {st.got}/{st.max}
            </span>
          </button>
          {open ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ch.topics.map((t) => (
                <TopicCard key={t.id} topic={t} isNext={hub.next?.topic === t.id} onStart={(lvl) => start("stage", t.id, lvl)} busyLevel={pending && busy?.startsWith(`stage:${t.id}:`) ? Number(busy.split(":")[2]) : null} onSummary={() => setSheet(t)} />
              ))}
            </div>
          ) : (
            // Yig'ilgan bob: mavzular ixcham ro'yxatda — bosilsa bob ochiladi
            <button
              type="button"
              onClick={() => toggleChapter(ch.chapter)}
              className="flex w-full flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-surface dark:hover:border-slate-700"
              aria-label={`${ch.chapter}: ${ch.all.length} ta mavzu, ${doneN} tasi tugallangan — ochish`}
            >
              {ch.all.map((t) => (
                <span key={t.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                  <span aria-hidden>{t.emoji}</span>
                  <span className="truncate">{t.short}</span>
                  <span className={cn("rounded px-1 text-[10px] font-black tabular-nums", scoreTone(t.answered > 0 ? t.score : null))}>{topicDone(t) ? "🏆" : t.answered > 0 ? `${t.score}%` : "yangi"}</span>
                </span>
              ))}
            </button>
          )}
        </section>
        );
      })}

      {(hub.recent.length > 0 || hub.exams.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {hub.recent.length > 0 && (
            <Card className="p-4 sm:p-5">
              <h3 className="font-bold mb-3">So&apos;nggi mashqlar</h3>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {hub.recent.map((a) => (
                  <li key={a.id}>
                    <Link href={`/practice/${a.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-lg">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold truncate">{a.title}</span>
                        <span className="block text-xs text-slate-500">{formatDateTimeUz(a.at).replace(/, \d{4}/, "")}</span>
                      </span>
                      {a.kind === "exam" ? (
                        <span className={cn("text-sm font-black tabular-nums", a.score >= EXAM_PASS ? "text-emerald-600" : "text-rose-600")}>{a.score} ball</span>
                      ) : (
                        <span className="flex flex-col items-end">
                          <span className="text-sm font-bold tabular-nums">
                            {a.correct}/{a.total}
                          </span>
                          {a.kind === "stage" && <Stars value={a.stars} size="xs" />}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {hub.exams.length > 0 && (
            <Card className="p-4 sm:p-5">
              <h3 className="font-bold mb-1">Imtihon sinovlari</h3>
              <p className="text-xs text-slate-500 mb-3">O&apos;tish bali — {EXAM_PASS}. Har sinov oldingisidan yaxshiroq bo&apos;lsin!</p>
              <ExamChart exams={hub.exams} />
            </Card>
          )}
        </div>
      )}

      <BottomSheet isOpen={!!sheet} onClose={() => setSheet(null)} title={sheet ? `${sheet.emoji} ${sheet.title}` : ""}>
        {sheet && (
          <div className="space-y-4 pb-2">
            <p className="text-sm text-slate-500">Imtihondan oldin eslab qolish kerak bo&apos;lgan asosiy faktlar:</p>
            <ol className="space-y-2.5">
              {sheet.summary.map((s, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 text-xs font-bold flex items-center justify-center">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <Button className="w-full" onClick={() => { const t = sheet; setSheet(null); start("stage", t.id, bestLevel(t)); }}>
              <Play className="w-4 h-4" /> Shu mavzudan mashq
            </Button>
          </div>
        )}
      </BottomSheet>

      <BottomSheet isOpen={examOpen} onClose={() => setExamOpen(false)} title="🎓 Imtihon sinovi">
        <div className="space-y-4 pb-2 text-sm">
          <p>Haqiqiy imtihon formatida: barcha mavzulardan aralash savollar.</p>
          <ul className="space-y-2">
            <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" /> {EXAM_CHOICE} ta test (3 balldan) + {EXAM_TEXT} ta yozma savol (5 balldan) = 100 ball</li>
            <li className="flex gap-2"><Timer className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" /> Vaqt: {EXAM_MINUTES} daqiqa. Vaqt tugasa — avtomatik yakunlanadi</li>
            <li className="flex gap-2"><Brain className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" /> To&apos;g&apos;ri javob va izohlar faqat oxirida ko&apos;rsatiladi. Javobni yakunlashgacha o&apos;zgartirish mumkin</li>
            <li className="flex gap-2"><Trophy className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" /> {EXAM_PASS}+ ball — o&apos;tdingiz{hub.settings.examCoins > 0 ? ` (kuniga bir marta +${hub.settings.examCoins} coin)` : ""}</li>
          </ul>
          <Button className="w-full" size="lg" isLoading={isBusy("exam")} onClick={() => start("exam")}>
            Boshlash
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}

function HeroButton({
  icon: Icon,
  title,
  sub,
  onClick,
  href,
  primary,
  loading,
  disabled,
  badge,
}: {
  badge?: number;
  icon: typeof Play;
  title: string;
  sub: string;
  onClick?: () => void;
  href?: string;
  primary?: boolean;
  loading?: boolean;
  disabled?: boolean;
}) {
  const cls = cn(
    "group flex rounded-xl p-3 transition-all min-h-[64px] active:scale-[0.98]",
    primary ? "items-center gap-3 text-left" : "flex-col items-center justify-center gap-1.5 text-center sm:flex-row sm:justify-start sm:gap-3 sm:text-left",
    primary ? "bg-white text-teal-800 shadow-md hover:shadow-lg" : "bg-white/10 hover:bg-white/20 text-white ring-1 ring-white/15",
    disabled && "opacity-50 pointer-events-none"
  );
  const body = (
    <>
      <span className={cn("relative shrink-0 w-9 h-9 rounded-lg flex items-center justify-center", primary ? "bg-teal-600 text-white" : "bg-white/15")}>
        {badge !== undefined && <span className="sm:hidden absolute -top-1.5 -right-2 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center tabular-nums ring-2 ring-teal-700">{badge}</span>}
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
      </span>
      <span className="min-w-0">
        <span className={cn("block font-black leading-tight", primary ? "text-sm" : "text-[12px] sm:text-sm")}>{title}</span>
        <span className={cn("text-[11px] leading-snug mt-0.5 line-clamp-2", primary ? "block text-teal-700/80" : "hidden sm:block text-white/75")}>{sub}</span>
      </span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled || loading} className={cls}>
      {body}
    </button>
  );
}

function TopicCard({ topic: t, isNext, onStart, busyLevel, onSummary }: { topic: HubTopic; isNext: boolean; onStart: (level: PracticeLevel) => void; busyLevel: number | null; onSummary: () => void }) {
  const total = t.counts[1] + t.counts[2] + t.counts[3];
  const done = topicDone(t);
  const st = topicStars(t);
  return (
    <Card className={cn("p-4 flex flex-col gap-3 transition-all hover:shadow-md", isNext && "ring-2 ring-teal-500/60 shadow-md shadow-teal-500/10", done && "bg-gradient-to-br from-amber-50/70 to-white dark:from-amber-500/5 dark:to-surface")}>
      <div className="flex items-start gap-3">
        <span className="text-2xl leading-none mt-0.5">{t.emoji}</span>
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-snug text-[15px]">{t.title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {total} savol{t.answered > 0 && ` · ${t.answered} ishlangan`}
            {t.due > 0 && <span className="text-rose-600 dark:text-rose-400 font-semibold"> · {t.due} takror</span>}
          </p>
        </div>
        <span className={cn("shrink-0 text-xs font-black rounded-lg px-2 py-1 tabular-nums", scoreTone(t.answered > 0 ? t.score : null))} title="Mavzu ko'rsatkichi">
          {done ? "🏆" : t.answered > 0 ? `${t.score}%` : "yangi"}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {([1, 2, 3] as PracticeLevel[]).map((lvl) => {
          const open = isLevelUnlocked(lvl, t.stars);
          const empty = t.counts[lvl] === 0;
          return (
            <button
              key={lvl}
              type="button"
              disabled={!open || empty || busyLevel !== null}
              onClick={() => onStart(lvl)}
              title={open ? LEVEL_NAMES[lvl] : `Ochish uchun ${lvl - 1}-darajada kamida 1 yulduz oling`}
              className={cn(
                "relative flex flex-col items-center gap-1 rounded-xl border py-2 px-1 transition-all min-h-[56px]",
                open && !empty
                  ? "border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 active:scale-95"
                  : "border-dashed border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed",
                isNext && open && t.stars[lvl] === 0 && "border-teal-400 bg-teal-50/60 dark:bg-teal-500/10"
              )}
            >
              <span className="text-[11px] font-bold">{lvl}-daraja</span>
              <span className="sr-only">{LEVEL_NAMES[lvl]}</span>
              {busyLevel === lvl ? <Loader2 className="w-4 h-4 animate-spin text-teal-600" /> : open ? <Stars value={t.stars[lvl]} size="xs" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 mt-auto">
        <button type="button" onClick={onSummary} className="inline-flex items-center gap-1.5 h-9 rounded-lg px-2.5 -ml-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10">
          <BookOpen className="w-3.5 h-3.5" /> Konspekt
        </button>
        <span className="ml-auto text-[11px] font-semibold text-slate-400 tabular-nums" title="Yig'ilgan yulduzlar">
          ⭐ {st.got}/{st.max}
        </span>
        <button
          type="button"
          onClick={() => onStart(bestLevel(t))}
          disabled={busyLevel !== null}
          className={cn(
            "inline-flex items-center gap-1 h-9 rounded-lg px-3 text-xs font-black transition-all active:scale-95",
            isNext || t.due > 0 ? "bg-teal-600 text-white hover:bg-teal-700" : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          )}
        >
          {done ? "Takrorlash" : t.answered > 0 ? "Davom" : "Boshlash"} <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </Card>
  );
}

function ExamChart({ exams }: { exams: { id: string; score: number; at: string }[] }) {
  const list = [...exams].reverse().slice(-10);
  const best = Math.max(...list.map((e) => e.score));
  const last = list[list.length - 1];
  const prev = list.length > 1 ? list[list.length - 2] : null;
  const delta = prev ? last.score - prev.score : null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>
          Oxirgisi: <b className={cn("tabular-nums", last.score >= EXAM_PASS ? "text-emerald-600" : "text-rose-600")}>{last.score}</b>
          {delta !== null && delta !== 0 && <b className={cn("ml-1 tabular-nums", delta > 0 ? "text-emerald-600" : "text-rose-600")}>{delta > 0 ? `▲ +${delta}` : `▼ ${delta}`}</b>}
        </span>
        <span>
          Eng yaxshisi: <b className="tabular-nums text-slate-800 dark:text-slate-100">{best}</b>
        </span>
        {last.score < EXAM_PASS && (
          <span>
            O&apos;tishgacha: <b className="tabular-nums text-slate-800 dark:text-slate-100">{EXAM_PASS - last.score}</b> ball
          </span>
        )}
      </div>
      <div className="relative h-36">
        {/* O'tish bali chizig'i */}
        <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-emerald-400/70" style={{ bottom: `calc(${EXAM_PASS}% * 0.72 + 16px)` }}>
          <span className="absolute -top-4 right-0 text-[9px] font-bold text-emerald-600">{EXAM_PASS}</span>
        </div>
        <div className="flex h-full items-end gap-1.5">
          {list.map((e) => (
            <Link key={e.id} href={`/practice/${e.id}`} className="group flex h-full max-w-14 flex-1 flex-col items-center justify-end gap-0.5" title={`${e.score} ball · ${formatDateUz(e.at)}`}>
              <span className="relative block w-full" style={{ height: "72%" }}>
                <span className="flex h-full flex-col justify-end">
                  <span className="pb-0.5 text-center text-[10px] font-bold tabular-nums text-slate-600 dark:text-slate-300">{e.score}</span>
                  <span className={cn("w-full shrink-0 rounded-t-md transition-all group-hover:brightness-110", e.score >= EXAM_PASS ? "bg-emerald-500" : "bg-rose-400")} style={{ height: `${Math.max(3, e.score)}%` }} />
                </span>
              </span>
              <span className="text-[9px] leading-[14px] text-slate-400 tabular-nums">{formatDateUz(e.at).split(",")[0]}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

type PlanStep = { id: string; icon: string; title: string; sub: string; done: boolean; busy?: boolean; onClick: () => void };

/**
 * Bugungi reja: imtihonga tayyorlanish uchun bugun nima qilish kerakligi — 2–4 ta aniq qadam.
 * Qadam bugun shu turdagi mashq yakunlansa belgilanadi; oxirida — hamma savollarni ko'rib chiqish bashorati.
 */
function TodayPlan({
  hub,
  start,
  isBusy,
  onExam,
}: {
  hub: Hub;
  start: (kind: PracticeAttemptKind, topic?: string, level?: PracticeLevel) => void;
  isBusy: (kind: string, topic?: string, level?: number) => boolean;
  onExam: () => void;
}) {
  const router = useRouter();
  const all = hub.chapters.flatMap((c) => c.topics);
  const done = (k: PracticeAttemptKind) => hub.doneToday.includes(k);
  const steps: PlanStep[] = [];
  if (hub.dueCount > 0 || done("review"))
    steps.push({
      id: "review",
      icon: "🔁",
      title: "Xatolarni takrorlash",
      sub: done("review") && hub.dueCount === 0 ? "Hammasi takrorlandi" : `${hub.dueCount} ta savol qayta so'ralishi kerak`,
      done: done("review") && hub.dueCount === 0,
      busy: isBusy("review"),
      onClick: () => start("review"),
    });
  // Imtihonga 2 haftadan kam qolsa — «jadal rejim»: ishlanmagan mavzular qolgan kunlarga bo'linadi, imtihon sinovi har kuni
  const left_ = hub.examDaysLeft;
  const crunch = left_ !== null && left_ <= 14;
  const untouched = all.filter((t) => t.answered === 0);
  const perDay = crunch ? Math.ceil(untouched.length / Math.max(1, left_!)) : 0;
  const todayTopics = untouched.slice(0, perDay);
  const nextT = hub.next ? all.find((t) => t.id === hub.next!.topic) : null;
  if (crunch && left_! > 0 && todayTopics.length > 0)
    steps.push({
      id: "topics",
      icon: "🧗",
      title: `Bugun ${todayTopics.length} ta yangi mavzu`,
      sub: todayTopics.map((t) => `${t.emoji} ${t.short}`).join(" · "),
      done: false,
      busy: isBusy("stage", todayTopics[0].id, 1),
      onClick: () => start("stage", todayTopics[0].id, bestLevel(todayTopics[0])),
    });
  else if (nextT && hub.next && !(crunch && left_ === 0))
    steps.push({
      id: "stage",
      icon: "🧗",
      title: "Yangi bosqichni o'tish",
      sub: `${nextT.emoji} ${nextT.short} · ${hub.next.level}-daraja (${LEVEL_NAMES[hub.next.level]})`,
      done: done("stage"),
      busy: isBusy("stage", hub.next.topic, hub.next.level),
      onClick: () => start("stage", hub.next!.topic, hub.next!.level),
    });
  const weak = hub.weakTopics.map((id) => all.find((t) => t.id === id)).filter((t): t is HubTopic => !!t);
  if (weak.length > 0)
    steps.push({
      id: "mix",
      icon: "🎯",
      title: "Zaif mavzularni mustahkamlash",
      sub: weak.map((t) => `${t.emoji} ${t.short} ${t.score}%`).join(" · "),
      done: done("mix"),
      busy: isBusy("mix"),
      onClick: () => start("mix"),
    });
  if (crunch ? left_! > 0 : hub.seenQuestions >= 60 && (!hub.examThisWeek || done("exam")))
    steps.push({
      id: "exam",
      icon: "🎓",
      title: crunch ? "Kunlik imtihon sinovi" : "Haftalik imtihon sinovi",
      sub: hub.bestExam !== null ? `Eng yaxshi natijangiz — ${hub.bestExam} ball. Undan oshiring!` : "Haqiqiy imtihon formatida o'zingizni sinang",
      done: done("exam"),
      onClick: onExam,
    });
  if (crunch && left_! <= 3)
    steps.push({
      id: "sample",
      icon: "📝",
      title: "Namuna testni qayta yechish",
      sub: "Maktab bergan namuna — imtihon aynan shu formatda bo'ladi",
      done: false,
      onClick: () => router.push("/practice/namuna"),
    });
  if (steps.length === 0 && !crunch) return null;
  const doneN = steps.filter((x) => x.done).length;
  const left = Math.max(0, hub.totalQuestions - hub.seenQuestions);
  const days = Math.ceil(left / Math.max(1, hub.dailyGoal));
  const goalLeft = Math.max(0, hub.dailyGoal - hub.today);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <span className="text-xl" aria-hidden>{crunch ? "⏳" : "🗓️"}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-black leading-tight">{crunch ? (left_ === 0 ? "Imtihon bugun! 🍀" : left_ === 1 ? "Imtihon ertaga — oxirgi reja" : `Imtihonga ${left_} kun qoldi`) : "Bugungi reja"}</h3>
          <p className="text-xs text-slate-500">
            {doneN === steps.length ? "Bugungi reja bajarildi — barakalla! 🎉" : goalLeft > 0 ? `Kunlik maqsadgacha yana ${goalLeft} ta javob` : "Kunlik maqsad bajarildi ✅"}
          </p>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-black tabular-nums", doneN === steps.length ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200")}>
          {doneN}/{steps.length}
        </span>
      </div>
      <ol className="divide-y divide-slate-100 dark:divide-slate-800">
        {steps.map((st, k) => (
          <li key={st.id}>
            <button
              type="button"
              onClick={st.onClick}
              disabled={st.busy}
              className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50", st.done && "opacity-60")}
            >
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black",
                  st.done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {st.busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : st.done ? <CheckCircle2 className="h-4 w-4" /> : k + 1}
              </span>
              <span className="text-lg" aria-hidden>{st.icon}</span>
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-bold", st.done && "line-through decoration-slate-400")}>{st.title}</span>
                <span className="block truncate text-xs text-slate-500">{st.sub}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          </li>
        ))}
      </ol>
      {crunch && left_ === 0 && (
        <p className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
          Bugun yangi mavzu o&apos;rganmang. Har mavzuning <b>«Konspekt»</b>ini ko&apos;z yugurtirib chiqing, xatolaringizni bir marta takrorlang va imtihonga xotirjam boring. Savolni oxirigacha o&apos;qing — chalg&apos;ituvchi variantlar ham to&apos;g&apos;ridek uzun bo&apos;ladi. Omad! 💪
        </p>
      )}
      {crunch && left_! > 0 ? (
        <p className="bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          ⏳ Har kuni: xatolarni takrorlash
          {untouched.length > 0 && (
            <>
              {" "}+ <b className="tabular-nums">{perDay}</b> ta yangi mavzu (qolgan <b className="tabular-nums">{untouched.length}</b> ta mavzu {left_} kunga bo&apos;lindi)
            </>
          )}{" "}
          + 1 ta imtihon sinovi. Shunda imtihongacha barcha mavzular ko&apos;rib chiqiladi.
        </p>
      ) : !crunch && left > 0 && (
        <p className="bg-slate-50 px-4 py-2.5 text-xs text-slate-500 dark:bg-slate-800/40">
          📈 Kuniga {hub.dailyGoal} ta savol ishlasangiz, qolgan <b className="tabular-nums text-slate-700 dark:text-slate-200">{left}</b> ta savolni taxminan{" "}
          <b className="tabular-nums text-slate-700 dark:text-slate-200">{days}</b> kunda ko&apos;rib chiqasiz.
        </p>
      )}
    </Card>
  );
}

function CoachCard({ enabled }: { enabled: boolean }) {
  const [advice, setAdvice] = useState<AdviceView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const r = await practiceCoachAction();
    setLoading(false);
    if (r.data) setAdvice(r.data);
    if (!r.success) setError(r.message || "AI javob bera olmadi");
  }

  if (advice) return <AdviceCard advice={advice} title="AI murabbiy: nimani o'qish kerak" error={error} />;
  return (
    <Card className="p-4 flex items-center gap-3 bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-500/10 dark:to-fuchsia-500/10 border-violet-200/60 dark:border-violet-500/20">
      <span className="shrink-0 w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
        <Sparkles className="w-5 h-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-sm">AI murabbiy</p>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {enabled ? "Natijalaringizni tahlil qilib, imtihongacha qaysi mavzularni o'qish kerakligini aytadi." : "Kamida 10 ta savol ishlang — AI sizga shaxsiy reja tuzib beradi."}
        </p>
        {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      </div>
      <Button size="sm" variant="outline" onClick={load} isLoading={loading} disabled={!enabled} className="shrink-0 border-violet-300 text-violet-700 dark:text-violet-300 dark:border-violet-500/40">
        {loading ? "10–20 soniya…" : "Tahlil qilish"}
      </Button>
    </Card>
  );
}

/**
 * 100% gacha nima qoldi: har mavzu ko'rsatkichi = to'g'ri javoblar ulushi × qamrov (kamida 10 ta savol). Biror savolning
 * oxirgi javobi xato bo'lsa, mavzu 100 bo'lmaydi — shu xatolar va kam ishlangan mavzular aniq ko'rsatiladi.
 */
function ToFullCard({ hub, onReview, reviewBusy, onTopic }: { hub: Hub; onReview: () => void; reviewBusy: boolean; onTopic: (t: HubTopic) => void }) {
  const [all, setAll] = useState(false);
  const gaps = useMemo(
    () =>
      hub.chapters
        .flatMap((c) => c.topics)
        .filter((t) => t.score < 100)
        .map((t) => ({ t, wrong: Math.max(0, t.answered - t.correct), need: Math.max(0, TOPIC_MIN_ANSWERS - t.answered) }))
        .sort((a, b) => b.t.score - a.t.score),
    [hub.chapters]
  );
  if (hub.seenQuestions === 0 || gaps.length === 0) return null;
  const wrong = gaps.reduce((n, g) => n + g.wrong, 0);
  const need = gaps.reduce((n, g) => n + g.need, 0);
  const shown = all ? gaps : gaps.slice(0, 6);
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold">100% gacha nima qoldi</h3>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            {wrong > 0 && (
              <>
                <b className="tabular-nums text-rose-600 dark:text-rose-400">{wrong} ta xato javob</b>ni qayta to&apos;g&apos;ri yeching
              </>
            )}
            {wrong > 0 && need > 0 && " va "}
            {need > 0 && (
              <>
                yana <b className="tabular-nums">{need} ta savol</b> yeching (har mavzuda kamida {TOPIC_MIN_ANSWERS} ta)
              </>
            )}
            {" "}— {gaps.length} ta mavzu hali 100% emas.
          </p>
        </div>
        {wrong > 0 && (
          <Button onClick={onReview} isLoading={reviewBusy} disabled={hub.dueCount === 0} className="shrink-0 gap-1.5">
            <RotateCcw className="h-4 w-4" /> Xatolarni tuzatish{hub.dueCount > 0 ? ` (${hub.dueCount})` : ""}
          </Button>
        )}
      </div>
      <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {shown.map(({ t, wrong: w, need: n }) => (
          <li key={t.id} className="flex items-center gap-3 py-2">
            <span className="text-lg" aria-hidden>
              {t.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{t.short}</span>
              <span className="block text-xs text-slate-500">
                {t.answered === 0
                  ? "Hali boshlanmagan"
                  : [w > 0 ? `${w} ta xato javob` : "", n > 0 ? `yana ${n} ta savol` : ""].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold tabular-nums", scoreTone(t.score))}>{t.score}%</span>
            {w > 0 && n === 0 ? (
              <button type="button" onClick={onReview} disabled={hub.dueCount === 0 || reviewBusy} className="min-h-[32px] shrink-0 rounded-lg px-2 text-xs font-bold text-teal-700 hover:bg-teal-50 disabled:opacity-50 dark:text-teal-300 dark:hover:bg-teal-500/10">
                Tuzatish
              </button>
            ) : (
              <button type="button" onClick={() => onTopic(t)} className="min-h-[32px] shrink-0 rounded-lg px-2 text-xs font-bold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/10">
                Davom etish
              </button>
            )}
          </li>
        ))}
      </ul>
      {gaps.length > 6 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 min-h-[36px] w-full rounded-xl text-xs font-bold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/10">
          {all ? "Qisqartirish" : `Hammasini ko'rsatish (${gaps.length})`}
        </button>
      )}
    </Card>
  );
}
