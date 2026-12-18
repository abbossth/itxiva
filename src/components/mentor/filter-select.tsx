"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { compareUz } from "@/lib/sort-uz";

// Mentor sahifalari uchun ixcham filtr tanlovi (imtihonlar ro'yxati, imtihon natijalari).

/** Ixcham tanlov: tanlangani ajralib turadi */
export function FilterSelect({ label, value, active, onChange, children }: { label: string; value: string; active: boolean; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="relative min-w-0 flex-1 md:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        title={label}
        className={cn(
          "h-8 w-full cursor-pointer appearance-none rounded-lg border bg-transparent pl-3 pr-8 text-xs font-medium outline-none transition-colors focus:border-teal-500 md:w-auto md:max-w-48",
          active ? "border-teal-500/60 text-teal-700 dark:text-teal-300" : "border-slate-200 text-slate-600 dark:border-slate-700/80 dark:text-slate-300"
        )}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

/** «Barcha sinflar» → har sinf: «N-sinf — hammasi» va guruhlari. Qiymat: "" | "g:<sinf>" | guruh id */
export function GradeGroupOptions({ groups }: { groups: { id: string; name: string; grade: number }[] }) {
  const grades = [...new Set(groups.map((g) => g.grade))].sort((a, b) => a - b);
  return (
    <>
      <option value="">Barcha sinflar</option>
      {grades.map((g) => (
        <optgroup key={g} label={`${g}-sinf`}>
          <option value={`g:${g}`}>{g}-sinf — hammasi</option>
          {groups
            .filter((x) => x.grade === g)
            .sort((x, y) => compareUz(x.name, y.name))
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </optgroup>
      ))}
    </>
  );
}
