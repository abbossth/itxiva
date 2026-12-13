import { ChevronRight, UserRound } from "lucide-react";
import Link from "@/components/ui/link";
import { requireMentorPage } from "@/lib/auth/guards";
import { loadPracticeStudent } from "@/actions/practice-mentor.actions";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { QuestionText } from "@/components/practice/question-text";
import { Stars, scoreTone } from "@/components/practice/stars";
import { EXAM_PASS } from "@/lib/practice/engine";
import { cn, formatDateTimeUz } from "@/lib/utils";

export const metadata = {
  title: "O'quvchi testlari — ITXiva",
};

export default async function MentorPracticeStudentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireMentorPage();
  const { id } = await params;
  const res = await loadPracticeStudent(id);
  if (!res.success || !res.data) return <Card className="p-8 text-center text-rose-600">{res.message ?? "O'quvchi topilmadi"}</Card>;
  const d = res.data;
  const chapters = [...new Set(d.topics.map((t) => t.chapter))];

  return (
    <div className="space-y-4 pb-16">
      <PageHeader icon={UserRound} title={d.student.name} subtitle={`${d.student.groupName} · ${d.course.title} · tayyorlik ${d.readiness}%`} backHref="/mentor/practice" backLabel="Testlar statistikasi" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {chapters.map((ch) => (
            <Card key={ch} className="p-4 sm:p-5">
              <h3 className="text-xs font-black uppercase tracking-wide text-slate-500 mb-3">{ch}</h3>
              <ul className="space-y-2">
                {d.topics
                  .filter((t) => t.chapter === ch)
                  .map((t) => (
                    <li key={t.id} className="flex items-center gap-3 text-sm">
                      <span className="w-6 text-center">{t.emoji}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block truncate font-medium">{t.title}</span>
                        <span className="block text-[11px] text-slate-500">
                          {t.answered > 0 ? `${t.answered} savol · ${t.correct} to'g'ri` : "ishlanmagan"}
                          {t.due > 0 && <span className="text-rose-600"> · {t.due} takror kutmoqda</span>}
                        </span>
                      </span>
                      <span className="hidden sm:flex gap-2">
                        {([1, 2, 3] as const).map((l) => (
                          <Stars key={l} value={t.stars[l]} size="xs" />
                        ))}
                      </span>
                      <span className={cn("w-12 text-center rounded-lg py-1 text-xs font-black tabular-nums", scoreTone(t.answered > 0 ? t.score : null))}>{t.answered > 0 ? `${t.score}%` : "—"}</span>
                    </li>
                  ))}
              </ul>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <h3 className="font-bold mb-2">Urinishlar</h3>
            {d.attempts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">Hali birorta test ishlamagan</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {d.attempts.map((a) => (
                  <li key={a.id}>
                    <Link href={`/mentor/practice/attempts/${a.id}?student=${d.student.id}`} className="flex items-center gap-2.5 py-2 -mx-2 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium truncate">{a.title}</span>
                        <span className="block text-[11px] text-slate-500">
                          {formatDateTimeUz(a.at).replace(/, \d{4}/, "")}
                          {a.status === "active" && " · davom etmoqda"}
                        </span>
                      </span>
                      {a.kind === "exam" ? (
                        <span className={cn("text-sm font-black tabular-nums", a.score >= EXAM_PASS ? "text-emerald-600" : "text-rose-600")}>{a.score}</span>
                      ) : (
                        <span className="text-sm font-semibold tabular-nums">
                          {a.correct}/{a.total}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {d.mistakes.length > 0 && (
            <Card className="p-4 sm:p-5">
              <h3 className="font-bold mb-1">Ko&apos;p adashgan savollari</h3>
              <p className="text-xs text-slate-500 mb-3">Hozir ham noto&apos;g&apos;ri bilgan savollari</p>
              <ul className="space-y-2">
                {d.mistakes.map((m) => {
                  const t = d.topics.find((x) => x.id === m.topic);
                  return (
                    <li key={m.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                      <p className="text-[11px] font-semibold text-slate-500 mb-1 flex">
                        <span className="flex-1">
                          {t?.emoji} {t?.short}
                        </span>
                        <span className="text-rose-600">{m.wrong} marta xato</span>
                      </p>
                      <QuestionText text={m.prompt.length > 240 ? `${m.prompt.slice(0, 240)}…` : m.prompt} compact className="text-sm" />
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
