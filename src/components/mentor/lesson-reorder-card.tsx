"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { lessonReorderApplyAction, lessonReorderPreviewAction } from "@/actions/lesson-reorder.actions";
import type { ReorderResult } from "@/lib/lesson-reorder";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

// Mentor: bir martalik — darslarni qo'llanma tartibida raqamlash, qo'llanmadan tashqarilarini yashirib oxiriga qo'yish,
// dars sanalarini jadval bo'yicha to'g'rilash va oldindagi vazifa muddatlarini 29-dekabr / 10-yanvarga bo'lish.
// Avval guruhlar bo'yicha nima o'zgarishi ko'rsatiladi; bajarilgandan keyin karta ko'rinmaydi.

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const day = (key: string | null) => (key ? `${Number(key.slice(8, 10))}-${MONTHS[Number(key.slice(5, 7)) - 1]}` : "—");

export function LessonReorderCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<ReorderResult | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void lessonReorderPreviewAction().then((r) => alive && r.success && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  if (!p || p.done) return null;
  const sum = (k: "guide" | "hidden" | "renumbered" | "redated" | "near" | "far") => p.groups.reduce((n, g) => n + g[k], 0);
  const run = async () => {
    setBusy(true);
    const r = await lessonReorderApplyAction();
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setOpen(false);
    setP(null);
    toast.success("Tayyor: darslar tartiblandi, qo'llanmadan tashqarilari yashirildi, sanalar va vazifa muddatlari yangilandi");
    router.refresh();
  };
  return (
    <div className="mb-4 rounded-2xl border border-indigo-300 bg-indigo-50 p-4 dark:border-indigo-500/40 dark:bg-indigo-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-indigo-900 dark:text-indigo-100">🔢 Darslarni qo&apos;llanma bo&apos;yicha tartiblash</p>
          <p className="text-xs text-indigo-800/80 dark:text-indigo-200/80">
            {sum("renumbered")} ta dars raqami to&apos;g&apos;rilanadi, qo&apos;llanmadan tashqari {sum("hidden")} ta dars yashiriladi, {sum("redated")} ta dars sanasi
            jadvalga moslanadi. Oldindagi vazifalar: {sum("near")} tasi — 29-dekabr, {sum("far")} tasi — 10-yanvar.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          Ko&apos;rib chiqish
        </Button>
      </div>
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title="Darslarni tartiblash" maxWidth="2xl">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <ul className="list-disc space-y-1 pl-5 text-xs">
            <li>1-chorak darslari qo&apos;llanma rejasi tartibida <b>1, 2, 3…</b> raqamlanadi.</li>
            <li>
              Qo&apos;llanmadan tashqari darslar <b>yashiriladi</b> (o&apos;quvchilar ko&apos;rmaydi, dars kuni o&apos;zi ochilmaydi) va ro&apos;yxat oxiriga qo&apos;yiladi.
              O&apos;chirilmaydi — istalgan vaqtda qayta ochish mumkin.
            </li>
            <li>Dars sanalari yangi tartib bo&apos;yicha guruh jadvaliga ketma-ket qo&apos;yiladi (faqat dars sanasi).</li>
            <li>
              Oldindagi ochiq vazifalar: muddati eng yaqin yarmi — <b>29-dekabr, 23:59</b>, qolgan yarmi — <b>10-yanvar, 23:59</b>.
            </li>
            <li>O&apos;quvchilarga yangi muddatlar haqida e&apos;lon chiqadi, eski «28-dekabr» e&apos;loni yopiladi.</li>
          </ul>
          <div className="max-h-[45vh] overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">Guruh</th>
                  <th className="px-2 py-1.5 text-right">Qo&apos;llanma</th>
                  <th className="px-2 py-1.5 text-right">Yashiriladi</th>
                  <th className="px-2 py-1.5 text-right">Raqami</th>
                  <th className="px-2 py-1.5">Sanalar</th>
                  <th className="px-2 py-1.5 text-right">29-dek / 10-yan</th>
                </tr>
              </thead>
              <tbody>
                {p.groups.map((g) => (
                  <tr key={g.groupId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 font-semibold">
                      {g.name}
                      {g.skipped && <span className="block font-normal text-amber-600">{g.skipped}</span>}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{g.guide}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{g.hidden}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{g.renumbered}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      {g.firstKey ? `${day(g.firstKey)} → ${day(g.lastKey)}` : "—"}
                      {g.redated > 0 && <span className="text-slate-400"> ({g.redated} ta)</span>}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {g.near} / {g.far}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            «Sanalar» ustunida qo&apos;llanmaning birinchi va oxirgi darsi kuni ko&apos;rsatilgan. Jadvalni tekshirib, keyin tasdiqlang. Bu amal bir marta bajariladi.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="button" isLoading={busy} onClick={() => void run()}>
              Ha, tartiblash
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
