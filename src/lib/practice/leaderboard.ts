import { connectToDatabase } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { groupShortName } from "@/lib/group-name";
import { compareUz } from "@/lib/sort-uz";
import type { PracticeCourse } from "@/lib/practice/types";
import { groupStats } from "@/lib/practice/mentor-service";

// «Testlar» reytingi: shu kursdagi (bir sinfdagi) barcha guruhlar o'quvchilari — tayyorlik, yulduzlar, faollik va sinov imtihoni.
// Faqat o'qishga oid ko'rsatkichlar (coin, login, shaxsiy ma'lumot yo'q). Hisob og'ir — kurs bo'yicha 60 s keshlanadi.

export interface PracticeBoardRow {
  id: string;
  name: string;
  groupId: string;
  group: string;
  readiness: number;
  stars: number;
  seen: number;
  accuracy: number;
  week: number;
  bestExam: number | null;
}

export interface PracticeBoard {
  courseTitle: string;
  rows: PracticeBoardRow[];
}

const cache = new Map<string, { at: number; rows: PracticeBoardRow[] }>();
const TTL = process.env.VITEST ? 0 : 60_000;

export function sortBoard(rows: PracticeBoardRow[]): PracticeBoardRow[] {
  return [...rows].sort((a, b) => b.readiness - a.readiness || b.stars - a.stars || (b.bestExam ?? -1) - (a.bestExam ?? -1) || b.seen - a.seen || compareUz(a.name, b.name));
}

export async function practiceBoard(course: PracticeCourse, now = new Date()): Promise<PracticeBoard> {
  const hit = cache.get(course.id);
  if (hit && Date.now() - hit.at < TTL) return { courseTitle: course.examTitle, rows: hit.rows };
  await connectToDatabase();
  const groups = (await Group.find({ grade: { $in: course.grades }, isActive: { $ne: false } }).select("name shortName grade").lean()).filter((g) => g.grade);
  // Ustoz umumiy reytingdan yashirgan o'quvchilar bu yerda ham ko'rinmaydi
  const hidden = new Set(
    (await User.find({ role: "student", groupId: { $in: groups.map((g) => g._id) }, isHiddenFromLeaderboard: true }).select("_id").lean()).map((u) => String(u._id))
  );
  const rows: PracticeBoardRow[] = [];
  for (const g of groups) {
    const stats = await groupStats(String(g._id), now).catch(() => null);
    if (!stats) continue;
    for (const r of stats.students) {
      if (hidden.has(r.id)) continue;
      rows.push({
        id: r.id,
        name: r.name,
        groupId: String(g._id),
        group: groupShortName(g),
        readiness: r.readiness,
        stars: r.stars,
        seen: r.seen,
        accuracy: r.accuracy,
        week: r.week,
        bestExam: r.bestExam,
      });
    }
  }
  const sorted = sortBoard(rows);
  cache.set(course.id, { at: Date.now(), rows: sorted });
  return { courseTitle: course.examTitle, rows: sorted };
}
