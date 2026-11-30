"use client";

import type { PushDir } from "@/lib/live-game/push";

// Kutish zali: "ko'tarib ekranga otish" — itaruvchi va otilgan personaj BIR-BIRIGA BOG'LANGAN holda harakatlanadi.
// Ikkalasining ekrandagi haqiqiy joyi o'lchanadi: itaruvchi qo'shnisining yoniga yuradi, cho'kkalab (tayyorlanib)
// uni boshi uzra ko'taradi (og'irlikdan qaltiraydi), orqaga siltanib otadi; otilgan personaj yoy bo'ylab ekranga
// uchadi, oynaga urilib yassilanadi, sirpanadi, og'irlik bilan yerga tushib sakraydi va o'zini o'nglaydi.
// Vaqtlar ovozlar bilan bir xil: otish ~1,9 s, urilish 2,1 s, yerga tushish 3,4 s (jami 4,2 s).

export const THROW_MS = 4200;

type KF = { offset: number; transform: string; easing?: string };

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function frames(list: [number, string, string?][]): KF[] {
  return list.map(([offset, transform, easing]) => ({ offset, transform, ...(easing ? { easing } : {}) }));
}

const WALK = "cubic-bezier(0.45, 0, 0.55, 1)";
const SNAP = "cubic-bezier(0.2, 0.8, 0.3, 1)";
const LIFT = "cubic-bezier(0.35, 0, 0.25, 1)";
const FLY = "cubic-bezier(0.15, 0.6, 0.35, 1)";
const FALL = "cubic-bezier(0.55, 0, 1, 0.55)";
const OUT = "cubic-bezier(0.25, 0.7, 0.4, 1)";

/**
 * Animatsiyani boshlash. `pusher` va `victim` — ikkalasi bo'lmasa ham ishlaydi (ko'rinmagan sherik o'rni
 * taxminan olinadi). Qaytaradi: bekor qilish.
 */
export function playThrow(pusher: HTMLElement | null, victim: HTMLElement | null, dir: PushDir): () => void {
  if (reduced() || typeof Element === "undefined" || !("animate" in Element.prototype)) return () => {};
  const pr = pusher?.getBoundingClientRect();
  const vr = victim?.getBoundingClientRect();
  const W = pr?.width || vr?.width || 70;
  const H = pr?.height || vr?.height || 86;
  // Haqiqiy masofa (markazdan markazga, oyoq ostidan); sherik ko'rinmasa — yonma-yon deb olinadi
  let dx = (dir === "right" ? 1 : -1) * W * 1.05;
  let dy = 0;
  if (pr && vr) {
    dx = vr.left + vr.width / 2 - (pr.left + pr.width / 2);
    dy = vr.bottom - pr.bottom;
  }
  const s = dx === 0 ? (dir === "right" ? 1 : -1) : Math.sign(dx);
  // Itaruvchi qo'shnisining yonida to'xtaydi (biroz oraliq bilan); juda yaqin bo'lsa — joyida
  const gap = W * 0.72;
  const reach = Math.abs(dx) > gap ? s * (Math.abs(dx) - gap) : 0;
  const reachY = dy * 0.9;
  const hit = (victim && parseFloat(getComputedStyle(victim).getPropertyValue("--hit-s"))) || 1.9;
  const anims: Animation[] = [];

  if (pusher) {
    const T = (x: number, y = 0) => `translate(${(reach + x).toFixed(1)}px, ${(reachY + y).toFixed(1)}px)`;
    pusher.style.transformOrigin = "50% 100%";
    anims.push(
      pusher.animate(
        frames([
          [0, "translate(0px, 0px)", WALK],
          // Ikki qadam bilan yetib boradi (har qadamda ozgina sakraydi)
          [0.05, `translate(${(reach * 0.45).toFixed(1)}px, ${(reachY * 0.45 - H * 0.05).toFixed(1)}px)`, WALK],
          [0.09, `translate(${(reach * 0.75).toFixed(1)}px, ${(reachY * 0.75).toFixed(1)}px)`, WALK],
          [0.12, `${T(0, -H * 0.03)}`, WALK],
          // Tayyorlanish: cho'kkalaydi
          [0.14, `${T(0)} scale(1.02, 0.98)`, OUT],
          [0.18, `${T(0)} scale(1.08, 0.84)`, LIFT],
          // Og'irlikni ko'tarish: sekin rostlanadi, qaltiraydi
          [0.24, `${T(0, -H * 0.02)} scale(0.97, 1.04)`, OUT],
          [0.27, `${T(1.5)} scale(1, 1)`],
          [0.29, `${T(-1.5)}`],
          [0.31, `${T(1.5)}`],
          [0.33, `${T(0)} rotate(${-s * 4}deg)`, WALK],
          // Orqaga siltanish (otishdan oldin)
          [0.41, `${T(-s * W * 0.06, H * 0.01)} rotate(${-s * 14}deg) scale(1.03, 0.96)`, SNAP],
          // Otish: oldinga keskin
          [0.45, `${T(s * W * 0.12)} rotate(${s * 16}deg) scale(0.98, 1.03)`, OUT],
          [0.5, `${T(s * W * 0.06)} rotate(${s * 7}deg)`, OUT],
          [0.58, `${T(0)} rotate(0deg)`, WALK],
          // Joyiga qaytadi
          [0.64, `translate(${(reach * 0.55).toFixed(1)}px, ${(reachY * 0.55 - H * 0.05).toFixed(1)}px)`, WALK],
          [0.72, "translate(0px, 0px)", OUT],
          // Kuladi (bir-ikki sakraydi)
          [0.84, "translate(0px, 0px)", OUT],
          [0.87, `translate(0px, ${(-H * 0.07).toFixed(1)}px) scale(0.97, 1.04)`, FALL],
          [0.9, "translate(0px, 0px) scale(1.04, 0.95)", OUT],
          [0.93, `translate(0px, ${(-H * 0.04).toFixed(1)}px)`, FALL],
          [0.96, "translate(0px, 0px)", OUT],
          [1, "translate(0px, 0px)"],
        ]),
        { duration: THROW_MS, fill: "both" }
      )
    );
  }

  if (victim) {
    // Otilgan personaj koordinatasi — o'z joyiga nisbatan; itaruvchi uning yonida (-s * gap) turadi
    const px = -s * Math.min(gap, Math.abs(dx));
    const py = -dy * 0.1;
    const above = -H * 1.12;
    const at = (x: number, y: number, rot: number, sx = 1, sy = sx) =>
      `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    victim.style.transformOrigin = "50% 55%";
    anims.push(
      victim.animate(
        frames([
          [0, at(0, 0, 0), OUT],
          // Sezib qoladi: cho'chib sakraydi
          [0.08, at(0, 0, 0), OUT],
          [0.1, at(0, -H * 0.08, 0, 0.95, 1.06), FALL],
          [0.13, at(0, 0, 0, 1.06, 0.93), OUT],
          // Ushlab olinadi, oyog'i yerdan uziladi
          [0.18, at(px * 0.12, -H * 0.04, -s * 10, 1.02, 0.98), LIFT],
          [0.23, at(px * 0.55, above * 0.55 + py, -s * 52), LIFT],
          // Bosh uzra (yonboshlab), og'irlik bilan biroz chayqaladi
          [0.27, at(px, above + py, -s * 86), OUT],
          [0.3, at(px + 1.5, above + py - H * 0.02, -s * 90), WALK],
          [0.33, at(px - 1.5, above + py, -s * 84), WALK],
          // Orqaga siltanish bilan birga
          [0.41, at(px - s * W * 0.22, above + py + H * 0.04, -s * 104), SNAP],
          // Qo'yib yuboriladi — ekran tomon yoy bo'ylab, kattalashib
          [0.45, at(px + s * W * 0.1, above + py - H * 0.12, -s * 70, 1.05), FLY],
          [0.485, at(px * 0.2, above * 0.95 + py * 0.5, -s * 28, hit * 0.82), FLY],
          // Oynaga urilish: yassilanadi
          [0.5, at(px * 0.1, above * 0.8, -s * 14, hit * 1.14, hit * 0.84), OUT],
          [0.53, at(px * 0.1, above * 0.8, -s * 14, hit * 0.98, hit * 1.02), OUT],
          [0.56, at(px * 0.1, above * 0.8, -s * 14, hit), WALK],
          // Oyna bo'ylab sekin sirpanadi
          [0.66, at(px * 0.1, above * 0.6, -s * 10, hit), WALK],
          // Ajralib, og'irlik bilan tushadi (aylanib)
          [0.7, at(px * 0.06, above * 0.64, -s * 22, hit * 0.92), FALL],
          [0.81, at(0, 0, s * 6, 1.14, 0.78), OUT],
          // Sakraydi va o'zini o'nglaydi (boshi aylanadi)
          [0.85, at(0, -H * 0.1, -s * 3, 0.95, 1.06), FALL],
          [0.89, at(0, 0, 0, 1.05, 0.95), OUT],
          [0.92, at(0, 0, s * 5), WALK],
          [0.95, at(0, 0, -s * 4), WALK],
          [0.98, at(0, 0, s * 2), WALK],
          [1, at(0, 0, 0)],
        ]),
        { duration: THROW_MS, fill: "both" }
      )
    );
  }
  for (const el of [pusher, victim]) el?.classList.add("pt-js");
  return () => {
    for (const a of anims) a.cancel();
    for (const el of [pusher, victim]) el?.classList.remove("pt-js");
  };
}
