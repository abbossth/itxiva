"use client";

import { useSyncExternalStore } from "react";

// Ovozli va dumaloq video xabarlarni eshitish tezligi: 1x → 1.25x → 1.5x → 2x → 1x.
// Bitta tanlov hamma xabarlar uchun (Telegram'dagidek), shu qurilmada eslab qolinadi.
export const RATES = [1, 1.25, 1.5, 2] as const;
const KEY = "itxiva_note_rate";
const subs = new Set<() => void>();
let rate: number | null = null;

function read(): number {
  if (rate !== null) return rate;
  try {
    const v = Number(localStorage.getItem(KEY));
    rate = (RATES as readonly number[]).includes(v) ? v : 1;
  } catch {
    rate = 1;
  }
  return rate;
}

export function cycleRate() {
  const i = (RATES as readonly number[]).indexOf(read());
  rate = RATES[(i + 1) % RATES.length];
  try {
    localStorage.setItem(KEY, String(rate));
  } catch {}
  subs.forEach((f) => f());
}

export function usePlaybackRate(): number {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => void subs.delete(cb);
    },
    read,
    () => 1
  );
}

/** Ijro elementiga tezlikni qo'yish (ovoz balandligi o'zgarmaydi, ohang saqlanadi) */
export function applyRate(el: HTMLMediaElement | null, r: number) {
  if (!el) return;
  el.defaultPlaybackRate = r;
  el.playbackRate = r;
  el.preservesPitch = true;
}

export const rateLabel = (r: number) => `${r}x`;
