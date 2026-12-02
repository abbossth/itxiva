"use client";

import { useSyncExternalStore } from "react";
import type { NavBadges } from "@/components/layout/nav-links";

// Menyudagi "Chat" soni: sahifa ochilganda server hisoblaydi (layout), keyin saytda yurilganda layout qayta
// hisoblanmaydi — o'qilgan xabarlar soni eskirib qolardi. Chat paneli va chatlar ro'yxati har so'rovda haqiqiy
// o'qilmaganlar sonini shu yerga yozadi; menyu shu jonli sonni ko'rsatadi (hali kelmagan bo'lsa — serverniki).

let total: number | null = null;
const listeners = new Set<() => void>();

export function setChatUnread(n: number) {
  const v = Math.max(0, Math.round(n));
  if (v === total) return;
  total = v;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Menyu nishonlari: chat — jonli son bilan */
export function useLiveBadges(badges: NavBadges): NavBadges {
  const live = useSyncExternalStore(subscribe, () => total, () => null);
  return live === null || live === badges.chat ? badges : { ...badges, chat: live };
}
