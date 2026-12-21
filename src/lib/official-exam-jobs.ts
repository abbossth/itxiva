import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { MaintenanceRun } from "@/lib/db/models/maintenance-run.model";
import { OFFICIAL_EXAM, officialExamText } from "@/lib/official-exam";
import { officialExamGroups, runOfficialExamTelegram } from "@/lib/telegram/groups";

// Rasmiy imtihon: har 5 daqiqalik cron. Telegram guruhlari — groups.ts; bu yerda har o'quvchiga «ITXiva» xabari:
// e'lon (darhol, bir marta) va imtihon kuni boshlanishdan 2 soat oldin chaqiruv. Har bosqich har guruhga bir marta.

const HOUR = 3_600_000;

/** Bosqichni band qilish: birinchi chaqiruv — true (MaintenanceRun kaliti noyob) */
async function claimRun(key: string): Promise<boolean> {
  const r = await MaintenanceRun.updateOne({ key }, { $setOnInsert: { key, at: new Date() } }, { upsert: true });
  return r.upsertedCount === 1;
}

export async function runOfficialExamJobs(now: Date = new Date()): Promise<{ telegram: number; messages: number } | null> {
  const rows = await officialExamGroups(now);
  if (rows.length === 0) return null;
  await connectToDatabase();
  const { sendSystemDirect } = await import("@/lib/chat/direct");
  let messages = 0;
  const t = now.getTime();
  for (const { group, view: v } of rows) {
    const start = new Date(v.startAt).getTime();
    if (t >= start) continue;
    const stage = start - t <= 2 * HOUR ? "soon" : "announce";
    if (stage === "announce" && !(await claimRun(`official-exam:${OFFICIAL_EXAM.id}:dm:announce:${group._id}`))) continue;
    if (stage === "soon") {
      // Kechikib boshlangan bo'lsa ham e'lon belgisi qo'yiladi — bir kunda ikki xabar emas, bittasi
      await claimRun(`official-exam:${OFFICIAL_EXAM.id}:dm:announce:${group._id}`);
      if (!(await claimRun(`official-exam:${OFFICIAL_EXAM.id}:dm:soon:${group._id}`))) continue;
    }
    const students = await User.find({ role: "student", groupId: group._id }).select("_id").lean();
    if (students.length === 0) continue;
    const head =
      stage === "soon"
        ? `🔔 Bugun ${OFFICIAL_EXAM.title.toLowerCase()}! ${v.arriveBy} gacha keling.`
        : `📢 ${OFFICIAL_EXAM.title} — «${OFFICIAL_EXAM.project}» loyihasi. ${v.groupLabel} guruhi uchun vaqt:`;
    const text = `${head}\n\n${officialExamText(v, false)}\n\nImtihondan 1 soat oldin keling. Barcha o'quvchilar ${OFFICIAL_EXAM.passPct}% dan yuqori ball olib o'tishi kerak — tayyorlaning!`;
    messages += await sendSystemDirect(
      students.map((s) => String(s._id)),
      text,
      { push: true }
    ).catch((error) => {
      console.error("Official exam message error:", error);
      return 0;
    });
  }
  const telegram = await runOfficialExamTelegram(now).catch((error) => {
    console.error("Official exam telegram error:", error);
    return 0;
  });
  return { telegram, messages };
}
