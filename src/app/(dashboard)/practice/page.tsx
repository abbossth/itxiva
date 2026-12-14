import { redirect } from "next/navigation";
import { ListChecks } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guards";
import { loadPracticeHub } from "@/actions/practice.actions";
import { loadSampleHome } from "@/actions/sample.actions";
import { SamplePracticeCard } from "@/components/practice/sample/sample-cards";
import { PracticeHub } from "@/components/practice/practice-hub";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";

export const metadata = {
  title: "Testlar — ITXiva",
  description: "Chorak imtihoniga bosqichma-bosqich tayyorgarlik: mavzular bo'yicha testlar, xatolar ustida ishlash va imtihon sinovi",
};

export default async function PracticePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "mentor") redirect("/mentor/practice");

  const [res, sample] = await Promise.all([loadPracticeHub(), loadSampleHome()]);

  return (
    <div className="space-y-4 pb-16">
      <PageHeader icon={ListChecks} title="Testlar" subtitle="Imtihonga bosqichma-bosqich tayyorlaning: har mavzuda 3 daraja, xatolar ustida ishlash va imtihon sinovi" />
      {/* 1-chorak namuna testi — bo'lim yopiq bo'lsa ham ko'rinadi (maktabning rasmiy namunasi) */}
      {sample && <SamplePracticeCard home={sample} />}
      {res.state === "ok" ? (
        <PracticeHub hub={res.hub} />
      ) : (
        <Card className="p-8 text-center space-y-2">
          <p className="text-4xl">{res.state === "closed" ? "🔒" : "📚"}</p>
          <p className="font-bold">{res.state === "closed" ? "Testlar bo'limi hozircha yopiq" : "Sinfingiz uchun testlar hali tayyorlanmagan"}</p>
          <p className="text-sm text-slate-500">{res.state === "closed" ? "Ustozingiz bo'limni ochganda shu yerda paydo bo'ladi." : "Guruhingizga sinf biriktirilmagan bo'lishi mumkin — ustozingizga ayting."}</p>
        </Card>
      )}
    </div>
  );
}
