"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { prepareQuarterApplyAction, prepareQuarterPreviewAction } from "@/actions/curriculum.actions";
import type { PrepareQuarterResult } from "@/lib/curriculum/service";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import Link from "@/components/ui/link";
import { useToast } from "@/components/ui/toast";

// Mentor: keyingi chorak darslarini (qo'llanma rejasi bo'yicha) barcha guruhlarga qoralama sifatida tayyorlash.
// Avval guruhlar bo'yicha nima qo'shilishi ko'rsatiladi; hamma guruhda tayyor bo'lgach karta ko'rinmaydi.

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const day = (key: string | null) => (key ? `${Number(key.slice(8, 10))}-${MONTHS[Number(key.slice(5, 7)) - 1]}` : "—");

export function QuarterPrepareCard() {
  const { toast } = useToast();
  const router = useRouter();
  const [p, setP] = useState<PrepareQuarterResult | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void prepareQuarterPreviewAction().then((r) => alive && r.success && setP(r.data));
    return () => {
      alive = false;
    };
  }, []);

  const add = p?.groups.reduce((n, g) => n + g.add, 0) ?? 0;
  if (!p || add === 0) return null;
  const groups = p.groups.filter((g) => g.add > 0).length;
  const run = async () => {
    setBusy(true);
    const r = await prepareQuarterApplyAction();
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setOpen(false);
    setP(null);
    toast.success(`${p.quarter}-chorak tayyor: ${r.data.added} ta dars, ${r.data.quizzes} ta test qoralama bo'lib qo'shildi`);
    router.refresh();
  };
  return (
    <div className="mb-4 rounded-2xl border border-teal-300 bg-teal-50 p-4 dark:border-teal-500/40 dark:bg-teal-500/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-black text-teal-900 dark:text-teal-100">📘 {p.quarter}-chorakni tayyorlash</p>
          <p className="text-xs text-teal-800/80 dark:text-teal-200/80">
            Qo&apos;llanma bo&apos;yicha {groups} ta guruhga {add} ta dars konspekt, uyga vazifa va test bilan qoralama bo&apos;lib qo&apos;shiladi.
            O&apos;quvchilar hozircha ko&apos;rmaydi: testlar, jonli o&apos;yinlar va imtihon faol chorakniki bo&apos;lib qoladi.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)}>
          Ko&apos;rib chiqish
        </Button>
      </div>
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title={`${p.quarter}-chorakni tayyorlash`} maxWidth="2xl">
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <ul className="list-disc space-y-1 pl-5 text-xs">
            <li>
              Har guruhga qo&apos;llanma rejasidagi {p.quarter}-chorak darslari qo&apos;shiladi: konspekt, foydali havolalar, uyga vazifa va test bilan.
              Mavjud darslarga tegilmaydi.
            </li>
            <li>
              Darslar <b>qoralama</b>, test va vazifalar <b>yopiq</b> — o&apos;quvchilar ko&apos;rmaydi, jonli o&apos;yin va imtihonlarga tushmaydi.
            </li>
            <li>Sanalar guruh jadvali bo&apos;yicha 11-yanvardan qo&apos;yiladi.</li>
            <li>
              Sozlamalarda faol chorak {p.quarter}-chorakka o&apos;tkazilgach, har dars o&apos;z kunida dars boshlanishida avtomatik ochiladi
              (vazifa muddati bilan).
            </li>
          </ul>
          <div className="max-h-[45vh] overflow-auto rounded-xl ring-1 ring-slate-200 dark:ring-slate-700">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-100 text-left dark:bg-slate-800">
                <tr>
                  <th className="px-2 py-1.5">Guruh</th>
                  <th className="px-2 py-1.5">Yo&apos;nalish</th>
                  <th className="px-2 py-1.5 text-right">Qo&apos;shiladi</th>
                  <th className="px-2 py-1.5">Sanalar</th>
                </tr>
              </thead>
              <tbody>
                {p.groups.map((g) => (
                  <tr key={g.groupId} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-2 py-1.5 font-semibold">{g.name}</td>
                    <td className="px-2 py-1.5 text-slate-500">{g.courseTitle}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {g.add} / {g.total}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      {g.firstKey ? `${day(g.firstKey)} → ${day(g.lastKey)}` : <span className="text-amber-600">Jadval yo&apos;q — haftada 3 kun</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Darslarni oldindan ko&apos;rish:{" "}
            <Link href={`/mentor/lessons/plan?quarter=${p.quarter}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
              Qo&apos;llanma bo&apos;yicha → {p.quarter}-chorak
            </Link>
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="button" isLoading={busy} onClick={() => void run()}>
              Ha, tayyorlash
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
