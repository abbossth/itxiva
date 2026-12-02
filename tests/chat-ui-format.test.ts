import { afterEach, describe, expect, it, vi } from "vitest";
import { chatDayLabel, chatListTime, sameChatDay } from "@/components/chat/chat-ui";
import { canEditRoomAvatar } from "@/lib/chat/core";
import mongoose from "mongoose";

vi.mock("@/components/character/character-svg", () => ({ CharacterSvg: () => null }));
vi.mock("@/components/premium/premium-name", () => ({ PremiumName: () => null }));

afterEach(() => vi.useRealTimers());

describe("chat: sana yozuvlari (o'zbekcha, Toshkent vaqti)", () => {
  it("bugun — soat, kecha — Kecha, hafta ichida — kun, eskisi — '29 noy'", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-02T16:30:00+05:00"));
    expect(chatListTime("2026-12-02T09:05:00+05:00")).toBe("09:05");
    expect(chatListTime("2026-12-01T23:59:00+05:00")).toBe("Kecha");
    expect(chatListTime("2026-11-29T10:00:00+05:00")).toBe("Yak");
    expect(chatListTime("2026-11-20T10:00:00+05:00")).toBe("20 noy");
    expect(chatDayLabel("2026-12-02T01:00:00+05:00")).toBe("Bugun");
    expect(chatDayLabel("2026-12-01T12:00:00+05:00")).toBe("Kecha");
    expect(chatDayLabel("2026-11-29T12:00:00+05:00")).toBe("29-noyabr");
    expect(chatDayLabel("2025-12-31T12:00:00+05:00")).toBe("31-dekabr 2025");
    // Toshkentda yarim tun: UTC bo'yicha bir kun, Toshkentda boshqa kun
    expect(sameChatDay("2026-12-01T18:59:00Z", "2026-12-01T19:01:00Z")).toBe(false);
  });
});

describe("chat: guruh rasmini kim o'zgartiradi", () => {
  const owner = new mongoose.Types.ObjectId();
  const admin = new mongoose.Types.ObjectId();
  const custom = { kind: "custom" as const, ownerId: owner, admins: [admin] };
  it("custom — egasi, admini, ustoz; o'quv guruhi/umumiy — faqat ustoz; shaxsiy — hech kim", () => {
    expect(canEditRoomAvatar(custom, { userId: String(owner), role: "student" })).toBe(true);
    expect(canEditRoomAvatar(custom, { userId: String(admin), role: "student" })).toBe(true);
    expect(canEditRoomAvatar(custom, { userId: String(new mongoose.Types.ObjectId()), role: "student" })).toBe(false);
    expect(canEditRoomAvatar(custom, { userId: "x", role: "mentor" })).toBe(true);
    expect(canEditRoomAvatar({ kind: "group", ownerId: null, admins: [] }, { userId: "s", role: "student" })).toBe(false);
    expect(canEditRoomAvatar({ kind: "group", ownerId: null, admins: [] }, { userId: "m", role: "mentor" })).toBe(true);
    expect(canEditRoomAvatar({ kind: "dm", ownerId: null, admins: [] }, { userId: "m", role: "mentor" })).toBe(false);
  });
});
