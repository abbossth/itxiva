import { BarChart3 } from "lucide-react";
import { requireMentorPage } from "@/lib/auth/guards";
import { loadPracticeGroupStats, loadPracticeGroups, loadPracticeSettings } from "@/actions/practice-mentor.actions";
import { MentorGroupPicker, MentorStats, PracticeSettingsCard } from "@/components/practice/mentor-stats";
import { PageHeader } from "@/components/ui/page-header";
import { RefreshButton } from "@/components/ui/refresh-button";
import { loadSampleGroupResults } from "@/actions/sample.actions";
import { SampleGroupResults } from "@/components/practice/sample/sample-mentor";
import { Card } from "@/components/ui/card";
import { ReadyBonusCard } from "@/components/practice/ready-bonus-card";
import { ReadyPenaltyCard } from "@/components/practice/ready-penalty-card";

export const metadata = {
  title: "Testlar statistikasi — ITXiva",
  description: "O'quvchilarning imtihonga tayyorgarlik testlari: kim qancha ishladi, qaysi mavzularda qiynalyapti",
};

export default async function MentorPracticePage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  await requireMentorPage();
  const [{ group }, groups, settings] = await Promise.all([searchParams, loadPracticeGroups(), loadPracticeSettings()]);
  const withCourse = groups.filter((g) => g.course);
  const current = withCourse.find((g) => g.id === group) ?? withCourse[0] ?? null;
  const [stats, samples] = current ? await Promise.all([loadPracticeGroupStats(current.id), loadSampleGroupResults(current.id)]) : [null, null];

  return (
    <div className="space-y-4 pb-16">
      <PageHeader icon={BarChart3} title="Testlar statistikasi" subtitle="Har bir o'quvchi qancha ishladi, qaysi mavzuda qiynalyapti va imtihonga qanchalik tayyor" actions={
          <div className="flex items-center gap-2">
            {/* O'quvchilar × mavzular jadvali o'zi har 30 soniyada yangilanadi (darsdagi test natijalari kabi) */}
            {current && <RefreshButton intervalMs={30_000} />}
            <MentorGroupPicker groups={groups} current={current?.id ?? null} />
          </div>
        }
      />
      <ReadyBonusCard />
      <ReadyPenaltyCard />
      {!current ? (
        <Card className="p-8 text-center text-slate-500">8, 9, 10 yoki 11-sinf guruhlari yo&apos;q</Card>
      ) : stats?.success && stats.data ? (
        <MentorStats key={current.id} stats={stats.data} />
      ) : (
        <Card className="p-8 text-center text-rose-600">{stats?.message ?? "Statistika yuklanmadi"}</Card>
      )}
      {samples?.map((s) => <SampleGroupResults key={s.sample?.id ?? "none"} data={s} />)}
      <PracticeSettingsCard initial={settings} />
    </div>
  );
}
