"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, ClipboardList, Eye, FileQuestion, Link2, Wand2 } from "lucide-react";
import type { PlanRow, PlanStatus } from "@/lib/curriculum/service";
import { applyLessonPlanAction } from "@/actions/curriculum.actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Toggle } from "@/components/ui/toggle";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type RowState = "missing" | "partial" | "complete";

function stateOf(r: PlanRow): RowState {
  if (!r.match) return "missing";
  const m = r.match.missing;
  return m.konspekt || m.quiz || (m.homework && r.homework) ? "partial" : "complete";
}

function missingLabels(r: PlanRow): string[] {
  if (!r.match) return [];
  const m = r.match.missing;
  return [m.konspekt && "konspekt", m.homework && r.homework && "uyga vazifa", m.quiz && "test"].filter(Boolean) as string[];
}

export function LessonPlanManager({ status }: { status: PlanStatus }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const rows = status.rows;
  const counts = useMemo(() => {
    const c = { missing: 0, partial: 0, complete: 0 };
    for (const r of rows) c[stateOf(r)]++;
    return c;
  }, [rows]);

  // Sukutda: yo'q darslar — qo'shish, chala darslar — to'ldirish
  const [selected, setSelected] = useState<Set<string>>(() => new Set(rows.filter((r) => stateOf(r) !== "complete").map((r) => r.key)));
  const future = status.future;
  const [publish, setPublish] = useState(!future);
  const [openQuiz, setOpenQuiz] = useState(!future);
  const [openHomework, setOpenHomework] = useState(false);
  const [preview, setPreview] = useState<PlanRow | null>(null);
  const [confirming, setConfirming] = useState(false);

  const chosen = rows.filter((r) => selected.has(r.key) && stateOf(r) !== "complete");
  const toAdd = chosen.filter((r) => !r.match);
  const toFill = chosen.filter((r) => r.match);

  const chapters = useMemo(() => {
    const out: { chapter: string; rows: PlanRow[] }[] = [];
    for (const r of rows) {
      const last = out[out.length - 1];
      if (last?.chapter === r.chapter) last.rows.push(r);
      else out.push({ chapter: r.chapter, rows: [r] });
    }
    return out;
  }, [rows]);

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const selectWhere = (fn: (r: PlanRow) => boolean) => setSelected(new Set(rows.filter((r) => stateOf(r) !== "complete" && fn(r)).map((r) => r.key)));

  const apply = () => {
    startTransition(async () => {
      const res = await applyLessonPlanAction({
        groupId: status.groupId,
        quarter: status.quarter,
        add: toAdd.map((r) => r.key),
        fill: toFill.map((r) => ({ key: r.key, lessonId: r.match!.lessonId })),
        publish,
        openQuiz,
        openHomework,
      });
      setConfirming(false);
      if (res.success) {
        toast.success(res.message);
        router.refresh();
      } else toast.error(res.message);
    });
  };

  const numberOf = useMemo(() => new Map(rows.map((r, i) => [r.key, i + 1])), [rows]);

  return (
    <div className="space-y-4">
      {/* Umumiy holat */}
      <section className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">{status.groupName}</p>
            <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 truncate">{status.courseTitle}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Qo&apos;llanma bo&apos;yicha {status.quarter}-chorakda {rows.length} ta mashg&apos;ulot
              {status.otherLessons > 0 && ` · rejaga mos kelmagan ${status.otherLessons} ta darsingiz ham bor (ularga tegilmaydi)`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={counts.complete} label="To'liq" tone="emerald" />
          <Stat value={counts.partial} label="Chala" tone="amber" />
          <Stat value={counts.missing} label="Yo'q" tone="rose" />
        </div>
        {future ? (
          <p className="rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 px-3 py-2 text-sm text-indigo-900 dark:text-indigo-200 leading-relaxed">
            Hozir faol chorak — {status.activeQuarter}-chorak. {status.quarter}-chorak darslari <b>qoralama</b> bo&apos;lib tayyorlanadi: test va
            uyga vazifa yopiq, o&apos;quvchilar ko&apos;rmaydi, jonli o&apos;yin va imtihonlarga tushmaydi. Sozlamalarda chorak {status.quarter}-chorakka
            o&apos;tkazilgach, har dars o&apos;z kunida avtomatik ochiladi.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1 rounded-2xl bg-slate-50 dark:bg-slate-800/40 px-3 py-2">
            <Toggle checked={publish} onChange={setPublish} label="Darsni o'quvchilarga ko'rsatish" />
            <Toggle checked={openQuiz} onChange={setOpenQuiz} label="Testni ochish" />
            <Toggle checked={openHomework} onChange={setOpenHomework} label="Uyga vazifani ochish" />
          </div>
        )}
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Mavjud darsdagi narsalar o&apos;zgartirilmaydi — faqat bo&apos;sh qismlari (konspekt, vazifa, test) to&apos;ldiriladi. Yangi darslar reja
          tartibida mavjudlari orasiga joylanadi. Vazifalar muddatsiz qo&apos;shiladi, shuning uchun jarima tushmaydi.{" "}
          {status.quarter === 1 ? "Testlar «Testlar» bo'limi savollaridan tuziladi." : "Testlar har darsning o'z mavzusi bo'yicha tayyorlangan."}
        </p>
      </section>

      {/* Tez tanlash */}
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-slate-500 dark:text-slate-400 mr-1">Tanlash:</span>
        <QuickButton onClick={() => selectWhere(() => true)}>Hammasi</QuickButton>
        <QuickButton onClick={() => selectWhere((r) => !r.match)}>Faqat yo&apos;qlari</QuickButton>
        <QuickButton onClick={() => selectWhere((r) => Boolean(r.match))}>Faqat chalalari</QuickButton>
        <QuickButton onClick={() => setSelected(new Set())}>Tozalash</QuickButton>
      </div>

      {chapters.map((ch) => (
        <section key={ch.chapter} className="space-y-2">
          <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{ch.chapter}</h3>
          <ul className="rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {ch.rows.map((r) => {
              const st = stateOf(r);
              const checked = selected.has(r.key) && st !== "complete";
              const miss = missingLabels(r);
              return (
                <li key={r.key} className={cn("flex items-start gap-3 px-3 sm:px-4 py-3", checked && "bg-teal-50/60 dark:bg-teal-500/5")}>
                  <label className="flex items-center justify-center min-w-[28px] min-h-[28px] mt-0.5 cursor-pointer">
                    {st === "complete" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" aria-label="To'liq" />
                    ) : (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(r.key)}
                        aria-label={`${r.title} — ${r.match ? "to'ldirish" : "qo'shish"}`}
                        className="w-5 h-5 accent-teal-600 cursor-pointer"
                      />
                    )}
                  </label>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      <span className="font-mono text-slate-400 mr-1.5">{numberOf.get(r.key)}.</span>
                      {r.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      {st === "missing" && <Chip tone="rose">Guruhda yo&apos;q</Chip>}
                      {st === "complete" && <Chip tone="emerald">Bor</Chip>}
                      {st === "partial" && <Chip tone="amber">Yo&apos;q: {miss.join(", ")}</Chip>}
                      {r.match && !r.match.exact && (
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-full" title="Nomi o'xshash dars topildi">
                          ≈ &laquo;{r.match.title}&raquo;
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreview(r)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-2.5 min-h-[36px] text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="hidden sm:inline">Ko&apos;rish</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Pastki amal paneli */}
      <div className="sticky z-30 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-4 md:mr-52 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-surface/95 backdrop-blur shadow-lg">
        <div className="flex items-center gap-3 px-3 sm:px-4 py-2.5">
          <p className="flex-1 min-w-0 text-sm text-slate-700 dark:text-slate-300 leading-tight">
            {chosen.length === 0 ? (
              "Hech narsa tanlanmagan"
            ) : (
              <>
                {toAdd.length > 0 && <b>{toAdd.length} ta yangi dars</b>}
                {toAdd.length > 0 && toFill.length > 0 && " · "}
                {toFill.length > 0 && <b>{toFill.length} tasini to&apos;ldirish</b>}
              </>
            )}
          </p>
          <Button onClick={() => setConfirming(true)} disabled={chosen.length === 0 || pending} isLoading={pending} className="shrink-0">
            <Wand2 className="w-4 h-4" />
            Bajarish
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={apply}
        isLoading={pending}
        title="Darslarni qo'shish"
        confirmText="Ha, bajarish"
        description={
          <div className="space-y-2 text-sm">
            <p>
              <b>{status.groupName}</b> guruhiga: {toAdd.length > 0 && `${toAdd.length} ta yangi dars qo'shiladi`}
              {toAdd.length > 0 && toFill.length > 0 && ", "}
              {toFill.length > 0 && `${toFill.length} ta darsning bo'sh qismlari to'ldiriladi`}.
            </p>
            {future ? (
              <ul className="list-disc pl-5 text-slate-600 dark:text-slate-400">
                <li>Darslar qoralama, test va vazifalar yopiq bo&apos;ladi</li>
                <li>{status.quarter}-chorak faol bo&apos;lgach, har dars o&apos;z kunida o&apos;zi ochiladi</li>
              </ul>
            ) : (
              <ul className="list-disc pl-5 text-slate-600 dark:text-slate-400">
                <li>{publish ? "Yangi darslar o'quvchilarga darhol ko'rinadi" : "Yangi darslar qoralama bo'lib turadi"}</li>
                <li>{openQuiz ? "Testlar ochiq bo'ladi" : "Testlar yopiq bo'ladi"}</li>
                <li>{openHomework ? "Uyga vazifalar ochiq (muddatsiz)" : "Uyga vazifalar yozilgan, lekin yopiq"}</li>
              </ul>
            )}
            <p className="text-slate-500">O&apos;quvchilarga har bir dars uchun alohida bildirishnoma yuborilmaydi.</p>
          </div>
        }
      />

      <Modal isOpen={preview !== null} onClose={() => setPreview(null)} title={preview?.title} maxWidth="2xl">
        {preview && <PlanPreview row={preview} />}
      </Modal>
    </div>
  );
}

function PlanPreview({ row }: { row: PlanRow }) {
  return (
    <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
      <p className="text-sm font-medium text-teal-600 dark:text-teal-400">{row.topic}</p>
      <PreviewBlock icon={BookOpen} title="Dars konspekti">
        <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">{row.konspekt}</div>
      </PreviewBlock>
      {row.homework && (
        <PreviewBlock icon={ClipboardList} title="Uyga vazifa">
          <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">{row.homework}</div>
        </PreviewBlock>
      )}
      <PreviewBlock icon={FileQuestion} title="Test">
        <p className="text-sm text-slate-700 dark:text-slate-300">
          {row.ownQuiz
            ? `${row.quizCount} ta savol — shu dars mavzusi bo'yicha.`
            : `${row.quizCount} ta savol «Testlar» bo'limi bankidan (har darsda boshqa savollar).`}{" "}
          Qo&apos;shilgandan keyin dars sahifasida tahrirlash mumkin.
        </p>
      </PreviewBlock>
      {row.links.length > 0 && (
        <PreviewBlock icon={Link2} title="Foydali havolalar">
          <ul className="space-y-1 text-sm">
            {row.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-teal-700 dark:text-teal-300 hover:underline break-all">
                  {l.title}
                </a>
              </li>
            ))}
          </ul>
        </PreviewBlock>
      )}
    </div>
  );
}

function PreviewBlock({ icon: Icon, title, children }: { icon: typeof BookOpen; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
        <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
        {title}
      </h4>
      {children}
    </div>
  );
}

const TONES = {
  emerald: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  amber: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  rose: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
} as const;

function Chip({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-lg px-2 py-0.5 font-semibold", TONES[tone])}>{children}</span>;
}

function Stat({ value, label, tone }: { value: number; label: string; tone: keyof typeof TONES }) {
  return (
    <div className={cn("rounded-2xl px-3 py-2.5 text-center", TONES[tone])}>
      <p className="text-2xl font-black leading-none">{value}</p>
      <p className="mt-1 text-xs font-semibold">{label}</p>
    </div>
  );
}

function QuickButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface px-3 min-h-[36px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      {children}
    </button>
  );
}

