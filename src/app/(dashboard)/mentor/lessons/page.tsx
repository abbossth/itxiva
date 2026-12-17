import { requireMentorPage } from "@/lib/auth/guards";
import { getAppSettings, parseQuarter } from "@/lib/settings";
import { getGroups } from "@/actions/group.actions";
import { getLessonsByGroupAndQuarter } from "@/actions/lesson.actions";
import { getHomeworkJournal, getHomeworkOverviewForMentor, getHomeworkStatsForLessons } from "@/actions/homework.actions";
import { LessonsManager } from "@/components/mentor/lessons-manager";
import { QuizQualityCard } from "@/components/mentor/quiz-quality-card";
import { ExamPrepCard } from "@/components/mentor/exam-prep-card";
import { LessonReorderCard } from "@/components/mentor/lesson-reorder-card";
import { QuarterPrepareCard } from "@/components/mentor/quarter-prepare-card";
import { SampleLessonShelf } from "@/components/practice/sample/sample-cards";
import { pickNearestLessonGroup } from "@/lib/schedule";
import { EmptyState } from "@/components/shared/empty-state";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = {
  title: "Darslar — ITXiva",
};

interface MentorLessonsPageProps {
  searchParams: Promise<{
    groupId?: string;
    quarter?: string;
    view?: string;
  }>;
}

export default async function MentorLessonsPage({ searchParams }: MentorLessonsPageProps) {
  await requireMentorPage();
  const resolvedSearchParams = await searchParams;

  const groups = await getGroups();

  if (groups.length === 0) {
    return (
      <EmptyState
        title="Guruhlar mavjud emas"
        description="Dars yaratishdan oldin kamida bitta guruh yarating."
        action={
          <Link href="/mentor/groups">
            <Button variant="primary" className="gap-2">
              <Plus className="w-4 h-4" />
              Guruh yaratish
            </Button>
          </Link>
        }
      />
    );
  }

  const requested = resolvedSearchParams.groupId;
  // Guruh tanlanmagan bo'lsa — darsi eng yaqin vaqtda bo'ladigan (yoki hozir ketayotgan) guruh
  const selectedGroupId = groups.some((g) => g._id.toString() === requested)
    ? requested!
    : (pickNearestLessonGroup(groups) ?? groups[0])._id.toString();
  const selectedQuarter = parseQuarter(resolvedSearchParams.quarter, (await getAppSettings()).quarter);
  const view = resolvedSearchParams.view === "journal" ? "journal" : "list";

  const [lessons, overview, journal] = await Promise.all([
    getLessonsByGroupAndQuarter({ groupId: selectedGroupId, quarter: selectedQuarter }),
    // Barcha guruhlar bo'yicha: tekshirilishi kerak javoblar bir joyda ko'rinadi
    getHomeworkOverviewForMentor(),
    view === "journal" ? getHomeworkJournal(selectedGroupId, selectedQuarter) : null,
  ]);
  const stats = await getHomeworkStatsForLessons(lessons.map((l) => l._id.toString()));

  return (
    <>
    <div className="mb-4"><SampleLessonShelf /></div>
    <LessonReorderCard />
    <QuarterPrepareCard />
    <ExamPrepCard />
    <QuizQualityCard />
    <LessonsManager
      key={`${selectedGroupId}-${selectedQuarter}-${view}`}
      groups={groups}
      initialLessons={lessons}
      selectedGroupId={selectedGroupId}
      selectedQuarter={selectedQuarter}
      view={view}
      stats={stats}
      toCheck={overview.filter((o) => o.ungraded > 0)}
      journal={journal}
    />
    </>
  );
}
