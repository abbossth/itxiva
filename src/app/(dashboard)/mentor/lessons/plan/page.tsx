import { ListChecks } from "lucide-react";
import { requireMentorPage } from "@/lib/auth/guards";
import { getGroups } from "@/actions/group.actions";
import { getPlanStatus } from "@/lib/curriculum/service";
import { courseForGrade } from "@/lib/practice/courses";
import { pickNearestLessonGroup } from "@/lib/schedule";
import { groupShortName } from "@/lib/group-name";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import Link from "@/components/ui/link";
import { LessonPlanManager } from "@/components/mentor/lesson-plan-manager";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Qo'llanma bo'yicha 1-chorak — ITXiva",
};

export default async function LessonPlanPage({ searchParams }: { searchParams: Promise<{ groupId?: string }> }) {
  await requireMentorPage();
  const { groupId: requested } = await searchParams;

  const groups = (await getGroups()).filter((g) => courseForGrade(g.grade));
  const header = (
    <PageHeader
      icon={ListChecks}
      title="Qo'llanma bo'yicha 1-chorak"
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
  const status = await getPlanStatus(selectedId);

  return (
    <div className="space-y-4">
      {header}
      <nav aria-label="Guruh" className="flex flex-wrap items-center gap-1.5">
        {groups.map((g) => {
          const id = g._id.toString();
          const active = id === selectedId;
          return (
            <Link
              key={id}
              href={`/mentor/lessons/plan?groupId=${id}`}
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
        <LessonPlanManager key={selectedId} status={status} />
      ) : (
        <EmptyState title="Reja topilmadi" description="Bu guruh sinfi uchun qo'llanma rejasi yo'q." />
      )}
    </div>
  );
}
