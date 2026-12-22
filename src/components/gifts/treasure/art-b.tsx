import { Blur, Frame, Gem, Glint, GroundShadow, Lin, Metal, Pearl, Rad, useIds } from "./kit";

type P = { still: boolean };

/** Oltin qumg'on — uzun jo'mrak, naqshli tutqich, firuza emal kamar, medalyon, o'yma islimiy naqsh */
export function GoldenJug({ still }: P) {
  const { id, url } = useIds();
  const body = "M50 30 C36 30, 30 44, 32 58 C34 72, 42 80, 50 80 C58 80, 66 72, 68 58 C70 44, 64 30, 50 30Z";
  return (
    <Frame still={still} clip={<path d={body} />}>
      <defs>
        <Metal id={id("g")} kind="gold" x1={0} y1={0} x2={1} y2={0.15} />
        <Metal id={id("gd")} kind="gold" />
        <Lin id={id("tq")} x1={0} y1={0} x2={1} y2={0} stops={[[0, "#0e7490"], [0.35, "#67e8f9"], [0.6, "#06b6d4"], [1, "#155e75"]]} />
        <Rad id={id("cob")} cx={0.4} cy={0.35} r={0.7} stops={[[0, "#3b82f6"], [1, "#172554"]]} />
        <Rad id={id("shade")} cx={0.32} cy={0.4} r={0.75} stops={[[0, "#fff", 0.28], [0.5, "#000", 0], [1, "#2a1600", 0.55]]} />
        <clipPath id={id("bc")}>
          <path d={body} />
        </clipPath>
      </defs>
      <GroundShadow cy={92} rx={22} />
      {/* Jo'mrak */}
      <path d="M34 61 C26 59, 22 50, 18 40 C16 34, 13 30, 9.5 26.5 L12.8 24.4 C16.6 28, 20.5 33, 23.8 39.5 C27.6 47, 31 52, 36 53Z" fill="#4a2a04" transform="translate(0.6 0.8)" />
      <path d="M34 61 C26 59, 22 50, 18 40 C16 34, 13 30, 9.5 26.5 L12.8 24.4 C16.6 28, 20.5 33, 23.8 39.5 C27.6 47, 31 52, 36 53Z" fill={url("gd")} stroke="#5a3205" strokeWidth="0.5" />
      <path d="M12 26 C16 30, 19 34, 22 40" stroke="#fff6d5" strokeWidth="0.7" fill="none" opacity="0.7" />
      <path d="M8.6 27.4 Q9 24 12.6 23.6 L14 25 Q11 25.6 10.4 28.2Z" fill={url("gd")} stroke="#5a3205" strokeWidth="0.4" />
      {[0.25, 0.5, 0.75].map((t) => (
        <circle key={t} cx={14 + t * 18} cy={30 + t * 24} r="0.8" fill="#67e8f9" stroke="#5a3205" strokeWidth="0.25" />
      ))}
      {/* Tutqich */}
      <path d="M65 38 C80 32, 87 50, 79 62 C75 68, 71 70, 66 71" stroke="#4a2a04" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M65 38 C80 32, 87 50, 79 62 C75 68, 71 70, 66 71" stroke={url("gd")} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <path d="M67 37.4 C78 33, 84 46, 80 56" stroke="#fff6d5" strokeWidth="0.7" fill="none" opacity="0.75" />
      <path d="M71 34 Q75 28 78 33 Q75 33 73 36Z" fill={url("gd")} stroke="#5a3205" strokeWidth="0.4" />
      <circle cx="82.6" cy="50" r="1.6" fill="#ef4444" stroke="#fde68a" strokeWidth="0.5" />
      {/* Bo'yin, og'iz, qopqoq */}
      <path d="M44 31 C44 25, 46.4 21, 45.4 16.6 L54.6 16.6 C53.6 21, 56 25, 56 31Z" fill={url("g")} stroke="#5a3205" strokeWidth="0.5" />
      <path d="M45 24h10" stroke={url("tq")} strokeWidth="2" />
      <path d="M45 24h10" stroke="#5a3205" strokeWidth="2.6" opacity="0.25" />
      {[46.5, 48.6, 50.7, 52.8].map((x) => (
        <circle key={x} cx={x + 0.5} cy="24" r="0.45" fill="#fde68a" />
      ))}
      <ellipse cx="50" cy="16" rx="7.4" ry="2.3" fill={url("gd")} stroke="#5a3205" strokeWidth="0.5" />
      <path d="M43.6 15.6 Q50 6.4 56.4 15.6Z" fill={url("g")} stroke="#5a3205" strokeWidth="0.5" />
      <path d="M46 13 Q50 9 54 13" stroke="#fff6d5" strokeWidth="0.5" fill="none" opacity="0.8" />
      <circle cx="50" cy="7.4" r="2" fill={url("gd")} stroke="#5a3205" strokeWidth="0.4" />
      <path d="M50 5.4 L51 2 L50 0.6 L49 2Z" fill={url("gd")} />
      <Gem cx={50} cy={12.2} r={1.1} kind="ruby" setting={false} />
      {/* Tana */}
      <path d={body} fill="#4a2a04" transform="translate(0.8 1)" />
      <path d={body} fill={url("g")} stroke="#5a3205" strokeWidth="0.6" />
      <g clipPath={url("bc")}>
        {/* Firuza kamar */}
        <path d="M28 40 Q50 45 72 40 L72 45 Q50 50 28 45Z" fill={url("tq")} stroke="#5a3205" strokeWidth="0.5" />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${32 + i * 3} ${43.6 + Math.sin((i / 12) * Math.PI) * 2.3}l1.2 -1.2l1.2 1.2l-1.2 1.2z`} fill="#fde68a" stroke="#5a3205" strokeWidth="0.2" />
        ))}
        {/* O'yma naqsh (islimiy) */}
        <g stroke="#6b3d07" strokeWidth="0.45" fill="none" opacity="0.55">
          <path d="M34 52 C38 48, 42 52, 40 56 C38 60, 34 58, 36 55" />
          <path d="M66 52 C62 48, 58 52, 60 56 C62 60, 66 58, 64 55" />
          <path d="M36 66 C40 70, 46 70, 50 74 C54 70, 60 70, 64 66" />
          <path d="M40 34 Q50 38 60 34" />
        </g>
        {/* Pastki toshlar qatori */}
        <path d="M30 68 Q50 74 70 68" stroke="#5a3205" strokeWidth="2.4" fill="none" />
        <path d="M30 68 Q50 74 70 68" stroke={url("gd")} strokeWidth="1.7" fill="none" />
        <circle cx="50" cy="40" r="40" fill={url("shade")} />
      </g>
      {[35, 42.5, 57.5, 65].map((x, i) => (
        <Gem key={x} cx={x} cy={70.2 + (Math.abs(x - 50) < 10 ? 1.6 : 0)} r={1.25} kind={i % 2 ? "turquoise" : "ruby"} setting={false} />
      ))}
      {/* Medalyon */}
      <circle cx="50" cy="58" r="9.4" fill="#4a2a04" />
      <circle cx="50" cy="58" r="8.8" fill={url("gd")} />
      <circle cx="50" cy="58" r="7" fill={url("cob")} stroke="#5a3205" strokeWidth="0.4" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M50 58 Q51.6 54.6 50 51.6 Q48.4 54.6 50 58Z" fill="#fde68a" stroke="#92400e" strokeWidth="0.2" transform={`rotate(${i * 45} 50 58)`} />
      ))}
      <Gem cx={50} cy={58} r={2} kind="ruby" setting={false} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={50 + Math.cos(a) * 7.9} cy={58 + Math.sin(a) * 7.9} r="0.42" fill="#fff7d6" />;
      })}
      {/* Oyoq */}
      <path d="M43 79 L40.5 87.5 Q50 90.5 59.5 87.5 L57 79Z" fill={url("g")} stroke="#5a3205" strokeWidth="0.5" />
      <ellipse cx="50" cy="88.4" rx="12" ry="2.8" fill={url("gd")} stroke="#5a3205" strokeWidth="0.5" />
      <path d="M41 88 Q50 90 59 88" stroke="#fff6d5" strokeWidth="0.5" fill="none" opacity="0.7" />
      {/* Yaltirashlar */}
      <ellipse cx="39.5" cy="54" rx="2.2" ry="11" fill="#fff" opacity="0.4" transform="rotate(8 39.5 54)" />
      <ellipse cx="41" cy="47" rx="0.9" ry="3.4" fill="#fff" opacity="0.85" transform="rotate(8 41 47)" />
      <Glint x={42} y={46} s={2.6} still={still} />
      <Glint x={86} y={22} s={3.2} still={still} delay={0.8} color="#fde68a" />
      <Glint x={14} y={80} s={2.6} still={still} delay={1.6} />
    </Frame>
  );
}

const ROMAN = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];

/** Cho'ntak soati — zanjir, tirqishli toj, emal siferblat, rim raqamlari, ko'k po'lat strelkalar, kichik sekund siferblati, oyna aksi */
export function PocketWatch({ still }: P) {
  const { id, url } = useIds();
  const cx = 50, cy = 57;
  const links = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const x = (1 - t) ** 2 * 46 + 2 * (1 - t) * t * 16 + t * t * 6;
    const y = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * 6 + t * t * 44;
    return { x, y, r: i % 2 ? 0 : 1, a: Math.atan2(y - 10, x - 46) * (180 / Math.PI) };
  });
  return (
    <Frame still={still} clip={<circle cx={cx} cy={cy} r="27.5" />}>
      <defs>
        <Metal id={id("g")} kind="gold" />
        <Metal id={id("g2")} kind="gold" x1={1} y1={0} x2={0} y2={1} />
        <Rad id={id("dial")} cx={0.45} cy={0.4} r={0.65} stops={[[0, "#fffdf7"], [0.8, "#f4ecd8"], [1, "#d9ccae"]]} />
        <Lin id={id("blue")} stops={[[0, "#3b5bdb"], [1, "#172554"]]} />
        <Lin id={id("glass")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#fff", 0.55], [0.45, "#fff", 0.05], [1, "#fff", 0]]} />
      </defs>
      <GroundShadow cy={94} rx={26} />
      {/* Zanjir */}
      {links.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx={l.r ? 1.7 : 1.9} ry={l.r ? 0.95 : 1.1} fill="none" stroke={url("g")} strokeWidth="1" transform={`rotate(${l.a + (l.r ? 0 : 90)} ${l.x} ${l.y})`} />
      ))}
      <path d="M4 44 l2 1.6 l-1 3 l-2.6 -0.6z" fill={url("g")} stroke="#5a3205" strokeWidth="0.3" />
      {/* Halqa va toj */}
      <circle cx="50" cy="11" r="5.4" fill="none" stroke="#4a2a04" strokeWidth="2.8" />
      <circle cx="50" cy="11" r="5.4" fill="none" stroke={url("g")} strokeWidth="2" />
      <rect x="45.6" y="16" width="8.8" height="7" rx="1.6" fill={url("g2")} stroke="#4a2a04" strokeWidth="0.5" />
      {[46.8, 48.2, 49.6, 51, 52.4].map((x) => (
        <path key={x} d={`M${x + 0.2} 16.6V22.4`} stroke="#5a3205" strokeWidth="0.45" />
      ))}
      <rect x="47.5" y="22.5" width="5" height="3" fill={url("g")} stroke="#4a2a04" strokeWidth="0.4" />
      {/* Korpus */}
      <circle cx={cx} cy={cy + 1} r="34.5" fill="#3a2003" />
      <circle cx={cx} cy={cy} r="34.5" fill={url("g")} />
      <circle cx={cx} cy={cy} r="32" fill="none" stroke="#5a3205" strokeWidth="0.5" />
      {Array.from({ length: 90 }, (_, i) => {
        const a = (i / 90) * Math.PI * 2;
        return <path key={i} d={`M${cx + Math.cos(a) * 30.4} ${cy + Math.sin(a) * 30.4}L${cx + Math.cos(a) * 32} ${cy + Math.sin(a) * 32}`} stroke={i % 2 ? "#fff3c4" : "#6b3d07"} strokeWidth="0.55" />;
      })}
      <circle cx={cx} cy={cy} r="30" fill={url("g2")} />
      {/* Siferblat */}
      <circle cx={cx} cy={cy} r="27.5" fill={url("dial")} stroke="#8a6a2a" strokeWidth="0.5" />
      <circle cx={cx} cy={cy} r="25.6" fill="none" stroke="#1c1917" strokeWidth="0.3" />
      <circle cx={cx} cy={cy} r="23.6" fill="none" stroke="#1c1917" strokeWidth="0.3" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2;
        const big = i % 5 === 0;
        return <path key={i} d={`M${cx + Math.cos(a) * 23.6} ${cy + Math.sin(a) * 23.6}L${cx + Math.cos(a) * (big ? 26.4 : 25.6)} ${cy + Math.sin(a) * (big ? 26.4 : 25.6)}`} stroke="#1c1917" strokeWidth={big ? 0.8 : 0.35} />;
      })}
      {ROMAN.map((r, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return (
          <text key={r} x={cx + Math.cos(a) * 19.2} y={cy + Math.sin(a) * 19.2 + 1.7} textAnchor="middle" fontSize="4.6" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fill="#1c1917">
            {r}
          </text>
        );
      })}
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="2.6" fontFamily="Georgia, serif" letterSpacing="0.5" fill="#7c5a1e">ITXIVA</text>
      <text x={cx} y={cy - 5.4} textAnchor="middle" fontSize="1.7" fontFamily="Georgia, serif" fill="#7c5a1e" opacity="0.8">Xiva · 2026</text>
      {/* Sekund siferblati */}
      <circle cx={cx} cy={cy + 11} r="5.6" fill="#f1e8d2" stroke="#8a6a2a" strokeWidth="0.4" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <path key={i} d={`M${cx + Math.cos(a) * 4.4} ${cy + 11 + Math.sin(a) * 4.4}L${cx + Math.cos(a) * 5.4} ${cy + 11 + Math.sin(a) * 5.4}`} stroke="#1c1917" strokeWidth="0.3" />;
      })}
      <path d={`M${cx} ${cy + 11}L${cx + 2.6} ${cy + 7.6}`} stroke="#1c1917" strokeWidth="0.45" strokeLinecap="round" />
      {/* Strelkalar (10:10) */}
      <g transform={`rotate(-60 ${cx} ${cy})`}>
        <path d={`M${cx - 0.9} ${cy + 3}L${cx} ${cy - 12}L${cx + 0.9} ${cy + 3}Z`} fill={url("blue")} />
        <circle cx={cx} cy={cy - 10} r="1.9" fill="none" stroke={url("blue")} strokeWidth="0.9" />
      </g>
      <g transform={`rotate(60 ${cx} ${cy})`}>
        <path d={`M${cx - 0.7} ${cy + 4}L${cx} ${cy - 21}L${cx + 0.7} ${cy + 4}Z`} fill={url("blue")} />
        <circle cx={cx} cy={cy - 17} r="1.4" fill="none" stroke={url("blue")} strokeWidth="0.7" />
      </g>
      <circle cx={cx} cy={cy} r="1.8" fill={url("g")} stroke="#4a2a04" strokeWidth="0.3" />
      <circle cx={cx} cy={cy} r="0.6" fill="#1e3a8a" />
      {/* Oyna aksi */}
      <path d={`M${cx - 24} ${cy - 6}A24 24 0 0 1 ${cx + 6} ${cy - 24}A28 28 0 0 0 ${cx - 24} ${cy - 6}Z`} fill="#fff" opacity="0.5" />
      <circle cx={cx} cy={cy} r="27.5" fill={url("glass")} />
      <ellipse cx="28" cy="40" rx="1.6" ry="3.6" fill="#fff" opacity="0.9" transform="rotate(40 28 40)" />
      <Glint x={22} y={34} s={3} still={still} />
      <Glint x={86} y={30} s={3.4} still={still} delay={1} color="#fde68a" />
    </Frame>
  );
}

/** Xiva minorasi — torayib boruvchi minora, firuza va kobalt koshinlar, g'isht naqshi, fonus-ayvon, oltin hilol */
export function Minaret({ still }: P) {
  const { id, url } = useIds();
  const tower = "M35 86 L41 27 H59 L65 86Z";
  const bands: [number, number, string][] = [
    [27, 31, "tile"],
    [31, 33, "cob"],
    [33, 41, "brick"],
    [41, 46, "tile"],
    [46, 47.5, "white"],
    [47.5, 56, "brick"],
    [56, 62, "tile2"],
    [62, 63.5, "cob"],
    [63.5, 73, "brick"],
    [73, 79, "tile"],
    [79, 86, "brick"],
  ];
  const fill = (k: string) => (k === "tile" ? url("tile") : k === "tile2" ? url("tile2") : k === "cob" ? "#1e3a8a" : k === "white" ? "#f8fafc" : url("brick"));
  return (
    <Frame still={still} clip={<path d={tower} />}>
      <defs>
        <pattern id={id("brick")} width="4" height="2.4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2.4" fill="#d6a46c" />
          <path d="M0 0.05H4M0 1.25H4M1 0V1.2M3 1.2V2.4" stroke="#9a6a38" strokeWidth="0.25" />
        </pattern>
        <pattern id={id("tile")} width="3.2" height="3.2" patternUnits="userSpaceOnUse">
          <rect width="3.2" height="3.2" fill="#0891b2" />
          <path d="M1.6 0.3L2.9 1.6L1.6 2.9L0.3 1.6Z" fill="#a5f3fc" />
          <circle cx="1.6" cy="1.6" r="0.45" fill="#1e3a8a" />
        </pattern>
        <pattern id={id("tile2")} width="4" height="3" patternUnits="userSpaceOnUse">
          <rect width="4" height="3" fill="#1e40af" />
          <path d="M0 3 Q2 0 4 3" fill="none" stroke="#67e8f9" strokeWidth="0.5" />
          <circle cx="2" cy="2.2" r="0.4" fill="#fde68a" />
        </pattern>
        <Lin id={id("shade")} x1={0} y1={0} x2={1} y2={0} stops={[[0, "#fff", 0.3], [0.3, "#fff", 0], [0.6, "#000", 0.1], [1, "#000", 0.55]]} />
        <Lin id={id("dome")} x1={0} y1={0} x2={1} y2={0} stops={[[0, "#a5f3fc"], [0.4, "#06b6d4"], [1, "#0e3a52"]]} />
        <Metal id={id("gold")} kind="gold" />
        <clipPath id={id("tc")}>
          <path d={tower} />
        </clipPath>
        <Blur id={id("bl")} sd={0.8} />
      </defs>
      <GroundShadow cy={94} rx={32} />
      {/* Poydevor */}
      <path d="M24 92 H76 L73 87 H27Z" fill="#b07a45" stroke="#7a4f24" strokeWidth="0.4" />
      <path d="M28 87 H72 L70 84 H30Z" fill={url("brick")} stroke="#7a4f24" strokeWidth="0.4" />
      {/* Minora tanasi */}
      <g clipPath={url("tc")}>
        {bands.map(([a, b, k]) => (
          <rect key={a} x="30" y={a} width="40" height={b - a} fill={fill(k)} />
        ))}
        {[41, 56, 73].map((y) => (
          <g key={y}>
            <path d={`M30 ${y}H70`} stroke="#fde68a" strokeWidth="0.4" />
            <path d={`M30 ${y + (y === 56 ? 6 : 5)}H70`} stroke="#fde68a" strokeWidth="0.4" />
          </g>
        ))}
        {/* Yozuv kamari */}
        <path d="M30 51.8H70" stroke="#1e3a8a" strokeWidth="2.6" />
        <path d="M36 51.8 q1 -1 2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0 t2 0" stroke="#e0f2fe" strokeWidth="0.45" fill="none" />
        <rect x="30" y="25" width="40" height="62" fill={url("shade")} />
      </g>
      <path d={tower} fill="none" stroke="#5a3a1a" strokeWidth="0.5" />
      {/* Eshik */}
      <path d="M45 86 V79 Q50 73 55 79 V86Z" fill="#1e3a8a" stroke="#67e8f9" strokeWidth="1" />
      <path d="M46.6 86 V79.6 Q50 75.4 53.4 79.6 V86Z" fill="#3b2410" />
      <path d="M50 76 V86" stroke="#7a4f24" strokeWidth="0.4" />
      {/* Ayvon (fonus) */}
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${38.5 + i * 2.6} 27 q1.3 -2 2.6 0`} fill="#0e7490" stroke="#a5f3fc" strokeWidth="0.3" />
      ))}
      <rect x="38" y="16" width="24" height="9.4" fill={url("brick")} stroke="#5a3a1a" strokeWidth="0.4" />
      {[40, 45, 50, 55].map((x) => (
        <g key={x}>
          <path d={`M${x + 0.6} 24.6 V20 Q${x + 2} 17.6 ${x + 3.4} 20 V24.6Z`} fill="#fbbf24" opacity="0.55" filter={url("bl")} />
          <path d={`M${x + 0.6} 24.6 V20 Q${x + 2} 17.6 ${x + 3.4} 20 V24.6Z`} fill="#3b2410" stroke="#67e8f9" strokeWidth="0.4" />
        </g>
      ))}
      <rect x="38" y="16" width="24" height="9.4" fill={url("shade")} />
      <rect x="36.6" y="14.4" width="26.8" height="2" fill="#0e7490" stroke="#a5f3fc" strokeWidth="0.3" />
      {/* Gumbaz va hilol */}
      <path d="M40.5 14.4 Q40.5 6 50 5.2 Q59.5 6 59.5 14.4Z" fill={url("dome")} stroke="#0e3a52" strokeWidth="0.4" />
      <path d="M43 12 Q44 8 49 7" stroke="#fff" strokeWidth="0.7" fill="none" opacity="0.6" />
      <path d="M50 5.2 V1.4" stroke={url("gold")} strokeWidth="0.9" />
      <circle cx="50" cy="2.9" r="0.9" fill={url("gold")} />
      <path d="M52.6 -2.2 A2.8 2.8 0 1 0 52.6 2 A2.2 2.2 0 1 1 52.6 -2.2Z" fill={url("gold")} transform="translate(-1.6 -0.6)" />
      <Glint x={18} y={20} s={3} still={still} color="#fde68a" />
      <Glint x={84} y={64} s={2.8} still={still} delay={1.2} />
      <Glint x={62} y={40} s={2} still={still} delay={0.6} color="#a5f3fc" />
    </Frame>
  );
}

/** Faberge uslubidagi tuxum — gilyosh qizil emal, oltin to'r (sferik), tutashuvlarda olmos, kamar, toj, uch oyoqli tagkursi */
export function JewelEgg({ still }: P) {
  const { id, url } = useIds();
  const egg = "M50 12 C67 12, 75 35, 75 51 C75 68, 64 80, 50 80 C36 80, 25 68, 25 51 C25 35, 33 12, 50 12Z";
  const C = 48, H = 34;
  const meridians = [-21, -13, -5, 5, 13, 21];
  const parallels = [22, 32, 62, 71];
  const half = (y: number) => {
    // Tuxum shakli: yuqorisi ingichkaroq
    const k = (y - C) / H;
    const w = y < C ? 25 * Math.sqrt(Math.max(0, 1 - k * k)) * (0.86 + 0.14 * (1 + k)) : 25 * Math.sqrt(Math.max(0, 1 - k * k));
    return w;
  };
  return (
    <Frame still={still} clip={<path d={egg} />}>
      <defs>
        <Rad id={id("en")} cx={0.38} cy={0.32} r={0.8} stops={[[0, "#fb7185"], [0.35, "#e11d48"], [0.75, "#881337"], [1, "#3f0313"]]} />
        <Rad id={id("hl")} cx={0.32} cy={0.26} r={0.5} stops={[[0, "#fff", 0.6], [1, "#fff", 0]]} />
        <Metal id={id("g")} kind="gold" />
        <Metal id={id("gv")} kind="gold" x1={0} y1={0} x2={0} y2={1} />
        <clipPath id={id("ec")}>
          <path d={egg} />
        </clipPath>
      </defs>
      <GroundShadow cy={95} rx={22} />
      {/* Tagkursi */}
      <ellipse cx="50" cy="91" rx="16" ry="3.4" fill={url("gv")} stroke="#4a2a04" strokeWidth="0.5" />
      <ellipse cx="50" cy="90.2" rx="12" ry="2" fill="#4a2a04" opacity="0.35" />
      {[-1, 1].map((s) => (
        <path key={s} d={`M50 80 Q${50 + s * 10} 82 ${50 + s * 12} 90`} stroke="#4a2a04" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      ))}
      {[-1, 1].map((s) => (
        <path key={s} d={`M50 80 Q${50 + s * 10} 82 ${50 + s * 12} 90`} stroke={url("g")} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ))}
      <path d="M50 80 V91" stroke={url("g")} strokeWidth="2" />
      <ellipse cx="50" cy="80" rx="8" ry="2.4" fill={url("gv")} stroke="#4a2a04" strokeWidth="0.4" />
      {/* Tuxum */}
      <path d={egg} fill="#2a0209" transform="translate(0.8 1)" />
      <path d={egg} fill={url("en")} />
      <g clipPath={url("ec")}>
        {/* Gilyosh: markazdan nur chiziqlari */}
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2;
          return <path key={i} d={`M50 ${C}L${50 + Math.cos(a) * 40} ${C + Math.sin(a) * 40}`} stroke="#fff" strokeWidth="0.25" opacity="0.12" />;
        })}
        {[8, 14, 20].map((r) => (
          <circle key={r} cx="50" cy={C} r={r} fill="none" stroke="#fff" strokeWidth="0.2" opacity="0.1" />
        ))}
        {/* Oltin to'r */}
        {meridians.map((m) => (
          <ellipse key={m} cx="50" cy={C} rx={Math.abs(m)} ry={H} fill="none" stroke="#4a2a04" strokeWidth="1.3" />
        ))}
        {meridians.map((m) => (
          <ellipse key={m} cx="50" cy={C} rx={Math.abs(m)} ry={H} fill="none" stroke={url("g")} strokeWidth="0.8" />
        ))}
        {parallels.map((y) => (
          <g key={y}>
            <ellipse cx="50" cy={y} rx={half(y)} ry={2.2} fill="none" stroke="#4a2a04" strokeWidth="1.3" />
            <ellipse cx="50" cy={y} rx={half(y)} ry={2.2} fill="none" stroke={url("g")} strokeWidth="0.8" />
          </g>
        ))}
        {parallels.flatMap((y) =>
          meridians.map((m) => {
            const k = (y + 2.2 - C) / H;
            const x = 50 + m * Math.sqrt(Math.max(0, 1 - k * k));
            return <Pearl key={`${y}${m}`} cx={x} cy={y + 2.2} r={0.85} />;
          })
        )}
        <path d={egg} fill={url("hl")} />
      </g>
      <path d={egg} fill="none" stroke="#4a2a04" strokeWidth="0.6" />
      {/* O'rta kamar */}
      <path d="M25.2 46 Q50 52 74.8 46 L74.9 50.6 Q50 56.6 25.1 50.6Z" fill={url("gv")} stroke="#4a2a04" strokeWidth="0.5" />
      {Array.from({ length: 15 }, (_, i) => {
        const x = 28.5 + i * 3.08;
        const y = 48.3 + Math.sin(((x - 25) / 50) * Math.PI) * 3;
        return <Gem key={i} cx={x} cy={y} r={0.95} kind="diamond" setting={false} />;
      })}
      {/* Markaziy olmos va yoqutlar */}
      <Gem cx={50} cy={64} r={4.2} kind="diamond" />
      <Gem cx={40.5} cy={63} r={1.8} kind="ruby" />
      <Gem cx={59.5} cy={63} r={1.8} kind="ruby" />
      {/* Toj */}
      <path d="M44 13.4 L45 9 L47.4 11.4 L50 7.6 L52.6 11.4 L55 9 L56 13.4 Q50 15.2 44 13.4Z" fill={url("gv")} stroke="#4a2a04" strokeWidth="0.45" />
      <Pearl cx={45} cy={8.6} r={0.9} />
      <Pearl cx={55} cy={8.6} r={0.9} />
      <Gem cx={50} cy={6.4} r={1.8} kind="emerald" setting={false} />
      <ellipse cx="38" cy="26" rx="3" ry="7" fill="#fff" opacity="0.4" transform="rotate(28 38 26)" />
      <Glint x={38} y={24} s={2.8} still={still} />
      <Glint x={84} y={40} s={3.2} still={still} delay={0.9} color="#fde68a" />
      <Glint x={16} y={70} s={2.6} still={still} delay={1.7} />
    </Frame>
  );
}

/** Usturlob — jez gardish, daraja shkalasi, ko'k emal plastina, almukantaratlar, ochiq ishlangan rete, yulduz ko'rsatkichlari, chizg'ich */
export function Astrolabe({ still }: P) {
  const { id, url } = useIds();
  const cx = 50, cy = 55;
  const stars: [number, number][] = [
    [-14, -10], [12, -14], [18, 6], [-6, 16], [-18, 8], [4, -4], [10, 14],
  ];
  return (
    <Frame still={still} clip={<circle cx={cx} cy={cy} r="38" />}>
      <defs>
        <Metal id={id("b")} kind="brass" />
        <Metal id={id("b2")} kind="brass" x1={1} y1={0} x2={0} y2={1} />
        <Metal id={id("g")} kind="gold" />
        <Rad id={id("pl")} cx={0.42} cy={0.38} r={0.7} stops={[[0, "#2b4c9b"], [0.7, "#142a63"], [1, "#0a1636"]]} />
        <Rad id={id("hl")} cx={0.3} cy={0.25} r={0.6} stops={[[0, "#fff", 0.35], [1, "#fff", 0]]} />
      </defs>
      <GroundShadow cy={95} rx={30} />
      {/* Taxt (yuqori bezak) va halqa */}
      <circle cx="50" cy="7" r="4.2" fill="none" stroke="#3d2306" strokeWidth="2.6" />
      <circle cx="50" cy="7" r="4.2" fill="none" stroke={url("b")} strokeWidth="1.8" />
      <path d="M38 22 Q40 14 46 13 Q48 10 50 10.5 Q52 10 54 13 Q60 14 62 22Z" fill={url("b2")} stroke="#3d2306" strokeWidth="0.5" />
      <path d="M42 20 Q46 15 50 15.5 Q54 15 58 20" stroke="#3d2306" strokeWidth="0.5" fill="none" />
      <circle cx="50" cy="17.6" r="1.5" fill="#1e3a8a" stroke="#f3d38a" strokeWidth="0.4" />
      {/* Mater */}
      <circle cx={cx} cy={cy + 1} r="38" fill="#2a1704" />
      <circle cx={cx} cy={cy} r="38" fill={url("b")} />
      <circle cx={cx} cy={cy} r="36.6" fill="none" stroke="#3d2306" strokeWidth="0.4" />
      <circle cx={cx} cy={cy} r="31" fill="none" stroke="#3d2306" strokeWidth="0.5" />
      {Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * Math.PI * 2;
        const L = i % 10 === 0 ? 4.6 : i % 2 === 0 ? 2.6 : 1.6;
        return <path key={i} d={`M${cx + Math.cos(a) * 36.4} ${cy + Math.sin(a) * 36.4}L${cx + Math.cos(a) * (36.4 - L)} ${cy + Math.sin(a) * (36.4 - L)}`} stroke="#3d2306" strokeWidth={i % 10 === 0 ? 0.55 : 0.3} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
        return <circle key={i} cx={cx + Math.cos(a) * 33.4} cy={cy + Math.sin(a) * 33.4} r="0.7" fill="#3d2306" />;
      })}
      {/* Plastina */}
      <circle cx={cx} cy={cy} r="30.4" fill={url("pl")} stroke="#3d2306" strokeWidth="0.5" />
      <g stroke="#f3d38a" fill="none" opacity="0.55">
        {[6, 10, 14.5, 19.5, 25].map((r, i) => (
          <circle key={r} cx={cx} cy={cy - 6 + i * 1.6} r={r} strokeWidth="0.3" />
        ))}
        <path d={`M${cx - 30} ${cy}H${cx + 30}M${cx} ${cy - 30}V${cy + 30}`} strokeWidth="0.35" />
        {[-20, -10, 10, 20].map((d) => (
          <path key={d} d={`M${cx} ${cy - 30}Q${cx + d * 1.6} ${cy} ${cx} ${cy + 30}`} strokeWidth="0.25" />
        ))}
      </g>
      {/* Rete: ekliptika halqasi va yulduz ko'rsatkichlari */}
      <circle cx={cx + 2} cy={cy - 6} r="18" fill="none" stroke="#3d2306" strokeWidth="3" />
      <circle cx={cx + 2} cy={cy - 6} r="18" fill="none" stroke={url("g")} strokeWidth="2.2" />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return <path key={i} d={`M${cx + 2 + Math.cos(a) * 17} ${cy - 6 + Math.sin(a) * 17}L${cx + 2 + Math.cos(a) * 19} ${cy - 6 + Math.sin(a) * 19}`} stroke="#5a3205" strokeWidth="0.3" />;
      })}
      <circle cx={cx} cy={cy} r="26" fill="none" stroke="#3d2306" strokeWidth="2.2" />
      <circle cx={cx} cy={cy} r="26" fill="none" stroke={url("g")} strokeWidth="1.5" />
      <path d={`M${cx - 26} ${cy}H${cx + 26}M${cx} ${cy - 26}V${cy + 26}`} stroke={url("g")} strokeWidth="1.2" />
      {stars.map(([dx, dy], i) => {
        const x = cx + dx, y = cy + dy;
        return (
          <g key={i}>
            <path d={`M${cx + dx * 0.4} ${cy + dy * 0.4}Q${x - dy * 0.25} ${y + dx * 0.25} ${x} ${y}`} stroke={url("g")} strokeWidth="1" fill="none" />
            <path d={`M${x} ${y}l1.4 -0.4l-1.4 -2.4l-1.4 2.4z`} fill={url("g")} transform={`rotate(${(Math.atan2(dy, dx) * 180) / Math.PI + 90} ${x} ${y})`} />
            <circle cx={x} cy={y} r="0.6" fill="#fff7d6" />
          </g>
        );
      })}
      {/* Chizg'ich (alidada) */}
      <g transform={`rotate(-32 ${cx} ${cy})`}>
        <path d={`M${cx - 35} ${cy}L${cx - 29} ${cy - 1.8}H${cx + 29}L${cx + 35} ${cy}L${cx + 29} ${cy + 1.8}H${cx - 29}Z`} fill="#3d2306" transform="translate(0.4 0.6)" />
        <path d={`M${cx - 35} ${cy}L${cx - 29} ${cy - 1.8}H${cx + 29}L${cx + 35} ${cy}L${cx + 29} ${cy + 1.8}H${cx - 29}Z`} fill={url("b2")} stroke="#3d2306" strokeWidth="0.4" />
        <path d={`M${cx - 28} ${cy - 0.6}H${cx + 28}`} stroke="#fff3c4" strokeWidth="0.4" opacity="0.8" />
        {[-22, 22].map((d) => (
          <rect key={d} x={cx + d - 1.2} y={cy - 3.8} width="2.4" height="2.2" fill={url("b")} stroke="#3d2306" strokeWidth="0.3" />
        ))}
      </g>
      <circle cx={cx} cy={cy} r="2.8" fill={url("g")} stroke="#3d2306" strokeWidth="0.5" />
      <circle cx={cx} cy={cy} r="1" fill="#3d2306" />
      <circle cx={cx} cy={cy} r="38" fill={url("hl")} />
      <Glint x={24} y={36} s={2.8} still={still} />
      <Glint x={86} y={22} s={3.4} still={still} delay={0.8} color="#fde68a" />
      <Glint x={78} y={86} s={2.4} still={still} delay={1.6} color="#bfdbfe" />
    </Frame>
  );
}
