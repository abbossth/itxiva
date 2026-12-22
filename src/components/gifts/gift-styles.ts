import type { GiftRarity } from "@/lib/gifts";

// Nodirlik ranglari: profil, sovg'a oynasi va bozorda bir xil

export const RARITY_TEXT: Record<GiftRarity, string> = {
  common: "text-slate-400",
  rare: "text-sky-600 dark:text-sky-400",
  epic: "text-fuchsia-600 dark:text-fuchsia-400",
  legendary: "text-amber-600 dark:text-amber-400",
  mythic: "text-rose-600 dark:text-rose-400",
};

/** Katta ko'rinish sahnasi (sovg'a oynasi tepasi) */
export const RARITY_STAGE: Record<GiftRarity, string> = {
  common: "bg-gradient-to-b from-slate-100 to-white dark:from-slate-800 dark:to-slate-900",
  rare: "bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.35),transparent_60%),linear-gradient(to_bottom,#e0f2fe,#fff)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.3),transparent_60%),linear-gradient(to_bottom,#0c4a6e,#0f172a)]",
  epic: "bg-[radial-gradient(circle_at_50%_40%,rgba(192,132,252,0.45),transparent_60%),linear-gradient(to_bottom,#f5d0fe,#fff)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(192,132,252,0.35),transparent_60%),linear-gradient(to_bottom,#3b0764,#0f172a)]",
  legendary:
    "bg-[radial-gradient(circle_at_50%_40%,rgba(251,191,36,0.55),transparent_60%),linear-gradient(to_bottom,#fef3c7,#fff)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(251,191,36,0.4),transparent_60%),linear-gradient(to_bottom,#451a03,#0f172a)]",
  mythic: "bg-[radial-gradient(circle_at_50%_40%,rgba(244,63,94,0.55),rgba(168,85,247,0.3)_40%,transparent_65%),linear-gradient(to_bottom,#1e0b2e,#0f172a)]",
};

/** Kichik karta (ro'yxatlarda) */
export const RARITY_CARD: Record<GiftRarity, string> = {
  common: "from-slate-50 to-white ring-slate-200 dark:from-slate-800/70 dark:to-slate-900 dark:ring-slate-700",
  rare: "from-sky-50 to-white ring-sky-200 dark:from-sky-400/10 dark:to-slate-900 dark:ring-sky-400/30",
  epic: "from-fuchsia-50 to-white ring-fuchsia-200 dark:from-fuchsia-400/10 dark:to-slate-900 dark:ring-fuchsia-400/30",
  legendary: "from-amber-100 via-yellow-50 to-white ring-2 ring-amber-300 dark:from-amber-400/20 dark:via-slate-900 dark:to-slate-900 dark:ring-amber-400/50",
  mythic: "from-rose-950 via-fuchsia-950 to-slate-950 text-white ring-2 ring-rose-400/70 shadow-[0_0_22px_rgba(244,63,94,0.35)]",
};

export const COLLECTION_LABEL: Record<string, string> = {
  classic: "🎁 Klassik",
  newyear: "🎄 Yangi yil",
  birthday: "🎂 Tug'ilgan kun",
  chess: "♛ Shaxmat",
  unique: "💠 Unikal",
  antique: "🏺 Antikvar",
  luxury: "💎 Hashamat",
};
