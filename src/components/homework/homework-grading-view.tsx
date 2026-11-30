"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { BellRing, ClipboardCheck, Clock, ChevronRight, RotateCcw, Check, ShieldCheck, Ban } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { CoinBadge } from "@/components/ui/coin-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { SubmissionContent } from "@/components/homework/submission-content";
import { TaskAttachments } from "@/components/homework/task-attachments";
import { AiReviewPanel } from "@/components/homework/ai-review-panel";
import { IntegrityChips, IntegrityReport } from "@/components/homework/integrity-report";
import {
  gradeHomeworkAction,
  returnHomeworkAction,
  rejectHomeworkAppealAction,
  retryHomeworkAiAction,
  markHomeworkOffTopicAction,
  checkHomeworkIntegrityAction,
  remindMissingHomeworkAction,
  HomeworkRoster,
  HomeworkRosterRow,
} from "@/actions/homework.actions";
import {
  HOMEWORK_STATE_BADGE,
  HOMEWORK_STATE_LABELS,
  HomeworkState,
  maxHomeworkCoins,
  suggestHomeworkCoins,
  describeDue,
} from "@/lib/homework-status";
import { cn, formatDateTimeUz } from "@/lib/utils";
import { compareUz } from "@/lib/sort-uz";

type TabId = "submitted" | "graded" | "returned" | "missing" | "all";

const TABS: { id: TabId; label: string }[] = [
  { id: "all", label: "Hammasi" },
  { id: "submitted", label: "Tekshirilmagan" },
  { id: "graded", label: "Baholangan" },
  { id: "returned", label: "Qaytarilgan" },
  { id: "missing", label: "Topshirmagan" },
];

// Ro'yxat tartibi: avval mentor ishi kerak bo'lganlar
const STATE_ORDER: Record<HomeworkState, number> = { submitted: 0, returned: 1, graded: 2, missing: 3 };
const QUICK_SCORES = [100, 90, 80, 70, 60];

const DESKTOP_QUERY = "(min-width: 1024px)";
function subscribeDesktop(onChange: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function HomeworkGradingView({
  roster,
  initialStudentId,
  aiEnabled = false,
}: {
  roster: HomeworkRoster;
  initialStudentId?: string;
  aiEnabled?: boolean;
}) {
  const { toast } = useToast();
  // Keng ekranda javob ro'yxat yonida ochiladi, tor ekranda — modal oynada
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false
  );

  const rows = useMemo(
    () => [...roster.rows].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || compareUz(a.fullName, b.fullName)),
    [roster.rows]
  );
  const counts = useMemo(() => {
    const c: Record<HomeworkState, number> = { submitted: 0, graded: 0, returned: 0, missing: 0 };
    for (const r of rows) c[r.state] += 1;
    return c;
  }, [rows]);
  const avgScore = useMemo(() => {
    const scores = rows.filter((r) => r.state === "graded" && r.submission?.score != null).map((r) => r.submission!.score as number);
    return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  }, [rows]);

  const [tab, setTab] = useState<TabId>("all");
  const [selectedId, setSelectedId] = useState<string | null>(initialStudentId ?? null);
  const [isReminding, setIsReminding] = useState(false);
  const router = useRouter();
  // Tekshiruv qo'shilishidan oldin yuborilgan javoblar: mentor ularni bir bosishda tekshiradi
  const unchecked = rows.filter((r) => r.submission && !r.submission.integrity);
  const [checkProgress, setCheckProgress] = useState<{ done: number; total: number } | null>(null);

  const handleCheckAll = async () => {
    const queue = unchecked.map((r) => r.submission!._id);
    let failed = 0;
    setCheckProgress({ done: 0, total: queue.length });
    for (let i = 0; i < queue.length; i++) {
      try {
        const res = await checkHomeworkIntegrityAction(queue[i]);
        if (!res.success) failed += 1;
      } catch {
        failed += 1;
      }
      setCheckProgress({ done: i + 1, total: queue.length });
    }
    setCheckProgress(null);
    router.refresh();
    if (failed > 0) toast.error(`${failed} ta javobni tekshirib bo'lmadi`);
    else toast.success("Barcha javoblar tekshirildi");
  };

  const visible = tab === "all" ? rows : rows.filter((r) => r.state === tab);
  // Keng ekranda hech kim tanlanmagan bo'lsa, birinchi tekshirilmagan javob o'zi ochiladi
  const effectiveId = selectedId ?? (isDesktop ? rows.find((r) => r.submission)?.studentId ?? null : null);
  const selected = rows.find((r) => r.studentId === effectiveId && r.submission) ?? null;
  const total = rows.length;
  const submittedTotal = total - counts.missing;
  const due = describeDue(roster.task.dueAt);
  const pendingCount = counts.missing + counts.returned;

  /** Saqlangandan keyin navbatdagi tekshirilmagan javobga o'tadi */
  const goToNext = (currentStudentId: string) => {
    const next = rows.find((r) => r.state === "submitted" && r.studentId !== currentStudentId);
    setSelectedId(next ? next.studentId : isDesktop ? currentStudentId : null);
  };

  const handleRemind = async () => {
    try {
      setIsReminding(true);
      const res = await remindMissingHomeworkAction(roster.lesson._id);
      if (res.success) toast.success(res.message || "Eslatma yuborildi");
      else toast.error(res.message || "Eslatma yuborilmadi");
    } catch {
      toast.error("Eslatma yuborilmadi");
    } finally {
      setIsReminding(false);
    }
  };

  const gradeForm = selected?.submission ? (
    <GradeForm
      key={`${selected.submission._id}-${selected.submission.attempt}-${selected.state}`}
      row={selected}
      coinsReward={roster.task.coinsReward}
      aiEnabled={aiEnabled}
      onDone={() => goToNext(selected.studentId)}
    />
  ) : null;

  const stat = (label: string, value: React.ReactNode, tone = "text-slate-900 dark:text-slate-100") => (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface px-3 py-2">
      <div className={cn("font-mono text-lg font-black tabular-nums leading-tight", tone)}>{value}</div>
      <div className="text-[11px] text-slate-600 dark:text-slate-400">{label}</div>
    </div>
  );

  return (
    <div className="space-y-3 pb-12">
      <PageHeader
        icon={ClipboardCheck}
        title={roster.lesson.title}
        subtitle={`${roster.group?.name ?? "Guruh"} · ${roster.lesson.quarter}-chorak, ${roster.lesson.order}-dars${
          roster.task.dueAt ? ` · muddat: ${formatDateTimeUz(roster.task.dueAt)}` : ""
        }`}
        backHref={
          roster.group ? `/mentor/lessons?groupId=${roster.group._id}&quarter=${roster.lesson.quarter}` : "/mentor/lessons"
        }
        backLabel="Darslarga qaytish"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!roster.lesson.isPublished && <Badge variant="warning">Dars qoralamada</Badge>}
            <CoinBadge amount={roster.task.coinsReward} size="sm" animate={false} />
            {(unchecked.length > 0 || checkProgress) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCheckAll}
                isLoading={Boolean(checkProgress)}
                className="gap-1.5"
              >
                {!checkProgress && <ShieldCheck className="w-4 h-4" />}
                {checkProgress
                  ? `Tekshirilmoqda ${checkProgress.done}/${checkProgress.total}`
                  : `Plagiat va AI: hammasini tekshirish (${unchecked.length})`}
              </Button>
            )}
            {pendingCount > 0 && (
              <Button variant="secondary" size="sm" onClick={handleRemind} isLoading={isReminding} className="gap-1.5">
                <BellRing className="w-4 h-4" />
                Eslatma yuborish ({pendingCount})
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stat("topshirdi", `${submittedTotal}/${total}`)}
        {stat("tekshirilmagan", counts.submitted, counts.submitted > 0 ? "text-amber-700 dark:text-amber-400" : undefined)}
        {stat(
          due?.overdue ? "topshirmagan · muddat o'tgan" : "hali topshirmagan",
          counts.missing,
          counts.missing > 0 && due?.overdue ? "text-rose-700 dark:text-rose-400" : undefined
        )}
        {stat("o'rtacha ball", avgScore ?? "—")}
      </div>

      <details className="group rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface px-4 py-2.5">
        <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-slate-900 dark:text-slate-100 min-h-[28px]">
          <span>Topshiriq matni</span>
          {due && (
            <span className={cn("flex items-center gap-1.5 text-xs font-semibold", due.overdue ? "text-rose-700 dark:text-rose-400" : "text-slate-600 dark:text-slate-400")}>
              <Clock className="w-4 h-4" />
              {due.remaining}
            </span>
          )}
        </summary>
        <div className="mt-3 space-y-3">
          {roster.task.instructions && (
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {roster.task.instructions}
            </p>
          )}
          <TaskAttachments lessonId={roster.lesson._id} attachments={roster.task.attachments} />
        </div>
      </details>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start">
        {/* min-w-0: tor ekranda tablar va uzun ismlar ustunni kengaytirib yubormaydi */}
        <div className="space-y-2 min-w-0">
          <div role="tablist" className="flex flex-wrap gap-1.5 pb-1">
            {TABS.map((t) => {
              const count = t.id === "all" ? total : counts[t.id];
              return (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "shrink-0 px-2.5 rounded-lg text-xs font-semibold min-h-[36px] transition-colors cursor-pointer",
                    tab === t.id
                      ? "bg-teal-600 text-white"
                      : "bg-white dark:bg-surface text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
                  )}
                >
                  {t.label} <span className="opacity-80">{count}</span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface p-6 text-center text-sm text-slate-600 dark:text-slate-400">
              {tab === "submitted" ? "Tekshirilmagan javob yo'q" : "Bu bo'limda o'quvchi yo'q"}
            </div>
          ) : (
            <ul className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface divide-y divide-slate-100 dark:divide-slate-800/70 overflow-hidden lg:max-h-[70vh] lg:overflow-y-auto">
              {visible.map((row) => {
                const isSelected = row.studentId === effectiveId && Boolean(row.submission);
                return (
                  <li key={row.studentId}>
                    <button
                      type="button"
                      disabled={!row.submission}
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => setSelectedId(row.studentId)}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3 py-2 text-left min-h-[48px] transition-colors",
                        isSelected && "bg-teal-500/10",
                        row.submission ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40" : "cursor-default"
                      )}
                    >
                      <Avatar name={row.fullName} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">{row.fullName}</span>
                        <span className="block truncate text-[11px] text-slate-600 dark:text-slate-400">
                          {row.submission ? formatDateTimeUz(row.submission.submittedAt) : `@${row.login}`}
                          {row.submission?.isLate && <span className="ml-1 font-semibold text-rose-700 dark:text-rose-400">· kechikkan</span>}
                        </span>
                        {row.submission?.integrity && <IntegrityChips integrity={row.submission.integrity} className="mt-0.5" />}
                      </span>
                      <span className="shrink-0">
                        {row.state === "graded" && row.submission ? (
                          <Badge variant="success">{row.submission.score}</Badge>
                        ) : row.state === "missing" ? (
                          <Badge variant={due?.overdue ? "danger" : "secondary"}>Topshirmagan</Badge>
                        ) : (
                          <Badge variant={HOMEWORK_STATE_BADGE[row.state]}>
                            {row.state === "submitted" ? "Tekshirish" : "Qaytarilgan"}
                          </Badge>
                        )}
                      </span>
                      {row.submission && <ChevronRight className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 lg:hidden" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Keng ekran: tanlangan javob yonma-yon */}
        <div className="hidden lg:block rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface p-4 lg:sticky lg:top-20">
          {isDesktop && selected ? (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{selected.fullName}</h2>
              {gradeForm}
            </div>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title={submittedTotal === 0 ? "Hali hech kim topshirmagan" : "Javobni tanlang"}
              description={submittedTotal === 0 ? "Javob kelganda shu yerda ochiladi." : "Chapdagi ro'yxatdan o'quvchini bosing."}
            />
          )}
        </div>
      </div>

      <Modal isOpen={!isDesktop && Boolean(selected)} onClose={() => setSelectedId(null)} title={selected?.fullName} maxWidth="2xl">
        {!isDesktop && gradeForm}
      </Modal>
    </div>
  );
}

/** AI avtomatik bahosi holati; ishlamay qolgan bo'lsa — "Hozir qayta urinish". Tekshirilayotganda sahifa o'zi yangilanadi */
function AiGradeNote({ submissionId, status, note }: { submissionId: string; status: "pending" | "done" | "failed" | "skipped"; note: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  // AI ishlayotganda natija chiqquncha har 5 soniyada yangilanadi (ko'pi bilan ~3 daqiqa)
  useEffect(() => {
    if (status !== "pending") return;
    let n = 0;
    const id = setInterval(() => {
      if (++n > 36) clearInterval(id);
      else router.refresh();
    }, 5000);
    return () => clearInterval(id);
  }, [status, router]);
  const retry = async () => {
    setBusy(true);
    try {
      const r = await retryHomeworkAiAction(submissionId);
      if (r.success) {
        toast.success(r.message || "AI qayta tekshirmoqda…");
        router.refresh();
      } else toast.error(r.message || "Bo'lmadi");
    } catch {
      toast.error("Bo'lmadi");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-xs",
        status === "failed" ? "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300" : "bg-slate-50 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
      )}
    >
      <span className="min-w-0 flex-1">
        🤖{" "}
        {status === "pending" ? "AI javobni tekshirmoqda… (havolalar va rasmlar ham o'qilmoqda)" : status === "failed" ? `AI hozir baholay olmadi: ${note}` : note}
      </span>
      {(status === "failed" || status === "skipped") && (
        <Button type="button" size="sm" variant="secondary" onClick={() => void retry()} disabled={busy}>
          {busy ? "…" : "Hozir qayta urinish"}
        </Button>
      )}
    </div>
  );
}

/** Mentor: o'quvchining e'tirozi — sababi; baho o'zgartirilsa (pastdagi forma) e'tiroz o'zi yopiladi, yoki rad etiladi */
function AppealReview({ submissionId, reason, score, onDone }: { submissionId: string; reason: string; score: number | null; onDone: () => void }) {
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reject = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await rejectHomeworkAppealAction({ submissionId, answer });
      if (!r.success) setError(r.message || "Saqlab bo'lmadi");
      else {
        toast.success(r.message || "Yuborildi");
        onDone();
      }
    } catch {
      setError("Saqlab bo'lmadi");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div role="alert" className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
      <p className="font-black">⚖️ O&apos;quvchi bahoga e&apos;tiroz bildirdi{score !== null ? ` (hozirgi baho: ${score})` : ""}</p>
      <p className="whitespace-pre-line">💬 {reason}</p>
      <p className="text-xs opacity-80">Bahoni o&apos;zgartirsangiz (pastdagi forma), e&apos;tiroz o&apos;zi yopiladi. Baho to&apos;g&apos;ri bo&apos;lsa — sababini yozib rad eting.</p>
      {rejecting ? (
        <div className="space-y-2">
          <Textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={2} maxLength={2000} placeholder="Nima uchun baho o'zgarmaydi…" />
          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setRejecting(false)} disabled={busy}>
              Bekor qilish
            </Button>
            <Button type="button" size="sm" onClick={() => void reject()} disabled={busy || answer.trim().length < 3}>
              Rad etish va javob yuborish
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="secondary" size="sm" onClick={() => setRejecting(true)}>
          Baho to&apos;g&apos;ri — rad etish
        </Button>
      )}
    </div>
  );
}

function GradeForm({
  row,
  coinsReward,
  aiEnabled,
  onDone,
}: {
  row: HomeworkRosterRow;
  coinsReward: number;
  aiEnabled: boolean;
  onDone: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const submission = row.submission!;
  const isGraded = row.state === "graded";
  // Kechikkan javob: vaqtida topshirilganga nisbatan 20% kam
  const maxCoins = maxHomeworkCoins(coinsReward, submission.isLate);

  const [score, setScore] = useState(submission.score !== null ? String(submission.score) : "");
  const [coins, setCoins] = useState(isGraded ? String(submission.coinsAwarded) : "");
  // Mentor coin maydonini o'zi o'zgartirmaguncha, u ballga qarab avtomatik to'ldiriladi
  const [coinsTouched, setCoinsTouched] = useState(isGraded);
  const [feedback, setFeedback] = useState(submission.feedback);
  const [busy, setBusy] = useState<"grade" | "return" | "offtopic" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleScore = (value: string) => {
    setScore(value);
    if (!coinsTouched) {
      const n = Number(value);
      setCoins(value === "" || Number.isNaN(n) ? "" : String(suggestHomeworkCoins(n, coinsReward, submission.isLate)));
    }
  };

  const finish = (message: string) => {
    toast.success(message);
    router.refresh();
    onDone();
  };

  const handleGrade = async () => {
    const n = Number(score);
    if (score === "" || !Number.isInteger(n) || n < 0 || n > 100) {
      setErrorMsg("Ball 0 dan 100 gacha butun son bo'lishi kerak");
      return;
    }
    const c = coins === "" ? 0 : Number(coins);
    if (!Number.isInteger(c) || c < 0 || c > maxCoins) {
      setErrorMsg(`Coin 0 dan ${maxCoins} gacha bo'lishi kerak${submission.isLate ? " (kechikkan — 20% kam)" : ""}`);
      return;
    }
    try {
      setBusy("grade");
      setErrorMsg(null);
      const res = await gradeHomeworkAction({ submissionId: submission._id, score: n, feedback, coins: c });
      if (res.success) finish(res.message || "Baho saqlandi");
      else setErrorMsg(res.message || "Bahoni saqlab bo'lmadi");
    } catch {
      setErrorMsg("Bahoni saqlab bo'lmadi");
    } finally {
      setBusy(null);
    }
  };

  // "..", boshqa narsa — topshirilmagan hisoblanadi, muddat o'tgan bo'lsa jarima tushadi
  const handleOffTopic = async () => {
    try {
      setBusy("offtopic");
      setErrorMsg(null);
      const res = await markHomeworkOffTopicAction(submission._id);
      if (res.success) finish(res.message || "Belgilandi");
      else setErrorMsg(res.message || "Bo'lmadi");
    } catch {
      setErrorMsg("Bo'lmadi");
    } finally {
      setBusy(null);
    }
  };

  const handleReturn = async () => {
    if (feedback.trim().length < 3) {
      setErrorMsg("Qaytarish uchun izohda nimani tuzatish kerakligini yozing");
      return;
    }
    try {
      setBusy("return");
      setErrorMsg(null);
      const res = await returnHomeworkAction({ submissionId: submission._id, feedback });
      if (res.success) finish(res.message || "Qaytarildi");
      else setErrorMsg(res.message || "Qaytarib bo'lmadi");
    } catch {
      setErrorMsg("Qaytarib bo'lmadi");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="space-y-4"
      onKeyDown={(e) => {
        // Ctrl/Cmd + Enter — bahoni saqlash
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && busy === null) {
          e.preventDefault();
          void handleGrade();
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Yuborilgan: {formatDateTimeUz(submission.submittedAt)}</span>
        {submission.attempt > 1 && <Badge variant="secondary">{submission.attempt}-urinish</Badge>}
        {submission.isLate && <Badge variant="danger">Kechikkan</Badge>}
        <Badge variant={HOMEWORK_STATE_BADGE[row.state]}>{HOMEWORK_STATE_LABELS[row.state]}</Badge>
        {submission.autoGraded && <Badge variant="secondary">🤖 AI baholadi — o&apos;zgartirishingiz mumkin</Badge>}
      </div>
      {submission.aiGrade && !submission.autoGraded && row.state === "submitted" && <AiGradeNote submissionId={submission._id} status={submission.aiGrade.status} note={submission.aiGrade.note} />}

      {submission.appeal?.status === "open" && <AppealReview submissionId={submission._id} reason={submission.appeal.reason} score={submission.score} onDone={() => { router.refresh(); onDone(); }} />}

      <SubmissionContent
        submissionId={submission._id}
        text={submission.text}
        links={submission.links}
        files={submission.files}
      />

      <IntegrityReport integrity={submission.integrity} submissionId={submission._id} mentor />

      <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
        {aiEnabled && (
          <AiReviewPanel
            submissionId={submission._id}
            attempt={submission.attempt}
            onApplyScore={(n) => handleScore(String(n))}
            onApplyFeedback={setFeedback}
          />
        )}
        <div role="group" aria-label="Tez baholash" className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 mr-1">Tez ball:</span>
          {QUICK_SCORES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleScore(String(q))}
              aria-pressed={score === String(q)}
              className={cn(
                "min-w-[48px] min-h-[36px] rounded-lg border font-mono text-sm font-bold transition-colors cursor-pointer",
                score === String(q)
                  ? "bg-teal-600 border-teal-600 text-white"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-500"
              )}
            >
              {q}
            </button>
          ))}
        </div>
        <div className="grid gap-3 grid-cols-2">
          <Field htmlFor="hw-score" label="Ball (0–100)" required>
            <Input
              id="hw-score"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              value={score}
              onChange={(e) => handleScore(e.target.value)}
              placeholder="masalan: 85"
            />
          </Field>
          <Field
            htmlFor="hw-coins"
            label={`Coin (0–${maxCoins})`}
            hint={submission.isLate ? `Kechikkan — vaqtida topshirilganga nisbatan 20% kam (eng ko'pi ${maxCoins} coin)` : undefined}
          >
            <Input
              id="hw-coins"
              type="number"
              inputMode="numeric"
              min={0}
              max={maxCoins}
              value={coins}
              onChange={(e) => {
                setCoinsTouched(true);
                setCoins(e.target.value);
              }}
              placeholder="0"
            />
          </Field>
        </div>

        <Field htmlFor="hw-feedback" label="Izoh" hint="O'quvchi shu izohni ko'radi">
          <Textarea
            id="hw-feedback"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            // AI xatolar ro'yxatini qo'yganda maydon matnga qarab kattalashadi
            rows={Math.min(14, Math.max(3, feedback.split("\n").length + 1))}
            maxLength={3000}
            placeholder="Nima yaxshi chiqdi, nimani tuzatish kerak..."
          />
        </Field>

        {errorMsg && (
          <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto hidden lg:block text-[11px] text-slate-500 dark:text-slate-400">Ctrl + Enter — saqlash</span>
          {(!isGraded || submission.coinsAwarded <= 0) && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleOffTopic}
              isLoading={busy === "offtopic"}
              disabled={busy !== null}
              title="Javob vazifaga tegishli emas (masalan, «..»): topshirilmagan hisoblanadi, jarima tushadi"
              className="gap-2 min-h-[44px] text-rose-600 dark:text-rose-400"
            >
              <Ban className="w-4 h-4" />
              Tegishli emas
            </Button>
          )}
          {!isGraded && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleReturn}
              isLoading={busy === "return"}
              disabled={busy !== null}
              className="gap-2 min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              Qayta ishlashga qaytarish
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            onClick={handleGrade}
            isLoading={busy === "grade"}
            disabled={busy !== null}
            className="gap-2 min-h-[44px] font-semibold"
          >
            <Check className="w-4 h-4" />
            {isGraded ? "Bahoni o'zgartirish" : "Baholash va keyingisi"}
          </Button>
        </div>
      </div>
    </div>
  );
}
