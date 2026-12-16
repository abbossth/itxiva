"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { prefetchSearchIndex } from "./search-index";

const OPEN_EVENT = "itxiva:open-palette";

// Palitraning o'zi faqat birinchi marta ochilganda yuklanadi
const CommandPalette = dynamic(() => import("./command-palette").then((m) => m.CommandPalette), { ssr: false });

const noopSubscribe = () => () => {};

/** Apple qurilmalarida tezkor tugma ⌘K, qolganlarida Ctrl K (serverda Ctrl K — hydration farqi bo'lmaydi) */
function useIsApple(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent),
    () => false
  );
}

/** Sarlavhadagi qidiruv tugmasi: palitrani ochadi. Darslar, materiallar va sahifalarni qidirish. Katta ekranda qidiruv maydoni ko'rinishida (header'ning chap tomonida) */
export function SearchButton({ className }: { className?: string } = {}) {
  const shortcut = useIsApple() ? "⌘K" : "Ctrl K";
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      // Ro'yxat bosilishidan oldin yuklanib qo'yiladi — palitra ochilganda natijalar tayyor
      onPointerEnter={prefetchSearchIndex}
      onFocus={prefetchSearchIndex}
      aria-label={`Qidirish (${shortcut})`}
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        "flex items-center gap-2 min-h-[44px] sm:min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface px-3 text-xs text-slate-500 dark:text-slate-400 hover:border-teal-500/50 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer",
        className
      )}
    >
      <Search className="w-4 h-4 shrink-0" />
      <span className="hidden lg:inline truncate">O&apos;quvchi, dars, sahifa…</span>
      <kbd className="hidden lg:inline ml-auto rounded-md border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
        {shortcut}
      </kbd>
    </button>
  );
}

/** Ctrl+K / ⌘K ni tinglaydi va palitrani ko'rsatadi */
export function CommandPaletteTrigger({ role, gamification = false }: { role: "mentor" | "student"; gamification?: boolean }) {
  const [open, setOpen] = useState(false);
  // Bir marta ochilgandan keyin komponent xotirada qoladi — qayta ochilishi bir zumda
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const show = () => {
      setLoaded(true);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setLoaded(true);
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, []);

  if (!loaded) return null;
  return <CommandPalette role={role} open={open} onClose={() => setOpen(false)} gamification={gamification} />;
}
