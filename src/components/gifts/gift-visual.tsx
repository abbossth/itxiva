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
      <span className={cn("relative grid h-full w-full place-items-center", !still && rarity !== "common" && "gift-float")}>
        {gift.art ? <Art art={gift.art} still={still} /> : <span className="leading-none drop-shadow-sm" style={{ fontSize: size * 0.78 }}>{gift.emoji}</span>}
      </span>
      {(rarity === "legendary" || rarity === "mythic") && !still && <Sparkles />}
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

/** Mashinalar uchun ko'rgazma: orqa yorug'lik va oltin hoshiyali aylanma taglik */
function Showroom({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-l`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fef3c7" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fef3c7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-p`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="48" r="40" fill={`url(#${id}-l)`} />
      <ellipse cx="50" cy="80" rx="47" ry="10" fill={`url(#${id}-p)`} stroke="#fbbf24" strokeWidth="1.4" />
      <ellipse cx="50" cy="78" rx="38" ry="5" fill="#020617" opacity="0.55" />
    </>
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
    case "ringed-planet":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <radialGradient id={g("pl")} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#fffbeb" />
              <stop offset="0.45" stopColor="#fbbf24" />
              <stop offset="1" stopColor="#92400e" />
            </radialGradient>
            <linearGradient id={g("ring")} x1="0" x2="1">
              <stop offset="0" stopColor="#fde68a" stopOpacity="0.2" />
              <stop offset="0.5" stopColor="#fef3c7" />
              <stop offset="1" stopColor="#f59e0b" stopOpacity="0.3" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <circle cx="50" cy="50" r="26" />
            </clipPath>
          </defs>
          {[[12, 16], [86, 22], [80, 84], [18, 78], [62, 8]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 2 ? 1.2 : 1.8} fill="#fef9c3" className={still ? undefined : "gift-twinkle"} style={{ animationDelay: `${i * 0.4}s`, transformOrigin: `${x}px ${y}px` }} />
          ))}
          {/* Halqaning orqa yarmi */}
          <path d="M8 56 C8 44 92 36 92 48" fill="none" stroke={`url(#${g("ring")})`} strokeWidth="6" strokeLinecap="round" transform="rotate(-14 50 50)" />
          <circle cx="50" cy="50" r="26" fill={`url(#${g("pl")})`} stroke="#78350f" strokeWidth="1.4" />
          <g clipPath={`url(#${g("clip")})`} opacity="0.55">
            <path d="M20 40 Q50 34 80 42" stroke="#b45309" strokeWidth="3" fill="none" />
            <path d="M20 52 Q50 46 80 54" stroke="#fef3c7" strokeWidth="2" fill="none" />
            <path d="M22 62 Q50 58 78 64" stroke="#92400e" strokeWidth="2.5" fill="none" />
          </g>
          {/* Halqaning oldingi yarmi */}
          <path d="M8 56 C8 68 92 60 92 48" fill="none" stroke={`url(#${g("ring")})`} strokeWidth="6" strokeLinecap="round" transform="rotate(-14 50 50)" />
          <circle cx="84" cy="30" r="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
          <circle cx="83" cy="29" r="1.4" fill="#94a3b8" />
        </Svg>
      );
    case "crystal-castle":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("ice")} x1="0" y1="0" x2="0.6" y2="1">
              <stop offset="0" stopColor="#ecfeff" />
              <stop offset="0.5" stopColor="#67e8f9" />
              <stop offset="1" stopColor="#4338ca" />
            </linearGradient>
            <linearGradient id={g("roof")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f5d0fe" />
              <stop offset="1" stopColor="#7c3aed" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M14 90 L14 50 L26 50 L26 40 L38 40 L38 34 L62 34 L62 40 L74 40 L74 50 L86 50 L86 90 Z" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="92" rx="40" ry="5" fill="#a5f3fc" opacity="0.5" />
          {/* Minoralar */}
          <rect x="14" y="50" width="14" height="40" fill={`url(#${g("ice")})`} stroke="#3730a3" strokeWidth="1.2" />
          <rect x="72" y="50" width="14" height="40" fill={`url(#${g("ice")})`} stroke="#3730a3" strokeWidth="1.2" />
          <path d="M12 50 L21 26 L30 50 Z" fill={`url(#${g("roof")})`} stroke="#4c1d95" strokeWidth="1.2" />
          <path d="M70 50 L79 26 L88 50 Z" fill={`url(#${g("roof")})`} stroke="#4c1d95" strokeWidth="1.2" />
          <rect x="32" y="40" width="36" height="50" fill={`url(#${g("ice")})`} stroke="#3730a3" strokeWidth="1.4" />
          <path d="M30 40 L50 6 L70 40 Z" fill={`url(#${g("roof")})`} stroke="#4c1d95" strokeWidth="1.4" />
          {/* Bayroq */}
          <line x1="50" y1="6" x2="50" y2="-4" stroke="#4c1d95" strokeWidth="1.2" />
          <path d="M50 -4 L60 -1 L50 2 Z" fill="#f472b6" />
          {/* Darvoza va derazalar */}
          <path d="M42 90 L42 74 Q50 64 58 74 L58 90 Z" fill="#312e81" stroke="#1e1b4b" strokeWidth="1" />
          <circle cx="50" cy="54" r="5" fill="#fef9c3" stroke="#3730a3" strokeWidth="1" />
          <rect x="19" y="60" width="4" height="7" rx="2" fill="#fef9c3" />
          <rect x="77" y="60" width="4" height="7" rx="2" fill="#fef9c3" />
          {/* Billur qirralari */}
          <path d="M32 40 L44 58 M68 40 L56 58 M14 50 L24 66 M86 50 L76 66" stroke="#fff" strokeOpacity="0.55" strokeWidth="1" />
        </Svg>
      );
    case "phoenix":
      return (
        <Svg still={still}>
          <defs>
            <linearGradient id={g("fire")} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#b91c1c" />
              <stop offset="0.45" stopColor="#f97316" />
              <stop offset="1" stopColor="#fde047" />
            </linearGradient>
            <radialGradient id={g("core")} cx="0.5" cy="0.4" r="0.6">
              <stop offset="0" stopColor="#fffbeb" />
              <stop offset="1" stopColor="#f59e0b" />
            </radialGradient>
          </defs>
          {/* Dum patlari */}
          {[-20, -10, 0, 10, 20].map((r, i) => (
            <g key={i} transform={`rotate(${r} 50 64)`}>
              <path className={still ? undefined : "gift-flicker"} style={{ animationDelay: `${i * 0.15}s`, transformOrigin: "50px 64px" }} d={`M50 64 C46.5 73 45.5 ${r === 0 ? 84 : 80} 50 ${r === 0 ? 94 : 90} C54.5 ${r === 0 ? 84 : 80} 53.5 73 50 64 Z`} fill={`url(#${g("fire")})`} />
            </g>
          ))}
          {/* Qanotlar */}
          <g className={still ? undefined : "gift-wing"} style={{ transformOrigin: "50px 48px" }}>
            <path d="M46 48 C34 30 16 26 4 30 C14 34 18 40 20 46 C12 46 8 50 6 56 C16 52 28 54 46 58 Z" fill={`url(#${g("fire")})`} stroke="#7f1d1d" strokeWidth="1" strokeLinejoin="round" />
            <path d="M54 48 C66 30 84 26 96 30 C86 34 82 40 80 46 C88 46 92 50 94 56 C84 52 72 54 54 58 Z" fill={`url(#${g("fire")})`} stroke="#7f1d1d" strokeWidth="1" strokeLinejoin="round" />
            <path d="M42 50 C32 40 20 36 12 37 M58 50 C68 40 80 36 88 37" stroke="#fef08a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          </g>
          {/* Tana va bosh */}
          <ellipse cx="50" cy="54" rx="9" ry="14" fill={`url(#${g("core")})`} stroke="#9a3412" strokeWidth="1.2" />
          <circle cx="50" cy="34" r="7" fill={`url(#${g("core")})`} stroke="#9a3412" strokeWidth="1.2" />
          <path d="M50 27 C47 20 49 14 52 10 C52 16 56 18 54 26 Z" fill="#f97316" />
          <path d="M56 34 L63 36 L56 38 Z" fill="#facc15" stroke="#92400e" strokeWidth="0.8" />
          <circle cx="52.5" cy="33" r="1.6" fill="#7f1d1d" />
        </Svg>
      );
    case "dragon":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <radialGradient id={g("pearl")} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.6" stopColor="#bae6fd" />
              <stop offset="1" stopColor="#0ea5e9" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <path d="M10 82 C24 92 40 74 34 60 C28 46 46 34 58 44 C68 52 62 66 72 70 C82 74 90 62 86 50 L92 46 C98 64 88 84 70 82 C56 80 56 64 50 58 C44 54 40 60 44 68 C50 84 30 100 8 88 Z" />
            </clipPath>
          </defs>
          {/* Olovli marvarid */}
          <circle cx="22" cy="30" r="9" fill={`url(#${g("pearl")})`} stroke="#0369a1" strokeWidth="1" />
          <path className={still ? undefined : "gift-flicker"} style={{ transformOrigin: "22px 30px" }} d="M22 18 C26 22 32 22 30 28 M14 24 C12 20 14 16 18 16" stroke="#f97316" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* Ilonsimon tana */}
          <path d="M10 82 C24 92 40 74 34 60 C28 46 46 34 58 44 C68 52 62 66 72 70 C82 74 90 62 86 50 L92 46 C98 64 88 84 70 82 C56 80 56 64 50 58 C44 54 40 60 44 68 C50 84 30 100 8 88 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Tangachalar */}
          <path d="M20 86 q3 -4 6 0 M30 78 q3 -4 6 0 M38 64 q3 -4 6 0 M48 48 q3 -4 6 0 M60 54 q3 -4 6 0 M68 72 q3 -4 6 0 M80 72 q3 -4 6 0" stroke="#92400e" strokeWidth="1.2" fill="none" />
          {/* Yol (qizil yolqin) */}
          <path d="M40 46 l-2 -6 4 2 0 -6 4 4 2 -6 3 6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" strokeLinejoin="round" />
          {/* Bosh */}
          <path d="M84 50 C78 40 80 30 90 28 C96 28 100 34 98 40 L92 42 C92 46 90 48 86 50 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M86 30 L80 18 L90 27 M92 28 L94 16 L96 29" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="91" cy="34" r="2" fill="#dc2626" />
          <circle cx="91.5" cy="33.5" r="0.7" fill="#fff" />
          <path d="M98 40 C104 44 104 52 100 56 M96 42 C100 48 98 54 94 58" stroke="#78350f" strokeWidth="1" fill="none" strokeLinecap="round" />
        </Svg>
      );
    case "astrolabe":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <radialGradient id={g("brass")} cx="0.4" cy="0.35" r="0.75">
              <stop offset="0" stopColor="#fef3c7" />
              <stop offset="0.5" stopColor="#d97706" />
              <stop offset="1" stopColor="#78350f" />
            </radialGradient>
            <radialGradient id={g("sky")} cx="0.5" cy="0.5" r="0.6">
              <stop offset="0" stopColor="#1e3a8a" />
              <stop offset="1" stopColor="#0f172a" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <circle cx="50" cy="56" r="38" />
            </clipPath>
          </defs>
          {/* Osma halqa */}
          <circle cx="50" cy="10" r="6" fill="none" stroke="#b45309" strokeWidth="3" />
          <path d="M42 22 Q50 12 58 22 L56 20 Z" fill={`url(#${g("brass")})`} stroke="#78350f" strokeWidth="1" />
          <circle cx="50" cy="56" r="38" fill={`url(#${g("brass")})`} stroke="#78350f" strokeWidth="1.6" />
          <circle cx="50" cy="56" r="30" fill={`url(#${g("sky")})`} stroke="#78350f" strokeWidth="1.2" />
          {/* Daraja chiziqlari */}
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i / 36) * Math.PI * 2;
            const r1 = i % 3 ? 34 : 32;
            return <line key={i} x1={50 + Math.cos(a) * r1} y1={56 + Math.sin(a) * r1} x2={50 + Math.cos(a) * 37} y2={56 + Math.sin(a) * 37} stroke="#451a03" strokeWidth={i % 3 ? 0.6 : 1.2} />;
          })}
          {/* Yulduzlar xaritasi (aylanadi) */}
          <g className={still ? undefined : "gift-spin"} style={{ transformOrigin: "50px 56px" }}>
            <circle cx="50" cy="56" r="20" fill="none" stroke="#fbbf24" strokeWidth="1.4" />
            <circle cx="50" cy="48" r="14" fill="none" stroke="#fbbf24" strokeWidth="1" strokeDasharray="2 2" />
            {[[50, 30], [70, 50], [40, 76], [30, 46], [64, 72]].map(([x, y], i) => (
              <path key={i} d={`M50 56 L${x} ${y}`} stroke="#fde68a" strokeWidth="1" />
            ))}
            {[[50, 30], [70, 50], [40, 76], [30, 46], [64, 72]].map(([x, y], i) => (
              <path key={`s${i}`} d={`M${x} ${y - 3} L${x + 1} ${y - 1} L${x + 3} ${y} L${x + 1} ${y + 1} L${x} ${y + 3} L${x - 1} ${y + 1} L${x - 3} ${y} L${x - 1} ${y - 1} Z`} fill="#fef08a" />
            ))}
          </g>
          {/* Alidada (o'lchov chizg'ichi) */}
          <rect x="16" y="54" width="68" height="4" rx="2" fill={`url(#${g("brass")})`} stroke="#78350f" strokeWidth="0.8" transform="rotate(-28 50 56)" />
          <circle cx="50" cy="56" r="3.5" fill="#fde68a" stroke="#78350f" strokeWidth="1" />
        </Svg>
      );
    case "jewel-egg":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("enamel")} x1="0" y1="0" x2="0.5" y2="1">
              <stop offset="0" stopColor="#fda4af" />
              <stop offset="0.5" stopColor="#be123c" />
              <stop offset="1" stopColor="#4c0519" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M50 10 C70 10 80 40 80 56 C80 74 66 84 50 84 C34 84 20 74 20 56 C20 40 30 10 50 10 Z" />
            </clipPath>
          </defs>
          {/* Oltin taglik */}
          <path d="M34 84 L66 84 L60 92 L72 96 L28 96 L40 92 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M50 10 C70 10 80 40 80 56 C80 74 66 84 50 84 C34 84 20 74 20 56 C20 40 30 10 50 10 Z" fill={`url(#${g("enamel")})`} stroke="#78350f" strokeWidth="1.6" />
          {/* Oltin to'r */}
          <g clipPath={`url(#${g("clip")})`} stroke="#fbbf24" strokeWidth="1.4" fill="none">
            {Array.from({ length: 7 }, (_, i) => (
              <path key={i} d={`M${i * 14 - 10} 0 L${i * 14 + 40} 100`} />
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <path key={`b${i}`} d={`M${i * 14 + 10} 0 L${i * 14 - 40} 100`} />
            ))}
          </g>
          <rect x="20" y="44" width="60" height="7" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" clipPath={`url(#${g("clip")})`} />
          {/* Marvaridlar va olmos */}
          {[26, 34, 42, 50, 58, 66, 74].map((x) => (
            <circle key={x} cx={x} cy="47.5" r="1.8" fill="#fff" stroke="#e2e8f0" strokeWidth="0.4" />
          ))}
          <path d="M50 62 L56 68 L50 76 L44 68 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1" />
          <path d="M44 68 L56 68 M50 62 L50 76" stroke="#7dd3fc" strokeWidth="0.6" />
          {/* Tepa toj */}
          <path d="M44 12 L46 4 L50 9 L54 4 L56 12 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="50" cy="3" r="2" fill="#22c55e" stroke="#14532d" strokeWidth="0.6" />
        </Svg>
      );
    case "minaret":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("tile")} x1="0" x2="1">
              <stop offset="0" stopColor="#0e7490" />
              <stop offset="0.5" stopColor="#22d3ee" />
              <stop offset="1" stopColor="#0e7490" />
            </linearGradient>
            <linearGradient id={g("brick")} x1="0" x2="1">
              <stop offset="0" stopColor="#b45309" />
              <stop offset="0.5" stopColor="#fbbf24" />
              <stop offset="1" stopColor="#b45309" />
            </linearGradient>
            <radialGradient id={g("sun")} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fef3c7" />
              <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <path d="M30 92 L36 30 L64 30 L70 92 Z" />
            </clipPath>
          </defs>
          <circle cx="74" cy="22" r="16" fill={`url(#${g("sun")})`} />
          <rect x="18" y="88" width="64" height="8" rx="2" fill="#92400e" />
          {/* Tana: g'ishtdan, toraygan */}
          <path d="M30 92 L36 30 L64 30 L70 92 Z" fill={`url(#${g("brick")})`} stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Feruza koshin belbog'lari */}
          <g clipPath={`url(#${g("clip")})`}>
            {[38, 52, 66, 80].map((y, i) => (
              <g key={y}>
                <rect x="20" y={y} width="60" height={i % 2 ? 5 : 7} fill={`url(#${g("tile")})`} />
                {Array.from({ length: 8 }, (_, k) => (
                  <path key={k} d={`M${24 + k * 7} ${y + (i % 2 ? 2.5 : 3.5)} l2 -2 2 2 -2 2 z`} fill="#fff" opacity="0.85" />
                ))}
              </g>
            ))}
          </g>
          {/* Tepasi: chiroqxona va gumbaz */}
          <rect x="33" y="22" width="34" height="9" rx="1" fill={`url(#${g("tile")})`} stroke="#164e63" strokeWidth="1.2" />
          {[37, 44, 51, 58].map((x) => (
            <rect key={x} x={x} y="24" width="4" height="5" rx="2" fill="#0f172a" />
          ))}
          <path d="M36 22 Q50 2 64 22 Z" fill={`url(#${g("tile")})`} stroke="#164e63" strokeWidth="1.2" />
          <path d="M50 6 L50 0 M48 2 Q50 -2 52 2" stroke="#fbbf24" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M44 92 L44 82 Q50 76 56 82 L56 92 Z" fill="#451a03" />
        </Svg>
      );
    case "pocket-watch":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <radialGradient id={g("dial")} cx="0.4" cy="0.35" r="0.8">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#e7e5e4" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <circle cx="50" cy="58" r="34" />
            </clipPath>
          </defs>
          {/* Zanjir */}
          <path d="M44 14 C30 10 14 18 10 34" fill="none" stroke="#d97706" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
          <circle cx="50" cy="12" r="6" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="3" />
          <rect x="45" y="17" width="10" height="9" rx="2" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1" />
          <circle cx="50" cy="58" r="34" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" />
          {/* O'yma naqsh */}
          <circle cx="50" cy="58" r="31" fill="none" stroke="#fef3c7" strokeWidth="0.8" strokeDasharray="1 2.5" />
          <circle cx="50" cy="58" r="27" fill={`url(#${g("dial")})`} stroke="#92400e" strokeWidth="1.2" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            return <line key={i} x1={50 + Math.cos(a) * 21} y1={58 + Math.sin(a) * 21} x2={50 + Math.cos(a) * 25} y2={58 + Math.sin(a) * 25} stroke="#1c1917" strokeWidth={i % 3 ? 1 : 2.2} strokeLinecap="round" />;
          })}
          <text x="50" y="44" textAnchor="middle" fontSize="6" fontWeight="700" fontFamily="Georgia, serif" fill="#1c1917">XII</text>
          {/* Soat va daqiqa millari */}
          <line x1="50" y1="58" x2="50" y2="42" stroke="#1c1917" strokeWidth="2" strokeLinecap="round" transform="rotate(-50 50 58)" />
          <line x1="50" y1="58" x2="50" y2="38" stroke="#1c1917" strokeWidth="1.4" strokeLinecap="round" transform="rotate(60 50 58)" />
          {/* Sekund mili */}
          <g className={still ? undefined : "gift-tick"} style={{ transformOrigin: "50px 58px" }}>
            <line x1="50" y1="62" x2="50" y2="36" stroke="#b91c1c" strokeWidth="0.8" />
          </g>
          <circle cx="50" cy="58" r="2" fill="#b45309" />
        </Svg>
      );
    case "golden-jug":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M38 22 L62 22 L60 32 C76 40 78 64 66 80 L70 90 L30 90 L34 80 C22 64 24 40 40 32 Z" />
            </clipPath>
          </defs>
          <ellipse cx="50" cy="93" rx="26" ry="4" fill="#1c1917" opacity="0.3" />
          {/* Dasta va jo'mrak */}
          <path d="M66 40 C84 36 88 56 70 68" fill="none" stroke={`url(#${g("gold")})`} strokeWidth="5" strokeLinecap="round" />
          <path d="M66 40 C84 36 88 56 70 68" fill="none" stroke="#78350f" strokeWidth="0.8" />
          <path d="M34 52 C24 48 16 36 8 26 L12 24 C22 32 30 40 38 44 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Tana */}
          <path d="M38 22 L62 22 L60 32 C76 40 78 64 66 80 L70 90 L30 90 L34 80 C22 64 24 40 40 32 Z" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="50" cy="22" rx="13" ry="3" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
          {/* O'yma naqsh va feruza ko'zlar */}
          <path d="M32 56 Q50 48 68 56 M33 66 Q50 74 67 66" stroke="#92400e" strokeWidth="1.2" fill="none" />
          {[36, 44, 50, 56, 64].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 60 : 61} r={i === 2 ? 3.4 : 2} fill={i === 2 ? "#dc2626" : "#14b8a6"} stroke="#78350f" strokeWidth="0.6" />
          ))}
          <path d="M42 40 q8 -6 16 0 q-8 6 -16 0 Z" fill="none" stroke="#92400e" strokeWidth="1" />
          <rect x="33" y="80" width="34" height="3" fill="#92400e" opacity="0.5" />
        </Svg>
      );
    case "lux-watch":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <Gold id={g("gold")} />
            <radialGradient id={g("dial")} cx="0.5" cy="0.45" r="0.6">
              <stop offset="0" stopColor="#4ade80" />
              <stop offset="0.6" stopColor="#15803d" />
              <stop offset="1" stopColor="#052e16" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <circle cx="50" cy="50" r="27" />
            </clipPath>
          </defs>
          {/* Bilakuzuk */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x="37" y={2 + i * 7} width="26" height="6" rx="1.5" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="0.8" />
              <rect x="37" y={78 + i * 7} width="26" height="6" rx="1.5" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="0.8" />
              <rect x="46" y={2 + i * 7} width="8" height="6" fill="#fef3c7" opacity="0.45" />
              <rect x="46" y={78 + i * 7} width="8" height="6" fill="#fef3c7" opacity="0.45" />
            </g>
          ))}
          <rect x="88" y="46" width="6" height="8" rx="1.5" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="0.8" />
          <circle cx="50" cy="50" r="34" fill={`url(#${g("gold")})`} stroke="#78350f" strokeWidth="1.6" />
          {/* Qirrali gardish */}
          <circle cx="50" cy="50" r="31" fill="none" stroke="#92400e" strokeWidth="2.4" strokeDasharray="1.2 1.6" />
          <circle cx="50" cy="50" r="27" fill={`url(#${g("dial")})`} stroke="#78350f" strokeWidth="1" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            return <rect key={i} x={50 + Math.cos(a) * 22 - 1.2} y={50 + Math.sin(a) * 22 - 2.4} width="2.4" height="4.8" rx="0.8" fill="#fef3c7" transform={`rotate(${i * 30} ${50 + Math.cos(a) * 22} ${50 + Math.sin(a) * 22})`} />;
          })}
          <rect x="62" y="47" width="8" height="6" rx="1" fill="#fff" stroke="#78350f" strokeWidth="0.6" />
          <text x="66" y="52" textAnchor="middle" fontSize="4.5" fontWeight="800" fontFamily="system-ui" fill="#1c1917">22</text>
          <path d="M50 34 l1.6 3 3.2.4 -2.4 2.2 .6 3.2 -3-1.6 -3 1.6 .6-3.2 -2.4-2.2 3.2-.4z" fill="#fde68a" />
          <line x1="50" y1="50" x2="50" y2="36" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" transform="rotate(-60 50 50)" />
          <line x1="50" y1="50" x2="50" y2="31" stroke="#fef3c7" strokeWidth="1.6" strokeLinecap="round" transform="rotate(50 50 50)" />
          <g className={still ? undefined : "gift-tick"} style={{ transformOrigin: "50px 50px" }}>
            <line x1="50" y1="54" x2="50" y2="28" stroke="#facc15" strokeWidth="0.8" />
          </g>
          <circle cx="50" cy="50" r="1.8" fill="#fde68a" />
        </Svg>
      );
    case "hypercar":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("blue")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#93c5fd" />
              <stop offset="0.5" stopColor="#1d4ed8" />
              <stop offset="1" stopColor="#172554" />
            </linearGradient>
            <linearGradient id={g("dark")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#475569" />
              <stop offset="1" stopColor="#020617" />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d="M4 66 C6 58 16 54 28 52 L42 44 C50 39 66 39 76 45 L90 53 C96 55 98 61 96 67 L4 67 Z" />
            </clipPath>
          </defs>
          <Showroom id={g("show")} />
          <path d="M4 66 C6 58 16 54 28 52 L42 44 C50 39 66 39 76 45 L90 53 C96 55 98 61 96 67 L4 67 Z" fill={`url(#${g("blue")})`} stroke="#0f172a" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Ikki rangli egri chiziq */}
          <path d="M40 46 C34 52 34 62 42 67 L4 67 C6 58 16 54 28 52 Z" fill={`url(#${g("dark")})`} clipPath={`url(#${g("clip")})`} />
          <path d="M40 46 C34 52 34 62 42 67" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
          {/* Oyna */}
          <path d="M45 45 C52 41 64 41 72 46 L62 50 L47 50 Z" fill="#0f172a" stroke="#93c5fd" strokeWidth="0.8" />
          <path d="M49 44.5 L56 43 L52 49 L48 49 Z" fill="#fff" opacity="0.25" />
          {/* Chiroqlar */}
          <path d="M88 55 L95 58 L93 60 L86 58 Z" fill="#e0f2fe" />
          <rect x="5" y="58" width="6" height="2" rx="1" fill="#ef4444" />
          {/* G'ildiraklar */}
          {[24, 76].map((x) => (
            <g key={x}>
              <circle cx={x} cy="67" r="10" fill="#0f172a" />
              <circle cx={x} cy="67" r="6.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              <g className={still ? undefined : "gift-spin"} style={{ transformOrigin: `${x}px 67px` }}>
                {[0, 72, 144, 216, 288].map((r) => (
                  <line key={r} x1={x} y1="67" x2={x} y2="61.5" stroke="#475569" strokeWidth="1.4" transform={`rotate(${r} ${x} 67)`} />
                ))}
              </g>
              <circle cx={x} cy="67" r="1.6" fill="#1d4ed8" />
            </g>
          ))}
        </Svg>
      );
    case "supercar-red":
    case "supercar-yellow": {
      const red = art === "supercar-red";
      const body = red ? "M4 67 L7 60 C18 56 32 54 40 52 L52 44 C60 41 72 42 80 48 L94 56 L96 66 Z" : "M4 67 L5 60 L34 55 L50 44 L70 44 L93 56 L96 66 Z";
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("paint")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={red ? "#fca5a5" : "#fef08a"} />
              <stop offset="0.5" stopColor={red ? "#dc2626" : "#eab308"} />
              <stop offset="1" stopColor={red ? "#7f1d1d" : "#854d0e"} />
            </linearGradient>
            <clipPath id={g("clip")}>
              <path d={body} />
            </clipPath>
          </defs>
          <Showroom id={g("show")} />
          {/* Spoyler */}
          <path d="M4 56 L14 56 L14 59" fill="none" stroke="#1c1917" strokeWidth="2" />
          <path d={body} fill={`url(#${g("paint")})`} stroke="#1c1917" strokeWidth="1.4" strokeLinejoin="round" />
          {red ? (
            <path d="M54 45 C61 42 70 43 77 48 L66 51 L54 51 Z" fill="#0f172a" stroke="#fecaca" strokeWidth="0.8" />
          ) : (
            <path d="M51 45 L69 45 L80 51 L49 51 Z" fill="#0f172a" stroke="#fef9c3" strokeWidth="0.8" />
          )}
          {/* Yon havo olgich */}
          {red ? (
            <path d="M40 56 C46 54 52 55 56 58 L44 60 Z" fill="#1c1917" />
          ) : (
            <path d="M40 56 L52 54 L56 60 L44 61 Z" fill="#1c1917" />
          )}
          <path d={red ? "M86 55 L93 57 L92 59 L84 58 Z" : "M84 54 L92 57 L84 58 Z"} fill="#fff7ed" />
          <path d={red ? "M10 61 L96 61" : "M8 62 L94 60"} stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
          {[24, 78].map((x) => (
            <g key={x}>
              <circle cx={x} cy="67" r="10" fill="#0f172a" />
              <circle cx={x} cy="67" r="6.5" fill="#1c1917" stroke={red ? "#facc15" : "#a3a3a3"} strokeWidth="1.2" />
              <g className={still ? undefined : "gift-spin"} style={{ transformOrigin: `${x}px 67px` }}>
                {[0, 60, 120, 180, 240, 300].map((r) => (
                  <line key={r} x1={x} y1="67" x2={x} y2="61" stroke={red ? "#facc15" : "#d4d4d4"} strokeWidth="1.2" transform={`rotate(${r} ${x} 67)`} />
                ))}
              </g>
              <circle cx={x} cy="67" r="1.8" fill={red ? "#dc2626" : "#eab308"} />
            </g>
          ))}
        </Svg>
      );
    }
    case "flagship-phone":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("ti")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fed7aa" />
              <stop offset="0.5" stopColor="#ea580c" />
              <stop offset="1" stopColor="#7c2d12" />
            </linearGradient>
            <radialGradient id={g("lens")} cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#6366f1" />
              <stop offset="0.5" stopColor="#1e1b4b" />
              <stop offset="1" stopColor="#020617" />
            </radialGradient>
            <clipPath id={g("clip")}>
              <rect x="27" y="6" width="46" height="88" rx="9" />
            </clipPath>
          </defs>
          <rect x="25.5" y="4.5" width="49" height="91" rx="10" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
          <rect x="27" y="6" width="46" height="88" rx="9" fill={`url(#${g("ti")})`} />
          {/* Kamera bloki */}
          <rect x="31" y="10" width="24" height="24" rx="6" fill="#9a3412" stroke="#fdba74" strokeWidth="0.8" opacity="0.9" />
          {[
            [38, 17],
            [48, 22],
            [38, 28],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="4.6" fill="#1c1917" stroke="#e5e7eb" strokeWidth="0.8" />
              <circle cx={x} cy={y} r="3.2" fill={`url(#${g("lens")})`} />
              <circle cx={x - 1} cy={y - 1} r="0.9" fill="#fff" opacity="0.8" />
            </g>
          ))}
          <circle cx="49" cy="14" r="1.6" fill="#fef9c3" />
          <circle cx="49" cy="30" r="1.1" fill="#1c1917" />
          <text x="50" y="80" textAnchor="middle" fontSize="5" fontWeight="900" letterSpacing="1" fontFamily="system-ui" fill="#fff7ed" opacity="0.85">PRO MAX</text>
          <rect x="74" y="30" width="1.6" height="10" rx="0.8" fill="#94a3b8" />
          <rect x="24.4" y="26" width="1.6" height="7" rx="0.8" fill="#94a3b8" />
          <rect x="24.4" y="36" width="1.6" height="7" rx="0.8" fill="#94a3b8" />
        </Svg>
      );
    case "private-jet":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("body")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#cbd5e1" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M50 4 C55 10 56 22 56 34 L92 56 L92 62 L56 52 L55 76 L66 86 L66 90 L50 86 L34 90 L34 86 L45 76 L44 52 L8 62 L8 56 L44 34 C44 22 45 10 50 4 Z" />
            </clipPath>
          </defs>
          {/* Bulutlar */}
          <g opacity="0.5" fill="#e0f2fe">
            <ellipse cx="18" cy="26" rx="12" ry="4" />
            <ellipse cx="84" cy="84" rx="13" ry="4" />
          </g>
          <path d="M50 4 C55 10 56 22 56 34 L92 56 L92 62 L56 52 L55 76 L66 86 L66 90 L50 86 L34 90 L34 86 L45 76 L44 52 L8 62 L8 56 L44 34 C44 22 45 10 50 4 Z" fill={`url(#${g("body")})`} stroke="#334155" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Oltin chiziq va oynalar */}
          <path d="M50 10 L50 82" stroke={`url(#${g("gold")})`} strokeWidth="2.4" />
          <path d="M46.5 12 C48 9 52 9 53.5 12 L53 16 L47 16 Z" fill="#0f172a" />
          {[24, 30, 36, 42].map((y) => (
            <g key={y}>
              <circle cx="46.6" cy={y} r="1.1" fill="#38bdf8" />
              <circle cx="53.4" cy={y} r="1.1" fill="#38bdf8" />
            </g>
          ))}
          {/* Dvigatellar */}
          <rect x="40" y="66" width="5" height="10" rx="2.5" fill="#94a3b8" stroke="#334155" strokeWidth="0.8" />
          <rect x="55" y="66" width="5" height="10" rx="2.5" fill="#94a3b8" stroke="#334155" strokeWidth="0.8" />
          <path d="M8 56 L8 62 M92 56 L92 62" stroke={`url(#${g("gold")})`} strokeWidth="2.4" />
        </Svg>
      );
    case "yacht":
      return (
        <Svg still={still} shineClip={g("clip")}>
          <defs>
            <linearGradient id={g("hull")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#cbd5e1" />
            </linearGradient>
            <linearGradient id={g("sea")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#38bdf8" />
              <stop offset="1" stopColor="#1e3a8a" />
            </linearGradient>
            <Gold id={g("gold")} />
            <clipPath id={g("clip")}>
              <path d="M6 58 L94 58 L84 74 L16 74 Z" />
            </clipPath>
          </defs>
          <rect x="0" y="70" width="100" height="26" rx="6" fill={`url(#${g("sea")})`} opacity="0.85" />
          {/* Ustki qavatlar */}
          <path d="M24 58 L30 46 L70 46 L78 58 Z" fill={`url(#${g("hull")})`} stroke="#1e3a8a" strokeWidth="1" />
          <path d="M36 46 L40 37 L62 37 L66 46 Z" fill={`url(#${g("hull")})`} stroke="#1e3a8a" strokeWidth="1" />
          <path d="M32 50 L68 50 L72 55 L29 55 Z" fill="#0f172a" />
          <path d="M42 40 L60 40 L62 44 L40 44 Z" fill="#0f172a" />
          <line x1="51" y1="37" x2="51" y2="22" stroke="#334155" strokeWidth="1.2" />
          <path className={still ? undefined : "gift-flicker"} style={{ transformOrigin: "51px 24px" }} d="M51 22 L62 25 L51 28 Z" fill="#dc2626" />
          {/* Korpus */}
          <path d="M6 58 L94 58 L84 74 L16 74 Z" fill={`url(#${g("hull")})`} stroke="#1e3a8a" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 64 L89 64" stroke={`url(#${g("gold")})`} strokeWidth="2" />
          <path d="M16 70 L84 70" stroke="#1e3a8a" strokeWidth="2.6" />
          {/* To'lqinlar */}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${4 + i * 32} ${84 + (i % 2) * 5} q6 -4 12 0 t12 0`} fill="none" stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          ))}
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
