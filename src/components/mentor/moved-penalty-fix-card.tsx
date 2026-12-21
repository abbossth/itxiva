"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Coins, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { previewMovedHomeworkPenaltiesAction, refundMovedHomeworkPenaltiesAction } from "@/actions/coin-admin.actions";
import type { MovedPenaltyItem } from "@/lib/homework-penalties";
import { formatDateUz } from "@/lib/utils";

// Mentor: boshqa guruhdan ko'chirilgan o'quvchilarga, ular kelishidan oldin muddati o'tgan vazifalar uchun ilgari noto'g'ri
// yozilgan jarimalar. Avval ro'yxat (hech narsa o'zgarmaydi), tasdiqlansa — coin qaytariladi. Topilmasa — ko'rinmaydi.

export function MovedPenaltyFixCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [items, setItems] = useState<MovedPenaltyItem[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void previewMovedHomeworkPenaltiesAction().then((r) => alive && r.success && setItems(r.data.items));
    return () => {
      alive = false;
    };
  }, []);

  if (!items || items.length === 0) return null;
  const coins = items.reduce((a, i) => a + i.amount, 0);
  const students = new Set(items.map((i) => i.studentId)).size;

  const run = async () => {
    setBusy(true);
    const r = await refundMovedHomeworkPenaltiesAction(items.map((i) => i.penaltyId));
    setBusy(false);
    if (!r.success) {
      toast.error(r.message);
      return;
    }
    toast.success(r.message ?? "Qaytarildi");
    setOpen(false);
    const again = await previewMovedHomeworkPenaltiesAction();
    setItems(again.success ? again.data.items : []);
    router.refresh();
  };

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-300/70 bg-teal-50 p-4 dark:border-teal-500/30 dark:bg-teal-500/10 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-500/20 text-teal-700 dark:text-teal-300">
          <Undo2 className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Noto&apos;g&apos;ri vazifa jarimalari: {items.length} ta</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {students} ta ko&apos;chirilgan o&apos;quvchi · yangi guruhining ular kelishidan oldingi vazifalari uchun · jami {coins} coin
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2">
          <Coins className="h-4 w-4" /> Ko&apos;rib chiqish
        </Button>
      </div>

      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="Ko'chirilgan o'quvchilarning jarimalari">
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Bu o&apos;quvchilar vazifa muddati paytida boshqa guruhda edi (keyin ko&apos;chirilgan), lekin yangi guruhining vazifasi uchun jarima olgan. Qaytarilsa: coin
            o&apos;quvchiga qaytadi va unga xabar boradi, jarima hisobdan chiqadi. Hozircha hech narsa o&apos;zgarmagan.
          </p>
          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
            {items.map((i) => (
              <li key={i.penaltyId} className="flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{i.studentName}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {i.groupName ? `${i.groupName} · ` : ""}«{i.lessonTitle}»{i.monthly ? " · oylik" : ""} · {formatDateUz(i.at)}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">+{i.amount}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Yopish
            </Button>
            <Button onClick={() => void run()} isLoading={busy} disabled={busy} className="gap-2">
              <Undo2 className="h-4 w-4" /> {items.length} ta jarimani qaytarish (+{coins} coin)
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
