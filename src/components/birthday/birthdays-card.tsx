import { Cake } from "lucide-react";
import { BirthdayGreet } from "@/components/birthday/birthday-greet";

export type BirthdayCardPerson = { id: string; name: string; groupName: string; mate: boolean };

/** O'quvchi bosh sahifasi: bugun tug'ilgan kuni bo'lganlar (barcha guruhlar) — xohlagan kishi tabriklay oladi */
export function BirthdaysCard({ people }: { people: BirthdayCardPerson[] }) {
  if (people.length === 0) return null;
  return (
    <section aria-label="Bugungi tug'ilgan kunlar" className="stagger-item space-y-2 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-500/10">
      <h2 className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-slate-100">
        <Cake className="h-5 w-5 text-rose-500" /> Bugun tug&apos;ilgan kun 🎂
      </h2>
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id} className="space-y-1.5 rounded-xl bg-white/80 px-3 py-2 dark:bg-slate-900/60">
            <p className="text-sm">
              <b className="text-slate-900 dark:text-slate-100">{p.name}</b>
              <span className="text-slate-500 dark:text-slate-400"> · {p.mate ? "guruhdoshingiz" : p.groupName}</span>
            </p>
            <BirthdayGreet personId={p.id} />
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Guruhdoshingizni guruh chatida, boshqalarni umumiy chatda tabriklaysiz. Coin sovg&apos;asi ixtiyoriy — balansingizdan o&apos;tkaziladi.
      </p>
    </section>
  );
}
