"use client";

import { useEffect } from "react";

// Modal, oyna yoki to'liq ekranli panel ochiq bo'lganda orqadagi sahifa aylanmasin.
// Muhim: html'da `overflow-x: clip` bor, shuning uchun body'dagi `overflow: hidden` viewport'ga o'tmaydi —
// qulf html'ning o'ziga qo'yiladi. Bir nechta oyna ustma-ust ochilsa — hisoblagich: oxirgisi yopilganda ochiladi.
let count = 0;
let saved: { html: string; htmlOb: string; body: string; pad: string } | null = null;

export function lockScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  const html = document.documentElement;
  const body = document.body;
  if (count === 0) {
    saved = { html: html.style.overflow, htmlOb: html.style.overscrollBehavior, body: body.style.overflow, pad: body.style.paddingRight };
    // Kompyuterda scrollbar yo'qolganda sahifa sakramasin
    const bar = window.innerWidth - html.clientWidth;
    if (bar > 0) body.style.paddingRight = `${bar}px`;
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
  }
  count++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    count = Math.max(0, count - 1);
    if (count === 0 && saved) {
      html.style.overflow = saved.html;
      html.style.overscrollBehavior = saved.htmlOb;
      body.style.overflow = saved.body;
      body.style.paddingRight = saved.pad;
      saved = null;
    }
  };
}

/** `active` bo'lganda sahifa scroll'ini qulflaydi */
export function useScrollLock(active: boolean): void {
  useEffect(() => (active ? lockScroll() : undefined), [active]);
}
