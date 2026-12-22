import { Blur, Frame, Gem, Glint, GroundShadow, Lin, Metal, Pearl, Rad, useBare, useIds } from "./kit";

type P = { still: boolean };
type V = readonly [number, number];

const star = (cx: number, cy: number, R: number, r: number, n = 5): V[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as const;
  });
const poly = (pts: readonly V[]) => `M${pts.map((p) => p.join(" ")).join("L")}Z`;

/** Yangi yil 2027 — qirrali oltin yulduz, emal medalyon */
export function Star2027({ still }: P) {
  const { id, url } = useIds();
  const bare = useBare();
  const pts = star(50, 52, 47, 20);
  const inner = star(50, 52, 36, 15.5);
  return (
    <Frame still={still} clip={<path d={poly(pts)} />}>
      <defs>
        <Rad id={id("halo")} stops={[[0, "#fde68a", 0.75], [0.45, "#f59e0b", 0.25], [1, "#f59e0b", 0]]} />
        <Metal id={id("g")} kind="gold" />
        <Metal id={id("g2")} kind="gold" x1={1} y1={0} x2={0} y2={1} />
        <Rad id={id("enamel")} cx={0.4} cy={0.35} r={0.7} stops={[[0, "#3b5bdb"], [0.55, "#1e3a8a"], [1, "#0b1437"]]} />
        <Lin id={id("txt")} stops={[[0, "#fff7d6"], [0.5, "#fcd34d"], [1, "#b7791f"]]} />
      </defs>
      {!bare && <circle cx="50" cy="52" r="50" fill={url("halo")} />}
      {/* Nurlar */}
      {!bare && Array.from({ length: 10 }, (_, i) => {
        const a = (i * 36 + 18) * (Math.PI / 180) - Math.PI / 2;
        return <path key={i} d={`M50 52L${50 + Math.cos(a - 0.05) * 52} ${52 + Math.sin(a - 0.05) * 52}L${50 + Math.cos(a + 0.05) * 52} ${52 + Math.sin(a + 0.05) * 52}Z`} fill="#fff7d6" opacity="0.1" />;
      })}
      <path d={poly(pts)} fill="#5a3205" transform="translate(0 1.6)" />
      {/* Qirralar: har uchburchak yorug'likka qarab yorqin yoki to'q */}
      {pts.map((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const mid = Math.atan2((p[1] + q[1]) / 2 - 52, (p[0] + q[0]) / 2 - 50);
        const lit = Math.cos(mid + Math.PI * 0.72);
        return (
          <g key={i}>
            <path d={`M50 52L${p.join(" ")}L${q.join(" ")}Z`} fill={i % 2 ? url("g2") : url("g")} />
            <path d={`M50 52L${p.join(" ")}L${q.join(" ")}Z`} fill={lit > 0 ? "#fffbea" : "#3b1d00"} opacity={Math.abs(lit) * 0.42} />
          </g>
        );
      })}
      <path d={poly(pts)} fill="none" stroke="#6b3d07" strokeWidth="1.1" strokeLinejoin="round" />
      <path d={poly(inner)} fill="none" stroke="#fff3c4" strokeWidth="0.6" opacity="0.7" strokeLinejoin="round" />
      {/* Medalyon */}
      <circle cx="50" cy="52" r="15.5" fill="#5a3205" />
      <circle cx="50" cy="52" r="14.6" fill={url("g2")} />
      <circle cx="50" cy="52" r="12" fill={url("enamel")} stroke="#3b1d00" strokeWidth="0.5" />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <circle key={i} cx={50 + Math.cos(a) * 13.3} cy={52 + Math.sin(a) * 13.3} r="0.45" fill="#fff7d6" />;
      })}
      {/* Qor parchasi */}
      <g stroke="#e0f2fe" strokeWidth="0.55" strokeLinecap="round" opacity="0.9">
        {[0, 60, 120].map((r) => (
          <path key={r} d="M50 41.2V47.2M48.8 42.6L50 43.6L51.2 42.6M48.8 45.8L50 44.8L51.2 45.8" transform={`rotate(${r} 50 44.2)`} />
        ))}
      </g>
      <text x="50.4" y="57.4" textAnchor="middle" fontSize="9" fontWeight="900" fontFamily="Georgia, serif" fill="#0b1437" opacity="0.8">2027</text>
      <text x="50" y="56.9" textAnchor="middle" fontSize="9" fontWeight="900" fontFamily="Georgia, serif" fill={url("txt")}>2027</text>
      <path d="M43 60.5h14" stroke="#fcd34d" strokeWidth="0.5" opacity="0.8" />
      <ellipse cx="38" cy="34" rx="7" ry="2.2" fill="#fff" opacity="0.45" transform="rotate(-50 38 34)" />
      <Glint x={50} y={5} s={3.5} still={still} />
      <Glint x={88} y={26} s={4} still={still} delay={0.6} />
      <Glint x={14} y={78} s={3.2} still={still} delay={1.2} />
      <Glint x={82} y={88} s={2.6} still={still} delay={1.8} color="#fde68a" />
    </Frame>
  );
}

const qb = (p0: V, p1: V, p2: V, t: number): V => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];

/** Shoh toji — baxmal qalpoq, gavharli kamar, marvaridli ravoqlar, xoch, oq mo'yna */
export function ChessCrown({ still }: P) {
  const { id, url } = useIds();
  const arches: [V, V, V][] = [
    [[17, 66], [14, 34], [50, 23]],
    [[35, 68], [33, 36], [50, 23]],
    [[65, 68], [67, 36], [50, 23]],
    [[83, 66], [86, 34], [50, 23]],
  ];
  const archD = (a: [V, V, V]) => `M${a[0].join(" ")}Q${a[1].join(" ")} ${a[2].join(" ")}`;
  return (
    <Frame still={still} clip={<path d="M16 66 Q50 73 84 66 L84 80 Q50 87 16 80 Z" />}>
      <defs>
        <Metal id={id("g")} kind="gold" />
        <Metal id={id("gv")} kind="gold" x1={0} y1={0} x2={0} y2={1} />
        <Rad id={id("vel")} cx={0.45} cy={0.3} r={0.8} stops={[[0, "#e11d48"], [0.5, "#9f1239"], [1, "#3f0313"]]} />
        <Lin id={id("fur")} stops={[[0, "#ffffff"], [0.6, "#f1f5f9"], [1, "#cbd5e1"]]} />
      </defs>
      <GroundShadow cy={94} rx={36} />
      {/* Baxmal qalpoq va burmalar */}
      <path d="M19 67 Q19 31 50 26 Q81 31 81 67 Z" fill={url("vel")} />
      <path d="M30 66 Q28 42 40 31 M50 66 V28 M70 66 Q72 42 60 31" stroke="#4c0519" strokeWidth="2.2" fill="none" opacity="0.45" />
      <path d="M26 60 Q27 42 36 33" stroke="#fb7185" strokeWidth="1.2" fill="none" opacity="0.45" />
      {/* Ravoqlar */}
      {arches.map((a, i) => (
        <g key={i}>
          <path d={archD(a)} stroke="#4a2a04" strokeWidth="6.4" fill="none" strokeLinecap="round" />
          <path d={archD(a)} stroke={url("g")} strokeWidth="4.8" fill="none" strokeLinecap="round" />
          <path d={archD(a)} stroke="#fff6d5" strokeWidth="0.9" fill="none" opacity="0.75" transform="translate(-0.8 -0.4)" />
          {[0.18, 0.34, 0.5, 0.66, 0.82].map((t) => {
            const [x, y] = qb(...a, t);
            return <Pearl key={t} cx={x} cy={y} r={1.55} />;
          })}
        </g>
      ))}
      {/* Shar va xoch */}
      <circle cx="50" cy="19" r="6.4" fill="#4a2a04" />
      <circle cx="50" cy="19" r="5.8" fill={url("g")} />
      <path d="M44.2 19 Q50 21.5 55.8 19" stroke="#4a2a04" strokeWidth="1.4" fill="none" />
      <path d="M44.2 19 Q50 21.5 55.8 19" stroke="#fde68a" strokeWidth="0.5" fill="none" />
      <ellipse cx="47.6" cy="16.6" rx="2" ry="1.2" fill="#fff" opacity="0.7" />
      <path d="M48 2.5h4v4.5h4.5v4h-4.5v3.5h-4v-3.5h-4.5v-4h4.5z" fill={url("gv")} stroke="#4a2a04" strokeWidth="0.8" strokeLinejoin="round" />
      <Gem cx={50} cy={9} r={1.5} kind="diamond" setting={false} />
      {/* Kamar */}
      <path d="M16 66 Q50 73 84 66 L84 80 Q50 87 16 80 Z" fill="#4a2a04" transform="translate(0 0.8)" />
      <path d="M16 66 Q50 73 84 66 L84 80 Q50 87 16 80 Z" fill={url("gv")} />
      <path d="M17 68.2 Q50 75 83 68.2" stroke="#fff3c4" strokeWidth="0.8" fill="none" opacity="0.8" />
      {Array.from({ length: 23 }, (_, i) => {
        const x = 17.5 + i * 3;
        const y = 66.2 + Math.sin(((x - 16) / 68) * Math.PI) * 6.2;
        return <circle key={i} cx={x} cy={y} r="0.75" fill="#fde68a" stroke="#6b3d07" strokeWidth="0.25" />;
      })}
      {Array.from({ length: 23 }, (_, i) => {
        const x = 17.5 + i * 3;
        const y = 80.2 + Math.sin(((x - 16) / 68) * Math.PI) * 6.2;
        return <circle key={i} cx={x} cy={y} r="0.75" fill="#fde68a" stroke="#6b3d07" strokeWidth="0.25" />;
      })}
      <Gem cx={50} cy={77} r={4.2} kind="ruby" />
      <Gem cx={34} cy={75.4} r={3} kind="sapphire" />
      <Gem cx={66} cy={75.4} r={3} kind="sapphire" />
      <Gem cx={22} cy={72.8} r={2.2} kind="emerald" />
      <Gem cx={78} cy={72.8} r={2.2} kind="emerald" />
      {[42, 58, 28, 72].map((x) => (
        <Pearl key={x} cx={x} cy={76.6 + (Math.abs(x - 50) > 15 ? -1.6 : 0)} r={1.3} />
      ))}
      {/* Oq mo'yna (ermin) */}
      <path d="M13 80.5 Q50 88.5 87 80.5 Q90 85 86.5 89.5 Q50 96 13.5 89.5 Q10 85 13 80.5Z" fill={url("fur")} stroke="#94a3b8" strokeWidth="0.4" />
      {[20, 30, 40, 50, 60, 70, 80].map((x, i) => (
        <path key={x} d={`M${x} ${86 + Math.sin((i / 6) * Math.PI) * 2.6}l-0.8 2.2l0.8 -0.6l0.8 0.6z`} fill="#111827" />
      ))}
      <Glint x={80} y={24} s={3.6} still={still} />
      <Glint x={20} y={30} s={2.8} still={still} delay={0.9} />
      <Glint x={57} y={75} s={2.4} still={still} delay={1.6} />
    </Frame>
  );
}

/** Halqali sayyora — chiziqli atmosfera, bo'ron dog'i, ko'p qatlamli halqa, yo'ldosh */
export function RingedPlanet({ still }: P) {
  const { id, url } = useIds();
  const bare = useBare();
  const ring = (back: boolean) => (
    <g clipPath={url(back ? "top" : "bot")}>
      <ellipse cx="50" cy="50" rx="45" ry="11.5" fill="none" stroke="#7c5a2e" strokeWidth="1.2" opacity="0.6" />
      <ellipse cx="50" cy="50" rx="43" ry="11" fill="none" stroke="#efdcb2" strokeWidth="3" opacity={back ? 0.7 : 0.95} />
      <ellipse cx="50" cy="50" rx="39.2" ry="10" fill="none" stroke="#b88d55" strokeWidth="2.2" opacity={back ? 0.65 : 0.9} />
      <ellipse cx="50" cy="50" rx="35.6" ry="9.1" fill="none" stroke="#f7ead0" strokeWidth="1.8" opacity={back ? 0.6 : 0.9} />
      <ellipse cx="50" cy="50" rx="32.4" ry="8.3" fill="none" stroke="#8a6a3c" strokeWidth="1.2" opacity="0.55" />
      <ellipse cx="50" cy="50" rx="30" ry="7.7" fill="none" stroke="#d9c39a" strokeWidth="0.8" opacity="0.45" />
    </g>
  );
  return (
    <Frame still={still} clip={<circle cx="50" cy="50" r="24" />}>
      <defs>
        <Lin
          id={id("bands")}
          stops={[[0, "#f6e2b8"], [0.14, "#d9a066"], [0.24, "#f3d9a4"], [0.34, "#b8692f"], [0.44, "#eac58a"], [0.52, "#f7e6c4"], [0.6, "#c27c3e"], [0.7, "#f0d3a0"], [0.82, "#a86532"], [1, "#e7c08a"]]}
        />
        <Rad id={id("shade")} cx={0.36} cy={0.32} r={0.78} stops={[[0, "#fff", 0.25], [0.45, "#000", 0], [0.85, "#1a0b00", 0.55], [1, "#0d0500", 0.85]]} />
        <Rad id={id("atm")} stops={[[0.8, "#ffd59a", 0], [0.92, "#ffd59a", 0.45], [1, "#ffd59a", 0]]} />
        <Rad id={id("moon")} cx={0.35} cy={0.3} r={0.75} stops={[[0, "#f1f5f9"], [0.6, "#94a3b8"], [1, "#334155"]]} />
        <clipPath id={id("top")}>
          <rect x="-10" y="-10" width="120" height="60" />
        </clipPath>
        <clipPath id={id("bot")}>
          <rect x="-10" y="50" width="120" height="60" />
        </clipPath>
        <clipPath id={id("pl")}>
          <circle cx="50" cy="50" r="24" />
        </clipPath>
        <Blur id={id("bl")} sd={0.6} />
      </defs>
      {!bare && [[10, 14, 0.9], [90, 70, 0.7], [18, 86, 0.6], [74, 8, 0.8], [6, 54, 0.5]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity="0.8" />
      ))}
      <circle cx="50" cy="50" r="29" fill={url("atm")} />
      <g transform="rotate(-18 50 50)">
        {ring(true)}
        <g clipPath={url("pl")}>
          <rect x="24" y="24" width="52" height="52" fill={url("bands")} />
          <g filter={url("bl")} opacity="0.5">
            <path d="M24 38 Q34 35 44 38 T64 38 T80 37" stroke="#fff4d6" strokeWidth="1.4" fill="none" />
            <path d="M24 58 Q36 61 48 58 T72 59" stroke="#8a4a1c" strokeWidth="1.6" fill="none" />
            <path d="M26 46 Q40 44 52 47 T78 45" stroke="#c98a4a" strokeWidth="1" fill="none" />
          </g>
          <ellipse cx="58" cy="56" rx="4.6" ry="2.4" fill="#9a3f12" opacity="0.8" />
          <ellipse cx="57.6" cy="55.7" rx="2.8" ry="1.3" fill="#e8925a" opacity="0.9" />
          {/* Halqa soyasi */}
          <ellipse cx="50" cy="45.5" rx="43" ry="11" fill="none" stroke="#1a0b00" strokeWidth="2.6" opacity="0.3" />
          <circle cx="50" cy="50" r="24" fill={url("shade")} />
        </g>
        <circle cx="50" cy="50" r="24" fill="none" stroke="#ffe8c0" strokeWidth="0.6" opacity="0.5" />
        {ring(false)}
      </g>
      <circle cx="86" cy="24" r="5.2" fill={url("moon")} />
      <circle cx="84.5" cy="22.6" r="1.1" fill="#64748b" opacity="0.6" />
      <circle cx="87.6" cy="26" r="0.8" fill="#64748b" opacity="0.6" />
      <circle cx="85.8" cy="26.6" r="0.5" fill="#64748b" opacity="0.5" />
      <ellipse cx="40" cy="38" rx="6" ry="3" fill="#fff" opacity="0.28" transform="rotate(-30 40 38)" />
      <Glint x={14} y={30} s={3} still={still} />
      <Glint x={80} y={84} s={3.4} still={still} delay={1} color="#fde68a" />
    </Frame>
  );
}

/** Billur qasr — qirrali minoralar, yorqin derazalar, vitraj, muzli asos */
export function CrystalCastle({ still }: P) {
  const { id, url } = useIds();
  const spire = (x: number, w: number, top: number, base: number, k: string) => (
    <g key={k}>
      <path d={`M${x} ${top}L${x - w / 2} ${base}H${x}Z`} fill="#f5f3ff" />
      <path d={`M${x} ${top}L${x + w / 2} ${base}H${x}Z`} fill="#8b5cf6" />
      <path d={`M${x} ${top}L${x - w * 0.18} ${base}H${x + w * 0.12}Z`} fill="#c4b5fd" opacity="0.8" />
      <path d={`M${x - w / 2 - 0.6} ${base}H${x + w / 2 + 0.6}`} stroke="#ddd6fe" strokeWidth="1.2" />
    </g>
  );
  const win = (x: number, y: number, w: number, h: number, k: string) => (
    <g key={k}>
      <rect x={x - 1} y={y - 1} width={w + 2} height={h + 2} rx={w / 2 + 1} fill="#fbbf24" opacity="0.35" filter={url("glow")} />
      <path d={`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`} fill={url("win")} stroke="#1e3a8a" strokeWidth="0.4" />
      <path d={`M${x + w / 2} ${y}V${y + h}`} stroke="#92400e" strokeWidth="0.3" />
    </g>
  );
  return (
    <Frame still={still} clip={<path d="M12 84V40H26V52H38V30H62V52H74V40H88V84Z" />}>
      <defs>
        <Lin id={id("ice")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#f0f9ff"], [0.35, "#bae6fd"], [0.7, "#7dd3fc"], [1, "#6366f1"]]} />
        <Lin id={id("ice2")} x1={1} y1={0} x2={0} y2={1} stops={[[0, "#e0f2fe"], [0.5, "#93c5fd"], [1, "#4f46e5"]]} />
        <Lin id={id("snow")} stops={[[0, "#ffffff"], [1, "#bae6fd"]]} />
        <Rad id={id("win")} cx={0.5} cy={0.7} r={0.8} stops={[[0, "#fffbeb"], [0.5, "#fcd34d"], [1, "#d97706"]]} />
        <Lin id={id("gate")} stops={[[0, "#1e1b4b"], [1, "#4338ca"]]} />
        <Blur id={id("glow")} sd={1.4} />
      </defs>
      <GroundShadow cy={93} rx={42} ry={4} />
      {/* Muzli asos */}
      <path d="M6 86 Q18 77 32 81 Q50 75 68 81 Q82 77 94 86 Q94 93 50 94 Q6 93 6 86Z" fill={url("snow")} stroke="#93c5fd" strokeWidth="0.5" />
      {[[16, 84, 5], [84, 84, 5], [30, 86, 3.6], [70, 86, 3.6]].map(([x, y, s], i) => (
        <g key={i}>
          <path d={`M${x} ${y - s * 2}L${x - s * 0.6} ${y}H${x}Z`} fill="#e0f2fe" />
          <path d={`M${x} ${y - s * 2}L${x + s * 0.6} ${y}H${x}Z`} fill="#60a5fa" />
        </g>
      ))}
      {/* Orqa devor */}
      <path d="M22 84V52H26V49H30V52H34V49H38V52H62V49H66V52H70V49H74V52H78V84Z" fill={url("ice2")} stroke="#3730a3" strokeWidth="0.5" />
      {/* Yon minoralar */}
      {[12, 74].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="14" height="44" fill={url("ice")} stroke="#3730a3" strokeWidth="0.5" />
          <path d={`M${x + 2.5} 42L${x + 6} 82`} stroke="#fff" strokeWidth="0.8" opacity="0.55" />
          <path d={`M${x - 1} 40H${x + 15}V43H${x - 1}Z`} fill="#e0e7ff" stroke="#3730a3" strokeWidth="0.4" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${x + 1 + i * 3.6} 43l0.9 2.6l0.9 -2.6z`} fill="#e0f2fe" />
          ))}
          {win(x + 4.5, 52, 5, 8, `w${x}a`)}
          {win(x + 4.5, 66, 5, 8, `w${x}b`)}
        </g>
      ))}
      {spire(19, 17, 14, 40, "s1")}
      {spire(81, 17, 14, 40, "s2")}
      {/* Kichik minoralar */}
      {[32, 68].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="46" width="8" height="14" fill={url("ice")} stroke="#3730a3" strokeWidth="0.4" />
          {spire(x, 10, 30, 46, `m${x}`)}
        </g>
      ))}
      {/* Markaziy minora */}
      <rect x="38" y="30" width="24" height="54" fill={url("ice")} stroke="#3730a3" strokeWidth="0.6" />
      <path d="M41 33L47 82M57 33L53 60" stroke="#fff" strokeWidth="0.9" opacity="0.5" />
      <path d="M36.5 30H63.5V34H36.5Z" fill="#e0e7ff" stroke="#3730a3" strokeWidth="0.4" />
      {spire(50, 27, 2, 30, "c")}
      {/* Vitraj */}
      <circle cx="50" cy="43" r="6.6" fill="#fbbf24" opacity="0.4" filter={url("glow")} />
      <circle cx="50" cy="43" r="5.6" fill="#1e1b4b" stroke="#e0e7ff" strokeWidth="0.8" />
      {["#f43f5e", "#f59e0b", "#22c55e", "#06b6d4", "#8b5cf6", "#ec4899", "#facc15", "#3b82f6"].map((c, i) => {
        const a0 = (i / 8) * Math.PI * 2;
        const a1 = ((i + 1) / 8) * Math.PI * 2;
        return <path key={c} d={`M50 43L${50 + Math.cos(a0) * 4.8} ${43 + Math.sin(a0) * 4.8}A4.8 4.8 0 0 1 ${50 + Math.cos(a1) * 4.8} ${43 + Math.sin(a1) * 4.8}Z`} fill={c} stroke="#1e1b4b" strokeWidth="0.3" opacity="0.92" />;
      })}
      <circle cx="50" cy="43" r="1.4" fill="#fef3c7" />
      {win(44, 54, 4, 7, "c1")}
      {win(52, 54, 4, 7, "c2")}
      {/* Darvoza */}
      <path d="M43 84V75A7 7 0 0 1 57 75V84Z" fill="#fbbf24" opacity="0.4" filter={url("glow")} />
      <path d="M43.6 84V75.4A6.4 6.4 0 0 1 56.4 75.4V84Z" fill={url("gate")} stroke="#e0e7ff" strokeWidth="0.9" />
      <path d="M46.5 84V72.5M50 84V70M53.5 84V72.5M44 78H56M44 81H56" stroke="#fcd34d" strokeWidth="0.5" opacity="0.8" />
      {/* Bayroqlar */}
      {[[50, 2], [19, 14], [81, 14]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y}V${y - 6}`} stroke="#e0e7ff" strokeWidth="0.6" />
          <path d={`M${x} ${y - 6}Q${x + 3} ${y - 6.8} ${x + 5.5} ${y - 5}Q${x + 3} ${y - 4} ${x} ${y - 3.6}Z`} fill={i ? "#ec4899" : "#a855f7"} />
        </g>
      ))}
      <Glint x={8} y={30} s={3} still={still} />
      <Glint x={92} y={56} s={3.4} still={still} delay={0.7} />
      <Glint x={58} y={10} s={2.6} still={still} delay={1.4} />
      <Glint x={30} y={70} s={2} still={still} delay={2} color="#e0f2fe" />
    </Frame>
  );
}

/** Feniks — uch qator patli qanotlar, ko'zli dum patlari, toj, alanga va uchqunlar */
export function Phoenix({ still }: P) {
  const { id, url } = useIds();
  const bare = useBare();
  const feather = (len: number, w: number) => `M0 0Q${w} ${-len * 0.45} 0 ${-len}Q${-w} ${-len * 0.45} 0 0Z`;
  const wing = (rows: { n: number; len: number; w: number; from: number; to: number; fill: string }[]) =>
    rows.map((r, ri) =>
      Array.from({ length: r.n }, (_, i) => {
        const a = r.from + ((r.to - r.from) * i) / (r.n - 1);
        const len = r.len * (1 - Math.abs(i / (r.n - 1) - 0.35) * 0.35);
        return (
          <g key={`${ri}-${i}`} transform={`rotate(${a})`}>
            <path d={feather(len, r.w)} fill={r.fill} stroke="#7c1d06" strokeWidth="0.35" />
            <path d={`M0 0L0 ${-len * 0.92}`} stroke="#fff7d6" strokeWidth="0.35" opacity="0.7" />
          </g>
        );
      })
    );
  const rows = [
    { n: 9, len: 38, w: 5.4, from: -128, to: -34, fill: url("f1") },
    { n: 8, len: 27, w: 5, from: -120, to: -42, fill: url("f2") },
    { n: 6, len: 16, w: 4.4, from: -112, to: -52, fill: url("f3") },
  ];
  const plumes = [-26, -12, 0, 12, 26];
  return (
    <Frame still={still} clip={<path d="M50 24 Q60 40 56 60 Q50 70 44 60 Q40 40 50 24Z" />}>
      <defs>
        <Rad id={id("halo")} stops={[[0, "#fde047", 0.7], [0.4, "#fb923c", 0.35], [1, "#ef4444", 0]]} />
        <Lin id={id("f1")} x1={0} y1={1} x2={0} y2={0} stops={[[0, "#b91c1c"], [0.55, "#ef4444"], [1, "#f97316"]]} />
        <Lin id={id("f2")} x1={0} y1={1} x2={0} y2={0} stops={[[0, "#ea580c"], [0.6, "#f97316"], [1, "#facc15"]]} />
        <Lin id={id("f3")} x1={0} y1={1} x2={0} y2={0} stops={[[0, "#f59e0b"], [1, "#fef08a"]]} />
        <Lin id={id("body")} stops={[[0, "#fde047"], [0.35, "#f97316"], [1, "#b91c1c"]]} />
        <Lin id={id("plume")} stops={[[0, "#f97316"], [0.6, "#dc2626"], [1, "#7f1d1d"]]} />
        <Metal id={id("gold")} kind="gold" />
        <Blur id={id("bl")} sd={1.6} />
      </defs>
      {!bare && <circle cx="50" cy="44" r="48" fill={url("halo")} />}
      {/* Dum patlari */}
      {plumes.map((a, i) => (
        <g key={a} transform={`rotate(${a} 50 58)`}>
          <path d="M50 58 C47 70, 46 80, 49 92 Q50 94 51 92 C54 80, 53 70, 50 58Z" fill={url("plume")} stroke="#7f1d1d" strokeWidth="0.4" />
          <path d="M50 60 V90" stroke="#fde68a" strokeWidth="0.35" opacity="0.7" />
          <circle cx="50" cy={86 - Math.abs(i - 2) * 2} r="2.4" fill={url("gold")} />
          <circle cx="50" cy={86 - Math.abs(i - 2) * 2} r="1.2" fill="#1e3a8a" />
          <circle cx="49.6" cy={85.5 - Math.abs(i - 2) * 2} r="0.4" fill="#fff" />
        </g>
      ))}
      {/* Qanotlar */}
      <g transform="translate(45 46)">{wing(rows)}</g>
      <g transform="translate(55 46) scale(-1 1)">{wing(rows)}</g>
      {/* Tana */}
      <path d="M50 26 Q60 40 56 58 Q50 67 44 58 Q40 40 50 26Z" fill={url("body")} stroke="#7c1d06" strokeWidth="0.5" />
      {[38, 43, 48, 53].map((y, i) => (
        <path key={y} d={`M${46 + i * 0.3} ${y}Q50 ${y + 2.6} ${54 - i * 0.3} ${y}`} stroke="#fef08a" strokeWidth="0.7" fill="none" opacity="0.75" />
      ))}
      <ellipse cx="47.5" cy="38" rx="1.6" ry="5" fill="#fff" opacity="0.35" />
      {/* Toj patlari */}
      {[-30, -8, 14].map((a, i) => (
        <g key={a} transform={`rotate(${a} 50 24)`}>
          <path d="M50 24 Q49 15 51 10 Q52 16 50 24Z" fill={url("f2")} stroke="#7c1d06" strokeWidth="0.3" />
          <circle cx="51" cy={10.5 + i * 0.3} r="1.2" fill={url("gold")} />
        </g>
      ))}
      {/* Bosh */}
      <circle cx="50" cy="26.5" r="6.4" fill={url("body")} stroke="#7c1d06" strokeWidth="0.5" />
      <path d="M54.6 25.6 L60.5 27.6 L54.8 29.2Z" fill={url("gold")} stroke="#78350f" strokeWidth="0.4" />
      <circle cx="52.2" cy="25.4" r="1.4" fill="#fff" />
      <circle cx="52.5" cy="25.5" r="0.85" fill="#1c1917" />
      <circle cx="52.2" cy="25.1" r="0.35" fill="#fff" />
      <path d="M50.4 23.6 Q52.3 22.6 54 23.8" stroke="#7c1d06" strokeWidth="0.5" fill="none" />
      {/* Alangalar va uchqunlar */}
      <g filter={url("bl")} opacity="0.8">
        <path d="M44 66 Q42 72 46 76 Q45 71 48 68Z M56 66 Q58 72 54 76 Q55 71 52 68Z" fill="#fde047" />
      </g>
      {!bare && [[22, 70], [80, 66], [30, 14], [72, 12], [14, 46], [88, 42]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={0.9 + (i % 3) * 0.3} fill={i % 2 ? "#fde047" : "#fb923c"} />
      ))}
      <Glint x={20} y={24} s={3.2} still={still} color="#fef08a" />
      <Glint x={82} y={80} s={3} still={still} delay={0.8} color="#fde047" />
      <Glint x={64} y={18} s={2.4} still={still} delay={1.6} />
    </Frame>
  );
}

type C = readonly [V, V, V, V];
const cub = ([a, b, c, d]: C, t: number): V => {
  const m = 1 - t;
  return [m ** 3 * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t ** 3 * d[0], m ** 3 * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t ** 3 * d[1]];
};
const cubD = ([a, b, c, d]: C, t: number): V => {
  const m = 1 - t;
  return [3 * m * m * (b[0] - a[0]) + 6 * m * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]), 3 * m * m * (b[1] - a[1]) + 6 * m * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1])];
};
const DRAGON: C[] = [
  [[12, 86], [28, 97], [47, 88], [45, 72]],
  [[45, 72], [43, 57], [21, 59], [25, 45]],
  [[25, 45], [29, 31], [53, 34], [61, 47]],
  [[61, 47], [67, 57], [80, 53], [78, 38]],
];
const dragonD = `M${DRAGON[0][0].join(" ")}` + DRAGON.map((c) => `C${c[1].join(" ")} ${c[2].join(" ")} ${c[3].join(" ")}`).join("");

/** Zumrad ajdar — tangachali tana, oltin qorin, qizil qanot-tikanlar, shoxlar, mo'ylov, olovli marvarid */
export function Dragon({ still }: P) {
  const { id, url } = useIds();
  const spikes: { p: V; n: V; t: V; s: number }[] = [];
  DRAGON.forEach((c, ci) => {
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) / 4;
      const p = cub(c, t);
      const d = cubD(c, t);
      const L = Math.hypot(d[0], d[1]) || 1;
      const tg: V = [d[0] / L, d[1] / L];
      spikes.push({ p, n: [tg[1], -tg[0]], t: tg, s: 0.55 + (ci * 4 + k) / 22 });
    }
  });
  return (
    <Frame still={still} clip={<circle cx="28" cy="20" r="8" />}>
      <defs>
        <Lin id={id("body")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#34d399"], [0.4, "#059669"], [0.75, "#047857"], [1, "#022c22"]]} />
        <Lin id={id("spike")} x1={0} y1={0} x2={0} y2={1} stops={[[0, "#fb923c"], [1, "#b91c1c"]]} />
        <Metal id={id("gold")} kind="gold" />
        <Rad id={id("pearl")} cx={0.38} cy={0.35} r={0.7} stops={[[0, "#ffffff"], [0.45, "#dbeafe"], [0.8, "#60a5fa"], [1, "#1d4ed8"]]} />
        <Rad id={id("pglow")} stops={[[0, "#bfdbfe", 0.9], [0.5, "#60a5fa", 0.35], [1, "#60a5fa", 0]]} />
        <pattern id={id("scale")} width="3" height="2.6" patternUnits="userSpaceOnUse">
          <path d="M0 2.6 Q1.5 0.4 3 2.6" fill="none" stroke="#022c22" strokeWidth="0.45" opacity="0.7" />
          <path d="M0.6 2.2 Q1.5 1 2.4 2.2" fill="none" stroke="#a7f3d0" strokeWidth="0.3" opacity="0.6" />
        </pattern>
        <mask id={id("m")} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <path d={dragonD} stroke="#fff" strokeWidth="11" fill="none" strokeLinecap="round" />
        </mask>
      </defs>
      <GroundShadow cx={46} cy={95} rx={34} ry={3.2} o={0.35} />
      {/* Olovli marvarid */}
      <circle cx="28" cy="20" r="15" fill={url("pglow")} />
      {[0, 72, 144, 216, 288].map((r) => (
        <path key={r} d="M28 9 Q31 5 29 1 Q34 5 31 10Z" fill="#fb923c" opacity="0.85" transform={`rotate(${r} 28 20)`} />
      ))}
      <circle cx="28" cy="20" r="8" fill={url("pearl")} stroke="#1e40af" strokeWidth="0.4" />
      <ellipse cx="25.4" cy="17" rx="2.6" ry="1.6" fill="#fff" opacity="0.9" />
      {/* Tikanlar (orqa tomonda) */}
      {spikes.map(({ p, n, t, s }, i) => (
        <path
          key={i}
          d={`M${p[0] + n[0] * 4.4 - t[0] * 2.2 * s} ${p[1] + n[1] * 4.4 - t[1] * 2.2 * s}L${p[0] + n[0] * (8 + s * 3) + t[0] * 1.5} ${p[1] + n[1] * (8 + s * 3) + t[1] * 1.5}L${p[0] + n[0] * 4.4 + t[0] * 2.2 * s} ${p[1] + n[1] * 4.4 + t[1] * 2.2 * s}Z`}
          fill={url("spike")}
          stroke="#7f1d1d"
          strokeWidth="0.35"
        />
      ))}
      {/* Tana */}
      <path d={dragonD} stroke="#022c22" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d={dragonD} stroke={url("body")} strokeWidth="11" fill="none" strokeLinecap="round" />
      <g mask={url("m")}>
        <path d={dragonD} stroke={url("scale")} strokeWidth="11" fill="none" />
        <path d={dragonD} stroke="#92400e" strokeWidth="5" fill="none" transform="translate(1.6 2.4)" />
        <path d={dragonD} stroke={url("gold")} strokeWidth="4" fill="none" strokeDasharray="1.7 0.6" transform="translate(1.6 2.4)" />
        <path d={dragonD} stroke="#d1fae5" strokeWidth="1.6" fill="none" opacity="0.55" transform="translate(-1.6 -2.2)" />
      </g>
      {/* Panjalar */}
      {[cub(DRAGON[1], 0.15), cub(DRAGON[2], 0.55)].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y + 4})`}>
          <path d="M0 0 Q-2 4 -4 5 M0 0 Q0 4 -1 6 M0 0 Q2 4 2 6" stroke={url("gold")} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <path d="M-4 5l-1 1M-1 6l-0.4 1.2M2 6l0.4 1.2" stroke="#fff7d6" strokeWidth="0.6" strokeLinecap="round" />
        </g>
      ))}
      {/* Dum uchidagi yol */}
      <path d="M12 86 Q4 82 6 74 Q9 80 13 80 Q8 76 12 70 Q14 78 17 82Z" fill={url("spike")} stroke="#7f1d1d" strokeWidth="0.4" />
      {/* Yol (bosh ortida) */}
      <path d="M82 32 Q92 30 94 22 Q89 26 86 24 Q93 18 90 10 Q86 18 82 18 Q84 12 80 8 Q78 16 76 22Z" fill={url("spike")} stroke="#7f1d1d" strokeWidth="0.4" />
      {/* Shoxlar */}
      <path d="M80 20 Q84 12 92 8 Q86 14 88 16 Q84 16 82 22Z" fill={url("gold")} stroke="#78350f" strokeWidth="0.4" />
      <path d="M76 19 Q78 10 84 4 Q80 12 82 13 Q78 14 78 20Z" fill={url("gold")} stroke="#78350f" strokeWidth="0.4" />
      {/* Bosh */}
      <path d="M84 26 Q84 19 76 19 Q69 19 64 23 Q61 26 64 28.5 Q70 31 78 31.5 Q85 31.5 84 26Z" fill={url("body")} stroke="#022c22" strokeWidth="0.7" />
      <path d="M64.5 28.5 Q70 33.5 78 32 Q74 35.5 68 34 Q64 32.5 64.5 28.5Z" fill="#065f46" stroke="#022c22" strokeWidth="0.5" />
      <path d="M66 29.6l0.8 1.4l0.6 -1.2l0.8 1.4l0.6 -1.2l0.8 1.3" stroke="#fff" strokeWidth="0.45" fill="none" />
      <path d="M68 22.4 Q73 20.6 78 22" stroke="#022c22" strokeWidth="1" fill="none" />
      <ellipse cx="74.6" cy="24.2" rx="2" ry="1.4" fill="#fde047" stroke="#78350f" strokeWidth="0.4" />
      <ellipse cx="74.6" cy="24.2" rx="0.4" ry="1.2" fill="#111" />
      <circle cx="64.8" cy="25" r="0.6" fill="#022c22" />
      <path d="M70 21 Q74 19 79 20.4" stroke="#a7f3d0" strokeWidth="0.6" fill="none" opacity="0.7" />
      {/* Mo'ylovlar */}
      <path d="M64 26 Q56 24 52 30 Q50 34 54 34" stroke={url("gold")} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <path d="M65 28 Q60 34 62 40 Q63 43 66 41" stroke={url("gold")} strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <Glint x={40} y={8} s={2.8} still={still} />
      <Glint x={92} y={60} s={3.2} still={still} delay={0.9} color="#a7f3d0" />
      <Glint x={10} y={56} s={2.4} still={still} delay={1.7} color="#bfdbfe" />
    </Frame>
  );
}
