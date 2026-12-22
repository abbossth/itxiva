import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, guardsMock, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { HomeworkSubmission } = await import("@/lib/db/models/homework-submission.model");
const { ChatMessage } = await import("@/lib/db/models/chat.model");
const { sendHomeworkCountdownReminders } = await import("@/lib/homework-countdown");
const { dateFromKey } = await import("@/lib/schedule");
const { Types } = await import("mongoose");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const groupId = new Types.ObjectId();
const lesson = (title: string, dueKey: string, time = "18:00") =>
  Lesson.create({ groupId, quarter: 1, order: 1, title, isPublished: true, homework: { isEnabled: true, instructions: "x", attachments: [], dueAt: dateFromKey(dueKey, time), coinsReward: 10 } });
const texts = async () => (await ChatMessage.find({}).select("text").lean()).map((m) => String(m.text));

describe("vazifa muddati eslatmasi: 10, 7, 5, 3, 1 kun qolganda", () => {
  it("faqat topshirmaganlarga, bosqich kuni bir marta; bir nechta vazifa — bitta xabarda; 9:00 gacha jim", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", groupId });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", groupId });
    const a = await lesson("Sikllar", "2027-01-08"); // 10 kun
    await lesson("Ro'yxatlar", "2027-01-01"); // 3 kun
    await lesson("Funksiyalar", "2027-01-02"); // 4 kun — bosqich emas
    await HomeworkSubmission.create({ lessonId: a._id, groupId, studentId: vali._id, status: "submitted" });

    expect(await sendHomeworkCountdownReminders(dateFromKey("2026-12-29", "08:30"))).toEqual({ lessons: 0, students: 0 });
    const r = await sendHomeworkCountdownReminders(dateFromKey("2026-12-29", "09:05"));
    expect(r).toEqual({ lessons: 2, students: 2 });
    const all = await texts();
    expect(all).toHaveLength(2);
    expect(all.find((t) => t.includes("Sikllar"))).toMatch(/«Sikllar» — 10 kun qoldi[\s\S]*«Ro'yxatlar» — 3 kun qoldi|«Ro'yxatlar» — 3 kun qoldi[\s\S]*«Sikllar» — 10 kun qoldi/);
    expect(all.filter((t) => t.includes("Sikllar"))).toHaveLength(1); // Vali topshirgan
    expect(all.some((t) => t.includes("Funksiyalar"))).toBe(false);
    void ali;
    // Qayta ishga tushsa — takror yo'q
    expect(await sendHomeworkCountdownReminders(dateFromKey("2026-12-29", "12:00"))).toEqual({ lessons: 0, students: 0 });
    // 1 kun qolganda — «oxirgi kun» ogohlantirishi
    await sendHomeworkCountdownReminders(dateFromKey("2026-12-31", "10:00"));
    expect((await texts()).some((t) => t.includes("Vazifa muddati tugayapti") && t.includes("«Ro'yxatlar» — ertaga oxirgi kun"))).toBe(true);
  });
});
