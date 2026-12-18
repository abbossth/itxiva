"use client";

import { useMemo, useState } from "react";
import Link from "@/components/ui/link";
import { IExamData } from "@/lib/db/models/exam.model";
import { togglePublishExamAction, togglePublishResultsAction, deleteExamAction } from "@/actions/exam.actions";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { Plus, Calendar, Clock, Award, Users, Eye, EyeOff, Edit, Trash2, FileCheck, CheckCircle2, AlertCircle, Search, X, ChevronRight } from "lucide-react";
import { cn, formatDateTimeUz } from "@/lib/utils";
import { compareUz } from "@/lib/sort-uz";

// Mentor: imtihonlar ro'yxati — chorak, sinf, guruh, holat bo'yicha filtr, qidiruv va saralash.
// Filtrlar manzil satrida saqlanadi: sahifa yangilansa yoki havola ulashilsa ham o'sha ko'rinish ochiladi.

type Phase = "upcoming" | "open" | "ended";
type Status = "all" | "open" | "upcoming" | "ended" | "draft";
type Sort = "new" | "start" | "title" | "progress";

export interface ExamsFilter {
  quarter?: number;
  grade?: number | null;
  group?: string | null;
  status?: Status;
  sort?: Sort;
  q?: string;
}

interface ExamItem {
  exam: IExamData;
  groupNames: string[];
  submissionsCount: number;
  studentsTotal?: number;
  phase?: Phase;
}

interface ExamsManagerProps {
  initialExams: ExamItem[];
  /** Platforma sozlamalaridagi joriy chorak — filtr berilmasa sahifa shu chorak bilan ochiladi */
  activeQuarter: number;
  groups: { id: string; name: string; grade: number }[];
  initialFilter?: ExamsFilter;
}

const STATUS_LABEL: Record<Status, string> = {
  all: "Barchasi",
  open: "Hozir ochiq",
  upcoming: "Boshlanmagan",
  ended: "Tugagan",
  draft: "Qoralama",
};

const SORT_LABEL: Record<Sort, string> = {
  new: "Yangi qo'shilgan",
  start: "Boshlanish vaqti",
  title: "Nomi (A–Z)",
  progress: "Kam topshirilgan",
};

function statusOf(item: ExamItem): Exclude<Status, "all"> {
  if (!item.exam.isPublished) return "draft";
  return item.phase ?? "upcoming";
}

const pctOf = (item: ExamItem) => {
  const total = item.studentsTotal ?? 0;
  return total > 0 ? Math.min(100, Math.round((item.submissionsCount / total) * 100)) : 0;
};

export function ExamsManager({ initialExams, activeQuarter, groups, initialFilter = {} }: ExamsManagerProps) {
  const { toast } = useToast();
  const [exams, setExams] = useState(initialExams);
  const [quarter, setQuarter] = useState<number>(initialFilter.quarter ?? activeQuarter);
  const [grade, setGrade] = useState<number | null>(initialFilter.grade ?? null);
  const [group, setGroup] = useState<string | null>(initialFilter.group ?? null);
  const [status, setStatus] = useState<Status>(initialFilter.status ?? "all");
  const [sort, setSort] = useState<Sort>(initialFilter.sort ?? "new");
  const [query, setQuery] = useState(initialFilter.q ?? "");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const grades = useMemo(() => [...new Set(groups.map((g) => g.grade))].sort((a, b) => a - b), [groups]);
  const gradeGroups = useMemo(
    () => groups.filter((g) => grade === null || g.grade === grade).sort((a, b) => a.grade - b.grade || compareUz(a.name, b.name)),
    [groups, grade]
  );
  const gradesOf = (item: ExamItem) =>
    [...new Set(item.exam.groupIds.map((id) => groupById.get(String(id))?.grade).filter((g): g is number => typeof g === "number"))].sort((a, b) => a - b);

  /** Filtrni manzil satriga yozadi (sahifa qayta yuklanmaydi) */
  const syncUrl = (next: ExamsFilter) => {
    const f: ExamsFilter = { quarter, grade, group, status, sort, q: query, ...next };
    const params = new URLSearchParams();
    if (f.quarter && f.quarter !== activeQuarter) params.set("q", String(f.quarter));
    if (f.grade) params.set("sinf", String(f.grade));
    if (f.group) params.set("guruh", f.group);
    if (f.status && f.status !== "all") params.set("holat", f.status);
    if (f.sort && f.sort !== "new") params.set("tartib", f.sort);
    if (f.q?.trim()) params.set("izlash", f.q.trim());
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };

  const pickQuarter = (q: number) => {
    setQuarter(q);
    syncUrl({ quarter: q });
  };
  const pickGrade = (g: number | null) => {
    setGrade(g);
    // Tanlangan guruh boshqa sinfniki bo'lsa — guruh filtri olib tashlanadi
    const keep = group && g !== null && groupById.get(group)?.grade !== g ? null : group;
    setGroup(keep);
    syncUrl({ grade: g, group: keep });
  };
  const pickGroup = (id: string | null) => {
    setGroup(id);
    syncUrl({ group: id });
  };
  const pickStatus = (s: Status) => {
    setStatus(s);
    syncUrl({ status: s });
  };
  const pickSort = (s: Sort) => {
    setSort(s);
    syncUrl({ sort: s });
  };
  const typeQuery = (v: string) => {
    setQuery(v);
    syncUrl({ q: v });
  };
  const clearFilters = () => {
    setGrade(null);
    setGroup(null);
    setStatus("all");
    setQuery("");
    syncUrl({ grade: null, group: null, status: "all", q: "" });
  };

  // Holatdan boshqa barcha filtrlar — holat tugmalaridagi sonlar uchun
  const base = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return exams.filter((item) => {
      if (item.exam.quarter !== quarter) return false;
      const ids = item.exam.groupIds.map(String);
      if (group && !ids.includes(group)) return false;
      if (grade !== null && !ids.some((id) => groupById.get(id)?.grade === grade)) return false;
      if (words.length) {
        const hay = `${item.exam.title} ${item.groupNames.join(" ")}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [exams, quarter, group, grade, query, groupById]);

  const counts = useMemo(() => {
    const c: Record<Status, number> = { all: base.length, open: 0, upcoming: 0, ended: 0, draft: 0 };
    for (const item of base) c[statusOf(item)]++;
    return c;
  }, [base]);

  const quarterCounts = useMemo(() => {
    const c = new Map<number, number>();
    for (const item of exams) c.set(item.exam.quarter, (c.get(item.exam.quarter) ?? 0) + 1);
    return c;
  }, [exams]);

  const visible = useMemo(() => {
    const list = base.filter((item) => status === "all" || statusOf(item) === status);
    const time = (d: Date | string) => new Date(d).getTime();
    if (sort === "start") list.sort((a, b) => time(a.exam.startTime) - time(b.exam.startTime));
    else if (sort === "title") list.sort((a, b) => compareUz(a.exam.title, b.exam.title));
    else if (sort === "progress") list.sort((a, b) => Number(!a.exam.isPublished) - Number(!b.exam.isPublished) || pctOf(a) - pctOf(b));
    return list;
  }, [base, status, sort]);

  // Sinf tanlanmagan bo'lsa — sinflar bo'yicha bo'limlar
  const sections = useMemo(() => {
    if (grade !== null || group !== null) return [{ key: "all", title: "", items: visible }];
    const map = new Map<string, { key: string; title: string; order: number; items: ExamItem[] }>();
    for (const item of visible) {
      const gs = gradesOf(item);
      const key = gs.length === 0 ? "none" : gs.length === 1 ? String(gs[0]) : "mixed";
      const title = gs.length === 0 ? "Guruhsiz" : gs.length === 1 ? `${gs[0]}-sinf` : "Bir nechta sinf";
      const order = gs.length === 1 ? gs[0] : gs.length === 0 ? 1000 : 999;
      const s = map.get(key) ?? { key, title, order, items: [] };
      s.items.push(item);
      map.set(key, s);
    }
    return [...map.values()].sort((a, b) => a.order - b.order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, grade, group, groupById]);

  const filtered = grade !== null || group !== null || status !== "all" || query.trim() !== "";

  const handleTogglePublish = async (examId: string) => {
    setActionLoading((prev) => ({ ...prev, [examId]: true }));
    try {
      const res = await togglePublishExamAction(examId);
      if (res.success) {
        setExams((prev) => prev.map((item) => (item.exam._id === examId ? { ...item, exam: { ...item.exam, isPublished: !item.exam.isPublished } } : item)));
        if (res.message) toast.success(res.message);
      } else toast.error(res.error ?? "Xatolik");
    } finally {
      setActionLoading((prev) => ({ ...prev, [examId]: false }));
    }
  };

  const handleToggleResults = async (examId: string) => {
    setActionLoading((prev) => ({ ...prev, [`results-${examId}`]: true }));
    try {
      const res = await togglePublishResultsAction(examId);
      if (res.success) {
        setExams((prev) =>
          prev.map((item) => (item.exam._id === examId ? { ...item, exam: { ...item.exam, isResultsPublished: !item.exam.isResultsPublished } } : item))
        );
        if (res.message) toast.success(res.message);
      } else toast.error(res.error ?? "Xatolik");
    } finally {
      setActionLoading((prev) => ({ ...prev, [`results-${examId}`]: false }));
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setActionLoading((prev) => ({ ...prev, [`delete-${deletingId}`]: true }));
    try {
      const res = await deleteExamAction(deletingId);
      if (res.success) {
        setExams((prev) => prev.filter((item) => item.exam._id !== deletingId));
        setDeletingId(null);
        toast.success("Imtihon arxivga o'tkazildi");
      } else toast.error(res.error ?? "Xatolik");
    } finally {
      setActionLoading((prev) => ({ ...prev, [`delete-${deletingId}`]: false }));
    }
  };

  const chip = (active: boolean) =>
    cn(
      "shrink-0 whitespace-nowrap rounded-xl px-3 min-h-[36px] text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5",
      active
        ? "bg-teal-600 text-white shadow-sm shadow-teal-600/20"
        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-teal-400 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
    );

  return (
    <div className="space-y-5">
      {/* Chorak va yangi imtihon */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full flex-wrap items-center gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
          {([1, 2, 3, 4] as const).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => pickQuarter(q)}
              className={cn(
                "shrink-0 whitespace-nowrap px-3 min-h-[40px] rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5",
                quarter === q ? "bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              )}
            >
              {q}-chorak
              {(quarterCounts.get(q) ?? 0) > 0 && <span className="rounded-md bg-slate-200/80 px-1.5 text-[10px] tabular-nums dark:bg-slate-600">{quarterCounts.get(q)}</span>}
            </button>
          ))}
        </div>

        <Link href="/mentor/exams/new" className={buttonVariants({ variant: "primary", className: "gap-2 font-semibold" })}>
          <Plus className="w-4 h-4" />
          <span>Yangi imtihon</span>
        </Link>
      </div>

      {/* Filtrlar */}
      <Card className="space-y-3 rounded-2xl border-slate-200/80 p-3 sm:p-4 dark:border-slate-800/80">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => typeQuery(e.target.value)}
              placeholder="Imtihon nomi yoki guruh bo'yicha qidirish…"
              aria-label="Imtihonlarni qidirish"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <div className="flex gap-2">
            <select
              value={group ?? ""}
              onChange={(e) => pickGroup(e.target.value || null)}
              aria-label="Guruh"
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 sm:w-44 sm:flex-none"
            >
              <option value="">Barcha guruhlar</option>
              {gradeGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => pickSort(e.target.value as Sort)}
              aria-label="Saralash"
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 sm:w-44 sm:flex-none"
            >
              {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {SORT_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {grades.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">Sinf</span>
            <button type="button" className={chip(grade === null)} onClick={() => pickGrade(null)}>
              Barchasi
            </button>
            {grades.map((g) => (
              <button key={g} type="button" className={chip(grade === g)} onClick={() => pickGrade(g)}>
                {g}-sinf
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">Holat</span>
          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
            <button key={s} type="button" className={chip(status === s)} onClick={() => pickStatus(s)}>
              {s === "open" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              {STATUS_LABEL[s]}
              <span className={cn("rounded-md px-1.5 text-[10px] tabular-nums", status === s ? "bg-white/20" : "bg-slate-100 dark:bg-slate-800")}>{counts[s]}</span>
            </button>
          ))}
          {filtered && (
            <button type="button" onClick={clearFilters} className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-xl px-2 min-h-[36px] text-xs font-semibold text-rose-600 hover:bg-rose-500/10">
              <X className="h-3.5 w-3.5" /> Tozalash
            </button>
          )}
        </div>
      </Card>

      {/* Ro'yxat */}
      {visible.length === 0 ? (
        <Card className="space-y-3 rounded-3xl border-dashed border-slate-200 p-12 text-center dark:border-slate-800">
          <div className="inline-flex rounded-3xl bg-teal-500/10 p-4 text-teal-600">
            <FileCheck className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {filtered ? "Filtrga mos imtihon topilmadi" : `${quarter}-chorakda imtihon yo'q`}
          </h2>
          {filtered ? (
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              Filtrlarni tozalash
            </Button>
          ) : (
            <p className="mx-auto max-w-sm text-xs text-slate-500">Yangi imtihon yaratish orqali o&apos;quvchilar bilimini choraklar bo&apos;yicha baholang.</p>
          )}
        </Card>
      ) : (
        <div className="space-y-6">
          {sections.map((sec) => (
            <section key={sec.key} className="space-y-3">
              {sec.title && (
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">{sec.title}</h2>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-500 dark:bg-slate-800">{sec.items.length}</span>
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>
              )}
              <div className="grid gap-3 xl:grid-cols-2">
                {sec.items.map((item) => (
                  <ExamRow
                    key={item.exam._id.toString()}
                    item={item}
                    pubLoading={!!actionLoading[item.exam._id.toString()]}
                    resLoading={!!actionLoading[`results-${item.exam._id}`]}
                    onTogglePublish={() => handleTogglePublish(item.exam._id.toString())}
                    onToggleResults={() => handleToggleResults(item.exam._id.toString())}
                    onDelete={() => setDeletingId(item.exam._id.toString())}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* O'chirishni tasdiqlash */}
      <Dialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <DialogContent className="max-w-md space-y-4 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg text-rose-600">
              <AlertCircle className="h-5 w-5" />
              <span>Imtihonni o&apos;chirish</span>
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Ushbu imtihon o&apos;quvchilarning barcha urinishlari bilan birga arxivga o&apos;tadi. Sozlamalar → Arxiv bo&apos;limidan istalgan payt tiklash mumkin.
          </p>
          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeletingId(null)} disabled={!!actionLoading[`delete-${deletingId}`]}>
              Bekor qilish
            </Button>
            <Button variant="destructive" onClick={handleDelete} isLoading={!!actionLoading[`delete-${deletingId}`]}>
              O&apos;chirish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ExamRow({
  item,
  pubLoading,
  resLoading,
  onTogglePublish,
  onToggleResults,
  onDelete,
}: {
  item: ExamItem;
  pubLoading: boolean;
  resLoading: boolean;
  onTogglePublish: () => void;
  onToggleResults: () => void;
  onDelete: () => void;
}) {
  const { exam, groupNames, submissionsCount, studentsTotal = 0 } = item;
  const eId = exam._id.toString();
  const st = statusOf(item);
  const pct = pctOf(item);
  const accent = { open: "border-l-emerald-500", upcoming: "border-l-sky-500", ended: "border-l-slate-300 dark:border-l-slate-600", draft: "border-l-amber-400" }[st];
  const badge = {
    open: (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Hozir ochiq
      </span>
    ),
    upcoming: <span className="rounded-lg bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-600 dark:text-sky-400">Boshlanmagan</span>,
    ended: <span className="rounded-lg bg-slate-500/10 px-2 py-0.5 text-[11px] font-bold text-slate-500">Tugagan</span>,
    draft: (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
        <EyeOff className="h-3 w-3" /> Qoralama
      </span>
    ),
  }[st];

  return (
    <Card className={cn("flex flex-col gap-3 rounded-2xl border-l-4 border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:shadow-md dark:border-slate-800/80 dark:bg-surface", accent)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {badge}
            {exam.isResultsPublished && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> Natijalar ochiq
              </span>
            )}
          </div>
          <Link href={`/mentor/exams/${eId}`} className="block text-base font-bold leading-snug text-slate-900 hover:text-teal-600 dark:text-slate-100 dark:hover:text-teal-400">
            {exam.title}
          </Link>
          <div className="flex flex-wrap items-center gap-1">
            <Users className="mr-0.5 h-3.5 w-3.5 text-slate-400" />
            {groupNames.map((gn, idx) => (
              <span key={idx} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {gn}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Link href={`/mentor/exams/${eId}/edit`} className={buttonVariants({ variant: "ghost", size: "sm", className: "h-9 w-9 p-0" })} aria-label="Tahrirlash" title="Tahrirlash">
            <Edit className="h-4 w-4" />
          </Link>
          <Button variant="ghost" size="sm" onClick={onDelete} className="h-9 w-9 p-0 text-rose-500 hover:bg-rose-500/10 hover:text-rose-600" aria-label="O'chirish" title="O'chirish">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          {formatDateTimeUz(exam.startTime)} — {formatDateTimeUz(exam.endTime)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-teal-600" />
          {exam.durationMinutes} daq
        </span>
        <span className="inline-flex items-center gap-1">
          <FileCheck className="h-3.5 w-3.5 text-teal-600" />
          {exam.questionCount ?? exam.questions.length} savol
        </span>
        <span className="inline-flex items-center gap-1">
          <Award className="h-3.5 w-3.5 text-amber-500" />
          O&apos;tish {exam.passingScore}%
        </span>
      </div>

      {exam.isPublished && studentsTotal > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Topshirdi: <b className="tabular-nums">{submissionsCount}</b> / {studentsTotal}
            </span>
            <span className="font-bold tabular-nums text-teal-600 dark:text-teal-400">{pct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className={cn("h-full rounded-full transition-all duration-700", pct >= 100 ? "bg-emerald-500" : "bg-gradient-to-r from-teal-500 to-emerald-500")} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <Link href={`/mentor/exams/${eId}`} className={buttonVariants({ variant: "secondary", size: "sm", className: "h-8 gap-1 text-xs font-semibold" })}>
          Natijalar ({submissionsCount}) <ChevronRight className="h-3.5 w-3.5" />
        </Link>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" isLoading={pubLoading} onClick={onTogglePublish} className="h-8 text-xs">
            {exam.isPublished ? (
              <>
                <EyeOff className="mr-1 h-3 w-3" /> Qoralamaga
              </>
            ) : (
              <>
                <Eye className="mr-1 h-3 w-3" /> E&apos;lon qilish
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={resLoading}
            onClick={onToggleResults}
            className={cn("h-8 text-xs", exam.isResultsPublished ? "border-amber-500/30 text-amber-600" : "border-emerald-500/30 text-emerald-600")}
          >
            {exam.isResultsPublished ? "Natijani yashirish" : "Natijani ochish"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
