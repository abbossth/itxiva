"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { getDeviceNewsAction, markNewsSeenAction } from "@/actions/news.actions";
import type { NewsArt, NewsItem } from "@/lib/whats-new";
import type { GameLook } from "@/lib/character/catalog";
import { LEVEL_UP_CLOSED_EVENT, OVERLAY_FREE_EVENT, claimOverlay, overlayBusy, releaseOverlay } from "@/lib/rewards-client";
import { fireConfetti, prefersReducedMotion } from "@/lib/confetti";
import { playRankUp, playWhoosh, unlockSound } from "@/lib/sound";
import { CharacterSvg } from "@/components/character/character-svg";
import { SkinPreview } from "@/components/character/skin-preview";
import { SKINS } from "@/lib/game/skins";
import { cn } from "@/lib/utils";
import { GoldCoin } from "@/components/ui/gold-coin";

/**
 * "Yangilik" e'loni: platformaga yangi imkoniyat qo'shilganda o'quvchiga kirishda bir marta slaydlar bilan
 * tushuntiriladi (ro'yxati — lib/whats-new.ts). Daraja, mukofot va mentor e'loni oynalari bilan navbat bilan chiqadi.
 */
const DEVICE_KEY = "itxiva_news_seen";
/** Shu qurilmada ko'rsatilgan e'lonlar; null — hali yuritilmagan */
function readDeviceSeen(): string[] | null {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (raw === null) return null;
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return null;
  }
}
function writeDeviceSeen(ids: string[]) {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify([...new Set(ids)].slice(-300)));
  } catch {}
}

export function WhatsNewModal({ waitForLevelUp }: { waitForLevelUp: boolean }) {
  const router = useRouter();
  const [data, setData] = useState<{ items: NewsItem[]; look: GameLook } | null>(null);
  // Bir nechta ko'rilmagan e'lon bo'lsa — bitta oynada ketma-ket (n — qaysi e'lon, i — uning slaydi)
  const [n, setN] = useState(0);
  const [i, setI] = useState(0);
  const blocked = useRef(waitForLevelUp);
  const loading = useRef(false);
  const done = useRef(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const load = useCallback(async () => {
    // «Ko'rildi» — shu qurilmada alohida (kompyuterda ko'rilgani telefonda ham chiqadi)
    if (done.current || loading.current || blocked.current || overlayBusy("news")) return;
    loading.current = true;
    try {
      const device = readDeviceSeen();
      const next = await getDeviceNewsAction(device);
      if (device === null && next.seed) writeDeviceSeen(next.seed);
      if (next.items.length > 0 && next.look && !overlayBusy("news")) {
        done.current = true;
        claimOverlay("news");
        setData({ items: next.items, look: next.look });
        setN(0);
        setI(0);
        if (!prefersReducedMotion()) void fireConfetti({ particleCount: 80, spread: 75, origin: { y: 0.3 }, zIndex: 80 });
      }
    } catch {
      // Chiqmasa ham sahifa ishlayveradi
    } finally {
      loading.current = false;
    }
  }, []);

  useEffect(() => {
    // Mentor e'loni (0,6 s) birinchi chiqsin — yangilik undan keyin
    const t = setTimeout(() => void load(), 1800);
    const onLevelClosed = () => {
      blocked.current = false;
      setTimeout(() => void load(), 900);
    };
    const onFree = () => setTimeout(() => void load(), 700);
    window.addEventListener(LEVEL_UP_CLOSED_EVENT, onLevelClosed);
    window.addEventListener(OVERLAY_FREE_EVENT, onFree);
    return () => {
      clearTimeout(t);
      window.removeEventListener(LEVEL_UP_CLOSED_EVENT, onLevelClosed);
      window.removeEventListener(OVERLAY_FREE_EVENT, onFree);
    };
  }, [load]);
  // Boshqa sahifaga o'tilganda qayta urinish (masalan, jonli o'yindan chiqqach — o'yin davomida oyna chiqmaydi)
  const pathname = usePathname();
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    const t = setTimeout(() => void load(), 800);
    return () => clearTimeout(t);
  }, [pathname, load]);

  // Yopilganda hammasi ko'rildi deb belgilanadi (e'lonlar umumiy chatda ham bor)
  const close = useCallback(
    (go?: string) => {
      if (!data) return;
      const ids = data.items.map((x) => x.id);
      setData(null);
      writeDeviceSeen([...(readDeviceSeen() ?? []), ...ids]);
      void markNewsSeenAction(ids)
        .catch(() => {})
        .finally(() => releaseOverlay("news"));
      if (go) router.push(go);
    },
    [data, router]
  );
  const nextItem = useCallback(() => {
    setN((v) => v + 1);
    setI(0);
  }, []);

  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") {
        // Oxirgi slayddan keyin — keyingi e'lon
        if (i < data.items[n].slides.length - 1) setI(i + 1);
        else if (n < data.items.length - 1) nextItem();
      }
      if (e.key === "ArrowLeft") setI(Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, close, n, i, nextItem]);

  if (!data) return null;
  const { look } = data;
  const total = data.items.length;
  const item = data.items[Math.min(n, total - 1)];
  const slide = item.slides[i];
  const last = i === item.slides.length - 1;
  const moreAfter = n < total - 1;
  const theme = themeOf(item);
  const go = (d: number) => {
    unlockSound();
    playWhoosh(0.3);
    setI((v) => Math.max(0, Math.min(item.slides.length - 1, v + d)));
  };
  const forward = () => {
    if (!last) return go(1);
    if (moreAfter) {
      unlockSound();
      playWhoosh(0.3);
      nextItem();
    }
  };
  // Telefonda barmoq bilan surib varaqlash
  const onTouchStart = (e: TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) forward();
    else if (i > 0) go(-1);
  };
  // Slayd emojisi atrofida — shu e'londagi boshqa slaydlar emojilari (nima haqida ekani bir qarashda)
  const orbit = [...new Set(item.slides.map((x) => x.emoji).filter((x): x is string => !!x && x !== slide.emoji))].slice(0, 3);

  return createPortal(
    <div className="fixed inset-0 z-[73] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="news-title">
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm animate-in fade-in" aria-hidden onClick={() => close()} />
      <div className="pointer-events-none relative flex min-h-full items-end justify-center sm:items-center sm:p-4">
        <div
          className="news-sheet-up pointer-events-auto relative w-full max-w-lg overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:rounded-3xl dark:bg-slate-900"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {/* Rasm qismi: bo'lim rangida */}
          <div className={cn("relative h-60 overflow-hidden bg-gradient-to-br sm:h-64", theme.bg)}>
            <div aria-hidden className={cn("live-rays pointer-events-none absolute left-1/2 top-[58%] h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full", theme.rays)} />
            <div aria-hidden className={cn("pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full blur-3xl", theme.blob1)} />
            <div aria-hidden className={cn("pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full blur-3xl", theme.blob2)} />
            {SPARKS.map(([l, t, d, sz], k) => (
              <span key={k} aria-hidden className="news-twinkle pointer-events-none absolute text-white/80" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${d}s`, fontSize: sz }}>
                ✦
              </span>
            ))}

            {/* Slaydlar chizig'i (hikoyalar uslubida) */}
            <div className="absolute inset-x-4 top-3 z-10 flex gap-1">
              {item.slides.map((_, k) => (
                <button key={k} type="button" aria-label={`${k + 1}-slayd`} onClick={() => setI(k)} className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/25">
                  <span className={cn("block h-full rounded-full bg-white transition-all duration-500", k <= i ? "w-full" : "w-0")} />
                </button>
              ))}
            </div>
            <div className="absolute inset-x-4 top-7 z-10 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-black text-slate-900 shadow-sm">
                <span aria-hidden>{theme.icon}</span> {item.badge}
              </span>
              <span className="rounded-full bg-black/25 px-2 py-1 text-[11px] font-bold text-white/90 backdrop-blur">{dateUz(item.date)}</span>
              {total > 1 && <span className="ml-auto mr-9 rounded-full bg-black/25 px-2 py-1 text-[11px] font-black tabular-nums text-white backdrop-blur">{n + 1} / {total}</span>}
            </div>
            <button type="button" onClick={() => close()} aria-label="Yopish" className="absolute right-3 top-6 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/25 text-white backdrop-blur hover:bg-black/45">
              <X className="h-4 w-4" />
            </button>

            <div key={`${n}-${i}`} className="live-intro-up absolute inset-x-0 bottom-0 top-14 flex items-end justify-center pb-5">
              {slide.art === "emoji" ? <EmojiHero emoji={slide.emoji ?? "✨"} orbit={orbit} ring={theme.ring} /> : <Art art={slide.art} look={look} emoji={slide.emoji} />}
            </div>
          </div>

          {/* Matn */}
          <div className="space-y-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pb-6">
            <p className={cn("text-[11px] font-black uppercase tracking-[0.18em]", theme.eyebrow)}>{item.title}</p>
            <h2 id="news-title" key={`t${n}-${i}`} className="live-intro-up text-[22px] font-black leading-tight text-slate-900 sm:text-2xl dark:text-slate-100">
              {slide.title}
            </h2>
            <div key={`p${n}-${i}`} className="live-intro-up max-h-[34vh] overflow-y-auto pr-1 sm:max-h-none" style={{ animationDelay: "80ms" }}>
              <RichText text={slide.text} dot={theme.dot} />
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {i > 0 ? (
                <button type="button" onClick={() => go(-1)} className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                  <ArrowLeft className="h-4 w-4" /> Orqaga
                </button>
              ) : (
                <button type="button" onClick={() => close()} className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                  {total > 1 ? "Hammasini ko'rdim" : "Keyinroq"}
                </button>
              )}
              {last && moreAfter ? (
                <span className="flex items-center gap-1.5">
                  {item.cta && (
                    <button type="button" onClick={() => close(item.cta!.href)} className={cn("hidden min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-sm font-bold sm:inline-flex", theme.ghost)}>
                      {item.cta.label}
                    </button>
                  )}
                  <button type="button" onClick={forward} className={cn("inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-black text-white shadow-md", theme.btn)}>
                    Keyingi yangilik <ArrowRight className="h-4 w-4" />
                  </button>
                </span>
              ) : last ? (
                <button
                  type="button"
                  onClick={() => {
                    unlockSound();
                    playRankUp();
                    close(item.cta?.href);
                  }}
                  className={cn("inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-black text-white shadow-md", theme.btn)}
                >
                  <Sparkles className="h-4 w-4" /> {item.cta?.label ?? "Tushunarli"}
                </button>
              ) : (
                <button type="button" onClick={() => go(1)} className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-black text-white dark:bg-white dark:text-slate-900">
                  Keyingisi <span className="tabular-nums opacity-60">{i + 2}/{item.slides.length}</span> <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Rasm qismidagi uchqunlar: [chap %, tepa %, kechikish s, o'lcham] */
const SPARKS: [number, number, number, number][] = [
  [8, 34, 0, 12],
  [20, 72, 0.8, 9],
  [83, 30, 0.4, 14],
  [90, 66, 1.3, 10],
  [64, 18, 1.9, 8],
  [36, 22, 1.1, 10],
];

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
function dateUz(d: string): string {
  const [, m, day] = d.split("-").map(Number);
  return m && day ? `${day}-${MONTHS[m - 1]}` : d;
}

interface Theme {
  icon: string;
  bg: string;
  rays: string;
  blob1: string;
  blob2: string;
  ring: string;
  eyebrow: string;
  dot: string;
  btn: string;
  ghost: string;
}
const THEMES: Record<string, Theme> = {
  practice: {
    icon: "📚",
    bg: "from-sky-700 via-indigo-800 to-slate-950",
    rays: "bg-[repeating-conic-gradient(rgba(125,211,252,0.13)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-sky-400/40",
    blob2: "bg-indigo-500/40",
    ring: "ring-sky-200/40",
    eyebrow: "text-sky-600 dark:text-sky-400",
    dot: "bg-sky-500",
    btn: "bg-gradient-to-r from-sky-600 to-indigo-600 shadow-sky-500/25",
    ghost: "text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-500/10",
  },
  chat: {
    icon: "💬",
    bg: "from-violet-700 via-fuchsia-800 to-slate-950",
    rays: "bg-[repeating-conic-gradient(rgba(232,121,249,0.13)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-fuchsia-400/40",
    blob2: "bg-violet-500/40",
    ring: "ring-fuchsia-200/40",
    eyebrow: "text-violet-600 dark:text-violet-400",
    dot: "bg-violet-500",
    btn: "bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-violet-500/25",
    ghost: "text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10",
  },
  premium: {
    icon: "👑",
    bg: "from-amber-500 via-orange-700 to-slate-950",
    rays: "bg-[repeating-conic-gradient(rgba(253,224,71,0.16)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-yellow-300/40",
    blob2: "bg-orange-500/40",
    ring: "ring-amber-100/50",
    eyebrow: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    btn: "bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25",
    ghost: "text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-500/10",
  },
  live: {
    icon: "🎮",
    bg: "from-rose-600 via-pink-800 to-slate-950",
    rays: "bg-[repeating-conic-gradient(rgba(251,113,133,0.14)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-rose-400/40",
    blob2: "bg-pink-500/40",
    ring: "ring-rose-200/40",
    eyebrow: "text-rose-600 dark:text-rose-400",
    dot: "bg-rose-500",
    btn: "bg-gradient-to-r from-rose-500 to-pink-600 shadow-rose-500/25",
    ghost: "text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10",
  },
  fix: {
    icon: "🛠️",
    bg: "from-emerald-600 via-teal-800 to-slate-950",
    rays: "bg-[repeating-conic-gradient(rgba(110,231,183,0.13)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-emerald-400/40",
    blob2: "bg-teal-500/40",
    ring: "ring-emerald-200/40",
    eyebrow: "text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
    btn: "bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25",
    ghost: "text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10",
  },
  base: {
    icon: "✨",
    bg: "from-indigo-950 via-slate-900 to-teal-900",
    rays: "bg-[repeating-conic-gradient(rgba(94,234,212,0.12)_0deg_10deg,transparent_10deg_24deg)]",
    blob1: "bg-teal-400/30",
    blob2: "bg-indigo-500/40",
    ring: "ring-teal-200/40",
    eyebrow: "text-teal-600 dark:text-teal-400",
    dot: "bg-teal-500",
    btn: "bg-itxiva-gradient shadow-teal-500/20",
    ghost: "text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-500/10",
  },
};
/** E'lon rangi: qaysi bo'limga olib borishi (cta) yoki belgisiga qarab */
function themeOf(item: NewsItem): Theme {
  const href = item.cta?.href ?? "";
  const b = item.badge.toLowerCase();
  if (href.startsWith("/practice") || href.startsWith("/mentor/practice") || b.includes("test")) return THEMES.practice;
  if (href.startsWith("/chat") || b.includes("chat") || b.includes("ovozli")) return THEMES.chat;
  if (href.startsWith("/premium") || b.includes("premium") || b.includes("skidka")) return THEMES.premium;
  if (href.startsWith("/live") || href.startsWith("/games") || b.includes("o'yin") || b.includes("arena")) return THEMES.live;
  if (b.includes("tuzat")) return THEMES.fix;
  return THEMES.base;
}

/** Katta emoji: shisha karta ichida suzadi, atrofida shu e'lonning boshqa emojilari */
function EmojiHero({ emoji, orbit, ring }: { emoji: string; orbit: string[]; ring: string }) {
  const spots = ["left-[-4.5rem] top-2", "right-[-4.5rem] top-6", "right-[-3rem] bottom-[-0.5rem]"];
  return (
    <div className="relative">
      {orbit.map((e, k) => (
        <span
          key={e}
          aria-hidden
          className={cn("news-bob absolute flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-2xl ring-1 backdrop-blur", ring, spots[k])}
          style={{ animationDelay: `${k * 0.5}s` }}
        >
          {e}
        </span>
      ))}
      <div className={cn("news-float flex h-32 w-32 items-center justify-center rounded-[2rem] bg-white/15 shadow-2xl ring-2 backdrop-blur-md sm:h-36 sm:w-36", ring)}>
        <span className="text-[72px] leading-none drop-shadow-lg sm:text-[80px]">{emoji}</span>
      </div>
    </div>
  );
}

/**
 * Slayd matni o'qishga qulay: birinchi gap — asosiy fikr, qolganlari — belgili ro'yxat;
 * «...» ichidagi nomlar (bo'lim, tugma) ajratib ko'rsatiladi.
 */
function RichText({ text, dot }: { text: string; dot: string }) {
  const parts = splitSentences(text);
  if (parts.length <= 2) return <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{marks(text)}</p>;
  const [lead, ...rest] = parts;
  return (
    <div className="space-y-2.5">
      <p className="text-[15px] font-medium leading-relaxed text-slate-700 dark:text-slate-200">{marks(lead)}</p>
      <ul className="space-y-1.5">
        {rest.map((t, k) => (
          <li key={k} className="flex gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", dot)} />
            <span>{marks(t)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Gaplarga bo'lish: nuqta/undov/so'roq va bo'sh joydan keyin katta harf yoki « bilan boshlansa */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+(?=[A-ZА-ЯЎҚҒҲO‘G‘«"0-9])/u)
    .map((x) => x.trim())
    .filter(Boolean);
}

function marks(t: string): ReactNode {
  const out: ReactNode[] = [];
  const re = /«([^»]{1,60})»/g;
  let at = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    if (m.index > at) out.push(t.slice(at, m.index));
    out.push(
      <b key={m.index} className="font-bold text-slate-900 dark:text-white">
        «{m[1]}»
      </b>
    );
    at = m.index + m[0].length;
  }
  if (at < t.length) out.push(t.slice(at));
  return out;
}

/** Slayd rasmi: o'quvchining o'z personaji bilan (chatdagi yangilik postida ham ishlatiladi) */
export function Art({ art, look, emoji }: { art: NewsArt; look: GameLook; emoji?: string }) {
  switch (art) {
    case "character-hello":
      return (
        <div className="flex items-end gap-4">
          <CharacterSvg look={{ ...look, hair: "spiky", head: "cap", color: 1, level: 1 }} size={90} mood="idle" className="opacity-80" />
          <CharacterSvg look={look} size={150} mood="happy" />
          <CharacterSvg look={{ ...look, hair: "long", outfit: "hoodie", color: 4, eyes: "happy", level: 1 }} size={90} mood="idle" className="opacity-80" />
        </div>
      );
    case "character-levels":
      return (
        <div className="flex items-end gap-1 sm:gap-3">
          {[1, 4, 7, 10].map((lvl, k) => (
            <div key={lvl} className="flex flex-col items-center">
              <CharacterSvg look={{ ...look, level: lvl, power: Math.min(5, k * 2) }} size={58 + k * 14} mood={k === 3 ? "happy" : "idle"} />
              <span className="mt-1 rounded-full bg-white/15 px-2 text-[11px] font-black text-white">{lvl}-daraja</span>
            </div>
          ))}
        </div>
      );
    case "character-shop":
      return (
        <div className="flex items-end gap-3">
          <div className="mb-6 grid grid-cols-2 gap-1.5">
            {["🗡️", "🦸", "👑", "🐱"].map((e) => (
              <span key={e} className="live-chest-idle flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-2xl ring-1 ring-white/15">
                {e}
              </span>
            ))}
          </div>
          <CharacterSvg look={{ ...look, level: Math.max(look.level, 6), back: "cape", hand: "sword", head: "crown", pet: "cat", power: 4 }} size={150} mood="happy" />
          <span className="mb-10 rounded-full bg-amber-400 px-3 py-1 text-sm font-black text-slate-950"><GoldCoin /> → ⚡</span>
        </div>
      );
    case "character-games":
      return (
        <div className="relative h-44 w-[22rem] overflow-hidden rounded-2xl bg-[#1f2937] ring-1 ring-white/10">
          <div className="adv-road absolute inset-x-0 top-1/2 h-[3px] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.35)_0_48px,transparent_48px_96px)]" />
          <div className="absolute right-4 top-0 h-full w-3 bg-[repeating-conic-gradient(#fff_0_25%,#111_0_50%)] bg-[length:12px_12px]" />
          <div className="absolute bottom-3 left-[38%]">
            <CharacterSvg look={look} size={70} mood="run" pedestal={false} />
          </div>
          <div className="absolute bottom-16 left-[14%] opacity-80">
            <CharacterSvg look={{ ...look, color: 2, hair: "bun", skin: "tan", level: 1, power: 0 }} size={52} mood="run" pedestal={false} />
          </div>
          <span className="absolute left-3 top-2 text-xs font-black text-white/70">🏁 Robot poyga</span>
        </div>
      );
    case "character-prizes":
      return (
        <div className="flex items-end gap-4">
          <span className="live-chest mb-6 text-7xl">🎁</span>
          <CharacterSvg look={{ ...look, back: "wings", power: Math.max(look.power, 3) }} size={140} mood="happy" />
          <span className="mb-8 text-5xl">🎡</span>
        </div>
      );
    case "emotes":
      return (
        <div className="flex items-end gap-2">
          <CharacterSvg look={{ ...look, level: 1 }} size={90} emote="wave" pedestal={false} />
          <CharacterSvg look={look} size={140} emote="kiss" />
          <CharacterSvg look={{ ...look, level: 1 }} size={90} emote="jump" pedestal={false} />
        </div>
      );
    case "games":
      return (
        <div className="flex items-end gap-3">
          <div className="mb-4 flex flex-col items-center rounded-2xl bg-emerald-500/20 p-2 ring-1 ring-emerald-300/40">
            <CharacterSvg look={{ ...look, level: 1 }} size={70} mood="run" pedestal={false} />
            <span className="text-[10px] font-black text-emerald-200">Yashil zona</span>
          </div>
          <CharacterSvg look={look} size={130} emote="karate" />
          <div className="mb-4 flex flex-col items-center rounded-2xl bg-violet-500/20 p-2 ring-1 ring-violet-300/40">
            <span className="text-4xl">🚀</span>
            <CharacterSvg look={look} size={34} headOnly />
            <span className="text-[10px] font-black text-violet-200">Galaktika</span>
          </div>
        </div>
      );
    case "boosters":
      return (
        <div className="flex items-end gap-4">
          <CharacterSvg look={look} size={120} mood="happy" />
          <div className="mb-6 grid gap-2">
            {[
              ["✂️", "50/50"],
              ["⚡", "×2 ochko"],
              ["🛡️", "Qalqon"],
            ].map(([i, n]) => (
              <span key={n} className="live-pop inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1.5 text-sm font-black text-white shadow-lg">
                <span className="text-xl">{i}</span>
                {n}
              </span>
            ))}
          </div>
        </div>
      );
    case "xp-penalty":
      return (
        <div className="flex items-end gap-4">
          <CharacterSvg look={look} size={130} mood="sad" />
          <div className="mb-8 flex flex-col gap-2">
            <span className="rounded-2xl bg-rose-600 px-4 py-2 font-mono text-2xl font-black text-white shadow-lg">−10 <GoldCoin /></span>
            <span className="rounded-2xl bg-violet-600 px-4 py-2 font-mono text-2xl font-black text-white shadow-lg">−10 XP</span>
          </div>
        </div>
      );
    case "skins":
      return (
        <div className="flex items-end gap-2">
          {SKINS.map((sk, i) => (
            <SkinPreview key={sk.id} look={{ ...look, costume: sk.id, level: 1, power: 0 }} rarity={sk.rarity} size={i === SKINS.length - 1 ? 96 : 66} play={i === SKINS.length - 1} />
          ))}
        </div>
      );
    default:
      return <span className="text-8xl">{emoji ?? "✨"}</span>;
  }
}
