import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

// Rasmiy imtihon (maktab grafigi): guruh nomidan vaqt va xona, 1 soat oldin kelish; Telegram va «ITXiva» xabarlari bir marta.

const sent = vi.hoisted(() => ({ tg: [] as { chatId: string; html: string }[], dm: [] as { to: string[]; text: string }[] }));
vi.mock("@/lib/telegram/api", async (orig) => ({
  ...(await orig<typeof import("@/lib/telegram/api")>()),
  isTelegramConfigured: () => true,
  sendTelegramMessage: vi.fn(async (chatId: string, html: string) => {
    sent.tg.push({ chatId, html });
    return { ok: true, blocked: false };
  }),
  callTelegram: vi.fn(async () => ({ ok: true, blocked: false })),
}));
vi.mock("@/lib/chat/direct", () => ({
  sendSystemDirect: vi.fn(async (to: string[], text: string) => {
    sent.dm.push({ to, text });
    return to.length;
  }),
}));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { TelegramChat } = await import("@/lib/db/models/telegram-chat.model");
const { officialSlotFor, officialViewFor, OFFICIAL_EXAM } = await import("@/lib/official-exam");
const { runOfficialExamJobs } = await import("@/lib/official-exam-jobs");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sent.tg = [];
  sent.dm = [];
});

const at = (iso: string) => new Date(iso);

describe("Rasmiy imtihon grafigi", () => {
  it("guruh nomidan topadi (tire/bo'shliqsiz), kelish — 1 soat oldin", () => {
    expect(officialSlotFor("XSH-26I0810")?.room).toBe("103");
    expect(officialSlotFor("xsh 26i0810")?.start).toBe("10:00");
    expect(officialSlotFor("XSH-26I0811")).toBeNull();
    const v = officialViewFor({ name: "XSH-24I1101" })!;
    expect(v).toMatchObject({ groupLabel: "11.1", start: "15:30", end: "16:30", arriveBy: "14:30", room: "103", passPct: 60, dateLabel: "23-dekabr, chorshanba" });
    expect(v.startAt).toBe("2026-12-23T10:30:00.000Z");
    expect(OFFICIAL_EXAM.slots).toHaveLength(34);
  });

  it("e'lon darhol (guruh + umumiy + ITXiva), kechqurun eslatma, 2 soat oldin chaqiruv — har biri bir marta", async () => {
    const g = await Group.create({ name: "XSH-25I0802", grade: 8 });
    await Group.create({ name: "XSH-99I9999", grade: 9 });
    const s1 = await User.create({ login: "o1", fullName: "O'quvchi Bir", role: "student", passwordHash: "x", groupId: g._id });
    await TelegramChat.create({ chatId: "-1", title: "8.2 | Dasturlash", kind: "group", groupId: g._id, status: "active", activatedAt: new Date() });
    await TelegramChat.create({ chatId: "-9", title: "Teacher Abbos | O'quvchilar", kind: "general", status: "active", activatedAt: new Date() });

    const now1 = at("2026-12-21T12:00:00Z");
    expect(await runOfficialExamJobs(now1)).toEqual({ telegram: 2, messages: 1 });
    expect(sent.dm[0].to).toEqual([String(s1._id)]);
    expect(sent.dm[0].text).toContain("10:00 gacha");
    expect(sent.dm[0].text).toContain("60% dan yuqori");
    expect(sent.tg.find((m) => m.chatId === "-1")?.html).toContain("Xona: <b>103</b>");
    expect(sent.tg.find((m) => m.chatId === "-9")?.html).toContain("<b>8.2</b>: 11:00–12:00, xona 103");
    expect(await runOfficialExamJobs(now1)).toEqual({ telegram: 0, messages: 0 });

    // 22-dekabr 19:00 dan keyin — «Ertaga imtihon»
    await runOfficialExamJobs(at("2026-12-22T14:30:00Z"));
    expect(sent.tg.slice(2).map((m) => [m.chatId, m.html.split("\n")[0]])).toEqual([
      ["-1", "🌙 <b>Ertaga imtihon!</b>"],
      ["-9", "🌙 <b>Ertaga imtihon!</b>"],
    ]);
    // Imtihon kuni 07:30 — umumiyga «Bugun»; 09:00 (2 soat oldin) — guruhga chaqiruv va ITXiva xabari
    await runOfficialExamJobs(at("2026-12-23T02:40:00Z"));
    expect(sent.tg.at(-1)?.html.split("\n")[0]).toBe("☀️ <b>Bugun imtihon!</b>");
    const r = await runOfficialExamJobs(at("2026-12-23T04:05:00Z"));
    expect(r).toEqual({ telegram: 1, messages: 1 });
    expect(sent.tg.at(-1)?.html).toContain("10:00 gacha keling");
    expect(sent.dm.at(-1)?.text).toContain("Bugun");
    expect(await runOfficialExamJobs(at("2026-12-23T04:30:00Z"))).toEqual({ telegram: 0, messages: 0 });
    // Tugagach — hech narsa
    expect(await runOfficialExamJobs(at("2026-12-23T08:00:00Z"))).toBeNull();
  });
});
