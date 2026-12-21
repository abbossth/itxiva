import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

// Telegram guruhlari: nomidan aniqlash, ustoz qo'shsa — faol, boshqasi — kutadi; imtihon e'loni va eslatmalari bir marta.

const sent = vi.hoisted(() => ({ list: [] as { chatId: string; html: string }[] }));
vi.mock("@/lib/telegram/api", async (orig) => ({
  ...(await orig<typeof import("@/lib/telegram/api")>()),
  isTelegramConfigured: () => true,
  sendTelegramMessage: vi.fn(async (chatId: string, html: string) => {
    sent.list.push({ chatId, html });
    return { ok: true, blocked: false };
  }),
  callTelegram: vi.fn(async () => ({ ok: true, blocked: false })),
}));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Exam } = await import("@/lib/db/models/exam.model");
const { Announcement } = await import("@/lib/db/models/announcement.model");
const { TelegramChat } = await import("@/lib/db/models/telegram-chat.model");
const tg = await import("@/lib/telegram/groups");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sent.list = [];
});

async function seed() {
  const g82 = await Group.create({ name: "XSH-25I0802", grade: 8 });
  const g810 = await Group.create({ name: "XSH-25I0810", grade: 8 });
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x", telegram: { chatId: "111" } });
  return { g82, g810, mentor };
}

describe("Telegram guruhlari", () => {
  it("nomidan aniqlaydi: 8.2, 8.10 (8.1 emas), umumiy, aniqlanmagan", async () => {
    const { g82, g810 } = await seed();
    const groups = await Group.find().lean();
    expect(tg.detectChatTarget("8.2 | Dasturlash", groups)).toEqual({ kind: "group", groupId: g82._id });
    expect(tg.detectChatTarget("8.10 | Dasturlash", groups)).toEqual({ kind: "group", groupId: g810._id });
    expect(tg.detectChatTarget("Teacher Abbos | Oʻquvchilar", groups).kind).toBe("general");
    expect(tg.detectChatTarget("9.4 | Dasturlash", groups).kind).toBe("none");
    expect(tg.detectChatTarget("Oila", groups).kind).toBe("none");
  });

  it("ustoz qo'shsa — darhol faol va salom; boshqa odam qo'shsa — kutadi; nomi o'zgarsa qayta aniqlanadi", async () => {
    const { g82, g810 } = await seed();
    const a = await tg.registerTelegramChat({ chatId: "-100", title: "8.2 | Dasturlash", addedByTgId: "111" });
    expect(a).toMatchObject({ status: "active", kind: "group" });
    expect(String(a.groupId)).toBe(String(g82._id));
    expect(sent.list.at(-1)?.html).toContain("ITXiva bot ulandi");
    // Ikkinchi hodisa (my_chat_member + new_chat_members) — salom qayta yo'q
    await tg.registerTelegramChat({ chatId: "-100", title: "8.2 | Dasturlash", addedByTgId: "111" });
    expect(sent.list.filter((s) => s.chatId === "-100")).toHaveLength(1);

    const b = await tg.registerTelegramChat({ chatId: "-200", title: "8.10 | Dasturlash", addedByTgId: "999" });
    expect(b.status).toBe("pending");
    expect(sent.list.at(-1)?.html).toContain("tasdiqlagandan keyin");
    await tg.registerTelegramChat({ chatId: "-100", title: "8.10 | Dasturlash", renamed: true });
    expect(String((await TelegramChat.findOne({ chatId: "-100" }).lean())?.groupId)).toBe(String(g810._id));
  });

  it("imtihon: yangi e'lon, 1 kun va 1 soat oldin — har biri bir marta; umumiyga jamlangan; e'lon «hammaga» — umumiyga", async () => {
    const { g82 } = await seed();
    await tg.registerTelegramChat({ chatId: "-100", title: "8.2 | Dasturlash", addedByTgId: "111" });
    await tg.registerTelegramChat({ chatId: "-300", title: "Teacher Abbos | O'quvchilar", addedByTgId: "111" });
    await TelegramChat.updateMany({}, { $set: { activatedAt: new Date(Date.now() - 60_000) } });
    sent.list = [];
    const start = new Date(Date.now() + 3 * 86_400_000);
    const exam = await Exam.create({
      groupIds: [g82._id],
      quarter: 1,
      title: "1-chorak imtihoni",
      startTime: start,
      endTime: new Date(start.getTime() + 2 * 3_600_000),
      durationMinutes: 60,
      maxAttempts: 1,
      passingScore: 60,
      isPublished: true,
      questions: [{ type: "single_choice", prompt: "?", options: ["a", "b"], correctAnswers: ["a"], points: 10 }],
    });
    await tg.runTelegramGroupJobs();
    expect(sent.list.map((s) => [s.chatId, s.html.split("\n")[0]])).toEqual([
      ["-100", "📝 <b>Yangi imtihon: 1-chorak imtihoni</b>"],
      ["-300", "📝 <b>Yangi imtihonlar</b>"],
    ]);
    expect(sent.list[1].html).toContain("8.2");
    await tg.runTelegramGroupJobs();
    expect(sent.list).toHaveLength(2);

    // 23 soat qoldi — «ertaga»; 30 daqiqa qoldi — «1 soatdan keyin» (faqat guruhga)
    await tg.runTelegramGroupJobs(new Date(start.getTime() - 23 * 3_600_000));
    expect(sent.list.slice(2).map((s) => s.chatId)).toEqual(["-100", "-300"]);
    expect(sent.list[2].html).toContain("Ertaga imtihon");
    await tg.runTelegramGroupJobs(new Date(start.getTime() - 30 * 60_000));
    expect(sent.list.slice(4).map((s) => [s.chatId, s.html.split("\n")[0]])).toEqual([["-100", "🔔 <b>1 soatdan keyin imtihon: 1-chorak imtihoni</b>"]]);
    await tg.runTelegramGroupJobs(new Date(start.getTime() - 20 * 60_000));
    expect(sent.list).toHaveLength(5);

    // Natijalar e'loni — guruhga
    expect(await tg.announceExamResultsToGroups(String(exam._id))).toBe(1);
    expect(await tg.announceExamResultsToGroups(String(exam._id))).toBe(0);

    // E'lon «hammaga» — faqat umumiy guruhga
    sent.list = [];
    await Announcement.create({ title: "Bayram", body: "Dam olish", audience: "all", groupIds: [], grades: [], startsAt: new Date(), status: "published", publishedAt: new Date(), createdBy: g82._id });
    await tg.runTelegramGroupJobs();
    expect(sent.list.map((s) => s.chatId)).toEqual(["-300"]);
    expect(sent.list[0].html).toContain("Bayram");
  });
});
