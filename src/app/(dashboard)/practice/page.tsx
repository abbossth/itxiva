import { redirect } from "next/navigation";
import { ListChecks } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guards";
import { loadPracticeHub } from "@/actions/practice.actions";
import { loadSampleHomes } from "@/actions/sample.actions";
import { SamplePracticeCard } from "@/components/practice/sample/sample-cards";
import { PracticeHub } from "@/components/practice/practice-hub";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import Link from "@/components/ui/link";
import { gradeOfGroup } from "@/lib/practice/sample-service";
import { projectForGrade } from "@/lib/practice/projects";

export const metadata = {
  title: "Testlar — ITXiva",
  description: "Chorak imtihoniga bosqichma-bosqich tayyorgarlik: mavzular bo'yicha testlar, xatolar ustida ishlash va imtihon sinovi",
};

export default async function PracticePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "mentor") redirect("/mentor/practice");

  const [res, sample, grade] = await Promise.all([loadPracticeHub(), loadSampleHomes(), gradeOfGroup(user.groupId)]);
  const project = projectForGrade(grade);

  return (
    <div className="space-y-4 pb-16">
      <PageHeader icon={ListChecks} title="Testlar" subtitle="Imtihonga bosqichma-bosqich tayyorlaning: har mavzuda 3 daraja, xatolar ustida ishlash va imtihon sinovi" />
      {/* 1-chorak namuna testi — bo'lim yopiq bo'lsa ham ko'rinadi (maktabning rasmiy namunasi) */}
      {/* Choraklik loyiha — imtihonga kirish sharti */}
      {project && (
        <Link
          href="/practice/loyiha"
          className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-rose-600 to-red-700 p-4 text-white shadow-md transition-transform hover:scale-[1.01]"
        >
          <span className="text-3xl" aria-hidden>{project.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block font-black">Choraklik loyiha: {project.title}</span>
            <span className="block text-xs text-white/85">
              {project.kind === "task" ? "Topshiriqni bajarib, " : ""}al-xorazmiy.uz → «Loyihalar» ga yuklang va «Choraklik loyiha» katakchasini belgilang — imtihonga kirish sharti
            </span>
          </span>
          <span className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-black text-rose-700">Yo&apos;riqnoma →</span>
        </Link>
      )}
      {sample.map((h) => (
        <SamplePracticeCard key={h.sample.id} home={h} />
      ))}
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
