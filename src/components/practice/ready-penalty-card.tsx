"use client";

import { useEffect, useState } from "react";
import { readyPenaltyPreviewAction } from "@/actions/practice-mentor.actions";
import type { ReadyPenaltyView } from "@/lib/practice/ready-penalty";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatDateTimeUz } from "@/lib/utils";

// Mentor: 22-dekabr 23:59:59 da tayyorligi p.pct (90%) dan past o'quvchilarga avtomatik −p.coin (500) coin. Muddatgacha — kimlarga tushishi
// (hozirgi holat bo'yicha, hech narsa o'zgarmaydi); keyin — qo'llangan natija.

export function ReadyPenaltyCard() {
  const [p, setP] = useState<ReadyPenaltyView | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void readyPenaltyPreviewAction().then((r) => alive && r.success && r.data && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  if (!p) return null;
  const total = p.rows.reduce((n, r) => n + r.coin, 0);

  if (p.applied) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-surface">
        <p className="font-bold text-slate-900 dark:text-slate-100">
          ⚖️ Tayyorlik jarimasi qo&apos;llandi ({formatDateTimeUz(p.applied.at)}): {p.applied.students} ta o&apos;quvchi, jami −{p.applied.coins} coin
        </p>
        <p className="text-xs text-slate-500">Tayyorligi {p.pct}% dan past bo&apos;lganlar. Har biriga «ITXiva» chatidan sababi yuborildi.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-rose-900 dark:text-rose-100">
            ⚖️ {formatDateTimeUz(p.deadline)} da tayyorligi {p.pct}% dan past bo&apos;lganlarga −{p.coin} coin
          </p>
          <p className="text-xs text-rose-800/80 dark:text-rose-200/80">
            Avtomatik, bir marta. Hozirgi holat bo&apos;yicha {p.rows.length} ta o&apos;quvchi (jami −{total} coin; balansi yetmasa — bori olinadi). Ro&apos;yxat
            o&apos;quvchilar ishlagan sari kamayadi. O&apos;quvchilar «Testlar»da ogohlantirishni ko&apos;rib turibdi.
          </p>
        </div>
        {p.rows.length > 0 && (
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
            Ro&apos;yxat
          </Button>
        )}
      </div>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={`Tayyorligi ${p.pct}% dan past`} maxWidth="lg">
        <div className="space-y-3 text-sm">
          <div className="max-h-[55vh] overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">O&apos;quvchi</th>
                  <th className="px-2 py-1.5">Guruh</th>
                  <th className="px-2 py-1.5 text-right">Tayyorlik</th>
                  <th className="px-2 py-1.5 text-right">Balans</th>
                  <th className="px-2 py-1.5 text-right">Jarima</th>
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r) => (
                  <tr key={r.studentId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 font-semibold">{r.name}</td>
                    <td className="px-2 py-1.5 text-slate-500">{r.group}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{r.readiness}%</td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-slate-500">{r.balance}</td>
                    <td className="px-2 py-1.5 text-right font-bold tabular-nums text-rose-700 dark:text-rose-300">−{r.coin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Yopish
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
