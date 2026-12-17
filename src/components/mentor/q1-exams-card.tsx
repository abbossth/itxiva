"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { q1ExamsCreateAction, q1ExamsPreviewAction } from "@/actions/exam-prep.actions";
import type { Q1ExamsResult } from "@/lib/exams/q1-create";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDateTimeUz } from "@/lib/utils";

// Mentor: har sinf uchun 1-chorak imtihonini (namuna testlari darajasida) qoralama sifatida yaratish.
// Hammasi yaratilgach karta ko'rinmaydi.

export function Q1ExamsCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<Q1ExamsResult | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void q1ExamsPreviewAction().then((r) => alive && r.success && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  const todo = p?.rows.filter((r) => !r.exists) ?? [];
  if (!p || todo.length === 0) return null;
  const run = async () => {
    setBusy(true);
    const r = await q1ExamsCreateAction();
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setOpen(false);
    setP(null);
    toast.success(`${r.data.created} ta imtihon qoralama bo'lib yaratildi — sanasini tekshirib, e'lon qiling`);
    router.refresh();
  };
  return (
    <div className="rounded-2xl border border-indigo-300 bg-indigo-50 p-4 dark:border-indigo-500/40 dark:bg-indigo-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-indigo-900 dark:text-indigo-100">📝 1-chorak imtihonlari — har sinf uchun tayyor</p>
          <p className="text-xs text-indigo-800/80 dark:text-indigo-200/80">
            {todo.map((r) => `${r.grade}-sinf`).join(", ")}: 25 ta test (3 balldan) + 5 ta yozma topshiriq (5 balldan) = 100 ball, {p.passingScore} ball va
            undan yuqori — o&apos;tdi. Savollar namuna testlari darajasida.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          Ko&apos;rib chiqish
        </Button>
      </div>
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="1-chorak imtihonlarini yaratish" maxWidth="2xl">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <ul className="list-disc space-y-1 pl-5 text-xs">
            <li>Har sinf guruhlariga bittadan imtihon: 25 ta test va 5 ta yozma topshiriq, jami 100 ball, {p.durationMinutes} daqiqa, 1 urinish.</li>
            <li>{p.passingScore} ball va undan yuqori olgan o&apos;quvchi imtihondan o&apos;tgan hisoblanadi.</li>
            <li>Test variantlari har o&apos;quvchiga aralash tartibda chiqadi; yozma javoblarni namunaviy javob va mezon bo&apos;yicha AI tekshiradi, siz o&apos;zgartira olasiz.</li>
            <li>
              Imtihonlar <b>qoralama</b> bo&apos;lib yaratiladi — o&apos;quvchilar hozircha ko&apos;rmaydi. Taklif etilgan vaqt: {formatDateTimeUz(p.startTime)} —{" "}
              {formatDateTimeUz(p.endTime)}. Sanani tekshirib, «E&apos;lon qilish»ni o&apos;zingiz bosasiz.
            </li>
          </ul>
          <div className="overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">Imtihon</th>
                  <th className="px-2 py-1.5">Guruhlar</th>
                  <th className="px-2 py-1.5 text-right">Savol / ball</th>
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r) => (
                  <tr key={r.grade} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 font-semibold">
                      {r.title}
                      {r.exists && <span className="ml-1 font-normal text-emerald-600">· yaratilgan</span>}
                    </td>
                    <td className="px-2 py-1.5 text-slate-500">{r.groups.join(", ")}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {r.questions} / {r.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="button" isLoading={busy} onClick={() => void run()}>
              Ha, {todo.length} ta imtihon yaratish
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
