import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

// Chat: onlayn holat, «o'zimdan o'chirish», shaxsiy suhbatni ikkala tomondan o'chirish, a'zolar ro'yxati.

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() }));
vi.mock("@/lib/push", () => ({ sendPush: vi.fn(async () => 1), pushPublicKey: () => null }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { ChatMessage, ChatRoom, ChatRead } = await import("@/lib/db/models/chat.model");
const chat = await import("@/actions/chat.actions");
const core = await import("@/lib/chat/core");
const presence = await import("@/lib/chat/presence");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  presence.resetPresenceThrottle();
});

async function seed() {
  const g = await Group.create({ name: "XSH-25I0802", grade: 8 });
  const mk = (login: string, fullName: string, role: "student" | "mentor" = "student") => User.create({ login, fullName, role, passwordHash: "x", groupId: role === "student" ? g._id : null });
  const mentor = await mk("ustoz", "Abbos Ustoz", "mentor");
  const ali = await mk("ali", "Ali Valiyev");
  const vali = await mk("vali", "Vali Karimov");
  const guli = await mk("guli", "Guli Saidova");
  const v = (u: typeof ali) => ({ userId: String(u._id), role: u.role, groupId: u.groupId ? String(u.groupId) : null, fullName: u.fullName });
  return { g, mentor, ali, vali, guli, v };
}
const as = (u: Parameters<typeof sessionFor>[0]) => actAs(sessionFor(u));

describe("chat: onlayn holat", () => {
  it("touchPresence vaqtni yozadi (45 s da bir marta); suhbatdosh va guruh holati", async () => {
    const { ali, vali, guli, v } = await seed();
    await presence.touchPresence(String(ali._id));
    const first = (await User.findById(ali._id).lean())!.lastActiveAt;
    expect(first).toBeTruthy();
    await presence.touchPresence(String(ali._id));
    expect(new Date((await User.findById(ali._id).lean())!.lastActiveAt!).getTime()).toBe(new Date(first!).getTime());

    as(vali);
    const dm = await chat.openDirectChatAction(String(ali._id));
    if (!dm.success) throw new Error(dm.error);
    const room = (await ChatRoom.findById(dm.data.roomId).lean())!;
    const p = await presence.roomPresence(room, String(vali._id));
    expect(p.peerLastActive).toBeTruthy();
    expect(presence.isOnline(p.peerLastActive)).toBe(true);
    // Ro'yxatda ham suhbatdoshning faolligi bor
    const listed = (await core.listRooms(v(vali))).find((r) => r.id === dm.data.roomId)!;
    expect(listed.peer?.lastActiveAt).toBeTruthy();

    // Guli uzoq vaqt oldin faol bo'lgan — onlayn emas
    await User.updateOne({ _id: guli._id }, { $set: { lastActiveAt: new Date(Date.now() - 10 * 60_000) } });
    const group = (await core.listRooms(v(ali))).find((r) => r.kind === "group")!;
    as(ali);
    const people = await chat.getRoomPeopleAction(group.id);
    if (!people.success) throw new Error(people.error);
    expect(people.data.total).toBe(3);
    expect(people.data.online).toBe(1);
    expect(people.data.people[0].name).toBe("Ali Valiyev"); // onlaynlar tepada
    expect(people.data.people.find((x) => x.name === "Guli Saidova")?.online).toBe(false);
  });
});

describe("chat: suhbatni o'chirish", () => {
  it("o'zimdan: menga xabarlar ko'rinmaydi, suhbatdoshda qoladi; yangi xabar kelsa suhbat qaytadi", async () => {
    const { ali, vali, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    await chat.sendChatMessageAction(dm.data.roomId, "Eski xabar");
    expect((await core.listRooms(v(ali))).some((r) => r.id === dm.data.roomId)).toBe(true);

    // Xabar vaqti o'chirishdan aniq oldin bo'lsin
    await ChatMessage.updateMany({}, { $set: { createdAt: new Date(Date.now() - 5000) } });
    await ChatRoom.updateOne({ _id: dm.data.roomId }, { $set: { lastMessageAt: new Date(Date.now() - 5000) } });
    expect((await chat.clearChatForMeAction(dm.data.roomId)).success).toBe(true);
    expect((await core.listRooms(v(ali))).some((r) => r.id === dm.data.roomId)).toBe(false);
    expect((await core.listRooms(v(vali))).some((r) => r.id === dm.data.roomId)).toBe(true);
    const read = (await ChatRead.findOne({ userId: ali._id, roomId: dm.data.roomId }).lean())!;
    const minId = mongoose.Types.ObjectId.createFromTime(Math.floor(read.clearedAt!.getTime() / 1000) + 1);
    // Xabarlar o'chirilmagan, faqat menga ko'rinmaydi
    expect(await core.loadMessages(dm.data.roomId, { minId })).toHaveLength(0);
    expect(await core.loadMessages(dm.data.roomId, {})).toHaveLength(1);

    // Vali yangi xabar yozsa — suhbat Alida yana paydo bo'ladi
    await ChatRoom.updateOne({ _id: dm.data.roomId }, { $set: { lastMessageAt: new Date(Date.now() + 2000) } });
    expect((await core.listRooms(v(ali))).some((r) => r.id === dm.data.roomId)).toBe(true);
  });

  it("ikkalamizdan: faqat ishtirokchi o'chira oladi; o'quvchilarga yo'qoladi, ustoz kuzatuvida 30 kun qoladi; qayta yozishsa — yangi toza suhbat", async () => {
    const { ali, vali, guli, mentor, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    await chat.sendChatMessageAction(dm.data.roomId, "salom");
    as(guli);
    expect((await chat.deleteDirectChatAction(dm.data.roomId)).success).toBe(false);
    as(vali);
    await chat.sendChatMessageAction(dm.data.roomId, "buni o'chiraman");
    const last = await ChatMessage.findOne({ roomId: dm.data.roomId }).sort({ _id: -1 }).lean();
    expect((await chat.deleteChatMessageAction(String(last!._id))).success).toBe(true);
    expect((await chat.deleteDirectChatAction(dm.data.roomId)).success).toBe(true);
    // O'quvchilarga — yo'q
    expect((await core.listRooms(v(ali))).some((r) => r.id === dm.data.roomId)).toBe(false);
    expect((await core.listRooms(v(vali))).some((r) => r.id === dm.data.roomId)).toBe(false);
    expect((await chat.sendChatMessageAction(dm.data.roomId, "?")).success).toBe(false);
    // Ustoz kuzatuvida — bor, o'chirilgan xabar ham matni bilan
    expect(await ChatMessage.countDocuments({ roomId: dm.data.roomId })).toBe(2);
    const watched = (await core.listRooms(v(mentor), { watch: true })).find((r) => r.id === dm.data.roomId);
    expect(watched).toMatchObject({ hiddenByMembers: true });
    const room = await ChatRoom.findById(dm.data.roomId).lean();
    expect(core.revealsDeleted(room!, v(mentor))).toBe(true);
    expect(core.revealsDeleted(room!, v(ali))).toBe(false);
    const msgs = await core.loadMessages(dm.data.roomId, { limit: 10, reveal: true });
    expect(msgs.find((m) => m.text === "buni o'chiraman")).toMatchObject({ removed: true, deleted: false });
    expect((await core.loadMessages(dm.data.roomId, { limit: 10 })).find((m) => m.id === String(last!._id))).toMatchObject({ deleted: true, text: "" });
    // Qayta yozishsa — yangi, bo'sh suhbat (eskisi ularga qaytmaydi)
    as(ali);
    const again = await chat.openDirectChatAction(String(vali._id));
    expect(again.success && again.data.roomId).not.toBe(dm.data.roomId);
    expect(await ChatMessage.countDocuments({ roomId: again.success ? again.data.roomId : null })).toBe(0);
    // 30 kundan keyin — tozalanadi
    const { purgeHiddenChatRooms } = await import("@/lib/chat/hidden-rooms");
    expect(await purgeHiddenChatRooms(new Date(Date.now() - 86_400_000))).toBe(0);
    expect(await purgeHiddenChatRooms(new Date(Date.now() + 1000))).toBe(1);
    expect(await ChatRoom.exists({ _id: dm.data.roomId })).toBeNull();
    expect(await ChatMessage.countDocuments({ roomId: dm.data.roomId })).toBe(0);
  });

  it("o'quvchi ustoz bilan suhbatni o'chirsa — ustoz uni kuzatuvda ko'radi; ustoz o'zi o'chirsa — ko'rmaydi", async () => {
    const { ali, mentor, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(mentor._id));
    if (!dm.success) throw new Error(dm.error);
    await chat.sendChatMessageAction(dm.data.roomId, "savol");
    expect((await chat.deleteDirectChatAction(dm.data.roomId)).success).toBe(true);
    expect((await core.listRooms(v(mentor))).some((r) => r.id === dm.data.roomId)).toBe(false);
    expect((await core.listRooms(v(mentor), { watch: true })).find((r) => r.id === dm.data.roomId)).toMatchObject({ hiddenByMembers: true });
    expect(core.revealsDeleted((await ChatRoom.findById(dm.data.roomId).lean())!, v(mentor))).toBe(true);

    as(mentor);
    const own = await chat.openDirectChatAction(String(ali._id));
    if (!own.success) throw new Error(own.error);
    await chat.sendChatMessageAction(own.data.roomId, "javob");
    expect((await chat.deleteDirectChatAction(own.data.roomId)).success).toBe(true);
    expect((await core.listRooms(v(mentor), { watch: true })).some((r) => r.id === own.data.roomId)).toBe(false);
  });

  it("o'chirilgan guruh egasining guruhlar limitiga hisoblanmaydi", async () => {
    const { ali, vali } = await seed();
    as(ali);
    for (let i = 0; i < core.MAX_OWNED_GROUPS; i++) {
      const g = await chat.createChatGroupAction(`Guruh ${i}`, [String(vali._id)]);
      if (!g.success) throw new Error(g.error);
      if (i === 0) expect((await chat.deleteChatGroupAction(g.data.roomId)).success).toBe(true);
    }
    expect((await chat.createChatGroupAction("oxirgi", [String(vali._id)])).success).toBe(true);
    expect((await chat.createChatGroupAction("ortiqcha", [String(vali._id)])).success).toBe(false);
  });

  it("guruhni faqat egasi hammadan o'chiradi; a'zo faqat chiqadi", async () => {
    const { ali, vali, guli } = await seed();
    as(ali);
    const g = await chat.createChatGroupAction("Robototexnika", [String(vali._id), String(guli._id)]);
    if (!g.success) throw new Error(g.error);
    as(vali);
    expect((await chat.deleteChatGroupAction(g.data.roomId)).success).toBe(false);
    expect((await chat.leaveChatGroupAction(g.data.roomId)).success).toBe(true);
    expect((await ChatRoom.findById(g.data.roomId).lean())!.members.map(String)).not.toContain(String(vali._id));
    as(ali);
    expect((await chat.deleteChatGroupAction(g.data.roomId)).success).toBe(true);
    // O'quvchi o'chirgan guruh: a'zolarga yo'q, kuzatuvda bor
    expect((await ChatRoom.findById(g.data.roomId).lean())?.hiddenAt).toBeInstanceOf(Date);
    as(guli);
    expect((await chat.sendChatMessageAction(g.data.roomId, "?")).success).toBe(false);
  });
});

describe("chat: bo'sh shaxsiy suhbat", () => {
  it("yozilmagan yoki hamma xabari o'chirilgan suhbat — empty; yangi xabar kelsa yana ko'rinadi", async () => {
    const { ali, vali, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    const find = async () => (await core.listRooms(v(vali))).find((r) => r.id === dm.data.roomId);
    expect((await find())?.empty).toBe(true); // ochilgan, lekin hech narsa yozilmagan
    const sent = await chat.sendChatMessageAction(dm.data.roomId, "Salom");
    if (!sent.success) throw new Error(sent.error);
    expect((await find())?.empty).toBe(false);
    expect((await chat.deleteChatMessageAction(sent.data.id)).success).toBe(true);
    expect((await find())?.empty).toBe(true); // yagona xabar o'chirildi
    await chat.sendChatMessageAction(dm.data.roomId, "Yana");
    expect((await find())?.empty).toBe(false);
    // Guruh chatlari hech qachon «bo'sh» deb yashirilmaydi
    expect((await core.listRooms(v(ali))).find((r) => r.kind === "group")?.empty).toBe(false);
  });
});
