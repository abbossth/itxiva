"use client";

import { useEffect, useRef } from "react";
import { GiftArtOnly } from "@/components/gifts/gift-visual";
import type { GiftDef } from "@/lib/gifts";

/** Qalinlik qatlamlari soni va oralig'i (px, size=170 uchun) */
const LAYERS = 18;
const GAP = 0.8;

/**
 * Sovg'aning 3D ko'rinishi: chizma qatlamlab «qalinlashtiriladi» (old tomoni yorqin, yon qirralari to'q, orqasi — ko'zgu aksi),
 * o'zi sekin aylanadi; sichqoncha yoki barmoq bilan surib istalgan tomondan ko'rsa bo'ladi. Old tomon yoritilishi va
 * pastdagi soya aylanishga qarab o'zgaradi. «Harakatni kamaytirish» sozlamasida o'zi aylanmaydi (faqat surib).
 */
export function Gift3D({ gift, size = 170 }: { gift: Pick<GiftDef, "emoji" | "art">; size?: number }) {
  const body = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const st = useRef({ y: -25, x: -8, vy: 0, drag: false, px: 0, py: 0, idleAt: 0 });

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const s = st.current;
      const dt = Math.min(50, t - last);
      last = t;
      if (!s.drag) {
        // Qo'yib yuborilgach: inersiya so'nadi, keyin yana sekin o'zi aylanadi
        s.vy *= 0.94;
        const auto = reduce || t < s.idleAt ? 0 : 0.035 * dt;
        s.y += s.vy + auto;
        s.x += (-8 - s.x) * 0.03;
      }
      const yy = ((s.y % 360) + 360) % 360;
      if (body.current) body.current.style.transform = `rotateX(${s.x}deg) rotateY(${s.y}deg)`;
      // Old tomon yorug'likka qanchalik qaragan bo'lsa — yaltirash shunchalik kuchli va siljigan
      const face = Math.cos((yy * Math.PI) / 180);
      // Yorug'lik chap-yuqoridan: old (yoki orqa) tomon nurga qaraganda yorqinroq
      if (shine.current) shine.current.style.filter = `brightness(${0.8 + Math.max(0, face) * 0.35}) drop-shadow(0 0 ${Math.max(0, face) * 6}px rgba(255,255,255,0.35))`;
      if (shadow.current) shadow.current.style.transform = `scaleX(${0.55 + Math.abs(face) * 0.45})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const down = (e: React.PointerEvent) => {
    const s = st.current;
    s.drag = true;
    s.px = e.clientX;
    s.py = e.clientY;
    s.vy = 0;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.drag) return;
    const dx = e.clientX - s.px;
    const dy = e.clientY - s.py;
    s.px = e.clientX;
    s.py = e.clientY;
    s.y += dx * 0.6;
    s.vy = dx * 0.6;
    s.x = Math.max(-35, Math.min(35, s.x - dy * 0.4));
  };
  const up = () => {
    const s = st.current;
    s.drag = false;
    s.idleAt = performance.now() + 1500;
  };

  const depth = (LAYERS - 1) * GAP * (size / 170);
  return (
    <div className="relative select-none" style={{ width: size * 1.25, height: size * 1.2 }}>
      <div
        role="img"
        aria-label="3D ko'rinish — surib aylantiring"
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        style={{ perspective: size * 5 }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div ref={body} className="absolute left-1/2 top-[44%] [transform-style:preserve-3d]" style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}>
          {Array.from({ length: LAYERS }, (_, i) => {
            const z = depth / 2 - i * GAP * (size / 170);
            const back = i === LAYERS - 1;
            const front = i === 0;
            return (
              <div
                key={i}
                ref={front ? shine : undefined}
                className="absolute inset-0"
                style={{
                  transform: `translateZ(${z}px)${back ? " rotateY(180deg)" : ""}`,
                  // Ichki qatlamlar — qirra: to'qroq, chuqurlashgan sari yana to'qroq
                  filter: front || back ? undefined : `brightness(${0.62 - (i / LAYERS) * 0.22}) saturate(1.15)`,
                }}
              >
                <GiftArtOnly gift={gift} size={size} still={!front} />
              </div>
            );
          })}
        </div>
        <div ref={shadow} aria-hidden className="absolute bottom-[4%] left-1/2 h-[9%] w-[60%] -translate-x-1/2 rounded-[50%] bg-black/35 blur-md" />
      </div>
      <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur">↔ Surib aylantiring</span>
    </div>
  );
}
