"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, ClipboardCheck, Loader2 } from "lucide-react";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { gradePendingExamsAction, pendingGradingPreviewAction } from "@/actions/exam-prep.actions";
import type { PendingGradingOverview } from "@/lib/exams/pending-grading";

// Mentor: barcha imtihonlardagi tekshirilmagan urinishlar. Oldindan ko'rish → tasdiqlansa bepul AI bilan ketma-ket baholash
// (bir chaqiruvda ~40 s, qolgani avtomatik davom etadi). Faqat mentor baholaydigan javoblar — imtihon sahifasiga havola.

export function PendingGradingCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<PendingGradingOverview | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ graded: number; failed: number } | null>(null);

  useEffect(() => {
    let alive = true;
    void pendingGradingPreviewAction().then((r) => alive && r.success && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  if (!p || p.total === 0) return null;

  const run = async () => {
    setBusy(true);
    setDone({ graded: 0, failed: 0 });
    const tried: string[] = [];
    let graded = 0;
    let failed = 0;
    // Navbat tugaguncha yoki yangi urinish qolmaguncha (AI javob bermaganlari qayta aylanmaydi)
    for (let round = 0; round < 50; round++) {
      const r = await gradePendingExamsAction(tried);
      if (!r.success) {
        toast.error(r.error);
        break;
      }
      tried.push(...r.data.tried);
      graded += r.data.graded;
      failed += r.data.failed;
      setDone({ graded, failed });
      setP(r.data.left);
      if (r.data.tried.length === 0) break;
    }
    setBusy(false);
    router.refresh();
    toast.success(`${graded} ta urinish baholandi${failed ? ` · ${failed} tasi to'liq emas (AI javob bermadi yoki qo'lda tekshiriladigan qismi bor)` : ""}`);
  };

  return (
    <>
      <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
          <ClipboardCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Tekshirilmagan javoblar: {p.total} ta urinish</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {p.exams.length} ta imtihonda · AI baholay oladi: {p.auto} ta{p.manual ? ` · qo'lda tekshiriladigan qismi bor: ${p.manual} ta` : ""}
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2">
          <Bot className="h-4 w-4" /> Ko&apos;rib chiqish
        </Button>
      </div>

      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="Tekshirilmagan imtihon javoblari">
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Ochiq javoblar bepul AI bilan namunaviy javobga qarab baholanadi, ball va izoh yoziladi, o&apos;tdi/o&apos;tmadi hisoblanadi (natijalar e&apos;lon
            qilingan bo&apos;lsa — coin mukofoti ham). Siz baholab qo&apos;ygan javoblar o&apos;zgarmaydi. Loyiha, GitHub va «qo&apos;lda» belgilangan savollarni AI
            baholamaydi — ularni imtihon sahifasida o&apos;zingiz baholaysiz.
          </p>
          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
            {p.exams.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{e.title}</span>
                  <span className="block text-xs text-slate-500">
                    AI: {e.auto} ta{e.manual ? ` · qo'lda: ${e.manual} ta` : ""}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-sm font-bold tabular-nums">{e.pending}</span>
                <Link href={`/mentor/exams/${e.id}`} className="shrink-0 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                  Ochish
                </Link>
              </li>
            ))}
          </ul>
          {done && (
            <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60" aria-live="polite">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Baholandi: <b className="tabular-nums">{done.graded}</b>
              {done.failed > 0 && (
                <span className="text-slate-500">
                  · to&apos;liq emas: <b className="tabular-nums">{done.failed}</b>
                </span>
              )}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Yopish
            </Button>
            <Button onClick={() => void run()} isLoading={busy} disabled={busy || p.auto === 0} className="gap-2">
              <Bot className="h-4 w-4" /> AI bilan baholash ({p.auto} ta)
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
