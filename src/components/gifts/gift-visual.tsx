import { useId, type ReactNode } from "react";
import { TREASURE_ART } from "@/components/gifts/treasure";
import { cn } from "@/lib/utils";
import { rarityOf, type GiftArt, type GiftDef } from "@/lib/gifts";

// Sovg'a ko'rinishi: qimmat sovg'alar — maxsus chizilgan SVG (oltin gradiyentlar, uchqunlar, qor, olov),
// qolganlari — emoji. Nodirlik bo'yicha orqa nur: nodir — moviy, epik — binafsha, afsonaviy — oltin + aylanuvchi nur va yaltirash.
// Animatsiyalar faqat CSS (globals.css: gift-*), «harakatni kamaytirish» sozlamasida to'xtaydi.

const GLOW = {
  common: "",
  rare: "bg-[radial-gradient(circle,rgba(56,189,248,0.35),transparent_65%)]",
  epic: "bg-[radial-gradient(circle,rgba(192,132,252,0.45),transparent_65%)]",
  legendary: "bg-[radial-gradient(circle,rgba(251,191,36,0.55),transparent_62%)]",
  mythic: "bg-[radial-gradient(circle,rgba(244,63,94,0.55),rgba(168,85,247,0.35)_45%,transparent_68%)]",
} as const;

export function GiftVisual({ gift, size = 56, still = false, className }: { gift: Pick<GiftDef, "emoji" | "art" | "rarity">; size?: number; still?: boolean; className?: string }) {
  const rarity = rarityOf(gift as GiftDef);
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: size, height: size }} aria-hidden>
      {rarity !== "common" && <span className={cn("absolute -inset-[18%] rounded-full", GLOW[rarity], !still && "gift-pulse")} />}
      {rarity === "mythic" && !still && (
        <span className="gift-rays gift-hue absolute -inset-[26%] rounded-full opacity-70 [background:conic-gradient(from_0deg,transparent_0_6%,rgba(244,63,94,0.55)_9%,transparent_12%_22%,rgba(253,224,71,0.6)_25%,transparent_28%_47%,rgba(168,85,247,0.55)_50%,transparent_53%_72%,rgba(34,211,238,0.5)_75%,transparent_78%)] [mask-image:radial-gradient(circle,black_28%,transparent_70%)]" />
      )}
      {rarity === "legendary" && !still && (
        <span className="gift-rays absolute -inset-[22%] rounded-full opacity-60 [background:conic-gradient(from_0deg,transparent_0_8%,rgba(253,224,71,0.5)_10%,transparent_12%_33%,rgba(253,224,71,0.5)_35%,transparent_37%_58%,rgba(253,224,71,0.5)_60%,transparent_62%_83%,rgba(253,224,71,0.5)_85%,transparent_87%)] [mask-image:radial-gradient(circle,black_30%,transparent_70%)]" />
      )}
      <span className={cn("relative grid h-full w-full place-items-center", !still && "gift-float")}>
        {gift.art ? <Art art={gift.art} still={still} /> : <span className="leading-none drop-shadow-sm" style={{ fontSize: size * 0.78 }}>{gift.emoji}</span>}
      </span>
      {(rarity === "legendary" || rarity === "mythic") && !still && <Sparkles />}
    </span>
  );
}

/** Faqat sovg'aning o'zi (nur, uchqun, tebranishsiz) — 3D ko'rinish qatlamlari uchun */
export function GiftArtOnly({ gift, size, still = true }: { gift: Pick<GiftDef, "emoji" | "art">; size: number; still?: boolean }) {
  return (
    <span className="grid place-items-center" style={{ width: size, height: size }} aria-hidden>
      {gift.art ? <Art art={gift.art} still={still} /> : <span className="leading-none" style={{ fontSize: size * 0.78 }}>{gift.emoji}</span>}
    </span>
  );
}

/** Afsonaviy sovg'a atrofida miltillovchi uchqunlar */
function Sparkles() {
  const pts = [
    [8, 18, 0],
    [86, 12, 0.6],
    [92, 70, 1.2],
    [12, 82, 1.8],
    [50, -4, 0.9],
  ];
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[10%] h-[120%] w-[120%] overflow-visible">
      {pts.map(([x, y, d], i) => (
        <path key={i} className="gift-twinkle" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }} d={`M${x} ${y - 6}L${x + 1.6} ${y - 1.6}L${x + 6} ${y}L${x + 1.6} ${y + 1.6}L${x} ${y + 6}L${x - 1.6} ${y + 1.6}L${x - 6} ${y}L${x - 1.6} ${y - 1.6}Z`} fill="#fef9c3" />
      ))}
    </svg>
  );
}

/** Oltin gradiyent va yaltirash chizig'i uchun umumiy defs */
function Gold({ id, from = "#fef3c7", mid = "#fbbf24", to = "#b45309" }: { id: string; from?: string; mid?: string; to?: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="0.45" stopColor={mid} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
}

function Svg({ children, still, shineClip }: { children: ReactNode; still: boolean; shineClip?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible drop-shadow-[0_3px_6px_rgba(0,0,0,0.25)]">
      {children}
      {/* Ustidan o'tadigan yaltirash */}
      {shineClip && !still && (
        <g clipPath={`url(#${shineClip})`}>
          <rect className="gift-shine" x="-60" y="-10" width="28" height="130" fill={`url(#shine-${uid})`} transform="skewX(-20)" />
        </g>
      )}
      <defs>
        <linearGradient id={`shine-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Art({ art, still }: { art: GiftArt; still: boolean }) {
  const u = useId().replace(/:/g, "");
  const g = (n: string) => `${n}-${u}`;
  const Treasure = TREASURE_ART[art];
  if (Treasure) return <Treasure still={still} />;
  switch (art) {
    case "chess-knight":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M30 80 C30 70 36 62 40 54 C34 56 28 58 22 56 C16 54 16 48 20 44 L32 30 C34 22 40 14 50 12 L52 6 L58 14 C70 20 76 32 74 48 C72 60 68 68 70 80 Z" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="90" rx="30" ry="6" fill="#1c1917" opacity="0.35" />
          <rect x="22" y="80" width="56" height="10" rx="4" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" />
          <path d="M30 80 C30 70 36 62 40 54 C34 56 28 58 22 56 C16 54 16 48 20 44 L32 30 C34 22 40 14 50 12 L52 6 L58 14 C70 20 76 32 74 48 C72 60 68 68 70 80 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Yol */}
          <path d="M58 14 C66 22 70 34 68 48 C67 58 64 66 64 78" fill="none" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
          <circle cx="40" cy="30" r="3" fill="#1c1917" />
          <circle cx="39" cy="29" r="1" fill="#fff" />
          <path d="M24 48 L29 46" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );
    case "chess-queen":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("p")} x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0" stopColor="#f5d0fe" />
              <stop offset="0.5" stopColor="#a855f7" />
              <stop offset="1" stopColor="#581c87" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M28 26 L36 40 L42 22 L50 38 L58 22 L64 40 L72 26 L66 54 C62 60 60 68 62 78 L38 78 C40 68 38 60 34 54 Z" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="91" rx="28" ry="5" fill="#1c1917" opacity="0.3" />
          <rect x="24" y="78" width="52" height="10" rx="4" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" />
          <path d="M28 26 L36 40 L42 22 L50 38 L58 22 L64 40 L72 26 L66 54 C62 60 60 68 62 78 L38 78 C40 68 38 60 34 54 Z" fill={`url(#${g("p")})`} stroke="#3b0764" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="32" y="52" width="36" height="6" rx="3" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
          {[28, 42, 58, 72].map((x, i) => (
            <circle key={i} cx={x} cy={i === 0 || i === 3 ? 25 : 21} r="4" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
          ))}
          <circle cx="50" cy="12" r="5" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
        </Svg>
      );
    case "snow-globe":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <radialGradient id={g("glass")} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#e0f2fe" />
              <stop offset="0.6" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#1e3a8a" />
            </radialGradient>
            <linearGradient id={g("wood")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#b45309" />
              <stop offset="1" stopColor="#451a03" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <circle cx="50" cy="44" r="34" />
            </clipPath>
          </defs>
          <circle cx="50" cy="44" r="34" fill={`url(#${g("glass")})`} stroke="#bae6fd" strokeWidth="2" />
          <g clipPath={`url(#${g("clip")})`}>
            <ellipse cx="50" cy="74" rx="36" ry="10" fill="#f8fafc" />
            {/* Archa */}
            <path d="M50 30 L62 50 L56 50 L66 64 L34 64 L44 50 L38 50 Z" fill="#15803d" stroke="#14532d" strokeWidth="1" />
            <rect x="47" y="64" width="6" height="6" fill="#78350f" />
            <path d="M50 24 l1.8 3.8 4 .4 -3 2.8 .9 4 -3.7-2 -3.7 2 .9-4 -3-2.8 4-.4z" fill="#fde047" />
            <circle cx="46" cy="52" r="1.6" fill="#ef4444" />
            <circle cx="55" cy="58" r="1.6" fill="#facc15" />
            <circle cx="44" cy="61" r="1.6" fill="#3b82f6" />
            {/* Qor */}
            {[
              [24, 0],
              [36, 1.2],
              [58, 0.6],
              [70, 1.8],
              [80, 0.3],
              [30, 2.2],
              [64, 2.6],
              [46, 1.6],
            ].map(([x, d], i) => (
              <circle key={i} className={still ? undefined : "gift-snow"} style={{ animationDelay: `${d}s` }} cx={x} cy={16 + (i % 3) * 10} r={i % 2 ? 1.6 : 1.1} fill="#fff" />
            ))}
          </g>
          <ellipse cx="38" cy="28" rx="9" ry="5" fill="#fff" opacity="0.45" transform="rotate(-30 38 28)" />
          <path d="M22 76 L78 76 L84 92 L16 92 Z" fill={`url(#${g("wood")})`} stroke="#451a03" strokeWidth="1.2" />
          <rect x="30" y="82" width="40" height="5" rx="2" fill="#fbbf24" />
        </Svg>
      );
    case "gold-box":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <linearGradient id={g("rib")} x1="0" x2="1">
              <stop offset="0" stopColor="#991b1b" />
              <stop offset="0.5" stopColor="#ef4444" />
              <stop offset="1" stopColor="#991b1b" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <rect x="18" y="38" width="64" height="16" rx="3" />
              <rect x="22" y="52" width="56" height="38" rx="3" />
            </clipPath>
          </defs>
          <rect x="22" y="52" width="56" height="38" rx="3" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" />
          <rect x="18" y="38" width="64" height="16" rx="3" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" />
          <rect x="45" y="38" width="10" height="52" fill={`url(#${g("rib")})`} />
          {/* Kamon */}
          <path d="M50 38 C40 22 24 24 28 34 C30 40 42 40 50 38 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
          <path d="M50 38 C60 22 76 24 72 34 C70 40 58 40 50 38 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.4" />
          <circle cx="50" cy="37" r="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
          {[
            [30, 66],
            [68, 76],
            [32, 82],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 4}l1.2 2.8 2.8 1.2 -2.8 1.2 -1.2 2.8 -1.2-2.8 -2.8-1.2 2.8-1.2z`} fill="#fffbeb" />
          ))}
        </Svg>
      );
    case "fireworks":
      return (
        <Svg still={still}>
          {[
            { cx: 34, cy: 36, r: 22, c: "#f472b6", d: 0 },
            { cx: 68, cy: 30, r: 18, c: "#facc15", d: 0.5 },
            { cx: 58, cy: 66, r: 20, c: "#38bdf8", d: 1 },
          ].map((b, i) => (
            <g key={i} className={still ? undefined : "gift-burst"} style={{ animationDelay: `${b.d}s`, transformOrigin: `${b.cx}px ${b.cy}px` }}>
              {Array.from({ length: 12 }, (_, k) => {
                const a = (k / 12) * Math.PI * 2;
                return (
                  <g key={k}>
                    <line x1={b.cx + Math.cos(a) * b.r * 0.3} y1={b.cy + Math.sin(a) * b.r * 0.3} x2={b.cx + Math.cos(a) * b.r} y2={b.cy + Math.sin(a) * b.r} stroke={b.c} strokeWidth="2.2" strokeLinecap="round" />
                    <circle cx={b.cx + Math.cos(a) * (b.r + 3)} cy={b.cy + Math.sin(a) * (b.r + 3)} r="1.6" fill="#fff" />
                  </g>
                );
              })}
              <circle cx={b.cx} cy={b.cy} r="3" fill="#fff" />
            </g>
          ))}
        </Svg>
      );
    case "royal-cake":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("pink")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fbcfe8" />
              <stop offset="1" stopColor="#db2777" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <rect x="14" y="66" width="72" height="22" rx="4" />
              <rect x="22" y="48" width="56" height="20" rx="4" />
              <rect x="31" y="32" width="38" height="18" rx="4" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="91" rx="40" ry="5" fill={`url(#${g("gold")})`} />
          <rect x="14" y="66" width="72" height="22" rx="4" fill={`url(#${g("pink")})`} stroke="#831843" strokeWidth="1.4" />
          <rect x="22" y="48" width="56" height="20" rx="4" fill="#fdf2f8" stroke="#831843" strokeWidth="1.4" />
          <rect x="31" y="32" width="38" height="18" rx="4" fill={`url(#${g("pink")})`} stroke="#831843" strokeWidth="1.4" />
          {/* Krem to'lqinlari */}
          <path d="M14 70 q4.5 6 9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0" fill="none" stroke="#fff" strokeWidth="2.4" />
          <path d="M31 36 q4.75 5 9.5 0 t9.5 0 t9.5 0 t9.5 0" fill="none" stroke="#fff" strokeWidth="2" />
          {[24, 36, 50, 64, 76].map((x, i) => (
            <circle key={i} cx={x} cy="58" r="2.2" fill={["#ef4444", "#3b82f6", "#facc15", "#22c55e", "#a855f7"][i]} />
          ))}
          {/* Shamlar */}
          {[40, 50, 60].map((x, i) => (
            <g key={i}>
              <rect x={x - 2} y="18" width="4" height="14" rx="1" fill={["#38bdf8", "#facc15", "#a3e635"][i]} stroke="#334155" strokeWidth="0.6" />
              <path className={still ? undefined : "gift-flicker"} style={{ animationDelay: `${i * 0.2}s`, transformOrigin: `${x}px 17px` }} d={`M${x} 8 C${x + 4} 12 ${x + 3} 17 ${x} 17 C${x - 3} 17 ${x - 4} 12 ${x} 8 Z`} fill="#fb923c" />
              <path d={`M${x} 12 C${x + 1.6} 14 ${x + 1.4} 16.5 ${x} 16.5 C${x - 1.4} 16.5 ${x - 1.6} 14 ${x} 12 Z`} fill="#fef08a" />
            </g>
          ))}
        </Svg>
      );
    case "party-crown":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("pg")} x1="0" y1="0" x2="0.5" y2="1">
              <stop offset="0" stopColor="#fde68a" />
              <stop offset="0.5" stopColor="#f472b6" />
              <stop offset="1" stopColor="#9d174d" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M12 76 L16 30 L34 50 L50 18 L66 50 L84 30 L88 76 Z" />
            </clipPath>
          </defs>
          <path d="M12 76 L16 30 L34 50 L50 18 L66 50 L84 30 L88 76 Z" fill={`url(#${g("pg")})`} stroke="#831843" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="10" y="72" width="80" height="14" rx="5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.4" />
          {[16, 50, 84].map((x, i) => (
            <circle key={i} cx={x} cy={i === 1 ? 16 : 28} r="5" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
          ))}
          {/* Konfetti */}
          {[
            [26, 62, "#22d3ee"],
            [40, 56, "#facc15"],
            [58, 62, "#a3e635"],
            [72, 56, "#fff"],
            [50, 42, "#fff"],
          ].map(([x, y, c], i) => (
            <rect key={i} x={Number(x)} y={Number(y)} width="5" height="2.4" rx="1" fill={String(c)} transform={`rotate(${i * 37} ${x} ${y})`} />
          ))}
          <text x="50" y="83" textAnchor="middle" fontSize="8" fontWeight="900" fontFamily="system-ui, sans-serif" fill="#7c2d12">
            TABRIKLAYMAN
          </text>
        </Svg>
      );
    case "rose":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <radialGradient id={g("petal")} cx="0.4" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#fecdd3" />
              <stop offset="0.45" stopColor="#f43f5e" />
              <stop offset="1" stopColor="#881337" />
            </radialGradient>
            <linearGradient id={g("leaf")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#86efac" />
              <stop offset="1" stopColor="#15803d" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M26 30 C24 12 76 12 74 30 C84 44 72 60 50 60 C28 60 16 44 26 30 Z" />
            </clipPath>
          </defs>
          <path d="M50 56 C47 68 53 78 50 95" fill="none" stroke="#166534" strokeWidth="4" strokeLinecap="round" />
          <path d="M49 72 C38 63 27 66 22 73 C33 81 43 79 49 72 Z" fill={`url(#${g("leaf")})`} stroke="#14532d" strokeWidth="1" />
          <path d="M51 83 C62 74 73 76 78 82 C69 90 58 89 51 83 Z" fill={`url(#${g("leaf")})`} stroke="#14532d" strokeWidth="1" />
          <path d="M37 73 L45 73 M61 82 L70 81" stroke="#bbf7d0" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
          {/* Gul: orqa, yon va old gulbarglar */}
          <path d="M27 32 C24 16 40 7 50 14 C60 7 76 16 73 32 Z" fill="#9f1239" stroke="#881337" strokeWidth="1.2" />
          <path d="M26 30 C16 44 28 60 47 59 C36 51 32 41 35 30 Z" fill={`url(#${g("petal")})`} stroke="#881337" strokeWidth="1.2" />
          <path d="M74 30 C84 44 72 60 53 59 C64 51 68 41 65 30 Z" fill={`url(#${g("petal")})`} stroke="#881337" strokeWidth="1.2" />
          <ellipse cx="50" cy="28" rx="17" ry="8" fill="#be123c" stroke="#881337" strokeWidth="1.2" />
          <path d="M50 23 C57 23 59 29 53 31 C48 33 44 29 47 26.5 C49 25 52 26.5 51 28.5" fill="none" stroke="#881337" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M33 29 C33 50 44 59 50 59 C56 59 67 50 67 29 C60 37 40 37 33 29 Z" fill={`url(#${g("petal")})`} stroke="#881337" strokeWidth="1.4" />
          <path d="M38 36 C39 46 43 52 47 55" fill="none" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          <circle cx="62" cy="42" r="2.2" fill="#fff" opacity="0.85" />
        </Svg>
      );
    case "juice":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("front")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fde68a" />
              <stop offset="0.5" stopColor="#fb923c" />
              <stop offset="1" stopColor="#ea580c" />
            </linearGradient>
            <radialGradient id={g("fruit")} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fed7aa" />
              <stop offset="1" stopColor="#f97316" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <rect x="26" y="30" width="36" height="60" rx="3" />
            </clipPath>
          </defs>
          {/* Somoncha */}
          <path d="M55 30 L55 14 L66 5" fill="none" stroke="#f472b6" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M55 26 L55 22 M55 18 L57 14" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          {/* Quti: yon va ust tomoni */}
          <path d="M62 30 L74 23 L74 83 L62 90 Z" fill="#c2410c" stroke="#7c2d12" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M26 30 L38 23 L74 23 L62 30 Z" fill="#fdba74" stroke="#7c2d12" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="26" y="30" width="36" height="60" rx="3" fill={`url(#${g("front")})`} stroke="#7c2d12" strokeWidth="1.4" />
          {/* Yorliq: apelsin bo'lagi */}
          <rect x="30" y="50" width="28" height="30" rx="4" fill="#fff7ed" opacity="0.9" />
          <circle cx="44" cy="63" r="9" fill={`url(#${g("fruit")})`} stroke="#c2410c" strokeWidth="1" />
          {[0, 60, 120].map((a) => (
            <path key={a} d="M44 55 L44 71" stroke="#fff7ed" strokeWidth="1.2" transform={`rotate(${a} 44 63)`} />
          ))}
          <path d="M44 54 C47 49 52 49 54 51 C51 54 47 55 44 54 Z" fill="#22c55e" />
          <rect x="34" y="74" width="20" height="3" rx="1.5" fill="#fdba74" />
          <rect x="29" y="34" width="4" height="50" rx="2" fill="#fff" opacity="0.35" />
        </Svg>
      );
    case "chocolate":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("choc")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#a16207" />
              <stop offset="0.5" stopColor="#78350f" />
              <stop offset="1" stopColor="#451a03" />
            </linearGradient>
            <linearGradient id={g("wrap")} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#7e22ce" />
              <stop offset="0.5" stopColor="#c026d3" />
              <stop offset="1" stopColor="#7e22ce" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <rect x="24" y="12" width="52" height="80" rx="4" />
            </clipPath>
          </defs>
          <g transform="rotate(-8 50 52)">
            {/* Ochilgan shokolad bo'laklari */}
            <rect x="26" y="12" width="48" height="46" rx="4" fill={`url(#${g("choc")})`} stroke="#291000" strokeWidth="1.4" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <g key={`${r}${c}`}>
                  <rect x={29 + c * 15} y={15 + r * 14} width="12.5" height="11.5" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="1" />
                  <path d={`M${30.5 + c * 15} ${24.5 + r * 14} L${30.5 + c * 15} ${16.5 + r * 14} L${40 + c * 15} ${16.5 + r * 14}`} fill="none" stroke="#d97706" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
                </g>
              ))
            )}
            {/* Oltin folga */}
            <path d="M23 52 L29 47 L35 53 L41 46 L47 53 L53 46 L59 53 L65 46 L71 52 L77 47 L77 58 L23 58 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" strokeLinejoin="round" />
            {/* O'ram */}
            <rect x="23" y="56" width="54" height="36" rx="3" fill={`url(#${g("wrap")})`} stroke="#3b0764" strokeWidth="1.4" />
            <rect x="23" y="62" width="54" height="3" fill={`url(#${g("gold")})`} />
            <rect x="23" y="84" width="54" height="3" fill={`url(#${g("gold")})`} />
            <path d="M50 81 C40 74 40 67 45 67 C48 67 50 70 50 71 C50 70 52 67 55 67 C60 67 60 74 50 81 Z" fill="#fda4af" stroke="#fff" strokeWidth="1.2" />
          </g>
        </Svg>
      );
    case "star":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} from="#fef9c3" mid="#facc15" to="#ca8a04" />
            <clipPath id={g("clip")}>
              <path d="M50 10 L60.6 37.4 L89.9 39 L67.1 57.6 L74.7 86 L50 70 L25.3 86 L32.9 57.6 L10.1 39 L39.4 37.4 Z" />
            </clipPath>
          </defs>
          <path d="M50 10 L60.6 37.4 L89.9 39 L67.1 57.6 L74.7 86 L50 70 L25.3 86 L32.9 57.6 L10.1 39 L39.4 37.4 Z" fill={`url(#${g("gold")})`} stroke="#a16207" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M50 22 L57.6 41 L78 42.4 L62.2 55.4 L67.4 75.2 L50 64 L32.6 75.2 L37.8 55.4 L22 42.4 L42.4 41 Z" fill="#fde047" opacity="0.7" strokeLinejoin="round" />
          {/* Yuzcha */}
          <ellipse cx="43" cy="49" rx="2.8" ry="3.6" fill="#422006" />
          <ellipse cx="57" cy="49" rx="2.8" ry="3.6" fill="#422006" />
          <circle cx="44" cy="47.6" r="1" fill="#fff" />
          <circle cx="58" cy="47.6" r="1" fill="#fff" />
          <path d="M44 57 Q50 62.5 56 57" fill="none" stroke="#422006" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="37" cy="56" rx="3.4" ry="2" fill="#fb923c" opacity="0.6" />
          <ellipse cx="63" cy="56" rx="3.4" ry="2" fill="#fb923c" opacity="0.6" />
          <path d="M46 20 L49 14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
        </Svg>
      );
    case "teddy":
      return (
        <Svg still={still}>
          <defs>
            <radialGradient id={g("fur")} cx="0.4" cy="0.35" r="0.75">
              <stop offset="0" stopColor="#e7b98a" />
              <stop offset="0.6" stopColor="#b7773f" />
              <stop offset="1" stopColor="#7c4a1e" />
            </radialGradient>
          </defs>
          {/* Tana */}
          <ellipse cx="50" cy="74" rx="21" ry="19" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.4" />
          <ellipse cx="50" cy="77" rx="12" ry="11" fill="#f3d9b8" />
          <ellipse cx="27" cy="68" rx="7" ry="10" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" transform="rotate(25 27 68)" />
          <ellipse cx="73" cy="68" rx="7" ry="10" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" transform="rotate(-25 73 68)" />
          <circle cx="36" cy="90" r="8" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" />
          <circle cx="64" cy="90" r="8" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" />
          <circle cx="36" cy="91" r="4" fill="#f3d9b8" />
          <circle cx="64" cy="91" r="4" fill="#f3d9b8" />
          {/* Bosh */}
          <circle cx="32" cy="22" r="9" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" />
          <circle cx="68" cy="22" r="9" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.2" />
          <circle cx="32" cy="22" r="4.5" fill="#f3d9b8" />
          <circle cx="68" cy="22" r="4.5" fill="#f3d9b8" />
          <circle cx="50" cy="38" r="21" fill={`url(#${g("fur")})`} stroke="#5b3413" strokeWidth="1.4" />
          <ellipse cx="50" cy="46" rx="10" ry="7.5" fill="#f3d9b8" />
          <ellipse cx="50" cy="42.5" rx="4" ry="3" fill="#3b1d08" />
          <path d="M50 45.5 L50 49 M46 50 Q50 53 54 50" fill="none" stroke="#3b1d08" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="42" cy="34" r="2.8" fill="#1c1006" />
          <circle cx="58" cy="34" r="2.8" fill="#1c1006" />
          <circle cx="43" cy="33" r="0.9" fill="#fff" />
          <circle cx="59" cy="33" r="0.9" fill="#fff" />
          <ellipse cx="36" cy="44" rx="3" ry="1.8" fill="#f87171" opacity="0.45" />
          <ellipse cx="64" cy="44" rx="3" ry="1.8" fill="#f87171" opacity="0.45" />
          {/* Kapalak bog'ich */}
          <path d="M50 60 L39 54 L39 66 Z M50 60 L61 54 L61 66 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="50" cy="60" r="3.2" fill="#be123c" stroke="#881337" strokeWidth="1" />
        </Svg>
      );
    case "cake":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("sponge")} x1="0" x2="1">
              <stop offset="0" stopColor="#fcd34d" />
              <stop offset="0.5" stopColor="#fef3c7" />
              <stop offset="1" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id={g("cream")} x1="0" x2="1">
              <stop offset="0" stopColor="#f9a8d4" />
              <stop offset="0.5" stopColor="#fce7f3" />
              <stop offset="1" stopColor="#ec4899" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M20 50 L80 50 L80 82 C80 92 20 92 20 82 Z" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="86" rx="40" ry="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
          {/* Pishiriq */}
          <path d="M20 50 L80 50 L80 82 C80 92 20 92 20 82 Z" fill={`url(#${g("sponge")})`} stroke="#92400e" strokeWidth="1.4" />
          <path d="M20 68 C20 76 80 76 80 68" fill="none" stroke="#ec4899" strokeWidth="3" />
          {/* Krem va oqimlar */}
          <path d="M20 50 C20 40 80 40 80 50 L80 54 C77 54 77 62 74 62 C71 62 71 55 67 55 C63 55 64 64 60 64 C56 64 56 56 52 56 C48 56 48 62 44 62 C40 62 41 55 37 55 C33 55 33 60 29 60 C25 60 25 54 20 54 Z" fill={`url(#${g("cream")})`} stroke="#be185d" strokeWidth="1.2" strokeLinejoin="round" />
          <ellipse cx="50" cy="47" rx="27" ry="5" fill="#fdf2f8" opacity="0.8" />
          {/* Sepkilar */}
          {[[30, 47, "#22d3ee"], [40, 44, "#a3e635"], [60, 44, "#facc15"], [70, 47, "#a78bfa"], [36, 49, "#fb7185"], [64, 49, "#38bdf8"]].map(([x, y, c], i) => (
            <rect key={i} x={Number(x)} y={Number(y)} width="4" height="1.6" rx="0.8" fill={String(c)} transform={`rotate(${i * 35} ${Number(x) + 2} ${Number(y)})`} />
          ))}
          {/* Qulupnay */}
          <path d="M58 40 C58 34 66 34 66 40 C66 45 62 48 62 48 C62 48 58 45 58 40 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <path d="M59 35 L62 33 L65 35" fill="none" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" />
          {/* Sham */}
          <rect x="45" y="22" width="6" height="22" rx="1.5" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1" />
          <path d="M45 28 L51 25 M45 34 L51 31 M45 40 L51 37" stroke="#fff" strokeWidth="1.6" />
          <path className={still ? undefined : "gift-flicker"} style={{ transformOrigin: "48px 21px" }} d="M48 8 C53 13 52 21 48 21 C44 21 43 13 48 8 Z" fill="#fb923c" />
          <path d="M48 13 C50 16 50 20 48 20 C46 20 46 16 48 13 Z" fill="#fef08a" />
        </Svg>
      );
    case "rocket":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("body")} x1="0" x2="1">
              <stop offset="0" stopColor="#94a3b8" />
              <stop offset="0.4" stopColor="#f8fafc" />
              <stop offset="1" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id={g("fire")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fef08a" />
              <stop offset="0.5" stopColor="#fb923c" />
              <stop offset="1" stopColor="#dc2626" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={g("glass")} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#e0f2fe" />
              <stop offset="1" stopColor="#0369a1" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <path d="M50 6 C63 18 67 38 64 64 L36 64 C33 38 37 18 50 6 Z" />
            </clipPath>
          </defs>
          <g transform="rotate(30 50 50)">
            {/* Olov */}
            <path className={still ? undefined : "gift-flicker"} style={{ transformOrigin: "50px 68px" }} d="M40 68 C40 80 45 88 50 98 C55 88 60 80 60 68 Z" fill={`url(#${g("fire")})`} />
            {/* Qanotlar */}
            <path d="M37 44 L22 64 L24 72 L37 64 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M63 44 L78 64 L76 72 L63 64 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="40" y="63" width="20" height="7" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1" />
            {/* Korpus */}
            <path d="M50 6 C63 18 67 38 64 64 L36 64 C33 38 37 18 50 6 Z" fill={`url(#${g("body")})`} stroke="#334155" strokeWidth="1.5" />
            <path d="M50 6 C56 11 60 17 62 24 L38 24 C40 17 44 11 50 6 Z" fill="#e11d48" stroke="#881337" strokeWidth="1.2" />
            <circle cx="50" cy="38" r="8" fill={`url(#${g("glass")})`} stroke="#334155" strokeWidth="2.4" />
            <circle cx="47.5" cy="35.5" r="2.2" fill="#fff" opacity="0.8" />
            <path d="M50 64 L50 48" stroke="#e11d48" strokeWidth="3" />
          </g>
          <circle cx="16" cy="22" r="1.6" fill="#fde68a" />
          <circle cx="84" cy="80" r="1.2" fill="#fde68a" />
          <circle cx="12" cy="56" r="1" fill="#fde68a" />
        </Svg>
      );
    case "trophy":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <linearGradient id={g("wood")} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#7c2d12" />
              <stop offset="1" stopColor="#431407" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M28 12 L72 12 L70 38 C68 54 59 60 50 60 C41 60 32 54 30 38 Z" />
            </clipPath>
          </defs>
          {/* Dastalar */}
          <path d="M30 20 C14 20 14 44 34 47" fill="none" stroke="#b45309" strokeWidth="6" strokeLinecap="round" />
          <path d="M30 20 C14 20 14 44 34 47" fill="none" stroke="#fcd34d" strokeWidth="3" strokeLinecap="round" />
          <path d="M70 20 C86 20 86 44 66 47" fill="none" stroke="#b45309" strokeWidth="6" strokeLinecap="round" />
          <path d="M70 20 C86 20 86 44 66 47" fill="none" stroke="#fcd34d" strokeWidth="3" strokeLinecap="round" />
          {/* Kosa */}
          <path d="M28 12 L72 12 L70 38 C68 54 59 60 50 60 C41 60 32 54 30 38 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="50" cy="12" rx="22" ry="4" fill="#fde68a" stroke="#78350f" strokeWidth="1.4" />
          <path d="M50 24 L53 31 L60.5 31.5 L54.7 36.2 L56.6 43.5 L50 39.5 L43.4 43.5 L45.3 36.2 L39.5 31.5 L47 31 Z" fill="#fff7ed" stroke="#b45309" strokeWidth="1" strokeLinejoin="round" />
          <path d="M34 18 C34 32 36 44 42 52" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          {/* Oyoq va taglik */}
          <rect x="45" y="59" width="10" height="11" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.2" />
          <path d="M36 70 L64 70 L68 80 L32 80 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="26" y="80" width="48" height="13" rx="2" fill={`url(#${g("wood")})`} stroke="#291000" strokeWidth="1.2" />
          <rect x="38" y="83.5" width="24" height="6" rx="1" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="0.8" />
        </Svg>
      );
    case "diamond":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <clipPath id={g("clip")}>
              <path d="M24 34 L37 16 L63 16 L76 34 L50 90 Z" />
            </clipPath>
          </defs>
          <path d="M37 16 L63 16 L57 34 L43 34 Z" fill="#e0f2fe" />
          <path d="M24 34 L37 16 L43 34 Z" fill="#7dd3fc" />
          <path d="M63 16 L76 34 L57 34 Z" fill="#0ea5e9" />
          <path d="M37 16 L43 34 L50 16 Z" fill="#bae6fd" />
          <path d="M50 16 L57 34 L63 16 Z" fill="#38bdf8" />
          <path d="M24 34 L43 34 L50 90 Z" fill="#38bdf8" />
          <path d="M43 34 L57 34 L50 90 Z" fill="#bae6fd" />
          <path d="M57 34 L76 34 L50 90 Z" fill="#0369a1" />
          <path d="M24 34 L37 16 L63 16 L76 34 L50 90 Z" fill="none" stroke="#0c4a6e" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M24 34 L76 34 M37 16 L43 34 L50 90 L57 34 L63 16 M43 34 L50 16 L57 34" fill="none" stroke="#0c4a6e" strokeWidth="0.9" strokeLinejoin="round" opacity="0.7" />
          <path d="M40 20 L46 20" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <path className={still ? undefined : "gift-twinkle"} style={{ transformOrigin: "78px 16px" }} d="M78 8 L80 14 L86 16 L80 18 L78 24 L76 18 L70 16 L76 14 Z" fill="#fff" />
          <path className={still ? undefined : "gift-twinkle"} style={{ transformOrigin: "20px 58px", animationDelay: "1.2s" }} d="M20 53 L21.4 56.6 L25 58 L21.4 59.4 L20 63 L18.6 59.4 L15 58 L18.6 56.6 Z" fill="#e0f2fe" />
        </Svg>
      );
    case "crown":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <radialGradient id={g("velvet")} cx="0.5" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#f87171" />
              <stop offset="1" stopColor="#7f1d1d" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <path d="M16 78 L12 32 L32 52 L50 20 L68 52 L88 32 L84 78 Z" />
            </clipPath>
          </defs>
          <path d="M22 60 C22 40 78 40 78 60 Z" fill={`url(#${g("velvet")})`} />
          <path d="M16 78 L12 32 L32 52 L50 20 L68 52 L88 32 L84 78 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M20 70 L80 70" stroke="#b45309" strokeWidth="1.2" />
          {[[12, 32], [50, 20], [88, 32]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="5" fill="#fff7ed" stroke="#78350f" strokeWidth="1" />
              <circle cx={x - 1.5} cy={y - 1.5} r="1.5" fill="#fff" />
            </g>
          ))}
          <path d="M50 48 L56 56 L50 64 L44 56 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
          <path d="M50 48 L53 56 L50 64" fill="#60a5fa" />
          <circle cx="30" cy="62" r="4.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <circle cx="70" cy="62" r="4.5" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
          <circle cx="29" cy="60.8" r="1.3" fill="#fecaca" />
          <circle cx="69" cy="60.8" r="1.3" fill="#bbf7d0" />
          <rect x="14" y="76" width="72" height="11" rx="4" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" />
          {[24, 37, 50, 63, 76].map((x) => (
            <circle key={x} cx={x} cy="81.5" r="2" fill="#fff7ed" stroke="#b45309" strokeWidth="0.6" />
          ))}
        </Svg>
      );
    case "xmas-tree":
      return (
        <Svg still={still}>
          <defs>
            <linearGradient id={g("pine")} x1="0" x2="1">
              <stop offset="0" stopColor="#15803d" />
              <stop offset="0.5" stopColor="#22c55e" />
              <stop offset="1" stopColor="#14532d" />
            </linearGradient>
            <Gold id={g("gold")} from="#fef9c3" mid="#facc15" to="#ca8a04" />
          </defs>
          <rect x="44" y="80" width="12" height="12" rx="1.5" fill="#92400e" stroke="#451a03" strokeWidth="1" />
          <path d="M50 52 L80 82 L20 82 Z" fill={`url(#${g("pine")})`} stroke="#14532d" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M50 34 L74 64 L26 64 Z" fill={`url(#${g("pine")})`} stroke="#14532d" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M50 16 L68 46 L32 46 Z" fill={`url(#${g("pine")})`} stroke="#14532d" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Qor */}
          <path d="M20 82 C26 78 30 82 35 79 C40 82 45 78 50 81 C55 78 60 82 65 79 C70 82 74 78 80 82 Z" fill="#f8fafc" />
          <path d="M26 64 C31 60 35 64 40 61 C45 64 50 60 55 63 C60 60 65 64 74 64 Z" fill="#f8fafc" />
          {/* Gulchambar */}
          <path d="M34 44 C44 50 56 48 64 42 M30 60 C42 66 58 64 70 58 M26 78 C40 84 60 82 76 76" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="1.8" strokeLinecap="round" />
          {/* O'yinchoqlar */}
          {[[42, 40, "#ef4444"], [58, 38, "#3b82f6"], [36, 56, "#facc15"], [52, 58, "#ec4899"], [66, 54, "#ef4444"], [30, 74, "#3b82f6"], [46, 76, "#facc15"], [62, 74, "#a855f7"]].map(([x, y, c], i) => (
            <g key={i}>
              <circle cx={Number(x)} cy={Number(y)} r="3.2" fill={String(c)} stroke="#0f172a" strokeWidth="0.6" />
              <circle cx={Number(x) - 1} cy={Number(y) - 1} r="1" fill="#fff" opacity="0.8" className={still ? undefined : "gift-twinkle"} style={{ animationDelay: `${i * 0.3}s`, transformOrigin: `${Number(x) - 1}px ${Number(y) - 1}px` }} />
            </g>
          ))}
          {/* Yulduz */}
          <path className={still ? undefined : "gift-pulse"} style={{ transformOrigin: "50px 13px" }} d="M50 3 L52.9 9.5 L60 10.2 L54.6 14.8 L56.2 21.7 L50 18 L43.8 21.7 L45.4 14.8 L40 10.2 L47.1 9.5 Z" fill={`url(#${g("gold")})`} stroke="#a16207" strokeWidth="1" strokeLinejoin="round" />
        </Svg>
      );
    case "snowman":
      return (
        <Svg still={still}>
          <defs>
            <radialGradient id={g("snow")} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.7" stopColor="#e2e8f0" />
              <stop offset="1" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          {/* Qo'llar */}
          <path d="M34 54 L16 44 M20 46 L16 39 M66 54 L84 42 M80 44 L85 37" fill="none" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="50" cy="76" r="20" fill={`url(#${g("snow")})`} stroke="#64748b" strokeWidth="1.2" />
          <circle cx="50" cy="50" r="15" fill={`url(#${g("snow")})`} stroke="#64748b" strokeWidth="1.2" />
          <circle cx="50" cy="28" r="12" fill={`url(#${g("snow")})`} stroke="#64748b" strokeWidth="1.2" />
          {/* Shlyapa */}
          <rect x="36" y="16" width="28" height="4" rx="2" fill="#1e293b" />
          <rect x="41" y="3" width="18" height="14" rx="2" fill="#1e293b" />
          <rect x="41" y="12" width="18" height="3.5" fill="#dc2626" />
          {/* Yuz */}
          <circle cx="45.5" cy="26" r="1.8" fill="#0f172a" />
          <circle cx="54.5" cy="26" r="1.8" fill="#0f172a" />
          <path d="M50 29 L61 31.5 L50 32.5 Z" fill="#f97316" stroke="#c2410c" strokeWidth="0.6" strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={44 + i * 3} cy={35.5 + Math.abs(i - 2) * -0.8 + 0.8} r="0.9" fill="#0f172a" />
          ))}
          {/* Sharf */}
          <path d="M37 39 C44 44 56 44 63 39 L63 44 C56 49 44 49 37 44 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <path d="M56 44 L60 60 L53 59 L51 45 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <path d="M42 41.5 L42 46 M50 43 L50 47.5 M57 57 L54 56.5" stroke="#fef08a" strokeWidth="1.6" />
          {/* Tugmalar */}
          {[52, 60, 70, 80].map((y) => (
            <circle key={y} cx="50" cy={y} r="1.9" fill="#0f172a" />
          ))}
        </Svg>
      );
    case "balloons":
      return (
        <Svg still={still}>
          <defs>
            {[["r", "#fecdd3", "#e11d48"], ["b", "#bae6fd", "#0284c7"], ["y", "#fef08a", "#eab308"]].map(([k, a, b]) => (
              <radialGradient key={k} id={g(`bal-${k}`)} cx="0.35" cy="0.3" r="0.8">
                <stop offset="0" stopColor={a} />
                <stop offset="1" stopColor={b} />
              </radialGradient>
            ))}
          </defs>
          {/* Iplar */}
          <path d="M30 52 C34 66 44 74 50 86 M50 46 C48 60 52 72 50 86 M70 52 C66 66 56 74 50 86" fill="none" stroke="#64748b" strokeWidth="1.1" />
          {[
            [30, 32, "r", "-12"],
            [70, 32, "y", "12"],
            [50, 26, "b", "0"],
          ].map(([x, y, k, rot]) => (
            <g key={String(k)} transform={`rotate(${rot} ${x} ${y})`}>
              <ellipse cx={Number(x)} cy={Number(y)} rx="14" ry="17" fill={`url(#${g(`bal-${k}`)})`} stroke="#0f172a" strokeOpacity="0.35" strokeWidth="1" />
              <path d={`M${Number(x) - 2.5} ${Number(y) + 19.5} L${Number(x)} ${Number(y) + 16} L${Number(x) + 2.5} ${Number(y) + 19.5} Z`} fill={k === "r" ? "#be123c" : k === "b" ? "#0369a1" : "#ca8a04"} />
              <ellipse cx={Number(x) - 5} cy={Number(y) - 7} rx="3" ry="5" fill="#fff" opacity="0.65" transform={`rotate(-20 ${Number(x) - 5} ${Number(y) - 7})`} />
            </g>
          ))}
          {/* Bog'ich */}
          <path d="M50 86 L42 82 L42 92 Z M50 86 L58 82 L58 92 Z" fill="#a855f7" stroke="#6b21a8" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="50" cy="86" r="2.2" fill="#7e22ce" />
        </Svg>
      );
  }
}

/** Profildagi yaltiroq unvon (masalan «♔ Shaxmat qiroli») */
export function HonorTag({ text, rarity }: { text: string; rarity: "epic" | "legendary" | "mythic" | string }) {
  return (
    <span
      className={cn(
        "honor-shine relative inline-flex items-center overflow-hidden rounded-full px-2.5 py-0.5 text-xs font-black tracking-wide ring-1 ring-inset",
        rarity === "mythic"
          ? "bg-gradient-to-r from-rose-300 via-amber-100 to-fuchsia-300 text-rose-950 shadow-[0_0_14px_rgba(244,63,94,0.55)] ring-rose-400"
          : rarity === "legendary"
          ? "bg-gradient-to-r from-amber-200 via-yellow-50 to-amber-300 text-amber-900 shadow-[0_0_12px_rgba(251,191,36,0.55)] ring-amber-400"
          : "bg-gradient-to-r from-fuchsia-200 via-violet-50 to-fuchsia-300 text-fuchsia-900 shadow-[0_0_10px_rgba(192,132,252,0.45)] ring-fuchsia-400"
      )}
    >
      {text}
    </span>
  );
}
