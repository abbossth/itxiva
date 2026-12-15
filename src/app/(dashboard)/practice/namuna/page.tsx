import { redirect } from "next/navigation";
import Link from "@/components/ui/link";
import { getCurrentUser } from "@/lib/auth/guards";
import { loadSampleHome } from "@/actions/sample.actions";
import { SampleRunnerClient } from "@/components/practice/sample/sample-runner-client";
import { SAMPLE_MINUTES } from "@/lib/practice/samples";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Namuna mashq testi — ITXiva",
};

export default async function SampleTestPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "mentor") redirect("/mentor/practice#namuna");
  const { id } = await searchParams;
  const home = await loadSampleHome(id ?? null);
  if (!home) {
    return (
      <div className="mx-auto max-w-md py-12">
        <Card className="space-y-4 p-6 text-center">
          <p className="text-4xl">📝</p>
          <p className="font-semibold">Sinfingiz uchun namuna test hali yo‘q</p>
          <Link href="/practice" className={buttonVariants({ variant: "outline" })}>
            Testlarga qaytish
          </Link>
        </Card>
      </div>
    );
  }
  // Qayta yechish har doim mumkin; baholanmay qolgan urinish bo'lsa — runner ogohlantiradi
  const pending = home.last?.status === "review" ? home.last.id : null;
  return <SampleRunnerClient sample={home.sample} minutes={SAMPLE_MINUTES.choice + SAMPLE_MINUTES.tasks} pending={pending} attempts={home.attempts} best={home.best} />;
}
