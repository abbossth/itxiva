import { redirect } from "next/navigation";
import Link from "@/components/ui/link";
import { getCurrentUser } from "@/lib/auth/guards";
import { loadPracticeAttempt } from "@/actions/practice.actions";
import { PracticeRunner } from "@/components/practice/practice-runner";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Test — ITXiva",
};

export default async function PracticeAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "mentor") redirect("/mentor/practice");
  const { attemptId } = await params;
  const view = await loadPracticeAttempt(attemptId);
  if (!view) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="p-6 text-center space-y-4">
          <p className="font-semibold text-rose-600">Test topilmadi</p>
          <Link href="/practice" className={buttonVariants({ variant: "outline" })}>
            Testlarga qaytish
          </Link>
        </Card>
      </div>
    );
  }
  // key: boshqa urinishga o'tilganda holat (joriy savol, kombo) yangidan boshlanadi
  return <PracticeRunner key={view.id} initial={view} />;
}
