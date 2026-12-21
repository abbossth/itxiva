"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { readyBonusApplyAction, readyBonusPreviewAction } from "@/actions/practice-mentor.actions";
import type { ReadyBonusResult } from "@/lib/practice/ready-bonus";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

// Mentor: 1-chorak imtihoniga tayyorlik bosqichlari (30/50/70/100%) uchun coin. O'quvchi «Testlar»ni ochganda yoki mashqni
// yakunlaganda o'zi oladi; tugma — qolganlarning hammasiga hoziroq (oldin 250 olganlarga farqi bilan).

export function ReadyBonusCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<ReadyBonusResult | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void readyBonusPreviewAction().then((r) => alive && r.success && r.data && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  if (!p || !p.quarterOk) return null;
  const tiersText = p.tiers.map((t) => `${t.pct}% — +${t.coin}`).join(" · ");
  const run = async () => {
    setBusy(true);
    const r = await readyBonusApplyAction();
    setBusy(false);
    if (!r.success || !r.data) return toast.error(r.message ?? "Xatolik");
    setOpen(false);
    toast.success(`${r.data.pending} ta o'quvchiga jami +${r.data.pendingCoins} coin berildi`);
    const fresh = await readyBonusPreviewAction();
    if (fresh.success && fresh.data) setP(fresh.data);
    router.refresh();
  };
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-amber-900 dark:text-amber-100">🎯 1-chorak imtihoniga tayyorlik bonusi: {tiersText} coin</p>
          <p className="text-xs text-amber-800/80 dark:text-amber-200/80">
            {p.tiers.length > 1
              ? "Har bosqich bir marta, 100% da yana +100 XP. 30/50/70% bosqichlari 21-dekabr 23:59 gacha, keyin faqat 100% (+250 coin, +100 XP). "
              : "Bosqich mukofotlari muddati tugadi: endi faqat 100% ga yetganlarga +250 coin va +100 XP (bir marta). "}
            Hozir {p.rows.length} ta o&apos;quvchi kamida 30% tayyor
            {p.pending > 0 ? `, ${p.pending} tasiga jami ${p.pendingCoins} coin hali berilmagan` : " — hammasiga berilgan"}. O&apos;quvchi «Testlar»ni
            ochganda yoki mashqni yakunlaganda o&apos;zi oladi; tugma — hammasiga hoziroq.
          </p>
        </div>
        {p.rows.length > 0 && (
          <Button type="button" size="sm" variant={p.pending > 0 ? "primary" : "outline"} onClick={() => setOpen(true)}>
            {p.pending > 0 ? "Ko'rib chiqish" : "Ro'yxat"}
          </Button>
        )}
      </div>
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="Tayyorlik bonusi" maxWidth="lg">
        <div className="space-y-3 text-sm">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Oldin 100% uchun +250 olganlarga 100% bosqichining farqi (+250) va o&apos;tgan 30/50/70% bosqichlari beriladi. XP qayta berilmaydi.
          </p>
          <div className="max-h-[50vh] overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">O&apos;quvchi</th>
                  <th className="px-2 py-1.5">Guruh</th>
                  <th className="px-2 py-1.5 text-right">Tayyorlik</th>
                  <th className="px-2 py-1.5 text-right">Berilgan</th>
                  <th className="px-2 py-1.5 text-right">Beriladi</th>
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r) => (
                  <tr key={r.studentId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 font-semibold">{r.name}</td>
                    <td className="px-2 py-1.5 text-slate-500">{r.group}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{r.readiness}%</td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-slate-500">{r.given}</td>
                    <td className="px-2 py-1.5 text-right font-bold tabular-nums">
                      {r.owed > 0 ? <span className="text-amber-700 dark:text-amber-300">+{r.owed}</span> : <span className="text-emerald-600">✓</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Yopish
            </Button>
            {p.pending > 0 && (
              <Button type="button" isLoading={busy} onClick={() => void run()}>
                Ha, {p.pending} tasiga jami +{p.pendingCoins} coin berish
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
