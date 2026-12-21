import { requireMentorPage } from "@/lib/auth/guards";
import { getExamsForMentor } from "@/actions/exam.actions";
import { ExamsManager, type ExamsFilter } from "@/components/mentor/exams-manager";
import { connectDB } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { getAppSettings } from "@/lib/settings";
import { GraduationCap } from "lucide-react";
import { Q1ExamsCard } from "@/components/mentor/q1-exams-card";
import { SeriesExamsCard } from "@/components/mentor/series-exams-card";
import { PendingGradingCard } from "@/components/mentor/pending-grading-card";
import { getOfficialExamRows } from "@/actions/official-exam.actions";
import { OfficialExamMentorCard } from "@/components/exams/official-exam-card";

export const metadata = {
  title: "Imtihonlar boshqaruvi — ITXiva",
  description: "Mentor uchun imtihonlarni yaratish, tahrirlash va baholash",
};

type Params = { q?: string; sinf?: string; guruh?: string; holat?: string; tartib?: string; izlash?: string };

const STATUSES = ["all", "open", "upcoming", "ended", "draft"] as const;
const SORTS = ["new", "start", "title", "progress"] as const;

/** Manzil satridagi filtr (noto'g'ri qiymatlar e'tiborga olinmaydi) */
function parseFilter(p: Params): ExamsFilter {
  const quarter = Number(p.q);
  const grade = Number(p.sinf);
  return {
    quarter: [1, 2, 3, 4].includes(quarter) ? quarter : undefined,
    grade: Number.isInteger(grade) && grade > 0 ? grade : null,
    group: p.guruh && /^[a-f0-9]{24}$/i.test(p.guruh) ? p.guruh : null,
    status: STATUSES.find((s) => s === p.holat) ?? "all",
    sort: SORTS.find((s) => s === p.tartib) ?? "new",
    q: typeof p.izlash === "string" ? p.izlash.slice(0, 100) : "",
  };
}

export default async function MentorExamsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireMentorPage();
  await connectDB();
  const [res, settings, groupDocs, params] = await Promise.all([
    getExamsForMentor(),
    getAppSettings(),
    Group.find({ isActive: { $ne: false } }).select("name grade").lean<{ _id: unknown; name: string; grade: number }[]>(),
    searchParams,
  ]);
  const exams = res.data || [];
  const groups = groupDocs.map((g) => ({ id: String(g._id), name: g.name, grade: g.grade }));

  return (
    <div className="space-y-4 animate-in fade-in pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <GraduationCap className="w-6 h-6" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Imtihonlar boshqaruvi
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Guruhlar uchun oraliq va choraklik imtihonlarni rejalashtirish va baholash
          </p>
        </div>
      </div>

      <OfficialExamMentorCard {...await getOfficialExamRows().catch(() => ({ rows: [], unmatched: [] }))} />
      <PendingGradingCard />
      <Q1ExamsCard />
      <SeriesExamsCard />

      <ExamsManager initialExams={exams} activeQuarter={settings.quarter} groups={groups} initialFilter={parseFilter(params)} />
    </div>
  );
}
