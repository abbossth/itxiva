"use client";

import { useEffect, useSyncExternalStore } from "react";

// «Imtihon rejimi»: o'quvchi imtihon ishlayotganda sahifadagi boshqa narsalar (yangiliklar, e'lonlar, tabriklar,
// chat oynasi, jonli o'yin taklifi, «Sayt yangilandi» tugmasi) chiqmaydi — imtihon tugagach chiqadi.
const subs = new Set<() => void>();
let busy = false;

export function setExamBusy(on: boolean) {
  if (busy === on) return;
  busy = on;
  if (typeof document !== "undefined") {
    if (on) document.documentElement.dataset.examBusy = "1";
    else delete document.documentElement.dataset.examBusy;
  }
  subs.forEach((f) => f());
}

export function isExamBusy() {
  return busy;
}

export function useExamBusy(): boolean {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => void subs.delete(cb);
    },
    () => busy,
    () => false
  );
}

/** Komponent ochiq turganda — imtihon rejimi (imtihon, imtihon sinovi, namuna test): oynalar va «Sayt yangilandi» kutadi */
export function useExamMode(on = true) {
  useEffect(() => {
    if (!on) return;
    setExamBusy(true);
    return () => setExamBusy(false);
  }, [on]);
}
