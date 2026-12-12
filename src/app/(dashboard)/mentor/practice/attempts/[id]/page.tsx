import { requireMentorPage } from "@/lib/auth/guards";
import { loadPracticeAttemptForMentor } from "@/actions/practice-mentor.actions";
import { PracticeResult } from "@/components/practice/practice-result";
import { Card } from "@/components/ui/card";

export const metadata = {
  title: "Test natijasi — ITXiva",
};

export default async function MentorPracticeAttemptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ student?: string }> }) {
  await requireMentorPage();
  const [{ id }, { student }] = await Promise.all([params, searchParams]);
  const res = await loadPracticeAttemptForMentor(id);
  if (!res.success || !res.data) return <Card className="p-8 text-center text-rose-600">{res.message ?? "Topilmadi"}</Card>;
  const view = res.data;
  const backHref = student ? `/mentor/practice/students/${student}` : "/mentor/practice";
  // Tugallanmagan urinish: natija hali yo'q — javob berilganlarini ko'rsatamiz
  const shown = view.result
    ? view
    : {
        ...view,
        result: {
          correct: view.questions.filter((q) => q.feedback?.correct && q.given !== null).length,
          total: view.questions.length,
          score: 0,
          stars: 0,
          coins: 0,
          passed: null,
          byTopic: [],
          advice: { source: "rules" as const, summary: `Hali tugallanmagan: ${view.questions.filter((q) => q.given !== null).length}/${view.questions.length} savolga javob berilgan.`, focus: [] },
          hasAiAdvice: false,
        },
      };
  return <PracticeResult view={shown} mentor backHref={backHref} />;
}
