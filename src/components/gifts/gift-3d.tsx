"use client";

import { useEffect, useRef, useState } from "react";
import { GiftArtOnly } from "@/components/gifts/gift-visual";
import { rarityOf, type GiftArt, type GiftDef } from "@/lib/gifts";
import type { Gift3DScene } from "@/components/gifts/gift-3d-scene";
import { BareCtx } from "@/components/gifts/treasure/kit";

/** Qalinlik qatlamlari soni va oralig'i (px, size=170 uchun) */
/** Yon ko'rinishdagi transport — yupqaroq hajm va kichikroq tebranish */
const FLAT_ARTS = new Set<GiftArt>(["supercar-yellow", "supercar-red", "hypercar", "yacht", "private-jet"]);
/** Kuzovi bo'yalgan — sariq rang oltin metall emas, lak */
const PAINT_ARTS = new Set<GiftArt>(["supercar-yellow", "supercar-red", "hypercar"]);

const LAYERS = 18;
const GAP = 0.8;

/**
 * Zaxira (WebGL bo'lmasa) — sovg'aning qatlamli 3D ko'rinishi: chizma qatlamlab «qalinlashtiriladi» (old tomoni yorqin, yon qirralari to'q, orqasi — ko'zgu aksi),
 * o'zi sekin aylanadi; sichqoncha yoki barmoq bilan surib istalgan tomondan ko'rsa bo'ladi. Old tomon yoritilishi va
 * pastdagi soya aylanishga qarab o'zgaradi. «Harakatni kamaytirish» sozlamasida o'zi aylanmaydi (faqat surib).
 */
function Gift3DLayered({ gift, size = 170 }: { gift: Pick<GiftDef, "emoji" | "art">; size?: number }) {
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

/**
 * Sovg'aning haqiqiy 3D ko'rinishi (WebGL, three.js faqat shu ochilganda yuklanadi): chizma shishirilgan hajmli
 * shaklga aylanadi — yumaloq qirralar, yaltiroq lak, muhit aksi, yumshoq soya, noyoblarida uchqunlar.
 * WebGL ishlamasa — qatlamli zaxira ko'rinish.
 */
export function Gift3D({ gift, size = 170 }: { gift: GiftDef; size?: number }) {
  const src = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"load" | "ok" | "fail">("load");

  useEffect(() => {
    let cancelled = false;
    let scene: Gift3DScene | null = null;
    let ro: ResizeObserver | null = null;
    (async () => {
      try {
        const [THREE, mod, envMod] = await Promise.all([
          import("three"),
          import("@/components/gifts/gift-3d-scene"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);
        if (cancelled || !cv.current) return;
        const look = rarityOf(gift);
        const art = await mod.rasterizeGift(src.current?.querySelector("svg") ?? null, gift.emoji, mod.texSizeFor(look));
        if (cancelled || !cv.current) return;
        scene = new mod.Gift3DScene(THREE, cv.current, art, look, envMod.RoomEnvironment, { flat: !!gift.art && FLAT_ARTS.has(gift.art), paint: !!gift.art && PAINT_ARTS.has(gift.art) });
        ro = new ResizeObserver(() => scene?.resize());
        ro.observe(cv.current);
        setState("ok");
      } catch {
        if (!cancelled) setState("fail");
      }
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      scene?.dispose();
    };
  }, [gift]);

  if (state === "fail") return <Gift3DLayered gift={gift} size={size} />;
  return (
    <div className="relative select-none" style={{ width: size * 1.45, height: size * 1.3 }}>
      {/* Rasm manbai (ko'rinmaydi) */}
      <div ref={src} aria-hidden className="pointer-events-none absolute -left-[9999px] top-0 opacity-0">
        <BareCtx.Provider value>
          <GiftArtOnly gift={gift} size={256} still />
        </BareCtx.Provider>
      </div>
      <canvas
        ref={cv}
        role="img"
        aria-label="3D ko'rinish — surib aylantiring"
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      />
      {state === "load" && (
        <div className="absolute inset-0 grid place-items-center">
          <span className="animate-pulse">
            <GiftArtOnly gift={gift} size={size * 0.8} />
          </span>
        </div>
      )}
      <span className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/30 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur">↔ Surib aylantiring</span>
    </div>
  );
}
