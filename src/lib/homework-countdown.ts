import { connectToDatabase } from "@/lib/db/connect";
import { Lesson } from "@/lib/db/models/lesson.model";
import { User } from "@/lib/db/models/user.model";
import { HomeworkSubmission } from "@/lib/db/models/homework-submission.model";
import { MaintenanceRun } from "@/lib/db/models/maintenance-run.model";
import { getTashkentParts, toDateKey } from "@/lib/schedule";
import { formatDateTimeUz } from "@/lib/utils";

// Uyga vazifa muddatiga sanoq: topshirmagan o'quvchilarga «ITXiva» chatida eslatma — 10, 7, 5, 3 va 1 kun qolganda.
// Kunlar Toshkent kalendari bo'yicha sanaladi; xabar ertalab 9:00 dan 21:00 gacha (5 daqiqalik cron) ketadi.
// Har (dars, muddat, bosqich) bir marta (MaintenanceRun kaliti). Bir kunda bir nechta vazifa bo'lsa — bitta xabarda.

export const HOMEWORK_COUNTDOWN_DAYS = [10, 7, 5, 3, 1] as const;
const SEND_FROM_HOUR = 9;
const SEND_UNTIL_HOUR = 21;
const DAY_MS = 86_400_000;

/** Ikki Toshkent sanasi (YYYY-MM-DD) orasidagi kunlar */
function daysBetween(fromKey: string, toKey: string): number {
  const ms = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(toKey) - ms(fromKey)) / DAY_MS);
}

/** Bosqichni band qilish: birinchi chaqiruv — true */
async function claim(key: string): Promise<boolean> {
  const r = await MaintenanceRun.updateOne({ key }, { $setOnInsert: { key, at: new Date() } }, { upsert: true });
  return r.upsertedCount === 1;
}

export function homeworkCountdownText(items: { title: string; days: number; dueAt: Date }[]): string {
  const line = (i: { title: string; days: number; dueAt: Date }) => `• «${i.title}» — ${i.days === 1 ? "ertaga oxirgi kun" : `${i.days} kun qoldi`} (muddat: ${formatDateTimeUz(i.dueAt)})`;
  const urgent = items.some((i) => i.days === 1);
  const head = urgent ? "⏰ Vazifa muddati tugayapti!" : "📚 Vazifa eslatmasi";
  const tail = urgent ? "Bugun topshiring — muddat o'tsa jarima coin yechiladi." : "Vaqtida topshiring: «Darslar» bo'limida dars ichida.";
  return `${head}\n\nTopshirilmagan vazifa${items.length > 1 ? "lar" : ""}:\n${items.map(line).join("\n")}\n\n${tail}`;
}

export async function sendHomeworkCountdownReminders(now: Date = new Date()): Promise<{ lessons: number; students: number }> {
  const { minutes } = getTashkentParts(now);
  if (minutes < SEND_FROM_HOUR * 60 || minutes >= SEND_UNTIL_HOUR * 60) return { lessons: 0, students: 0 };
  await connectToDatabase();
  const today = toDateKey(now);
  const lessons = await Lesson.find({
    isPublished: true,
    "homework.isEnabled": true,
    "homework.dueAt": { $gt: now, $lte: new Date(now.getTime() + (Math.max(...HOMEWORK_COUNTDOWN_DAYS) + 1) * DAY_MS) },
  })
    .select("title groupId homework.dueAt")
    .lean();

  // O'quvchi → bugun eslatiladigan vazifalari
  const perStudent = new Map<string, { title: string; days: number; dueAt: Date }[]>();
  let claimed = 0;
  for (const lesson of lessons) {
    const dueAt = new Date(lesson.homework!.dueAt!);
    const days = daysBetween(today, toDateKey(dueAt));
    if (!(HOMEWORK_COUNTDOWN_DAYS as readonly number[]).includes(days)) continue;
    // Muddat o'zgarsa — yangi muddat uchun sanoq qaytadan
    if (!(await claim(`hw-countdown:${lesson._id}:${dueAt.getTime()}:${days}`))) continue;
    claimed++;
    const [students, done] = await Promise.all([
      User.find({ role: "student", groupId: lesson.groupId, isActive: { $ne: false } }).select("_id").lean(),
      // Qaytarilgan javob «topshirilmagan» hisoblanadi — unga ham eslatma boradi
      HomeworkSubmission.find({ lessonId: lesson._id, status: { $in: ["submitted", "graded"] } }).select("studentId").lean(),
    ]);
    const doneIds = new Set(done.map((d) => String(d.studentId)));
    for (const s of students) {
      const id = String(s._id);
      if (doneIds.has(id)) continue;
      const list = perStudent.get(id) ?? [];
      list.push({ title: lesson.title, days, dueAt });
      perStudent.set(id, list);
    }
  }
  if (perStudent.size === 0) return { lessons: claimed, students: 0 };

  const { sendSystemDirect } = await import("@/lib/chat/direct");
  let students = 0;
  for (const [id, items] of perStudent) {
    items.sort((a, b) => a.days - b.days);
    students += await sendSystemDirect([id], homeworkCountdownText(items), { push: true }).catch((error) => {
      console.error("Homework countdown message error:", error);
      return 0;
    });
  }
  return { lessons: claimed, students };
}
