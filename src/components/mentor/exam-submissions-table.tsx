"use client";

import { useMemo, useState } from "react";
import { Users, X } from "lucide-react";
import { SortableTable, type SortableColumn, type SortableRow } from "@/components/ui/table-controls";
import { FilterSelect, GradeGroupOptions } from "./filter-select";

// Mentor: imtihon natijalari — sinf va guruh bo'yicha filtr (manzil satrida saqlanadi), tanlov bo'yicha «topshirdi X / Y».

export interface SubmissionRow extends SortableRow {
  groupId: string;
  grade: number | null;
  /** Bir o'quvchining urinishlari bitta sanaladi */
  studentKey: string;
  /** Topshirilgan (tekshirilgan yoki tekshirish kutilmoqda) */
  done: boolean;
  needsReview: boolean;
}

interface Props {
  columns: SortableColumn[];
  rows: SubmissionRow[];
  /** Imtihon guruhlari va ulardagi o'quvchilar soni */
  groups: { id: string; name: string; grade: number; students: number }[];
  initial: { grade: number | null; group: string | null };
  /** Sarlavha yonidagi tugmalar (masalan, AI bilan tekshirish) */
  actions?: React.ReactNode;
  empty: React.ReactNode;
}

export function ExamSubmissionsTable({ columns, rows, groups, initial, actions, empty }: Props) {
  const [grade, setGrade] = useState<number | null>(initial.grade);
  const [group, setGroup] = useState<string | null>(initial.group);
  const byId = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);

  const pick = (v: string) => {
    let g: number | null = null;
    let id: string | null = null;
    if (v.startsWith("g:")) g = Number(v.slice(2));
    else if (v) {
      id = v;
      g = byId.get(v)?.grade ?? null;
    }
    setGrade(g);
    setGroup(id);
    const params = new URLSearchParams(window.location.search);
    params.delete("sinf");
    params.delete("guruh");
    if (id) params.set("guruh", id);
    else if (g !== null) params.set("sinf", String(g));
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };

  const visible = useMemo(
    () => rows.filter((r) => (group ? r.groupId === group : grade === null || r.grade === grade)),
    [rows, group, grade]
  );
  const selectedGroups = groups.filter((g) => (group ? g.id === group : grade === null || g.grade === grade));
  const total = selectedGroups.reduce((n, g) => n + g.students, 0);
  const submitted = new Set(visible.filter((r) => r.done).map((r) => r.studentKey)).size;
  const review = visible.filter((r) => r.needsReview).length;
  const filtered = grade !== null || group !== null;
  const pct = total > 0 ? Math.min(100, Math.round((submitted / total) * 100)) : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
          <Users className="h-4 w-4 text-teal-600" />
          Topshirganlar
          <span className="text-sm font-semibold tabular-nums text-slate-500">
            {submitted}
            {total > 0 && ` / ${total}`}
          </span>
        </h2>
        {total > 0 && (
          <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:block" title={`${pct}%`}>
            <div className="h-full rounded-full bg-teal-500 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        )}
        {review > 0 && <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">{review} ta tekshirish kerak</span>}
        <div className="ml-auto flex items-center gap-2">
          {groups.length > 1 && (
            <>
              <FilterSelect label="Sinf yoki guruh" value={group ?? (grade !== null ? `g:${grade}` : "")} active={filtered} onChange={pick}>
                <GradeGroupOptions groups={groups} />
              </FilterSelect>
              {filtered && (
                <button
                  type="button"
                  onClick={() => pick("")}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                  aria-label="Filtrni tozalash"
                  title="Filtrni tozalash"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </>
          )}
          {actions}
        </div>
      </div>

      {rows.length === 0 ? (
        empty
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
          Bu {group ? "guruhdan" : "sinfdan"} hali hech kim topshirmagan
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-surface">
          <SortableTable
            tableClassName="w-full text-left text-sm"
            theadClassName="bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-800"
            tbodyClassName="divide-y divide-slate-100 dark:divide-slate-800"
            filterBarClassName="px-4 pt-3"
            columns={columns}
            rows={visible}
          />
        </div>
      )}
    </div>
  );
}
