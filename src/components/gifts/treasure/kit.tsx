import { createContext, useContext, useId, type ReactNode } from "react";

/**
 * Noyob sovg'alar chizmalari uchun umumiy asboblar: metall gradientlari, qirrali toshlar, marvarid, yaltirash,
 * yumshoq soya. Hammasi 0..100 viewBox'da. Id'lar har nusxa uchun noyob (useId).
 */
/** 3D uchun «yalang'och» chizma: fon bo'laklari (bulut, platforma, yulduzcha, nur) chizilmaydi — ular shishib alohida bo'lak bo'lib qoladi */
export const BareCtx = createContext(false);
export const useBare = () => useContext(BareCtx);

export function useIds() {
  const u = useId().replace(/[:«»]/g, "");
  const id = (n: string) => `${n}-${u}`;
  const url = (n: string) => `url(#${id(n)})`;
  return { id, url };
}

export type MetalKind = "gold" | "rose" | "silver" | "brass" | "dark" | "chrome";

const METALS: Record<MetalKind, [number, string][]> = {
  gold: [[0, "#6b3d07"], [0.16, "#c98a1b"], [0.3, "#fff1bf"], [0.4, "#f7c948"], [0.58, "#9c6210"], [0.74, "#f5d27a"], [0.88, "#b77916"], [1, "#5a3205"]],
  rose: [[0, "#5b2a1f"], [0.2, "#c27a66"], [0.34, "#ffe1d6"], [0.46, "#e8a08a"], [0.64, "#8f4a3a"], [0.8, "#f1bba8"], [1, "#4a2018"]],
  silver: [[0, "#3f4752"], [0.18, "#c7ccd3"], [0.32, "#ffffff"], [0.46, "#a3abb6"], [0.64, "#5d6672"], [0.8, "#e6e9ed"], [1, "#2f353d"]],
  chrome: [[0, "#11151b"], [0.25, "#6b7480"], [0.42, "#ffffff"], [0.5, "#20262e"], [0.62, "#8a94a0"], [0.82, "#eef1f4"], [1, "#1a1f26"]],
  brass: [[0, "#4a2c0a"], [0.2, "#a8741f"], [0.34, "#f3d38a"], [0.48, "#c9952f"], [0.66, "#7a4d12"], [0.82, "#e2b85c"], [1, "#3d2306"]],
  dark: [[0, "#1c1408"], [0.3, "#4a3510"], [0.45, "#8a6a2a"], [0.6, "#3a2a0c"], [1, "#140e05"]],
};

/** Silliqlangan metall: yorug' va qorong'i chiziqlar almashib keladi */
export function Metal({ id, kind = "gold", x1 = 0, y1 = 0, x2 = 1, y2 = 1 }: { id: string; kind?: MetalKind; x1?: number; y1?: number; x2?: number; y2?: number }) {
  return (
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
      {METALS[kind].map(([o, c]) => (
        <stop key={o} offset={o} stopColor={c} />
      ))}
    </linearGradient>
  );
}

/** Ikki rangli yumshoq gradient (yuqoridan pastga yoki burchak bo'yicha) */
export function Lin({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }: { id: string; stops: [number, string, number?][]; x1?: number; y1?: number; x2?: number; y2?: number }) {
  return (
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
      {stops.map(([o, c, a], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />
      ))}
    </linearGradient>
  );
}

export function Rad({ id, stops, cx = 0.5, cy = 0.5, r = 0.5, fx, fy }: { id: string; stops: [number, string, number?][]; cx?: number; cy?: number; r?: number; fx?: number; fy?: number }) {
  return (
    <radialGradient id={id} cx={cx} cy={cy} r={r} fx={fx} fy={fy}>
      {stops.map(([o, c, a], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />
      ))}
    </radialGradient>
  );
}

export function Blur({ id, sd = 1.2 }: { id: string; sd?: number }) {
  return (
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={sd} />
    </filter>
  );
}

/** Ostidagi yumshoq soya */
export function GroundShadow({ cx = 50, cy = 93, rx = 30, ry = 4, o = 0.45 }: { cx?: number; cy?: number; rx?: number; ry?: number; o?: number }) {
  const { id, url } = useIds();
  const bare = useBare();
  if (bare) return null;
  return (
    <>
      <defs>
        <Rad id={id("gs")} stops={[[0, "#000", o], [0.6, "#000", o * 0.45], [1, "#000", 0]]} />
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={url("gs")} />
    </>
  );
}

const pt = (cx: number, cy: number, r: number, a: number) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;

const GEM: Record<string, [string, string, string]> = {
  ruby: ["#4c0519", "#e11d48", "#fecdd3"],
  sapphire: ["#172554", "#2563eb", "#bfdbfe"],
  emerald: ["#022c22", "#059669", "#a7f3d0"],
  diamond: ["#64748b", "#e2e8f0", "#ffffff"],
  amethyst: ["#2e1065", "#9333ea", "#e9d5ff"],
  topaz: ["#451a03", "#f59e0b", "#fef3c7"],
  turquoise: ["#083344", "#06b6d4", "#cffafe"],
};
export type GemKind = keyof typeof GEM;

/** Qirrali dumaloq tosh (brilliant kesim): stol, 8 ta qirra, oltin kast, yaltirash */
export function Gem({ cx, cy, r, kind = "ruby", setting = true }: { cx: number; cy: number; r: number; kind?: GemKind; setting?: boolean }) {
  const [dk, md, lt] = GEM[kind];
  const n = 8;
  const t = r * 0.5;
  const facets = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const [x0, y0] = pt(cx, cy, r, a0);
    const [x1, y1] = pt(cx, cy, r, a1);
    const [u0, v0] = pt(cx, cy, t, a0);
    const [u1, v1] = pt(cx, cy, t, a1);
    // Yorug'lik chap-yuqoridan: shu tomondagi qirralar yorqin
    const lit = Math.cos((a0 + a1) / 2 + Math.PI * 0.75);
    const fill = lit > 0.35 ? lt : lit > -0.3 ? md : dk;
    facets.push(<path key={i} d={`M${x0} ${y0}L${x1} ${y1}L${u1} ${v1}L${u0} ${v0}Z`} fill={fill} opacity={0.92} />);
  }
  const table = Array.from({ length: n }, (_, i) => pt(cx, cy, t, (i / n) * Math.PI * 2 - Math.PI / 2).join(" ")).join(" L");
  return (
    <g>
      {setting && <circle cx={cx} cy={cy} r={r * 1.28} fill="#7c4a0a" stroke="#fde68a" strokeWidth={r * 0.14} />}
      <circle cx={cx} cy={cy} r={r} fill={dk} />
      {facets}
      <path d={`M${table}Z`} fill={md} />
      <path d={`M${table}Z`} fill={lt} opacity={0.35} transform={`translate(${-t * 0.18} ${-t * 0.18})`} />
      <circle cx={cx - r * 0.38} cy={cy - r * 0.4} r={r * 0.2} fill="#fff" opacity={0.95} />
      <circle cx={cx + r * 0.35} cy={cy + r * 0.3} r={r * 0.09} fill="#fff" opacity={0.7} />
    </g>
  );
}

/** Marvarid */
export function Pearl({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#d6cbb8" />
      <circle cx={cx - r * 0.15} cy={cy - r * 0.15} r={r * 0.82} fill="#fbf7ef" />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.38} r={r * 0.3} fill="#fff" />
      <circle cx={cx + r * 0.3} cy={cy + r * 0.35} r={r * 0.25} fill="#f5d0fe" opacity={0.45} />
    </g>
  );
}

/** To'rt qirrali yaltirash yulduzchasi */
export function Glint({ x, y, s = 4, still, delay = 0, color = "#fff" }: { x: number; y: number; s?: number; still: boolean; delay?: number; color?: string }) {
  const bare = useBare();
  const k = s * 0.22;
  if (bare) return null;
  return (
    <path
      className={still ? undefined : "gift-twinkle"}
      style={still ? undefined : { animationDelay: `${delay}s`, transformOrigin: `${x}px ${y}px` }}
      d={`M${x} ${y - s}Q${x + k} ${y - k} ${x + s} ${y}Q${x + k} ${y + k} ${x} ${y + s}Q${x - k} ${y + k} ${x - s} ${y}Q${x - k} ${y - k} ${x} ${y - s}Z`}
      fill={color}
    />
  );
}

/** Chizma ramkasi: ixtiyoriy ustidan o'tuvchi yaltirash (faqat berilgan shakl ichida) */
export function Frame({ still, clip, children }: { still: boolean; clip?: ReactNode; children: ReactNode }) {
  const { id, url } = useIds();
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible drop-shadow-[0_4px_8px_rgba(0,0,0,0.35)]">
      {children}
      {clip && !still && (
        <>
          <defs>
            <clipPath id={id("clip")}>{clip}</clipPath>
            <Lin id={id("shine")} x2={1} y2={0} stops={[[0, "#fff", 0], [0.5, "#fff", 0.7], [1, "#fff", 0]]} />
          </defs>
          <g clipPath={url("clip")} style={{ mixBlendMode: "screen" }}>
            <rect className="gift-shine" x="-60" y="-10" width="26" height="130" fill={url("shine")} transform="skewX(-20)" />
          </g>
        </>
      )}
    </svg>
  );
}
