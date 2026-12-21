import { after } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { retryFailedAiWork } from "@/lib/ai/retry";
import { getMentorDashboard, getStudentDashboard, getStudentHomeStats } from "@/actions/dashboard.actions";
import { getStudentQuestsData } from "@/actions/student-quest.actions";
import { MentorDashboardView } from "@/components/dashboard/mentor-dashboard";
import { StudentDashboardView } from "@/components/dashboard/student-dashboard";
import { getActivePromos } from "@/actions/promo.actions";
import { PromoBoard } from "@/components/promo/promo-board";
import { DailyGameCard } from "@/components/live/daily-game-card";
import { todaysDailyGame } from "@/lib/live-game/daily";
import { BirthdaysCard } from "@/components/birthday/birthdays-card";
import { InstallAppCard } from "@/components/pwa/install-app-card";
import { monthBirthdays, todaysBirthdays } from "@/lib/birthdays";
import { MonthBirthdaysCard } from "@/components/birthday/month-birthdays-card";
import { toDateKey } from "@/lib/schedule";
import { loadPracticeHomeSummary } from "@/actions/practice.actions";
import { PracticeHomeCard } from "@/components/practice/practice-home-card";
import { ExamsHomeCard } from "@/components/dashboard/exams-home-card";
import { examPrepSummary } from "@/lib/exam-prep-summary";
import { getMyOfficialExam, getOfficialExamRows } from "@/actions/official-exam.actions";
import { OfficialExamCard, OfficialExamMentorCard } from "@/components/exams/official-exam-card";

export const metadata = {
  title: "Bosh sahifa — ITXiva",
};

export default async function DashboardPage() {
  const session = await requireAuth();

  if (session.role === "mentor") {
    // Kun davomida (AI limiti tiklangach) bajarilmay qolgan AI tekshiruvlari fonda qayta bajariladi — soatiga bir marta
    after(() => retryFailedAiWork().catch((error) => console.error("AI retry error:", error)));
    const [data, promos, birthdays, official] = await Promise.all([
      getMentorDashboard(),
      getActivePromos().catch(() => []),
      monthBirthdays().catch(() => []),
      getOfficialExamRows().catch(() => ({ rows: [], unmatched: [] })),
    ]);
    return (
      <MentorDashboardView
        data={data}
        promos={
          <>
            <OfficialExamMentorCard rows={official.rows} unmatched={official.unmatched} />
            <MonthBirthdaysCard people={birthdays} month={Number(toDateKey().slice(5, 7))} />
            <PromoBoard promos={promos} role="mentor" />
          </>
        }
      />
    );
  }
  const [data, stats, quests, promos, daily, birthdays, practice, examPrep, official] = await Promise.all([
    getStudentDashboard(),
    getStudentHomeStats(),
    getStudentQuestsData(),
    getActivePromos().catch(() => []),
    todaysDailyGame().catch(() => null),
    todaysBirthdays().catch(() => []),
    loadPracticeHomeSummary().catch(() => null),
    examPrepSummary(session.userId, session.groupId, { practice: false }).catch(() => null),
    getMyOfficialExam().catch(() => null),
  ]);
  const birthdayPeople = birthdays
    .filter((p) => p.id !== session.userId)
    .map((p) => ({ id: p.id, name: p.name, groupName: p.groupName, mate: Boolean(p.groupId) && p.groupId === session.groupId }))
    .sort((a, b) => Number(b.mate) - Number(a.mate));
  const dailyInfo = daily ? { id: daily._id.toString(), mode: daily.mode, status: daily.status } : null;
  return (
    <StudentDashboardView
      data={data}
      stats={stats}
      quests={quests}
      promos={
        <>
          {official && <OfficialExamCard view={official} />}
          <BirthdaysCard people={birthdayPeople} />
          <InstallAppCard />
          <ExamsHomeCard exams={examPrep?.exams ?? null} />
          <PracticeHomeCard summary={practice} />
          <DailyGameCard game={dailyInfo} />
          <PromoBoard promos={promos} role="student" />
        </>
      }
    />
  );
}
