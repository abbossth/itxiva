import { useId, type ReactNode } from "react";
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
} as const;

export function GiftVisual({ gift, size = 56, still = false, className }: { gift: Pick<GiftDef, "emoji" | "art" | "rarity">; size?: number; still?: boolean; className?: string }) {
  const rarity = rarityOf(gift as GiftDef);
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: size, height: size }} aria-hidden>
      {rarity !== "common" && <span className={cn("absolute -inset-[18%] rounded-full", GLOW[rarity], !still && "gift-pulse")} />}
      {rarity === "legendary" && !still && (
        <span className="gift-rays absolute -inset-[22%] rounded-full opacity-60 [background:conic-gradient(from_0deg,transparent_0_8%,rgba(253,224,71,0.5)_10%,transparent_12%_33%,rgba(253,224,71,0.5)_35%,transparent_37%_58%,rgba(253,224,71,0.5)_60%,transparent_62%_83%,rgba(253,224,71,0.5)_85%,transparent_87%)] [mask-image:radial-gradient(circle,black_30%,transparent_70%)]" />
      )}
      <span className={cn("relative grid h-full w-full place-items-center", !still && rarity !== "common" && "gift-float")}>
        {gift.art ? <Art art={gift.art} still={still} /> : <span className="leading-none drop-shadow-sm" style={{ fontSize: size * 0.78 }}>{gift.emoji}</span>}
      </span>
      {rarity === "legendary" && !still && <Sparkles />}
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
  switch (art) {
    case "chess-crown":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <linearGradient id={g("band")} x1="0" x2="1">
              <stop offset="0" stopColor="#92400e" />
              <stop offset="0.5" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#92400e" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M14 74 L10 34 L30 52 L40 26 L50 44 L60 26 L70 52 L90 34 L86 74 Z" />
              <rect x="13" y="72" width="74" height="16" rx="4" />
            </clipPath>
          </defs>
          {/* Shoh xochi (shaxmat qiroli) */}
          <rect x="47" y="4" width="6" height="22" rx="2" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
          <rect x="41" y="9" width="18" height="6" rx="2" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
          <path d="M14 74 L10 34 L30 52 L40 26 L50 44 L60 26 L70 52 L90 34 L86 74 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
          {[10, 40, 60, 90].map((x, i) => (
            <circle key={i} cx={x} cy={i === 0 || i === 3 ? 34 : 26} r="4" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
          ))}
          {/* Qimmatbaho toshlar */}
          <circle cx="50" cy="60" r="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
          <circle cx="48" cy="58" r="1.8" fill="#fecaca" />
          <circle cx="30" cy="64" r="4" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
          <circle cx="70" cy="64" r="4" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
          {/* Shaxmat taxtasi naqshli halqa */}
          <rect x="13" y="72" width="74" height="16" rx="4" fill={`url(#${g("band")})`} stroke="#78350f" strokeWidth="1.4" />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <rect x={16 + i * 7.6} y={75} width="3.8" height="5" fill={i % 2 ? "#1c1917" : "#fffbeb"} />
              <rect x={19.8 + i * 7.6} y={80} width="3.8" height="5" fill={i % 2 ? "#fffbeb" : "#1c1917"} />
            </g>
          ))}
        </Svg>
      );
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
    case "star-2027":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M50 4 L62 34 L95 36 L69 56 L78 90 L50 71 L22 90 L31 56 L5 36 L38 34 Z" />
            </clipPath>
          </defs>
          <path d="M50 4 L62 34 L95 36 L69 56 L78 90 L50 71 L22 90 L31 56 L5 36 L38 34 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 14 L58 36 L82 38 L63 52 L70 78 L50 64 L30 78 L37 52 L18 38 L42 36 Z" fill="none" stroke="#fffbeb" strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />
          <text x="50" y="57" textAnchor="middle" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" fill="#7c2d12" stroke="#fef3c7" strokeWidth="0.6">
            2027
          </text>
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
  }
}

/** Profildagi yaltiroq unvon (masalan «♔ Shaxmat qiroli») */
export function HonorTag({ text, rarity }: { text: string; rarity: "epic" | "legendary" | string }) {
  return (
    <span
      className={cn(
        "honor-shine relative inline-flex items-center overflow-hidden rounded-full px-2.5 py-0.5 text-xs font-black tracking-wide ring-1 ring-inset",
        rarity === "legendary"
          ? "bg-gradient-to-r from-amber-200 via-yellow-50 to-amber-300 text-amber-900 shadow-[0_0_12px_rgba(251,191,36,0.55)] ring-amber-400"
          : "bg-gradient-to-r from-fuchsia-200 via-violet-50 to-fuchsia-300 text-fuchsia-900 shadow-[0_0_10px_rgba(192,132,252,0.45)] ring-fuchsia-400"
      )}
    >
      {text}
    </span>
  );
}
