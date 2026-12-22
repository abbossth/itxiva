import type { ReactNode } from "react";
import { Blur, Frame, Glint, GroundShadow, Lin, Metal, Rad, useBare, useIds } from "./kit";

type P = { still: boolean };

/** Flagman telefon — titan ramka, matlangan shisha orqa, 3 linzali kamera bloki (rangli qoplama akslari), chiroq, LiDAR, tugmalar */
export function FlagshipPhone({ still }: P) {
  const { id, url } = useIds();
  const lens = (x: number, y: number, k: number) => (
    <g key={k}>
      <circle cx={x} cy={y + 0.5} r="4.9" fill="#000" opacity="0.5" />
      <circle cx={x} cy={y} r="4.7" fill={url("chrome")} />
      <circle cx={x} cy={y} r="3.9" fill="#050505" />
      <circle cx={x} cy={y} r="3.2" fill={url("glass")} />
      <path d={`M${x - 2.4} ${y - 1}A2.6 2.6 0 0 1 ${x + 0.6} ${y - 2.5}`} stroke="#a78bfa" strokeWidth="0.6" fill="none" opacity="0.8" />
      <path d={`M${x + 2.4} ${y + 0.8}A2.6 2.6 0 0 1 ${x - 0.2} ${y + 2.5}`} stroke="#34d399" strokeWidth="0.5" fill="none" opacity="0.6" />
      <circle cx={x} cy={y} r="1.3" fill="#0b0b12" />
      <circle cx={x - 1.1} cy={y - 1.2} r="0.55" fill="#fff" opacity="0.9" />
      <circle cx={x + 0.9} cy={y + 1} r="0.3" fill="#fff" opacity="0.5" />
    </g>
  );
  return (
    <Frame still={still} clip={<rect x="29" y="7" width="42" height="85" rx="8.5" />}>
      <defs>
        <Metal id={id("ti")} kind="silver" x1={0} y1={0} x2={1} y2={0.2} />
        <Metal id={id("chrome")} kind="chrome" />
        <Lin id={id("back")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#4c1d95"], [0.35, "#6d28d9"], [0.65, "#3b0764"], [1, "#1e1b4b"]]} />
        <Lin id={id("plat")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#7c3aed"], [1, "#2e1065"]]} />
        <Rad id={id("glass")} cx={0.4} cy={0.35} r={0.7} stops={[[0, "#312e81"], [0.6, "#0f0a2e"], [1, "#000"]]} />
        <Rad id={id("flash")} stops={[[0, "#fffbeb"], [0.6, "#fde68a"], [1, "#b45309"]]} />
        <Lin id={id("sheen")} x1={0} y1={0} x2={1} y2={0} stops={[[0, "#fff", 0], [0.5, "#fff", 0.22], [1, "#fff", 0]]} />
      </defs>
      <GroundShadow cy={95} rx={24} ry={3.2} />
      <g transform="rotate(-8 50 50)">
        {/* Yon tugmalar */}
        <rect x="26.4" y="20" width="2.2" height="4" rx="1" fill={url("ti")} />
        <rect x="26.4" y="27" width="2.2" height="7.5" rx="1" fill={url("ti")} />
        <rect x="26.4" y="36" width="2.2" height="7.5" rx="1" fill={url("ti")} />
        <rect x="71.4" y="29" width="2.2" height="12" rx="1" fill={url("ti")} />
        {/* Ramka */}
        <rect x="27.6" y="5.6" width="44.8" height="88" rx="9.6" fill="#1f2328" />
        <rect x="27.8" y="5.6" width="44.4" height="87.6" rx="9.4" fill={url("ti")} />
        <rect x="29.2" y="7" width="41.6" height="84.8" rx="8.4" fill="#0b0b10" />
        {/* Shisha orqa */}
        <rect x="29.6" y="7.4" width="40.8" height="84" rx="8" fill={url("back")} />
        <rect x="29.6" y="7.4" width="40.8" height="84" rx="8" fill="none" stroke="#a78bfa" strokeWidth="0.3" opacity="0.6" />
        {/* Kamera platosi */}
        <rect x="31.4" y="9.4" width="25.4" height="26.4" rx="6.4" fill="#000" opacity="0.35" transform="translate(0.4 0.6)" />
        <rect x="31.4" y="9.4" width="25.4" height="26.4" rx="6.4" fill={url("plat")} stroke="#c4b5fd" strokeWidth="0.4" />
        <path d="M33 11.6 Q34 10.4 37 10.4 H51" stroke="#fff" strokeWidth="0.5" opacity="0.5" fill="none" />
        {lens(38.4, 16.4, 1)}
        {lens(38.4, 28.6, 2)}
        {lens(49.4, 22.5, 3)}
        <circle cx="51.6" cy="13.4" r="1.7" fill={url("flash")} stroke="#3b0764" strokeWidth="0.3" />
        <circle cx="51.6" cy="31.6" r="1.6" fill="#0b0b10" stroke={url("chrome")} strokeWidth="0.4" />
        <circle cx="51.2" cy="31.2" r="0.4" fill="#6b7280" />
        <circle cx="44.6" cy="13.2" r="0.45" fill="#0b0b10" />
        {/* Logotip */}
        <circle cx="50" cy="58" r="4.6" fill="none" stroke="#e9d5ff" strokeWidth="0.6" opacity="0.5" />
        <path d="M47.6 55.6 L52.4 60.4 M52.4 55.6 L47.6 60.4" stroke="#e9d5ff" strokeWidth="0.7" opacity="0.55" />
        <text x="50" y="84" textAnchor="middle" fontSize="2.2" letterSpacing="0.8" fill="#e9d5ff" opacity="0.4" fontFamily="system-ui, sans-serif">ITXIVA · ULTRA</text>
        {/* Akslar */}
        <path d="M29.6 60 L70.4 30 V44 L29.6 74Z" fill={url("sheen")} />
        <path d="M31 16 Q30.6 50 31 84" stroke="#fff" strokeWidth="0.6" opacity="0.35" fill="none" />
        <path d="M28.6 14 Q28.3 50 28.6 86" stroke="#fff" strokeWidth="0.5" opacity="0.7" fill="none" />
      </g>
      <Glint x={22} y={18} s={3} still={still} />
      <Glint x={80} y={70} s={3.4} still={still} delay={0.9} color="#e9d5ff" />
    </Frame>
  );
}

/** Hashamatli soat — ikki rangli bilaguzuk, keramik bezel, quyosh nurli siferblat, nurlanuvchi indekslar, sana va lupa */
export function LuxWatch({ still }: P) {
  const { id, url } = useIds();
  const cx = 50, cy = 50;
  const rows = (top: boolean) =>
    Array.from({ length: 5 }, (_, i) => {
      const w = 26 - i * 1.4;
      const h = 4.6;
      const y = top ? 21 - i * 4.9 : 74.4 + i * 4.9;
      const x = cx - w / 2;
      return (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} rx="1.2" fill={url("steel")} stroke="#2f353d" strokeWidth="0.35" />
          <rect x={x + w * 0.3} y={y + 0.3} width={w * 0.4} height={h - 0.6} rx="1" fill={url("gold")} stroke="#5a3205" strokeWidth="0.3" />
          <path d={`M${x + 0.8} ${y + 1}H${x + w * 0.28}`} stroke="#fff" strokeWidth="0.4" opacity="0.6" />
          <path d={`M${x + w * 0.33} ${y + 1}H${x + w * 0.67}`} stroke="#fff7d6" strokeWidth="0.5" opacity="0.8" />
        </g>
      );
    });
  return (
    <Frame still={still} clip={<circle cx={cx} cy={cy} r="20" />}>
      <defs>
        <Metal id={id("steel")} kind="silver" x1={0} y1={0} x2={1} y2={0} />
        <Metal id={id("case")} kind="silver" />
        <Metal id={id("gold")} kind="gold" x1={0} y1={0} x2={1} y2={0} />
        <Metal id={id("g2")} kind="gold" />
        <Rad id={id("bezel")} cx={0.4} cy={0.35} r={0.7} stops={[[0, "#047857"], [0.7, "#064e3b"], [1, "#022c22"]]} />
        <Rad id={id("dial")} cx={0.42} cy={0.36} r={0.7} stops={[[0, "#34d399"], [0.4, "#059669"], [0.85, "#065f46"], [1, "#022c22"]]} />
        <Lin id={id("crys")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#fff", 0.45], [0.4, "#fff", 0.04], [1, "#fff", 0]]} />
      </defs>
      <GroundShadow cy={97} rx={20} ry={2.6} />
      {rows(true)}
      {rows(false)}
      {/* Quloqlar */}
      <path d="M34 30 Q36 24 42 25.6 H58 Q64 24 66 30Z" fill={url("case")} stroke="#2f353d" strokeWidth="0.4" />
      <path d="M34 70 Q36 76 42 74.4 H58 Q64 76 66 70Z" fill={url("case")} stroke="#2f353d" strokeWidth="0.4" />
      {/* Toj */}
      <path d="M73 46 h3 v8 h-3z" fill={url("case")} stroke="#2f353d" strokeWidth="0.3" />
      <rect x="75.6" y="45" width="4" height="10" rx="1.2" fill={url("g2")} stroke="#5a3205" strokeWidth="0.4" />
      {[46.6, 48.2, 49.8, 51.4, 53].map((y) => (
        <path key={y} d={`M76 ${y}H79.2`} stroke="#5a3205" strokeWidth="0.3" />
      ))}
      {/* Korpus */}
      <circle cx={cx} cy={cy + 0.8} r="26" fill="#1a1e24" />
      <circle cx={cx} cy={cy} r="26" fill={url("case")} />
      {/* Bezel */}
      <circle cx={cx} cy={cy} r="24.6" fill={url("g2")} />
      <circle cx={cx} cy={cy} r="23.6" fill={url("bezel")} />
      {[10, 20, 30, 40, 50].map((m) => {
        const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
        return (
          <text key={m} x={cx + Math.cos(a) * 21.6} y={cy + Math.sin(a) * 21.6 + 1.1} textAnchor="middle" fontSize="3" fontWeight="700" fontFamily="system-ui, sans-serif" fill="#fde68a" transform={`rotate(${m * 6} ${cx + Math.cos(a) * 21.6} ${cy + Math.sin(a) * 21.6})`}>
            {m}
          </text>
        );
      })}
      {Array.from({ length: 60 }, (_, i) => {
        if (i % 10 === 0 || (i > 15 && i % 5 !== 0)) return null;
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        return <path key={i} d={`M${cx + Math.cos(a) * 20.6} ${cy + Math.sin(a) * 20.6}L${cx + Math.cos(a) * 22.6} ${cy + Math.sin(a) * 22.6}`} stroke="#fde68a" strokeWidth="0.5" />;
      })}
      <path d={`M${cx} ${cy - 20.4}L${cx - 1.8} ${cy - 23.2}H${cx + 1.8}Z`} fill={url("g2")} />
      <circle cx={cx} cy={cy - 22.2} r="0.7" fill="#ecfccb" />
      {/* Siferblat */}
      <circle cx={cx} cy={cy} r="19.8" fill={url("g2")} />
      <circle cx={cx} cy={cy} r="19.2" fill={url("dial")} />
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        return <path key={i} d={`M${cx} ${cy}L${cx + Math.cos(a) * 19} ${cy + Math.sin(a) * 19}`} stroke={i % 2 ? "#fff" : "#000"} strokeWidth="0.25" opacity="0.07" />;
      })}
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2;
        return <path key={i} d={`M${cx + Math.cos(a) * 18.2} ${cy + Math.sin(a) * 18.2}L${cx + Math.cos(a) * 19} ${cy + Math.sin(a) * 19}`} stroke="#ecfdf5" strokeWidth="0.25" opacity="0.8" />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        if (i === 3) return null;
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(a) * 15, y = cy + Math.sin(a) * 15;
        if (i === 0) return <path key={i} d={`M${cx} ${cy - 12.4}L${cx - 2.4} ${cy - 17}H${cx + 2.4}Z`} fill="#ecfccb" stroke={url("g2")} strokeWidth="0.6" />;
        if (i === 6 || i === 9)
          return <rect key={i} x={x - (i === 9 ? 2.2 : 0.9)} y={y - (i === 9 ? 0.9 : 2.2)} width={i === 9 ? 4.4 : 1.8} height={i === 9 ? 1.8 : 4.4} rx="0.4" fill="#ecfccb" stroke={url("g2")} strokeWidth="0.5" />;
        return <circle key={i} cx={x} cy={y} r="1.35" fill="#ecfccb" stroke={url("g2")} strokeWidth="0.5" />;
      })}
      <text x={cx} y={cy - 7.4} textAnchor="middle" fontSize="2.6" fontWeight="800" letterSpacing="0.4" fontFamily="system-ui, sans-serif" fill="#fde68a">ITXIVA</text>
      <text x={cx} y={cy + 8.4} textAnchor="middle" fontSize="1.6" letterSpacing="0.3" fontFamily="system-ui, sans-serif" fill="#ecfdf5" opacity="0.9">AUTOMATIC</text>
      <text x={cx} y={cy + 10.6} textAnchor="middle" fontSize="1.4" fontFamily="system-ui, sans-serif" fill="#ecfdf5" opacity="0.7">300m · 1000ft</text>
      {/* Sana va lupa */}
      <rect x={cx + 10.4} y={cy - 2} width="5.6" height="4" rx="0.5" fill="#fff" stroke={url("g2")} strokeWidth="0.4" />
      <text x={cx + 13.2} y={cy + 1.1} textAnchor="middle" fontSize="3" fontWeight="800" fontFamily="system-ui, sans-serif" fill="#111">22</text>
      <rect x={cx + 9.6} y={cy - 3.2} width="7.2" height="6.4" rx="2" fill="#fff" opacity="0.18" stroke="#fff" strokeWidth="0.3" />
      {/* Strelkalar */}
      <g transform={`rotate(-50 ${cx} ${cy})`}>
        <path d={`M${cx - 1.4} ${cy}L${cx} ${cy - 10.6}L${cx + 1.4} ${cy}Z`} fill={url("g2")} />
        <path d={`M${cx - 0.7} ${cy - 2.4}L${cx} ${cy - 9}L${cx + 0.7} ${cy - 2.4}Z`} fill="#ecfccb" />
      </g>
      <g transform={`rotate(58 ${cx} ${cy})`}>
        <path d={`M${cx - 1.1} ${cy}L${cx} ${cy - 16.4}L${cx + 1.1} ${cy}Z`} fill={url("g2")} />
        <path d={`M${cx - 0.5} ${cy - 2.6}L${cx} ${cy - 14.6}L${cx + 0.5} ${cy - 2.6}Z`} fill="#ecfccb" />
      </g>
      <g transform={`rotate(160 ${cx} ${cy})`}>
        <path d={`M${cx} ${cy + 4}V${cy - 17}`} stroke={url("g2")} strokeWidth="0.45" />
        <circle cx={cx} cy={cy - 11.6} r="1" fill="#ecfccb" stroke={url("g2")} strokeWidth="0.35" />
      </g>
      <circle cx={cx} cy={cy} r="1.2" fill={url("g2")} />
      {/* Oyna aksi */}
      <circle cx={cx} cy={cy} r="19.2" fill={url("crys")} />
      <path d={`M${cx - 16} ${cy - 6}A17 17 0 0 1 ${cx - 2} ${cy - 17}A19 19 0 0 0 ${cx - 16} ${cy - 6}Z`} fill="#fff" opacity="0.5" />
      <Glint x={26} y={30} s={2.8} still={still} />
      <Glint x={80} y={74} s={3.2} still={still} delay={1} color="#a7f3d0" />
    </Frame>
  );
}

type CarSpec = {
  body: string;
  glass: string;
  paint: [number, string][];
  caliper: string;
  accent?: ReactNode;
  carbon?: boolean;
  light: string;
  /** Havo olgich joyi (x) */
  intake: number;
};

/** Superkar umumiy chizmasi: lak bo'yoq (gorizont aksi), tonirovka akslari, ko'p parrakli disklar, tormoz kolodkalari, LED chiroqlar, ko'zgudek platforma */
function Car({ still, spec }: P & { spec: CarSpec }) {
  const { id, url } = useIds();
  const bare = useBare();
  const wheel = (x: number, k: string) => (
    <g key={k}>
      <circle cx={x} cy="72" r="9.6" fill="#0a0a0a" />
      <circle cx={x} cy="72" r="9.6" fill="none" stroke={url("tire")} strokeWidth="2.4" />
      <circle cx={x} cy="72" r="7.2" fill={url("rimbg")} />
      <circle cx={x} cy="72" r="5.4" fill={url("disc")} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(a) * 4.4} cy={72 + Math.sin(a) * 4.4} r="0.3" fill="#1f2937" />;
      })}
      <path d={`M${x - 4.6} ${68.6}A5.8 5.8 0 0 1 ${x + 1.2} ${66.3}L${x + 0.8} ${68.2}A3.8 3.8 0 0 0 ${x - 3} ${69.6}Z`} fill={spec.caliper} stroke="#000" strokeWidth="0.25" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${x - 0.55} ${72 - 1.6}L${x - 0.9} ${72 - 6.9}L${x + 0.9} ${72 - 6.9}L${x + 0.55} ${72 - 1.6}Z`} fill={url("spoke")} transform={`rotate(${i * 36} ${x} 72)`} />
      ))}
      <circle cx={x} cy="72" r="7.2" fill="none" stroke={url("spoke")} strokeWidth="0.9" />
      <circle cx={x} cy="72" r="1.9" fill={url("spoke")} stroke="#111" strokeWidth="0.3" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <circle key={i} cx={x + Math.cos(a) * 1.2} cy={72 + Math.sin(a) * 1.2} r="0.25" fill="#111" />;
      })}
      <path d={`M${x - 7.6} ${66}A9.4 9.4 0 0 1 ${x + 2} ${62.6}`} stroke="#fff" strokeWidth="0.5" opacity="0.25" fill="none" />
    </g>
  );
  return (
    <Frame still={still} clip={<path d={spec.body} transform={CAR_T} />}>
      <g transform={CAR_T}>
      <defs>
        <Lin id={id("paint")} stops={spec.paint} />
        <Lin id={id("glass")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#475569"], [0.5, "#0b1220"], [1, "#020617"]]} />
        <Lin id={id("low")} stops={[[0, "#000", 0], [0.55, "#000", 0], [0.6, "#000", 0.28], [1, "#000", 0.6]]} />
        <Rad id={id("tire")} stops={[[0.7, "#111"], [0.85, "#3a3a3a"], [1, "#0a0a0a"]]} />
        <Rad id={id("rimbg")} stops={[[0, "#1f2937"], [1, "#030712"]]} />
        <Rad id={id("disc")} stops={[[0, "#9ca3af"], [0.7, "#6b7280"], [1, "#374151"]]} />
        <Metal id={id("spoke")} kind="chrome" />
        <Rad id={id("plat")} stops={[[0, "#334155"], [0.7, "#0f172a"], [1, "#020617"]]} />
        <Metal id={id("rim")} kind="gold" x1={0} y1={0} x2={1} y2={0} />
        <Lin id={id("refl")} stops={[[0, "#fff", 0.3], [1, "#fff", 0]]} />
        <pattern id={id("carbon")} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="1.6" height="1.6" fill="#111827" />
          <rect width="0.8" height="0.8" fill="#374151" />
          <rect x="0.8" y="0.8" width="0.8" height="0.8" fill="#374151" />
        </pattern>
        <mask id={id("rm")} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect x="0" y="80" width="100" height="12" fill={url("refl")} />
        </mask>
        <Blur id={id("bl")} sd={0.9} />
        <clipPath id={id("bc")}>
          <path d={spec.body} />
        </clipPath>
      </defs>
      {/* Platforma va yorug'lik (3D da — vitrina tagligi o'rnida, chizilmaydi) */}
      {!bare && (
      <>
      <ellipse cx="50" cy="82.6" rx="47" ry="8.4" fill="#000" opacity="0.4" />
      <ellipse cx="50" cy="81.6" rx="47" ry="8" fill={url("plat")} stroke={url("rim")} strokeWidth="1.1" />
      <ellipse cx="50" cy="81.6" rx="43" ry="6.6" fill="none" stroke="#94a3b8" strokeWidth="0.3" opacity="0.5" />
      {/* Ko'zgudagi aks */}
      <g mask={url("rm")} opacity="0.45">
        <g transform="translate(0 162) scale(1 -1)">
          <path d={spec.body} fill={url("paint")} />
        </g>
      </g>
      <ellipse cx="50" cy="81" rx="40" ry="2.2" fill="#000" opacity="0.6" filter={url("bl")} />
      </>
      )}
      {spec.accent}
      {/* Kuzov */}
      <path d={spec.body} fill={url("paint")} stroke="#0b0b0b" strokeWidth="0.5" />
      <g clipPath={url("bc")}>
        <rect x="0" y="40" width="100" height="40" fill={url("low")} />
        {spec.carbon && <rect x="0" y="66" width="100" height="10" fill={url("carbon")} />}
        <path d="M10 60.4 Q50 57.6 92 62.4" stroke="#fff" strokeWidth="0.9" opacity="0.6" fill="none" />
        <path d="M8 66 Q50 64 95 66.4" stroke="#000" strokeWidth="0.5" opacity="0.35" fill="none" />
        <path d="M49 58.4 L49.6 71 M62.4 58.8 L62.8 70.4" stroke="#000" strokeWidth="0.35" opacity="0.45" />
        <ellipse cx="54" cy="56" rx="22" ry="1.4" fill="#fff" opacity="0.18" />
      </g>
      {/* Havo olgich */}
      <path d={`M${spec.intake} 61.2 L${spec.intake + 10} 60.2 L${spec.intake + 8.6} 66 L${spec.intake + 1.4} 66.4Z`} fill="#0a0a0a" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${spec.intake + 2.2 + i * 2.6} ${61 - i * 0.3}L${spec.intake + 1.8 + i * 2.6} ${66.2}`} stroke="#374151" strokeWidth="0.5" />
      ))}
      {/* Oynalar */}
      <path d={spec.glass} fill={url("glass")} stroke="#0b0b0b" strokeWidth="0.4" />
      <path d={spec.glass} fill="none" stroke="#e5e7eb" strokeWidth="0.3" opacity="0.4" />
      <path d="M44 53.6 L47 57.8 L50.4 57.8 L47.6 53.2Z" fill="#fff" opacity="0.3" />
      {/* Ko'zgu */}
      <path d="M64.4 55.6 Q67 54 68.6 55.2 L68.2 57 Q66 57.2 64.4 55.6Z" fill={url("paint")} stroke="#0b0b0b" strokeWidth="0.3" />
      {/* Chiroqlar */}
      <path d="M86.6 62 L95 63.8 L94.6 64.8 L86.2 63.2Z" fill={spec.light} />
      <path d="M86.6 62 L95 63.8 L94.6 64.8 L86.2 63.2Z" fill={spec.light} filter={url("bl")} />
      <path d="M5.2 62.6 L11 61.6 L11 62.6 L5.4 63.8Z" fill="#ef4444" />
      <path d="M5.2 62.6 L11 61.6 L11 62.6 L5.4 63.8Z" fill="#f87171" filter={url("bl")} />
      {/* Yon yubka va splitter */}
      <path d="M36 71 H64 L63 73.6 H37Z" fill="#0a0a0a" />
      <path d="M84 71.4 H93.4 L95 73.4 H85Z" fill="#0a0a0a" />
      {wheel(26, "r")}
      {wheel(74, "f")}
      <Glint x={46} y={50} s={2.6} still={still} />
      <Glint x={90} y={62} s={2.2} still={still} delay={0.8} color={spec.light} />
      <Glint x={16} y={44} s={3} still={still} delay={1.5} />
      </g>
    </Frame>
  );
}

/** Mashina va platforma ramkani to'ldirsin */
const CAR_T = "translate(-7 -20.4) scale(1.14)";

const WEDGE = "M5 66 L6 61.2 Q7 59.2 12 58.8 L30 57.2 Q40 52.8 50 52 L58 52 Q64 52.6 72 57.8 L90 61.2 Q96 62.8 96.4 66 L95.6 70.6 Q95 72.4 91.6 72.4 L84 72.4 A10 10 0 0 0 64 72.4 L36 72.4 A10 10 0 0 0 16 72.4 L8 72.4 Q5 72.4 5 70Z";
const WEDGE_GLASS = "M36 57.4 Q43 53.6 50 53.2 L58 53.2 Q63 53.8 68.6 57.4 L60 58.4 Z";
const GT = "M5 67 Q5 62.4 11 61 L26 58.8 Q36 52.2 48 51.4 Q58 51 66 55.2 Q80 57.8 90 60.6 Q96 62.6 96.2 66.4 L95.6 70.6 Q95 72.4 91.6 72.4 L84 72.4 A10 10 0 0 0 64 72.4 L36 72.4 A10 10 0 0 0 16 72.4 L9 72.4 Q5 72.4 5 70Z";
const GT_GLASS = "M29 58.8 Q37 53.4 48 52.8 Q57 52.6 63.6 56 L56 57.8 Z";

export function SupercarYellow({ still }: P) {
  return (
    <Car
      still={still}
      spec={{
        body: WEDGE,
        glass: WEDGE_GLASS,
        paint: [[0, "#fffbd1"], [0.2, "#fde047"], [0.45, "#facc15"], [0.62, "#ca8a04"], [1, "#713f12"]],
        caliper: "#dc2626",
        light: "#e0f2fe",
        intake: 37,
        accent: <path d="M4 58.4 L14 57.4 L14.6 58.8 L5 59.8Z" fill="#0a0a0a" />,
      }}
    />
  );
}

export function SupercarRed({ still }: P) {
  return (
    <Car
      still={still}
      spec={{
        body: GT,
        glass: GT_GLASS,
        paint: [[0, "#fecaca"], [0.18, "#f87171"], [0.42, "#dc2626"], [0.62, "#991b1b"], [1, "#450a0a"]],
        caliper: "#facc15",
        light: "#fef3c7",
        intake: 63,
      }}
    />
  );
}

export function Hypercar({ still }: P) {
  return (
    <Car
      still={still}
      spec={{
        body: "M4 67 Q4 62.4 10 61.4 L28 58.8 Q38 52.6 50 51.8 Q62 51.6 70 56.6 Q84 59.2 92 61.8 Q97 63.2 97 67 L96.4 70.6 Q95.8 72.4 92 72.4 L84 72.4 A10 10 0 0 0 64 72.4 L36 72.4 A10 10 0 0 0 16 72.4 L8 72.4 Q4 72.4 4 70Z",
        glass: "M33 58.2 Q40 53.6 50 53.2 Q60 53 66.6 56.8 L58 58.2 Z",
        intake: 37,
        paint: [[0, "#bfdbfe"], [0.2, "#60a5fa"], [0.45, "#1d4ed8"], [0.62, "#1e3a8a"], [1, "#020617"]],
        caliper: "#22d3ee",
        light: "#67e8f9",
        carbon: true,
        accent: (
          <g>
            <path d="M10 61 L9.4 52.4 M18 60 L17.6 52" stroke="#111827" strokeWidth="1.2" />
            <path d="M2 51 L23 49.2 L23.4 52 L2.4 54Z" fill="#111827" stroke="#334155" strokeWidth="0.4" />
            <path d="M2.4 51.4 L23 49.6" stroke="#67e8f9" strokeWidth="0.4" />
          </g>
        ),
      }}
    />
  );
}

/** Superyaxta — uch qavat, tonirovkali oyna kamarlari, xrom panjaralar, radar arkasi, O'zbekiston bayrog'i, suv akslari va ko'pik */
export function Yacht({ still }: P) {
  const { id, url } = useIds();
  const bare = useBare();
  const rail = (x1: number, x2: number, y: number, k: string) => (
    <g key={k}>
      <path d={`M${x1} ${y}H${x2}`} stroke="#e2e8f0" strokeWidth="0.4" />
      {Array.from({ length: Math.floor((x2 - x1) / 2.4) + 1 }, (_, i) => (
        <path key={i} d={`M${x1 + i * 2.4} ${y}V${y + 1.6}`} stroke="#cbd5e1" strokeWidth="0.25" />
      ))}
    </g>
  );
  const band = (d: string, k: string) => (
    <g key={k}>
      <path d={d} fill={url("win")} />
      <path d={d} fill="none" stroke="#94a3b8" strokeWidth="0.25" />
    </g>
  );
  return (
    <Frame still={still} clip={<path d="M4 61 L97 59 L91 73 Q89 77 84 77 L13 77 Q9 77 7 73Z" />}>
      <defs>
        <Lin id={id("sea")} stops={[[0, "#38bdf8"], [0.4, "#0284c7"], [1, "#0c4a6e"]]} />
        <Lin id={id("hull")} stops={[[0, "#ffffff"], [0.6, "#e2e8f0"], [1, "#94a3b8"]]} />
        <Lin id={id("deck")} stops={[[0, "#ffffff"], [1, "#d6dde6"]]} />
        <Lin id={id("win")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#334155"], [0.5, "#0b1220"], [1, "#1e293b"]]} />
        <Metal id={id("gold")} kind="gold" x1={0} y1={0} x2={1} y2={0} />
        <Blur id={id("bl")} sd={0.8} />
      </defs>
      {/* Dengiz (3D da — chizilmaydi; o'rniga suv osti korpusi, vitrina modeli kabi) */}
      {bare ? (
        <>
          <path d="M13 76.6 L84 76.6 Q83 80.6 76 82.4 Q62 84.4 44 84.4 Q26 84.2 18 81.6 Q14 80 13 76.6Z" fill="#7f1d1d" stroke="#450a0a" strokeWidth="0.35" />
          <path d="M16 78.4 Q40 80.2 82 78.4" stroke="#b91c1c" strokeWidth="0.5" fill="none" opacity="0.8" />
          <path d="M40 84.2 L44 89 L52 89 L54 84.2Z" fill="#475569" stroke="#1e293b" strokeWidth="0.3" />
        </>
      ) : (
      <>
      <path d="M1 79 Q50 72 99 79 L99 91 Q50 98 1 91Z" fill={url("sea")} />
      <g opacity="0.35" filter={url("bl")}>
        <path d="M10 80 H88 L84 86 H14Z" fill="#0b1220" />
      </g>
      {[[8, 84, 18], [30, 88, 22], [60, 85, 26], [70, 91, 18], [16, 91, 14]].map(([x, y, w], i) => (
        <path key={i} d={`M${x} ${y}q${w / 4} -1.4 ${w / 2} 0t${w / 2} 0`} stroke="#e0f2fe" strokeWidth="0.5" fill="none" opacity="0.7" />
      ))}
      {/* Ko'pik */}
      <path d="M86 76 Q92 74 98 77 Q93 79 86 78Z M4 76 Q10 78 16 77 Q10 80 2 79Z" fill="#fff" opacity="0.9" />
      </>
      )}
      {/* Korpus */}
      <path d="M4 61 L97 59 L91 73 Q89 77 84 77 L13 77 Q9 77 7 73Z" fill={url("hull")} stroke="#64748b" strokeWidth="0.4" />
      <path d="M7.6 72 L91.4 70.4 L90.6 73.4 Q88.8 76.6 84 76.6 H13.2 Q9.4 76.6 8 73.6Z" fill="#1e3a8a" />
      <path d="M7 70.6 L92 69" stroke={url("gold")} strokeWidth="0.6" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={22 + i * 5.2} cy={66.4 - i * 0.08} r="0.7" fill="#0b1220" stroke="#cbd5e1" strokeWidth="0.2" />
      ))}
      <path d="M6 62 L96 60" stroke="#fff" strokeWidth="0.6" opacity="0.9" />
      {/* 1-qavat */}
      <path d="M15 61 L17.6 53 H78 Q84 53 88.4 59.6 L88.6 60.8Z" fill={url("deck")} stroke="#94a3b8" strokeWidth="0.3" />
      {band("M19.6 55.2 H80 Q83 55.2 85.4 58.4 L19 58.4Z", "b1")}
      {rail(16, 86, 51.4, "r1")}
      {/* 2-qavat */}
      <path d="M24 53 L26.6 46 H68 Q73 46 76.6 51.6 L77 53Z" fill={url("deck")} stroke="#94a3b8" strokeWidth="0.3" />
      {band("M28 47.8 H69 Q72 47.8 74 50.6 L27.6 50.6Z", "b2")}
      {rail(25, 74, 44.4, "r2")}
      {/* Kapitan ko'prigi */}
      <path d="M33 46 L35.6 40.4 H60 Q64 40.4 66.6 44.6 L67 46Z" fill={url("deck")} stroke="#94a3b8" strokeWidth="0.3" />
      {band("M37 41.8 H60.6 Q63 41.8 64.6 44.2 L36.6 44.2Z", "b3")}
      <path d="M40 43 L46 42.2" stroke="#fff" strokeWidth="0.4" opacity="0.6" />
      {/* Radar arkasi */}
      <path d="M43 40.4 L45 33 H53 L55 40.4" fill="none" stroke="#e2e8f0" strokeWidth="1.4" />
      <circle cx="46.6" cy="31.6" r="1.9" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.3" />
      <circle cx="51.6" cy="31.8" r="1.5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.3" />
      <path d="M49 33 V24 M47 26 H51" stroke="#cbd5e1" strokeWidth="0.4" />
      <path d="M44 34.6 H54" stroke="#0b1220" strokeWidth="0.8" />
      {/* O'zbekiston bayrog'i */}
      <path d="M10 61 V48" stroke="#cbd5e1" strokeWidth="0.5" />
      <g>
        <path d="M10 48 Q13 47.2 16 48.2 Q13 49.2 10 48.6Z" fill="#0099b5" />
        <path d="M10 48.6 Q13 49.2 16 48.2 V49.6 Q13 50.6 10 50Z" fill="#fff" />
        <path d="M10 50 Q13 50.6 16 49.6 V51 Q13 52 10 51.4Z" fill="#1eb53a" />
        <path d="M10 48.6 Q13 49.2 16 48.2 M10 50 Q13 50.6 16 49.6" stroke="#ce1126" strokeWidth="0.25" fill="none" />
      </g>
      <text x="80" y="67.6" fontSize="2" fontWeight="700" fill="#1e3a8a" fontFamily="Georgia, serif" fontStyle="italic">ITXIVA</text>
      <Glint x={34} y={84} s={2.6} still={still} />
      <Glint x={66} y={88} s={2.2} still={still} delay={0.7} />
      <Glint x={82} y={30} s={3.2} still={still} delay={1.4} color="#fde68a" />
    </Frame>
  );
}

/** Xususiy samolyot — yon ko'rinish: dum konusiga torayuvchi fyuzelyaj, T-dum, orqa yon dvigatel (pilonda), past qanot va vinglet, oval illyuminatorlar, oltin-ko'k livreya */
export function PrivateJet({ still }: P) {
  const { id, url } = useIds();
  const bare = useBare();
  const fus = "M96 51.6 Q95.4 49 90 47.6 Q85 46 76 45.6 L32 45.6 Q20 45 8.4 43.4 Q5.8 43.4 6.2 44.8 Q6.8 45.8 9 46.2 Q20 50.6 32 55 L76 55 Q86 55 91 54 Q95.6 53.2 96 51.6Z";
  return (
    <Frame still={still} clip={<path d={fus} />}>
      <defs>
        <Lin id={id("body")} stops={[[0, "#ffffff"], [0.4, "#f8fafc"], [0.75, "#d6dde6"], [1, "#9aa6b5"]]} />
        <Lin id={id("wing")} x1={0} y1={0} x2={0} y2={1} stops={[[0, "#eef2f6"], [0.6, "#c3ccd7"], [1, "#7d8a9a"]]} />
        <Lin id={id("eng")} stops={[[0, "#ffffff"], [0.45, "#e9eef3"], [1, "#9aa6b5"]]} />
        <Lin id={id("fin")} x1={1} y1={1} x2={0} y2={0} stops={[[0, "#f8fafc"], [1, "#d6dde6"]]} />
        <Lin id={id("cock")} x1={0} y1={0} x2={1} y2={1} stops={[[0, "#64748b"], [0.5, "#0f172a"], [1, "#020617"]]} />
        <Metal id={id("gold")} kind="gold" x1={0} y1={0} x2={1} y2={0} />
        <Rad id={id("intake")} cx={0.6} cy={0.5} r={0.6} stops={[[0, "#020617"], [0.7, "#1f2937"], [1, "#64748b"]]} />
        <Rad id={id("cloud")} cx={0.45} cy={0.35} r={0.7} stops={[[0, "#ffffff"], [0.7, "#e2e8f0"], [1, "#cbd5e1"]]} />
        <Lin id={id("trail")} x1={1} y1={0} x2={0} y2={0} stops={[[0, "#fff", 0.7], [1, "#fff", 0]]} />
        <clipPath id={id("fc")}>
          <path d={fus} />
        </clipPath>
        <clipPath id={id("finc")}>
          <path d="M27 45.6 L13.4 25.6 L6.4 25.6 L9.6 44.4Z" />
        </clipPath>
      </defs>
      {/* Bulutlar va iz */}
      {!bare && [[20, 82, 1], [78, 86, 1.2], [52, 92, 0.8]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-14 4 Q-16 -2 -9 -2 Q-8 -8 -1 -7 Q4 -11 9 -6 Q16 -6 15 1 Q18 5 13 6 H-11 Q-16 6 -14 4Z" fill={url("cloud")} />
        </g>
      ))}
      {!bare && <path d="M-6 43 H22 M-6 45.6 H22" stroke={url("trail")} strokeWidth="1.3" strokeLinecap="round" />}
      {/* T-dum: vertikal stabilizator (dum konusi ustidan) */}
      <path d="M27 45.6 L13.4 25.6 L6.4 25.6 L9.6 44.4Z" fill={url("fin")} stroke="#8592a3" strokeWidth="0.4" strokeLinejoin="round" />
      <g clipPath={url("finc")}>
        <path d="M6 36 L30 42 L30 47 L6 40Z" fill="#1e3a8a" />
        <path d="M6 34.6 L30 40.6" stroke={url("gold")} strokeWidth="1" />
      </g>
      <path d="M13.8 26.6 L25.6 44" stroke="#fff" strokeWidth="0.5" opacity="0.8" />
      {/* Gorizontal stabilizator (fin tepasida) */}
      <path d="M3.6 26.2 L16.4 24.8 L17.6 26.4 L4.4 27.8Z" fill={url("wing")} stroke="#7d8a9a" strokeWidth="0.35" />
      {/* Fyuzelyaj */}
      <path d={fus} fill={url("body")} stroke="#7d8a9a" strokeWidth="0.45" />
      <g clipPath={url("fc")}>
        <path d="M8 49.6 Q30 53 50 52.6 L100 51.8 V60 H8Z" fill="#1e3a8a" />
        <path d="M8 48.7 Q30 52.1 50 51.7 L100 50.9" stroke={url("gold")} strokeWidth="0.75" fill="none" />
        <path d="M16 44.6 Q24 46.4 34 46.6 L78 46.6 Q86 47 90 48.4" stroke="#fff" strokeWidth="0.8" opacity="0.9" fill="none" />
      </g>
      {/* Kabina oynalari */}
      <path d="M85.2 47.3 L90.2 48.2 Q91.6 48.8 90.8 49.6 L85.6 49.4Z" fill={url("cock")} />
      <path d="M82 47 L84.6 47.2 L84.8 49.3 L82 49.2Z" fill={url("cock")} />
      <path d="M86.2 47.8 L89 48.3" stroke="#e0f2fe" strokeWidth="0.35" opacity="0.8" />
      {/* Oval illyuminatorlar */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <ellipse cx={42 + i * 4.4} cy="49.4" rx="1.15" ry="1.45" fill="#0b1a3a" stroke="#8592a3" strokeWidth="0.25" />
          <path d={`M${41.5 + i * 4.4} 48.7 L${42.4 + i * 4.4} 48.5`} stroke="#bfdbfe" strokeWidth="0.3" />
        </g>
      ))}
      {/* Eshik */}
      <rect x="77" y="46.6" width="3.6" height="7" rx="1.2" fill="none" stroke="#8592a3" strokeWidth="0.35" />
      <text x="34" y="53.6" fontSize="1.8" fontWeight="700" fontFamily="system-ui, sans-serif" fill="#e0e7ff">UK-2027</text>
      {/* Dvigatel pyloni va nasel (orqa yon tomonda) */}
      <path d="M30 47 L38 47 L36.4 49.6 L31 49.6Z" fill="#aab4c1" stroke="#7d8a9a" strokeWidth="0.3" />
      <path d="M22.6 44.2 Q22.6 40.4 27 40.2 L39.6 40.2 Q43.6 40.4 43.6 43.6 Q43.6 46.8 39.6 47 L27 47 Q22.6 46.8 22.6 44.2Z" fill={url("eng")} stroke="#7d8a9a" strokeWidth="0.4" />
      <ellipse cx="43" cy="43.6" rx="1.1" ry="3.1" fill={url("intake")} />
      <path d="M22.8 42 L19.6 42.6 L19.6 45.6 L22.8 46.2Z" fill="#4b5563" stroke="#374151" strokeWidth="0.3" />
      <path d="M26 41.4 H40" stroke="#fff" strokeWidth="0.6" opacity="0.9" />
      <path d="M33 40.2 V47" stroke="#9aa6b5" strokeWidth="0.3" />
      {/* Qanot (past, orqaga qayrilgan) va vinglet */}
      <path d="M50 54.6 L66 54.6 L47 66.6 L41.4 66.6Z" fill={url("wing")} stroke="#7d8a9a" strokeWidth="0.4" strokeLinejoin="round" />
      <path d="M41.4 66.6 L39.6 61.6 L41.8 61.8 L43.6 66.6Z" fill={url("wing")} stroke="#7d8a9a" strokeWidth="0.3" />
      <path d="M52 55.4 L44 65.6" stroke="#fff" strokeWidth="0.5" opacity="0.7" />
      <path d="M62 55.2 L46.4 65.4" stroke="#7d8a9a" strokeWidth="0.3" />
      <circle cx="40" cy="62.2" r="0.6" fill="#22c55e" />
      <circle cx="95.4" cy="51.4" r="0.45" fill="#ef4444" />
      <Glint x={88} y={30} s={3.2} still={still} />
      <Glint x={60} y={22} s={2.4} still={still} delay={0.8} color="#e0f2fe" />
      <Glint x={72} y={68} s={2.2} still={still} delay={1.6} />
    </Frame>
  );
}

