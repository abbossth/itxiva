import { ListChecks } from "lucide-react";
import { requireMentorPage } from "@/lib/auth/guards";
import { listPracticeQuestions, loadBankOverview } from "@/actions/practice-mentor.actions";
import { QuestionBank } from "@/components/practice/question-bank";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { getPracticeCourse, isPracticeCourseId } from "@/lib/practice/courses";

export const metadata = {
  title: "Testlar: savollar banki — ITXiva",
};

export default async function MentorPracticeQuestionsPage({ searchParams }: { searchParams: Promise<{ course?: string; id?: string }> }) {
  await requireMentorPage();
  const sp = await searchParams;
  const course = isPracticeCourseId(sp.course) ? sp.course : "cs8";
  const openId = sp.id && /^[a-f0-9]{24}$/i.test(sp.id) ? sp.id : null;
  const [overview, list] = await Promise.all([loadBankOverview(course), listPracticeQuestions({ course, active: openId ? "all" : "active", sort: "default", page: 1, id: openId ?? undefined })]);

  return (
    <div className="space-y-4 pb-16">
      <PageHeader icon={ListChecks} title="Savollar banki" subtitle="Savollarni ko'rish, tahrirlash, yangisini qo'shish yoki o'chirish. O'zgarish o'quvchilarga darhol ko'rinadi." />
      {list.success && list.data ? (
        <QuestionBank key={`${course}:${openId ?? ""}`} course={course} topics={getPracticeCourse(course).topics} overview={overview} initial={list.data} openId={openId} />
      ) : (
        <Card className="p-8 text-center text-rose-600">{list.message ?? "Yuklanmadi"}</Card>
      )}
    </div>
  );
}
