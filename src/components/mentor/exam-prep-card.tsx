"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { examPrepApplyAction, examPrepPreviewAction } from "@/actions/exam-prep.actions";
import type { ExamPrepResult } from "@/lib/exam-prep";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

// Mentor: imtihon oldidan bir bosishda — vazifa yozilmagan darslarga vazifa, barcha vazifalar ochiq va muddati 28-dekabr,
// yopiq testlar ochiq, o'quvchilarga e'lon. Hammasi bajarilgan bo'lsa karta ko'rinmaydi.

export function ExamPrepCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<ExamPrepResult | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void examPrepPreviewAction().then((r) => alive && r.success && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  if (!p || p.added + p.opened + p.moved + p.quizzes === 0) return null;
  const run = async () => {
    setBusy(true);
    const r = await examPrepApplyAction();
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setConfirm(false);
    setP(null);
    toast.success(`Tayyor: ${r.data.added} ta vazifa qo'shildi, ${r.data.opened} ta ochildi, ${r.data.quizzes} ta test ochildi, e'lon chiqdi`);
    router.refresh();
  };
  return (
    <div className="mb-4 rounded-2xl border border-teal-300 bg-teal-50 p-4 dark:border-teal-500/40 dark:bg-teal-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-teal-900 dark:text-teal-100">📚 Imtihonga tayyorgarlik: hamma vazifa va testlarni ochish</p>
          <p className="text-xs text-teal-800/80 dark:text-teal-200/80">
            {p.groups} ta guruh, {p.lessons} ta nashr qilingan dars: {p.added} tasida vazifa yo&apos;q, {p.opened} ta vazifa yopiq, {p.moved} tasining muddati
            boshqa, {p.quizzes} ta test yopiq. Bir bosishda hammasi ochiladi, muddat — 28-dekabr, 23:59.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setConfirm(true)}>
          Hammasini ochish
        </Button>
      </div>
      <Modal isOpen={confirm} onClose={() => !busy && setConfirm(false)} title="Imtihonga tayyorgarlik" maxWidth="md">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Vazifa yozilmagan <b>{p.added}</b> ta darsga vazifa qo&apos;shiladi: 1-chorak darslariga qo&apos;llanma rejasidagi vazifa, qolganlariga
              mavzuni takrorlash vazifasi.
            </li>
            <li>
              Barcha vazifalar ochiladi (<b>{p.opened}</b> ta yopiq edi), muddati <b>28-dekabr, 23:59</b> bo&apos;ladi ({p.moved} tasining muddati o&apos;zgaradi).
            </li>
            <li>
              Yopiq <b>{p.quizzes}</b> ta test ochiladi.
            </li>
            <li>Barcha faol guruh o&apos;quvchilariga e&apos;lon chiqadi (28-dekabrgacha ko&apos;rinadi).</li>
          </ul>
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            Diqqat: 28-dekabrdan keyin topshirilmagan har bir vazifa uchun odatdagi jarima qo&apos;llanadi (yangi qo&apos;shilgan vazifalar ham). Avval
            olingan jarimalar qaytarilmaydi, lekin bir vazifa uchun ikki marta jarima tushmaydi.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm(false)}>
              Bekor qilish
            </Button>
            <Button type="button" isLoading={busy} onClick={() => void run()}>
              Ha, hammasini ochish
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
