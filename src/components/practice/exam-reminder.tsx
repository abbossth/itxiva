"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertTriangle, Flame, X } from "lucide-react";
import { OVERLAY_FREE_EVENT, claimOverlay, overlayBusy, releaseOverlay } from "@/lib/rewards-client";
import { cn } from "@/lib/utils";

/**
 * Imtihon eslatmasi: yakuniy nazoratgacha 14 kun qolganidan boshlab o'quvchiga HAR KUNI bir marta chiqadi
 * (ko'rilgani brauzerda kun kaliti bilan saqlanadi). Boshqa oynalar (daraja, yangilik, e'lon) bilan navbat bilan.
 */

const TIPS = [
  "Bugun xatolaringizni takrorlang — imtihonda aynan shular yana uchraydi.",
  "Har bir savolni oxirigacha o'qing: chalg'ituvchi variantlar ham to'g'ri javobdek uzun va ishonarli bo'ladi.",
  "Kuniga kamida bitta «Imtihon sinovi» yeching — vaqtni boshqarishni o'rganasiz.",
  "Zaif mavzularingizni konspektdan qayta o'qing, keyin shu mavzudan mashq qiling.",
  "Namuna testni qayta yeching: imtihon aynan shu formatda bo'ladi.",
  "Telefonni chetga qo'yib, 40 daqiqa to'xtovsiz mashq qiling — natija darhol seziladi.",
  "Tushunmagan savolingizni ustozdan so'rang — imtihongacha hali vaqt bor.",
];

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

export function ExamReminder({ daysLeft, examDate, todayKey }: { daysLeft: number; examDate: string; todayKey: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const done = useRef(false);
  const storeKey = `exam-reminder:${todayKey}`;

  const tryOpen = useCallback(() => {
    if (done.current || overlayBusy("exam-reminder")) return;
    try {
      if (localStorage.getItem(storeKey)) {
        done.current = true;
        return;
      }
    } catch {}
    done.current = true;
    claimOverlay("exam-reminder");
    setOpen(true);
  }, [storeKey]);

  useEffect(() => {
    // Yangilik oynasidan (1,8 s) keyin; band bo'lsa — bo'shaganda
    const t = setTimeout(tryOpen, 3500);
    const onFree = () => setTimeout(tryOpen, 900);
    window.addEventListener(OVERLAY_FREE_EVENT, onFree);
    return () => {
      clearTimeout(t);
      window.removeEventListener(OVERLAY_FREE_EVENT, onFree);
    };
  }, [tryOpen]);

  const close = useCallback(
    (go?: string) => {
      try {
        localStorage.setItem(storeKey, "1");
      } catch {}
      setOpen(false);
      releaseOverlay("exam-reminder");
      if (go) router.push(go);
    },
    [router, storeKey]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;
  const [, m, d] = examDate.split("-").map(Number);
  const dateText = m && d ? `${d}-${MONTHS[m - 1]}` : examDate;
  const today = daysLeft === 0;
  const tip = TIPS[Number(todayKey.slice(-2)) % TIPS.length];
  const title = today ? "Bugun imtihon!" : daysLeft === 1 ? "Imtihon ERTAGA!" : `Imtihonga ${daysLeft} kun qoldi!`;

  return createPortal(
    <div className="fixed inset-0 z-[74] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="exam-reminder-title">
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm animate-in fade-in" aria-hidden onClick={() => close()} />
      <div className="pointer-events-none relative flex min-h-full items-end justify-center sm:items-center sm:p-4">
        <div className="news-sheet-up pointer-events-auto relative w-full max-w-md overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900">
          <button type="button" onClick={() => close()} aria-label="Yopish" className="absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/45">
            <X className="h-4 w-4" />
          </button>
          {/* Sanoq */}
          <div className={cn("relative overflow-hidden px-6 pb-6 pt-8 text-center text-white", today ? "bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-950" : "bg-gradient-to-br from-rose-600 via-red-700 to-slate-950")}>
            <div aria-hidden className="live-rays pointer-events-none absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[repeating-conic-gradient(rgba(255,255,255,0.08)_0deg_10deg,transparent_10deg_24deg)]" />
            <p className="relative text-[11px] font-black uppercase tracking-[0.2em] text-white/80">1-chorak yakuniy nazorati · {dateText}</p>
            {!today && (
              <div className="news-float relative mx-auto mt-3 flex h-28 w-28 flex-col items-center justify-center rounded-[2rem] bg-white/15 ring-2 ring-white/30 backdrop-blur">
                <span className="text-6xl font-black tabular-nums leading-none">{daysLeft}</span>
                <span className="mt-1 text-xs font-bold uppercase tracking-wider text-white/85">kun qoldi</span>
              </div>
            )}
            {today && <div className="news-float relative mx-auto mt-3 text-7xl">🍀</div>}
            <h2 id="exam-reminder-title" className="relative mt-4 text-2xl font-black">
              {title}
            </h2>
          </div>

          <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pb-6">
            {today ? (
              <p className="text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                Shuncha kun tayyorlandingiz — endi bilimingizni ko&apos;rsatish vaqti. Xotirjam bo&apos;ling, har savolni diqqat bilan o&apos;qing va javoblaringizni oxirida yana bir bor tekshiring. <b>Omad!</b>
              </p>
            ) : (
              <>
                <p className="text-[15px] font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                  Bu oddiy test emas — natijangiz keyingi o&apos;qishingizni hal qiladi. Qolgan har bir kun muhim: <b>kurashing va har kuni astoydil mehnat qiling!</b>
                </p>
                <div className="flex gap-3 rounded-2xl bg-rose-50 p-3.5 text-sm leading-relaxed text-rose-900 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <p>
                    <b>Diqqat:</b> imtihondan yaxshi o&apos;tolmagan o&apos;quvchilar <b>kontrakt asosida o&apos;qishga o&apos;tkazilishi</b> yoki <b>o&apos;qishdan chetlashtirilishi</b> mumkin.
                  </p>
                </div>
                <p className="flex gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <span>
                    <b>Bugungi maslahat:</b> {tip}
                  </span>
                </p>
              </>
            )}
            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button type="button" onClick={() => close()} className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                Keyinroq
              </button>
              <button
                type="button"
                onClick={() => close("/practice")}
                className={cn("inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-black text-white shadow-md", today ? "bg-gradient-to-r from-emerald-500 to-teal-600" : "bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-500/25")}
              >
                {today ? "Konspektlarni ko'rish" : "Bugungi rejani boshlash"} →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
