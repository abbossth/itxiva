import { Cake } from "lucide-react";
import type { MonthBirthday } from "@/lib/birthdays";
import { cn } from "@/lib/utils";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/** Ustoz bosh sahifasi: shu oydagi tug'ilgan kunlar — bugungilar va yaqinlashayotganlar ajratib ko'rsatiladi */
export function MonthBirthdaysCard({ people, month }: { people: MonthBirthday[]; month: number }) {
  const upcoming = people.filter((p) => p.when !== "past");
  const past = people.filter((p) => p.when === "past");
  return (
    <section aria-label="Yaqinlashayotgan tug'ilgan kunlar" className="stagger-item space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-slate-100">
        <Cake className="h-5 w-5 text-rose-500" /> Yaqinlashayotgan tug&apos;ilgan kunlar · {MONTHS[month - 1]}
      </h2>
      {people.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Bu oyda tug&apos;ilgan kun yo&apos;q (yoki o&apos;quvchilar profilida sana kiritilmagan).</p>
      ) : (
        <ul className="space-y-1.5">
          {[...upcoming, ...past].map((p) => (
            <li
              key={p.id}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm",
                p.when === "today" ? "bg-rose-100 ring-1 ring-rose-300 dark:bg-rose-500/15 dark:ring-rose-500/40" : p.when === "past" ? "opacity-60" : "bg-slate-50 dark:bg-slate-800/60"
              )}
            >
              <span className="w-12 shrink-0 text-center font-mono text-xs font-black text-slate-600 dark:text-slate-300">
                {p.day} {MONTHS[month - 1].slice(0, 3)}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <b className="text-slate-900 dark:text-slate-100">{p.name}</b>
                {p.groupName && <span className="text-slate-500 dark:text-slate-400"> · {p.groupName}</span>}
              </span>
              <span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">
                {p.when === "today" ? "🎂 Bugun!" : `${p.age} yosh`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
