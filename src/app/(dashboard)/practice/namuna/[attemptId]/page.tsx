import { redirect } from "next/navigation";
import Link from "@/components/ui/link";
import { getCurrentUser } from "@/lib/auth/guards";
import { loadSampleReview } from "@/actions/sample.actions";
import { SampleReviewView } from "@/components/practice/sample/sample-review";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Namuna test natijasi — ITXiva",
};

export default async function SampleReviewPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "mentor") redirect("/mentor/practice#namuna");
  const { attemptId } = await params;
  const review = await loadSampleReview(attemptId);
  if (!review) {
    return (
      <div className="mx-auto max-w-md py-12">
        <Card className="space-y-4 p-6 text-center">
          <p className="font-semibold text-rose-600">Natija topilmadi</p>
          <Link href="/practice" className={buttonVariants({ variant: "outline" })}>
            Testlarga qaytish
          </Link>
        </Card>
      </div>
    );
  }
  return <SampleReviewView key={review.attemptId} initial={review} />;
}
