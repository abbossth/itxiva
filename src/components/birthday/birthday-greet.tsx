"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { fireConfetti } from "@/lib/confetti";
import { cn } from "@/lib/utils";
import { congratulateBirthdayAction } from "@/actions/birthday.actions";

const GIFTS = [0, 5, 10, 15, 20, 25, 30];

/** "Tabriklash" — ixtiyoriy coin sovg'asi bilan (0 — faqat tabrik) */
export function BirthdayGreet({ personId, onSent }: { personId: string; onSent?: () => void }) {
  const [gift, setGift] = useState(0);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const send = () =>
    start(async () => {
      const r = await congratulateBirthdayAction(personId, gift);
      if (r.success) {
        setDone(true);
        toast.success(r.message);
        void fireConfetti({ particleCount: 60 + gift * 3, spread: 70 });
        onSent?.();
      } else toast.error(r.error);
    });
  if (done) return <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Tabriklandi ✓</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">🎁 Sovg&apos;a:</span>
      {GIFTS.map((g) => (
        <button
          key={g}
          type="button"
          onClick={() => setGift(g)}
          className={cn(
            "min-h-[32px] cursor-pointer rounded-lg px-2 text-xs font-black ring-1 transition",
            gift === g ? "bg-amber-400 text-amber-950 ring-amber-500" : "bg-white text-slate-700 ring-slate-200 hover:ring-amber-400 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
          )}
        >
          {g === 0 ? "Yo'q" : `${g}`}
        </button>
      ))}
      <Button type="button" size="sm" onClick={send} disabled={pending}>
        {pending ? "…" : gift > 0 ? `Tabriklash · ${gift} coin` : "Tabriklash 🎉"}
      </Button>
    </div>
  );
}
