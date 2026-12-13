import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

const { ChatMessage, CHAT_MESSAGE_TTL_DAYS, ensureChatTtl } = await import("@/lib/db/models/chat.model");

beforeAll(startDb);
afterAll(stopDb);

describe("chat xabarlari 1 oy saqlanadi", () => {
  it("saqlash muddati — 30 kun", () => {
    expect(CHAT_MESSAGE_TTL_DAYS).toBe(30);
  });

  it("bazadagi eski 7 kunlik TTL indeksi 30 kunga yangilanadi, xabarlar o'chmaydi", async () => {
    await clearDb();
    await ChatMessage.init();
    const coll = ChatMessage.collection;
    const old = (await coll.indexes()).find((i) => i.key?.createdAt === 1 && Object.keys(i.key).length === 1);
    if (old?.name) await coll.dropIndex(old.name);
    await coll.createIndex({ createdAt: 1 }, { expireAfterSeconds: 7 * 86_400 });
    const roomId = ChatMessage.base.Types.ObjectId.createFromTime(1);
    await ChatMessage.create({ roomId, senderId: roomId, senderName: "Ali", senderRole: "student", text: "salom" });

    await ensureChatTtl();

    const idx = (await coll.indexes()).filter((i) => i.key?.createdAt === 1 && Object.keys(i.key).length === 1);
    expect(idx).toHaveLength(1);
    expect(idx[0].expireAfterSeconds).toBe(30 * 86_400);
    expect(await ChatMessage.countDocuments()).toBe(1);
  });
});
