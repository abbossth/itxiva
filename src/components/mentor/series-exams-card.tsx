"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { seriesExamsCreateAction, seriesExamsPreviewAction } from "@/actions/exam-prep.actions";
import type { SeriesExamsResult } from "@/lib/exams/series/create";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

// Mentor: har sinf uchun 4 ta imtihon (1-chorak mavzulari, savollari har xil). Vaqtni tanlab, qoralama yoki darhol e'lon.
// Hammasi yaratilgach karta ko'rinmaydi.

const TZ_MS = 5 * 3600_000; // Toshkent (UTC+5)
const toInput = (iso: string) => new Date(Date.parse(iso) + TZ_MS).toISOString().slice(0, 16);
const fromInput = (v: string) => new Date(`${v}:00+05:00`).toISOString();

export function SeriesExamsCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<SeriesExamsResult | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [publish, setPublish] = useState(false);

  useEffect(() => {
    let alive = true;
    void seriesExamsPreviewAction().then((r) => {
      if (!alive || !r.success) return;
      setP(r.data);
      setStart(toInput(r.data.startTime));
      setEnd(toInput(r.data.endTime));
    });
    return () => {
      alive = false;
    };
  }, []);

  const todo = p?.rows.filter((r) => !r.exists) ?? [];
  if (!p || todo.length === 0) return null;
  const grades = [...new Set(todo.map((r) => r.grade))];
  const valid = Boolean(start && end) && Date.parse(fromInput(end)) > Date.parse(fromInput(start));

  const run = async () => {
    if (!valid) return toast.error("Tugash vaqti boshlanishdan keyin bo'lishi kerak");
    setBusy(true);
    const r = await seriesExamsCreateAction({ startTime: fromInput(start), endTime: fromInput(end), publish });
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setOpen(false);
    setP(null);
    toast.success(
      r.data.published
        ? `${r.data.created} ta imtihon yaratildi va e'lon qilindi — o'quvchilarga xabar ketdi`
        : `${r.data.created} ta imtihon qoralama bo'lib yaratildi — tekshirib, e'lon qiling`
    );
    router.refresh();
  };

  return (
    <div className="rounded-2xl border border-violet-300 bg-gradient-to-br from-violet-50 to-indigo-50 p-4 dark:border-violet-500/40 dark:from-violet-500/10 dark:to-indigo-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-violet-900 dark:text-violet-100">🗂 Har sinf uchun 4 ta imtihon — tayyor</p>
          <p className="text-xs text-violet-800/80 dark:text-violet-200/80">
            {grades.map((g) => `${g}-sinf`).join(", ")}: jami {todo.length} ta imtihon. Har birida 25 ta test + 5 ta yozma topshiriq = 100 ball, savollar
            1-chorak mavzularidan, imtihondan imtihonga takrorlanmaydi.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          Ko&apos;rib chiqish
        </Button>
      </div>
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="Har sinf uchun 4 ta imtihon" maxWidth="2xl">
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <ul className="list-disc space-y-1 pl-5 text-xs">
            <li>
              Har imtihon: 25 ta test (3 balldan) va 5 ta yozma topshiriq (5 balldan), {p.durationMinutes} daqiqa, 1 urinish; {p.passingScore} ball va undan
              yuqori — o&apos;tdi.
            </li>
            <li>O&apos;quvchi 4 tasini istalgan tartibda, tanlangan muddat ichida ishlaydi.</li>
            <li>
              Hammasini topshirmaguncha o&apos;quvchiga kuniga 3 marta (08:00, 13:00, 19:00) chatda va Telegram botda eslatma boradi; menyudagi
              «Imtihonlar» yonida topshirilmaganlar soni ko&apos;rinadi.
            </li>
          </ul>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold">
              Boshlanishi (Toshkent vaqti)
              <input
                type="datetime-local"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              />
            </label>
            <label className="block text-xs font-semibold">
              Tugashi (Toshkent vaqti)
              <input
                type="datetime-local"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              />
            </label>
          </div>
          {!valid && <p className="text-xs font-semibold text-rose-600">Tugash vaqti boshlanishdan keyin bo&apos;lishi kerak</p>}
          <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-white/70 p-3 text-xs ring-1 ring-slate-200 dark:bg-slate-900/60 dark:ring-slate-700">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-600" />
            <span>
              <b>Darhol e&apos;lon qilish</b> — o&apos;quvchilar ko&apos;radi va har sinfga bitta xabar boradi. Belgilanmasa, qoralama bo&apos;lib yaratiladi
              (keyin har birini o&apos;zingiz e&apos;lon qilasiz).
            </span>
          </label>
          <div className="max-h-72 overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">Imtihon</th>
                  <th className="px-2 py-1.5">Guruhlar</th>
                  <th className="px-2 py-1.5 text-right">Savol / ball</th>
                </tr>
              </thead>
              <tbody>
                {p.rows.map((r) => (
                  <tr key={r.title} className="border-t border-slate-100 dark:border-slate-800">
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
            <Button type="button" isLoading={busy} disabled={!valid} onClick={() => void run()}>
              {publish ? `Yaratish va e'lon qilish (${todo.length})` : `${todo.length} ta qoralama yaratish`}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
