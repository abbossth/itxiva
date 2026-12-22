import type { UserTitle } from "@/lib/titles";
import { cn } from "@/lib/utils";

// Faxriy unvon yorlig'i: ism yonida kichik, minimalistik «pill». Millioner — oltin, Boy — yashil, XP lideri — binafsha.

const TAGS = {
  millioner: { label: "Millioner", icon: "💎", cls: "text-amber-700 ring-amber-300/80 bg-gradient-to-r from-amber-50 to-yellow-50 dark:text-amber-300 dark:ring-amber-400/40 dark:from-amber-400/10 dark:to-yellow-400/10" },
  boy: { label: "Boy", icon: "💰", cls: "text-emerald-700 ring-emerald-300/80 bg-emerald-50 dark:text-emerald-300 dark:ring-emerald-400/40 dark:bg-emerald-400/10" },
  xp: { label: "XP lideri", icon: "⚡", cls: "text-violet-700 ring-violet-300/80 bg-violet-50 dark:text-violet-300 dark:ring-violet-400/40 dark:bg-violet-400/10" },
} as const;

export function titleTags(t: UserTitle | null | undefined): (keyof typeof TAGS)[] {
  if (!t) return [];
  const out: (keyof typeof TAGS)[] = [];
  if (t.coin === 1) out.push("millioner");
  else if (t.coin) out.push("boy");
  if (t.xp) out.push("xp");
  return out;
}

const HINT: Record<keyof typeof TAGS, (t: UserTitle) => string> = {
  millioner: () => "Coin balansi eng ko'p o'quvchi",
  boy: (t) => `Coin balansi bo'yicha ${t.coin}-o'rin`,
  xp: () => "XP eng ko'p o'quvchi",
};

/** Ism yonidagi unvon yorlig'lari (unvon bo'lmasa — hech narsa) */
export function TitleTags({ title, className, compact = false }: { title: UserTitle | null | undefined; className?: string; compact?: boolean }) {
  const tags = titleTags(title);
  if (!title || tags.length === 0) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 align-middle", className)}>
      {tags.map((k) => (
        <span
          key={k}
          title={HINT[k](title)}
          className={cn("relative inline-flex h-[18px] items-center gap-0.5 whitespace-nowrap rounded-full px-1.5 text-[10px] font-bold leading-none tracking-wide ring-1 ring-inset", TAGS[k].cls)}
        >
          <span aria-hidden className="text-[10px]">{TAGS[k].icon}</span>
          {!compact && TAGS[k].label}
          {compact && <span className="sr-only">{TAGS[k].label}</span>}
        </span>
      ))}
    </span>
  );
}

/** Avatar atrofidagi ingichka halqa: millioner — oltin, boy — yashil (ro'yxatlarda) */
export function titleRing(t: UserTitle | null | undefined): string {
  if (t?.coin === 1) return "ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 rounded-full";
  if (t?.coin) return "ring-2 ring-emerald-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 rounded-full";
  if (t?.xp) return "ring-2 ring-violet-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 rounded-full";
  return "";
}

/** Ro'yxat qatori foni: unvonli o'quvchi biroz ajralib turadi */
export function titleRow(t: UserTitle | null | undefined): string {
  if (t?.coin === 1) return "bg-gradient-to-r from-amber-50/80 to-transparent dark:from-amber-400/10";
  if (t?.coin) return "bg-gradient-to-r from-emerald-50/70 to-transparent dark:from-emerald-400/10";
  if (t?.xp) return "bg-gradient-to-r from-violet-50/70 to-transparent dark:from-violet-400/10";
  return "";
}
