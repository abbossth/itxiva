import { requireMentorPage } from "@/lib/auth/guards";
import { notFound } from "next/navigation";
import { getGroupsAttendanceOverview } from "@/actions/attendance.actions";
import { getGroupById } from "@/actions/group.actions";
import { isValidSchedule } from "@/lib/schedule";
import { GroupAttendanceView } from "@/components/mentor/group-attendance-view";
import { getAppSettings } from "@/lib/settings";
import { rulesFromSettings } from "@/lib/attendance/settings";

export const metadata = {
  title: "Guruh davomati — ITXiva",
};

interface GroupAttendancePageProps {
  params: Promise<{ id: string }>;
}

export default async function GroupAttendancePage({ params }: GroupAttendancePageProps) {
  await requireMentorPage();
  const { id } = await params;
  const [group, overview, settings] = await Promise.all([getGroupById(id), getGroupsAttendanceOverview(), getAppSettings()]);
  if (!group) notFound();

  return (
    <GroupAttendanceView
      groupId={id}
      schedule={isValidSchedule(group.schedule) ? group.schedule : null}
      activeSession={overview.active.find((s) => s.groupId === id) ?? null}
      todaySession={overview.today[id] ?? null}
      rules={rulesFromSettings(settings.attendance)}
    />
  );
}
