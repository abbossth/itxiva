import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ value, max = 3, size = "sm", className }: { value: number; max?: number; size?: "xs" | "sm" | "lg"; className?: string }) {
  const s = size === "lg" ? "w-10 h-10 sm:w-12 sm:h-12" : size === "sm" ? "w-4 h-4" : "w-3 h-3";
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} / ${max} yulduz`}>
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          className={cn(s, i < value ? "fill-amber-400 text-amber-400 drop-shadow-sm" : "fill-transparent text-slate-300 dark:text-slate-600")}
          style={size === "lg" && i < value ? { animation: `practice-star-pop 0.5s ${0.15 + i * 0.25}s both` } : undefined}
        />
      ))}
    </span>
  );
}

/** Tayyorlik halqasi (0–100) */
export function ReadinessRing({ value, size = 112, stroke = 10, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-white/20" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="fill-none stroke-white transition-[stroke-dashoffset] duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-3xl font-black leading-none tabular-nums">{v}%</span>
        {label && <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80 mt-1">{label}</span>}
      </div>
    </div>
  );
}

/** Mavzu ko'rsatkichi rangi */
export function scoreTone(score: number | null): string {
  if (score === null) return "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500";
  if (score >= 80) return "bg-emerald-500 text-white";
  if (score >= 60) return "bg-teal-400 text-white";
  if (score >= 40) return "bg-amber-400 text-amber-950";
  if (score > 0) return "bg-rose-400 text-white";
  return "bg-rose-200 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200";
}
