"use client";

import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { REFRESH_EVENT } from "@/lib/refresh-event";

// Ilova (PWA) rejimida brauzerning yangilash tugmasi yo'q — tepadan pastga tortib yangilash.
// Faqat o'rnatilgan ilovada ishlaydi (oddiy brauzerda o'zinikisi bor) va boshqa narsalarga xalaqit bermaydi:
// sahifa (va barmoq ostidagi har bir aylanadigan blok) eng tepada bo'lsagina; oyna/menyu ochiq bo'lsa, yozish maydoni,
// video, o'yin maydoni ustida, jonli o'yin, test va mashqda — yoqilmaydi. Hodisalar passiv: aylantirish to'xtatilmaydi.
// Yangilash: sayt yangi versiyaga o'tgan bo'lsa — to'liq qayta yuklanadi (yangilanish olinadi), aks holda yengil:
// sahifa ma'lumoti qayta so'raladi va chat/storislar o'zinikini yangilaydi (JS va rasmlar qayta yuklanmaydi).

const BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
const TRIGGER = 64;
const MAX = 96;
const BLOCKED = 'input, textarea, select, [contenteditable="true"], canvas, video, iframe, [data-no-pull], [role="menu"]';
// Oynalar ochiq bo'lsa — yo'q (pastki chat paneli bundan mustasno: data-pull-ok)
const DIALOGS = '[role="dialog"]:not([data-pull-ok]), [aria-modal="true"]:not([data-pull-ok])';

function subscribeMode(cb: () => void) {
  const m = window.matchMedia("(display-mode: standalone)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
function isApp(): boolean {
  try {
    if (window.localStorage.getItem("itxiva_ptr") === "1") return true;
  } catch {}
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Shu joydan tortib yangilasa bo'ladimi */
function canPull(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (/^\/(mentor\/)?live\/|^\/practice\/.+|^\/exams\/[^/]+\/?$|^\/games?\//.test(window.location.pathname)) return false;
  if (target.closest(BLOCKED)) return false;
  if (document.querySelector(DIALOGS)) return false;
  if (window.scrollY > 0 || document.documentElement.scrollTop > 0) return false;
  if (String(window.getSelection() ?? "")) return false;
  for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0) return false;
  }
  return true;
}

export function PullToRefresh() {
  const router = useRouter();
  const on = useSyncExternalStore(subscribeMode, isApp, () => false);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!on) return;
    let startX = 0;
    let startY = 0;
    let active = false;
    let decided = false;
    let shown = 0;

    const refresh = async () => {
      busyRef.current = true;
      setBusy(true);
      setPull(TRIGGER * 0.8);
      try {
        if (BUILD !== "dev") {
          const r = await fetch("/api/version", { cache: "no-store" });
          const { build } = (await r.json()) as { build?: string };
          if (build && build !== "dev" && build !== BUILD) return window.location.reload();
        }
      } catch {
        // tarmoq yo'q — yengil yangilash baribir urinib ko'riladi
      }
      window.dispatchEvent(new Event(REFRESH_EVENT));
      startTransition(() => router.refresh());
      await new Promise((r) => setTimeout(r, 700));
      busyRef.current = false;
      setBusy(false);
      setPull(0);
    };

    const onStart = (e: TouchEvent) => {
      active = false;
      if (busyRef.current || e.touches.length !== 1 || !canPull(e.target)) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      decided = false;
      shown = 0;
      active = true;
    };
    const onMove = (e: TouchEvent) => {
      if (!active) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!decided) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        decided = true;
        // Yon tomonga (storislar qatori, suzish) yoki tepaga — bu tortish emas
        if (dy <= 0 || Math.abs(dx) > dy * 0.8) {
          active = false;
          return;
        }
      }
      shown = Math.min(MAX, Math.max(0, dy) * 0.5);
      setPull(shown);
    };
    const onEnd = () => {
      if (!active) return;
      active = false;
      if (shown >= TRIGGER) void refresh();
      else setPull(0);
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, [on, router]);

  if (!on || (pull === 0 && !busy)) return null;
  const ready = pull >= TRIGGER || busy;
  return (
    <div
      aria-hidden={!busy}
      role={busy ? "status" : undefined}
      aria-label={busy ? "Yangilanmoqda" : undefined}
      className="pointer-events-none fixed inset-x-0 top-0 z-[95] flex justify-center"
      style={{ paddingTop: "env(safe-area-inset-top)", transform: `translateY(${pull - 44}px)`, transition: busy || pull === 0 ? "transform 200ms ease-out" : undefined }}
    >
      <span className={`grid h-10 w-10 place-items-center rounded-full bg-white shadow-lg ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700 ${ready ? "text-teal-600" : "text-slate-400"}`}>
        <RefreshCw className={`h-5 w-5 ${busy ? "animate-spin" : ""}`} style={busy ? undefined : { transform: `rotate(${pull * 3.5}deg)` }} />
      </span>
    </div>
  );
}
