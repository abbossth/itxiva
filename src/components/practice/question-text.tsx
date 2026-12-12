import { cn } from "@/lib/utils";

// Savol/variant matni: ``` bilan o'ralgan qismlar kod bloki (chekinish saqlanadi), qolgani oddiy matn.

export function splitCode(text: string): { code: boolean; text: string }[] {
  const parts: { code: boolean; text: string }[] = [];
  const re = /```[a-zA-Z]*\n?([\s\S]*?)\n?```/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push({ code: false, text: text.slice(last, m.index) });
    parts.push({ code: true, text: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ code: false, text: text.slice(last) });
  return parts.filter((p) => p.code || p.text.trim().length > 0);
}

export function QuestionText({ text, className, compact = false }: { text: string; className?: string; compact?: boolean }) {
  const parts = splitCode(text);
  return (
    <div className={cn("space-y-2 min-w-0", className)}>
      {parts.map((p, i) =>
        p.code ? (
          <pre
            key={i}
            className={cn(
              "overflow-x-auto rounded-xl bg-slate-900 text-slate-100 dark:bg-black/60 font-mono leading-relaxed text-left ring-1 ring-slate-700/50",
              compact ? "px-3 py-2 text-[12px]" : "px-4 py-3 text-[13px] sm:text-sm"
            )}
          >
            <code>{p.text}</code>
          </pre>
        ) : (
          <p key={i} className="whitespace-pre-line break-words">
            {p.text.trim()}
          </p>
        )
      )}
    </div>
  );
}
