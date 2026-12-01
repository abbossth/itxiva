"use client";

import { auraOf, bubbleOf, verifiedOf, type NameStyle } from "@/lib/premium";
import { VERIFIED_CHECK, VERIFIED_PATH } from "@/lib/premium-badge";
import { NAME_FONT_CLASS } from "@/lib/premium-fonts";
import { cn } from "@/lib/utils";

/** Instagram-like verified rosette with a white check */
export function VerifiedBadge({ fill, className }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="IT Xiva Premium" className={cn("inline-block h-[1.05em] w-[1.05em] shrink-0 self-center", className)}>
      <title>IT Xiva Premium</title>
      <path d={VERIFIED_PATH} fill={fill} />
      <path d={VERIFIED_CHECK} fill="none" stroke="white" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The badge next to a name: verified check, emoji or nothing */
export function PremiumBadge({ badge, className }: { badge: string; className?: string }) {
  if (!badge || badge === "none") return null;
  const v = verifiedOf(badge);
  if (v) return <VerifiedBadge fill={v.fill} className={className} />;
  return (
    <span className={cn("inline-block text-[1.05em] leading-none", className)} aria-label="IT Xiva Premium" title="IT Xiva Premium">
      {badge}
    </span>
  );
}

/** Name in the Premium style: chosen font, color/effect and badge. `style` null — plain name */
export function PremiumName({ name, style, className, badgeClassName }: { name: string; style: NameStyle | null | undefined; className?: string; badgeClassName?: string }) {
  if (!style) return <span className={className}>{name}</span>;
  const g = style.color !== "plain" ? bubbleOf(style.color) : null;
  const shine = Boolean(g) && style.effect === "shine";
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-baseline gap-1", className)}>
      <span
        className={cn("premium-name min-w-0 truncate", g && "bg-clip-text text-transparent", shine && "premium-shine", style.effect === "glow" && "premium-glow", NAME_FONT_CLASS[style.font])}
        style={
          g
            ? { backgroundImage: shine ? `linear-gradient(90deg, ${g.from}, ${g.to}, ${g.from})` : `linear-gradient(90deg, ${g.from}, ${g.to})`, backgroundSize: shine ? "200% 100%" : undefined, ["--glow" as string]: g.from }
            : undefined
        }
      >
        {name}
      </span>
      <PremiumBadge badge={style.badge} className={badgeClassName} />
    </span>
  );
}

/** Live games (projector): soft glow and floating emoji behind a premium player's character */
export function PremiumAura({ aura, size }: { aura: string | null | undefined; size: number }) {
  const a = auraOf(aura);
  if (!a) return null;
  return (
    <span aria-hidden className="premium-aura pointer-events-none absolute inset-x-0 top-0 z-0 flex justify-center" style={{ height: size, ["--aura" as string]: a.glow }}>
      <span className="premium-aura-glow absolute rounded-full" style={{ width: size * 0.95, height: size * 0.95, top: size * 0.05 }} />
      {[0, 1, 2].map((i) => (
        <span key={i} className={`premium-aura-p premium-aura-p${i}`} style={{ fontSize: Math.max(10, size * 0.2) }}>
          {a.emoji}
        </span>
      ))}
    </span>
  );
}
