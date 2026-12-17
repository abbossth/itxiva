import { ListChecks } from "lucide-react";
import { requireMentorPage } from "@/lib/auth/guards";
import { getGroups } from "@/actions/group.actions";
import { getPlanStatus } from "@/lib/curriculum/service";
import { PLAN_QUARTERS } from "@/lib/curriculum";
import { getAppSettings, parseQuarter } from "@/lib/settings";
import { courseForGrade } from "@/lib/practice/courses";
import { pickNearestLessonGroup } from "@/lib/schedule";
import { groupShortName } from "@/lib/group-name";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import Link from "@/components/ui/link";
import { LessonPlanManager } from "@/components/mentor/lesson-plan-manager";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Qo'llanma bo'yicha — ITXiva",
};

export default async function LessonPlanPage({ searchParams }: { searchParams: Promise<{ groupId?: string; quarter?: string }> }) {
  await requireMentorPage();
  const { groupId: requested, quarter: requestedQuarter } = await searchParams;
  const activeQuarter = (await getAppSettings()).quarter;
  const quarters = PLAN_QUARTERS as readonly number[];
  const wanted = parseQuarter(requestedQuarter, activeQuarter);
  const quarter = quarters.includes(wanted) ? wanted : quarters.includes(activeQuarter) ? activeQuarter : quarters[0];

  const groups = (await getGroups()).filter((g) => courseForGrade(g.grade));
  const header = (
    <PageHeader
      icon={ListChecks}
      title={`Qo'llanma bo'yicha ${quarter}-chorak`}
      subtitle="Guruh darslarini o'quv dasturi bilan solishtiring va yetishmaganlarini konspekt, uyga vazifa va test bilan qo'shing"
      backHref="/mentor/lessons"
      backLabel="Darslar"
    />
  );

  if (groups.length === 0) {
    return (
      <div className="space-y-4">
        {header}
        <EmptyState title="Mos guruh yo'q" description="Qo'llanma rejalari 8, 9, 10 va 11-sinf guruhlari uchun tayyorlangan." />
      </div>
    );
  }

  const selected = groups.find((g) => g._id.toString() === requested) ?? pickNearestLessonGroup(groups) ?? groups[0];
  const selectedId = selected._id.toString();
  const status = await getPlanStatus(selectedId, quarter);
  const tabClass = (on: boolean) =>
    cn(
      "px-3.5 rounded-xl text-sm font-bold transition-colors shrink-0 min-h-[40px] flex items-center",
      on
        ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
        : "bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
    );

  return (
    <div className="space-y-4">
      {header}
      <nav aria-label="Chorak" className="flex flex-wrap items-center gap-1.5">
        {quarters.map((q) => (
          <Link
            key={q}
            href={`/mentor/lessons/plan?groupId=${selectedId}&quarter=${q}`}
            aria-current={q === quarter ? "page" : undefined}
            className={tabClass(q === quarter)}
          >
            {q}-chorak{q === activeQuarter ? " · faol" : q > activeQuarter ? " · tayyorlash" : ""}
          </Link>
        ))}
      </nav>
      <nav aria-label="Guruh" className="flex flex-wrap items-center gap-1.5">
        {groups.map((g) => {
          const id = g._id.toString();
          const active = id === selectedId;
          return (
            <Link
              key={id}
              href={`/mentor/lessons/plan?groupId=${id}&quarter=${quarter}`}
              aria-current={active ? "page" : undefined}
              title={`${g.name} (${g.grade}-sinf)`}
              className={cn(
                "px-3.5 rounded-xl text-sm font-bold font-mono transition-colors shrink-0 min-h-[40px] flex items-center",
                active
                  ? "bg-teal-600 text-white"
                  : "bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              )}
            >
              {groupShortName(g)}
            </Link>
          );
        })}
      </nav>
      {status ? (
        <LessonPlanManager key={`${selectedId}-${quarter}`} status={status} />
      ) : (
        <EmptyState title="Reja topilmadi" description="Bu guruh sinfi uchun qo'llanma rejasi yo'q." />
      )}
    </div>
  );
}
