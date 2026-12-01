import { Audiowide, Bungee, Caveat, Comfortaa, Dancing_Script, Fredoka, Lobster, Orbitron, Pacifico, Permanent_Marker, Press_Start_2P, Righteous, Russo_One } from "next/font/google";

// Premium name fonts (self-hosted by next/font; a font file downloads only when a name uses it)
const pacifico = Pacifico({ subsets: ["latin"], weight: "400", display: "swap" });
const lobster = Lobster({ subsets: ["latin"], weight: "400", display: "swap" });
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400", display: "swap" });
const comfortaa = Comfortaa({ subsets: ["latin"], weight: ["700"], display: "swap" });
const caveat = Caveat({ subsets: ["latin"], weight: ["700"], display: "swap" });
const righteous = Righteous({ subsets: ["latin"], weight: "400", display: "swap" });
const bungee = Bungee({ subsets: ["latin"], weight: "400", display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["600"], display: "swap" });
const dancing = Dancing_Script({ subsets: ["latin"], weight: ["700"], display: "swap" });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", display: "swap" });
const orbitron = Orbitron({ subsets: ["latin"], weight: ["700"], display: "swap" });
const audiowide = Audiowide({ subsets: ["latin"], weight: "400", display: "swap" });
const russo = Russo_One({ subsets: ["latin"], weight: "400", display: "swap" });

const FONTS = { pacifico, lobster, pixel, comfortaa, caveat, righteous, bungee, fredoka, dancing, marker, orbitron, audiowide, russo } as const;

/** Extra size tweaks so every font looks about the same size */
const TWEAK: Record<string, string> = {
  pixel: "text-[0.8em] leading-relaxed",
  caveat: "text-[1.2em]",
  dancing: "text-[1.1em]",
  orbitron: "text-[0.92em] tracking-wide",
};
const SCALE: Record<string, number> = { pixel: 0.75, caveat: 1.2, dancing: 1.1, orbitron: 0.9 };

export const NAME_FONT_CLASS: Record<string, string> = Object.fromEntries([
  ["classic", ""],
  ...Object.entries(FONTS).map(([id, f]) => [id, TWEAK[id] ? `${f.className} ${TWEAK[id]}` : f.className]),
]);

/** Canvas: CSS font-family list and relative size of a name font (null — the game's own font) */
export function nameFontFamily(id: string | null | undefined): { family: string; scale: number } | null {
  const f = id ? FONTS[id as keyof typeof FONTS] : undefined;
  return f ? { family: f.style.fontFamily, scale: SCALE[id!] ?? 1 } : null;
}

/** Canvas can't trigger @font-face downloads by itself: load the fonts before drawing names */
export function preloadNameFonts(ids: Iterable<string>) {
  if (typeof document === "undefined" || !document.fonts?.load) return;
  for (const id of new Set(ids)) {
    const f = nameFontFamily(id);
    if (f) void document.fonts.load(`20px ${f.family}`).catch(() => {});
  }
}
