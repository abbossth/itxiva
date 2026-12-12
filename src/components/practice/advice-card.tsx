import { Sparkles, Lightbulb } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AdviceView } from "@/lib/practice/views";
import { cn } from "@/lib/utils";

/** AI (yoki qoidaga asoslangan) tavsiya: qisqa xulosa + o'qish kerak bo'lgan mavzular */
export function AdviceCard({ advice, title, error, className }: { advice: AdviceView; title: string; error?: string | null; className?: string }) {
  const ai = advice.source === "ai";
  return (
    <Card className={cn("p-4 sm:p-5 space-y-3 border-violet-200/70 dark:border-violet-500/20", className)}>
      <div className="flex items-center gap-2">
        <span className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white", ai ? "bg-violet-600" : "bg-teal-600")}>
          {ai ? <Sparkles className="w-4 h-4" /> : <Lightbulb className="w-4 h-4" />}
        </span>
        <h3 className="font-bold text-[15px] flex-1">{title}</h3>
        <span className={cn("text-[10px] font-bold uppercase rounded-md px-1.5 py-0.5", ai ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800")}>
          {ai ? "AI" : "tahlil"}
        </span>
      </div>
      {error && <p className="text-xs text-amber-700 dark:text-amber-400">{error}</p>}
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{advice.summary}</p>
      {advice.focus.length > 0 && (
        <ol className="space-y-2">
          {advice.focus.map((f, i) => (
            <li key={i} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
              <p className="font-semibold text-sm">
                {i + 1}. {f.title}
              </p>
              {f.why && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{f.why}</p>}
              {f.how && <p className="text-xs text-teal-700 dark:text-teal-300 mt-1">👉 {f.how}</p>}
            </li>
          ))}
        </ol>
      )}
      {advice.encouragement && <p className="text-sm font-medium text-violet-700 dark:text-violet-300">{advice.encouragement}</p>}
    </Card>
  );
}
