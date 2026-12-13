// IT Xiva Premium: monthly subscription bought with coins. Pure module (browser, server, tests).

/** Premium narxi (coin, 1 oy uchun) — sukut bo'yicha; ustoz «Do'kon» sahifasida o'zgartiradi (AppSettings.premiumPrice) */
export const PREMIUM_PRICE = 450;
export const PREMIUM_PRICE_MIN = 10;
export const PREMIUM_PRICE_MAX = 100_000;
export const isPremiumPrice = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= PREMIUM_PRICE_MIN && v <= PREMIUM_PRICE_MAX;
export const parsePremiumPrice = (v: unknown) => (isPremiumPrice(v) ? v : PREMIUM_PRICE);
export const PREMIUM_DAYS = 30;
const DAY = 86_400_000;
/** Stored style version: older docs ({font, badge, bubble} only) are migrated to the minimalist defaults */
const STYLE_V = 2;

export interface PremiumStyle {
  /** Name font (lib/premium-fonts.ts) */
  font: string;
  /** "v:<color>" — verified check (Instagram-like rosette), an emoji, or "none" */
  badge: string;
  /** Name color: "plain" (normal text color) or a gradient id */
  color: string;
  /** Chat message background: "none" (ordinary bubble) or a gradient id */
  bubble: string;
  /** Name effect: none | shine (gradient sweep) | glow */
  effect: string;
  /** Live games (projector): aura around the character — none or an aura id */
  aura: string;
}

/** What other people see next to a name (chat, live games) */
export type NameStyle = Pick<PremiumStyle, "font" | "badge" | "color" | "effect" | "aura">;

/** Name fonts (CSS family comes from lib/premium-fonts.ts) */
export const NAME_FONTS = [
  { id: "classic", label: "Oddiy" },
  { id: "fredoka", label: "Dumaloq" },
  { id: "comfortaa", label: "Yumshoq" },
  { id: "pacifico", label: "Nafis" },
  { id: "dancing", label: "Raqs" },
  { id: "caveat", label: "Qo'lyozma" },
  { id: "marker", label: "Marker" },
  { id: "lobster", label: "Qalin yozma" },
  { id: "righteous", label: "Kosmik" },
  { id: "orbitron", label: "Robot" },
  { id: "audiowide", label: "Poyga" },
  { id: "russo", label: "Sport" },
  { id: "bungee", label: "Plakat" },
  { id: "pixel", label: "Piksel" },
] as const;

/** Verified check colors (the rosette next to the name) */
export const VERIFIED_COLORS = [
  { id: "blue", label: "Ko'k", fill: "#0095f6" },
  { id: "gold", label: "Oltin", fill: "#f5a524" },
  { id: "green", label: "Yashil", fill: "#10b981" },
  { id: "violet", label: "Binafsha", fill: "#8b5cf6" },
  { id: "pink", label: "Pushti", fill: "#ec4899" },
  { id: "red", label: "Qizil", fill: "#ef4444" },
  { id: "black", label: "Qora", fill: "#1e293b" },
] as const;

/** Emoji badges (instead of the check) */
export const PREMIUM_BADGES = ["👑", "💎", "⚡", "🔥", "🌟", "🚀", "🐉", "🎮", "🦁", "🍉"] as const;

/** Name / bubble colors: gradient stops */
export const PREMIUM_BUBBLES = [
  { id: "violet", label: "Binafsha", from: "#8b5cf6", to: "#ec4899" },
  { id: "ocean", label: "Okean", from: "#0ea5e9", to: "#6366f1" },
  { id: "sunset", label: "Quyosh botishi", from: "#f97316", to: "#e11d48" },
  { id: "forest", label: "O'rmon", from: "#10b981", to: "#0d9488" },
  { id: "gold", label: "Oltin", from: "#f59e0b", to: "#eab308" },
  { id: "night", label: "Tun", from: "#334155", to: "#1e1b4b" },
] as const;

export const NAME_EFFECTS = [
  { id: "none", label: "Yo'q" },
  { id: "shine", label: "Yaltirash" },
  { id: "glow", label: "Nur" },
] as const;

/** Live-game auras: floating emoji + soft glow around the character on the projector */
export const AURAS = [
  { id: "stars", label: "Yulduzlar", emoji: "✨", glow: "#facc15" },
  { id: "fire", label: "Olov", emoji: "🔥", glow: "#f97316" },
  { id: "bolt", label: "Chaqmoq", emoji: "⚡", glow: "#38bdf8" },
  { id: "hearts", label: "Yuraklar", emoji: "💖", glow: "#ec4899" },
  { id: "snow", label: "Qor", emoji: "❄️", glow: "#a5f3fc" },
  { id: "music", label: "Musiqa", emoji: "🎵", glow: "#a78bfa" },
] as const;

export const DEFAULT_STYLE: PremiumStyle = { font: "classic", badge: "v:blue", color: "plain", bubble: "none", effect: "none", aura: "none" };

export const isPremium = (until: Date | string | null | undefined, now = Date.now()) => Boolean(until && new Date(until).getTime() > now);

/** New end date after buying one month: extends an active subscription, otherwise starts now */
export function extendPremium(until: Date | string | null | undefined, now = Date.now()): Date {
  const base = isPremium(until, now) ? new Date(until as string | Date).getTime() : now;
  return new Date(base + PREMIUM_DAYS * DAY);
}

export const daysLeft = (until: Date | string | null | undefined, now = Date.now()) => (isPremium(until, now) ? Math.ceil((new Date(until as string | Date).getTime() - now) / DAY) : 0);

const has = (list: readonly { id: string }[], v: unknown) => typeof v === "string" && list.some((x) => x.id === v);
const validBadge = (v: unknown) =>
  v === "none" || (typeof v === "string" && ((v.startsWith("v:") && has(VERIFIED_COLORS, v.slice(2))) || (PREMIUM_BADGES as readonly string[]).includes(v)));

const valid: Record<keyof PremiumStyle, (v: unknown) => boolean> = {
  font: (v) => has(NAME_FONTS, v),
  badge: validBadge,
  color: (v) => v === "plain" || has(PREMIUM_BUBBLES, v),
  bubble: (v) => v === "none" || has(PREMIUM_BUBBLES, v),
  effect: (v) => has(NAME_EFFECTS, v),
  aura: (v) => v === "none" || has(AURAS, v),
};
const KEYS = Object.keys(valid) as (keyof PremiumStyle)[];

/** Keep only known style values. Old (v1) styles keep their font; the rest becomes the minimalist default */
export function cleanStyle(raw: unknown): PremiumStyle {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const legacy = s.v !== STYLE_V;
  const out = { ...DEFAULT_STYLE };
  for (const k of KEYS) if ((!legacy || k === "font") && valid[k](s[k])) out[k] = s[k] as string;
  return out;
}

/** Apply a style change: unknown values are ignored (the current choice stays) */
export function mergeStyle(cur: PremiumStyle, patch: Partial<PremiumStyle>): PremiumStyle {
  const out = { ...cur };
  for (const k of KEYS) if (patch?.[k] !== undefined && valid[k](patch[k])) out[k] = patch[k] as string;
  return out;
}

/** What gets stored on the user (versioned) */
export const storedStyle = (s: PremiumStyle) => ({ ...s, v: STYLE_V });

/** The public part (for names in chat and live games) */
export const nameStyleOf = (s: PremiumStyle): NameStyle => ({ font: s.font, badge: s.badge, color: s.color, effect: s.effect, aura: s.aura });

/** Live-game snapshot (already a NameStyle): validate, null if broken */
export function cleanNameStyle(raw: unknown): NameStyle | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const k of ["font", "badge", "color", "effect", "aura"] as const) out[k] = valid[k](s[k]) ? (s[k] as string) : DEFAULT_STYLE[k];
  return out as unknown as NameStyle;
}

export const bubbleOf = (id: string) => PREMIUM_BUBBLES.find((b) => b.id === id) ?? null;
export const verifiedOf = (badge: string) => (badge.startsWith("v:") ? VERIFIED_COLORS.find((c) => c.id === badge.slice(2)) ?? VERIFIED_COLORS[0] : null);
export const auraOf = (id: string | null | undefined) => AURAS.find((a) => a.id === id) ?? null;

export const PREMIUM_PERKS = [
  { icon: "✔️", title: "Tasdiqlangan belgi", text: "Ismingiz yonida ko'k galochka — rangini o'zgartirish yoki emoji qo'yish mumkin" },
  { icon: "🖋️", title: "14 xil shrift", text: "Chatda va jonli o'yinda ismingiz o'zingiz tanlagan shriftda" },
  { icon: "🎨", title: "Ism rangi va effekti", text: "Gradient rang, yaltirash yoki nur — xohlasangiz oddiy qoldiring" },
  { icon: "🌟", title: "Jonli o'yinda aura", text: "Proyektorda personajingiz atrofida yulduz, olov yoki chaqmoq" },
  { icon: "💬", title: "Xabar foni", text: "Xabarlaringiz rangli fonda — yoki odatdagidek, tanlov sizda" },
  { icon: "✨", title: "Stiker va GIFlar", text: "Animatsiyali premium stikerlar va personajingiz bilan maxsus GIFlar" },
  { icon: "🔥", title: "Premium reaksiyalar", text: "16 ta animatsiyali reaksiya va bitta xabarga 3 tagacha reaksiya" },
] as const;
