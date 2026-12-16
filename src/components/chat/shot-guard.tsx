"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

// Skrinshotdan himoya (egasi sozlamada yoqadi). Brauzer ekranni suratga olishni to'liq taqiqlay olmaydi — shuning uchun:
// oyna fokusni yo'qotsa (skrinshot vositasi ochilsa), sahifa yashirinsa, PrintScreen yoki ⌘⇧ / Win+Shift bosilsa —
// himoyalangan rasm va videolar darhol qoraytiriladi; o'ng tugma, sudrab saqlash va chop etish ham yopiq.
// Bitta umumiy tinglovchi (har bir rasm uchun alohida emas).

let shielded = false;
const subs = new Set<() => void>();
let off: (() => void) | null = null;
let releaseTimer: ReturnType<typeof setTimeout> | undefined;

function set(v: boolean) {
  if (shielded === v) return;
  shielded = v;
  subs.forEach((f) => f());
}

function attach() {
  const hide = () => {
    clearTimeout(releaseTimer);
    set(true);
  };
  const showLater = (ms = 400) => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      if (document.visibilityState === "visible" && document.hasFocus()) set(false);
    }, ms);
  };
  const onKey = (e: KeyboardEvent) => {
    // PrintScreen (Windows), ⌘⇧3/4/5 (macOS), Win+Shift+S (Windows «Qirqish»)
    if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey) || (e.key === "Meta" && e.shiftKey) || (e.key === "Shift" && e.metaKey)) {
      hide();
      if (e.key === "PrintScreen") void navigator.clipboard?.writeText("").catch(() => {});
      showLater(1500);
    }
  };
  const onUp = (e: KeyboardEvent) => {
    if (e.key === "PrintScreen") void navigator.clipboard?.writeText("").catch(() => {});
  };
  const onVis = () => (document.visibilityState === "visible" ? showLater() : hide());
  const onBlur = () => hide();
  const onFocus = () => showLater();
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("keyup", onUp, true);
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVis);
  if (!document.hasFocus()) shielded = true;
  return () => {
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("keyup", onUp, true);
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onVis);
  };
}

function subscribe(f: () => void) {
  subs.add(f);
  if (!off) off = attach();
  return () => {
    subs.delete(f);
    if (subs.size === 0 && off) {
      off();
      off = null;
    }
  };
}

/** Himoya yoqilgan joyda: hozir qoraytirish kerakmi */
export function useShielded(active: boolean): boolean {
  const v = useSyncExternalStore(
    active ? subscribe : () => () => {},
    () => (active ? shielded : false),
    () => false
  );
  return active && v;
}

/** Himoyalangan media o'rami: saqlab, sudrab, o'ng tugma bilan olib bo'lmaydi; xavfli payt — qora parda */
export function ShotGuard({ on, className, children }: { on: boolean | undefined; className?: string; children: React.ReactNode }) {
  const hidden = useShielded(Boolean(on));
  if (!on) return <>{children}</>;
  return (
    <span
      className={cn("relative inline-block select-none print:hidden [-webkit-touch-callout:none] [&_img]:pointer-events-none", className)}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
      <span
        aria-hidden={!hidden}
        className={cn(
          "pointer-events-none absolute inset-0 grid place-items-center rounded-[inherit] bg-slate-950 text-xs font-semibold text-white/70 transition-opacity duration-75",
          hidden ? "opacity-100" : "opacity-0"
        )}
      >
        🛡️ Skrinshotdan himoyalangan
      </span>
    </span>
  );
}
