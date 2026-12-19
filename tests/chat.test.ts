import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
const notify = vi.hoisted(() => ({ notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => notify);
const push = vi.hoisted(() => ({ sendPush: vi.fn(async () => 1), pushPublicKey: () => null }));
vi.mock("@/lib/push", () => push);

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { ChatMessage, ChatRoom } = await import("@/lib/db/models/chat.model");
const chat = await import("@/actions/chat.actions");
const core = await import("@/lib/chat/core");
const messagesRoute = await import("@/app/api/chat/messages/route");
const { NextRequest } = await import("next/server");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

async function seed() {
  const [g82, g92] = await Group.create([
    { name: "XSH-25I0802", grade: 8 },
    { name: "XSH-24I0902", grade: 9 },
  ]);
  type Gid = import("mongoose").Types.ObjectId | null;
  const mk = (login: string, fullName: string, groupId: Gid, role: "student" | "mentor" = "student") =>
    User.create({ login, fullName, role, passwordHash: "x", groupId: role === "student" ? groupId : null });
  const mentor = await mk("ustoz", "Abbos Ustoz", null, "mentor");
  const ali = await mk("ali", "Ali Valiyev", g82._id);
  const vali = await mk("vali", "Vali Karimov", g82._id);
  const guli = await mk("guli", "Guli Saidova", g92._id);
  const v = (u: typeof ali) => ({ userId: String(u._id), role: u.role, groupId: u.groupId ? String(u.groupId) : null, fullName: u.fullName });
  return { g82, g92, mentor, ali, vali, guli, v };
}
const as = (u: Parameters<typeof sessionFor>[0]) => actAs(sessionFor(u));

describe("chat: kim nimani ko'radi", () => {
  it("umumiy chat — hammaga; guruh chati — faqat o'z guruhiga va mentorga", async () => {
    const { ali, guli, mentor, v } = await seed();
    const aliRooms = await core.listRooms(v(ali));
    expect(aliRooms.map((r) => r.title)).toEqual(["Umumiy chat", "8.2 guruhi"]);
    const guliRooms = await core.listRooms(v(guli));
    expect(guliRooms.map((r) => r.title)).toEqual(["Umumiy chat", "9.2 guruhi"]);
    const mentorRooms = await core.listRooms(v(mentor));
    expect(mentorRooms.map((r) => r.title).sort()).toEqual(["8.2 guruhi", "9.2 guruhi", "Umumiy chat"]);

    // Guli 8.2 guruhi chatiga yoza olmaydi
    const g82room = aliRooms[1];
    as(guli);
    expect(await chat.sendChatMessageAction(g82room.id, "salom")).toMatchObject({ success: false });
    as(ali);
    expect((await chat.sendChatMessageAction(g82room.id, "Salom, 8.2!")).success).toBe(true);
  });

  it("xabar yuborilsa boshqalarda o'qilmagan bo'ladi, ko'rilgach nolga tushadi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    await chat.sendChatMessageAction(general.id, "Hammaga salom");
    await chat.sendChatMessageAction(general.id, "Ertaga jonli o'yin bor");
    expect((await core.listRooms(v(vali)))[0].unread).toBe(2);
    expect((await core.listRooms(v(ali)))[0].unread).toBe(0); // o'zi yozgan
    const msgs = await core.loadMessages(general.id, {});
    await core.markRead(general.id, String(vali._id), msgs[msgs.length - 1].id);
    expect(await core.unreadTotal(v(vali))).toBe(0);
  });
});

describe("chat: shaxsiy xabar va guruhlar", () => {
  it("shaxsiy suhbat — har juftlik uchun bitta; uchinchi o'quvchi ko'rmaydi, mentor kuzatuvda ko'radi", async () => {
    const { ali, vali, guli, mentor, v } = await seed();
    as(ali);
    const a = await chat.openDirectChatAction(String(vali._id));
    as(vali);
    const b = await chat.openDirectChatAction(String(ali._id));
    if (!a.success || !b.success) throw new Error("ochilmadi");
    expect(a.data.roomId).toBe(b.data.roomId);
    await chat.sendChatMessageAction(a.data.roomId, "Uy vazifani qildingmi?");
    expect((await core.listRooms(v(ali))).find((r) => r.kind === "dm")).toMatchObject({ title: "Vali Karimov", unread: 1 });
    as(guli);
    expect((await chat.sendChatMessageAction(a.data.roomId, "men ham")).success).toBe(false);
    const watch = await core.listRooms(v(mentor), { watch: true });
    expect(watch).toHaveLength(1);
    expect(watch[0].title).toContain("↔");
    // Mentor a'zo emas — yoza olmaydi, lekin xabarni o'chira oladi
    as(mentor);
    expect((await chat.sendChatMessageAction(a.data.roomId, "?")).success).toBe(false);
    const msg = await ChatMessage.findOne({ roomId: a.data.roomId }).lean();
    expect((await chat.deleteChatMessageAction(String(msg!._id))).success).toBe(true);
  });

  it("o'quvchi guruh yaratadi; a'zoni faqat egasi qo'shadi/chiqaradi; egasi chiqsa guruh boshqaga o'tadi", async () => {
    const { ali, vali, guli } = await seed();
    as(ali);
    const g = await chat.createChatGroupAction("Robototexnika", [String(vali._id)]);
    if (!g.success) throw new Error(g.error);
    as(vali);
    expect((await chat.addChatMembersAction(g.data.roomId, [String(guli._id)])).success).toBe(false); // egasi emas
    as(ali);
    expect(await chat.addChatMembersAction(g.data.roomId, [String(guli._id)])).toEqual({ success: true, data: { members: 3 } });
    as(guli);
    expect((await chat.sendChatMessageAction(g.data.roomId, "Rahmat!")).success).toBe(true);
    as(ali);
    expect((await chat.removeChatMemberAction(g.data.roomId, String(guli._id))).success).toBe(true);
    as(guli);
    expect((await chat.sendChatMessageAction(g.data.roomId, "?")).success).toBe(false);
    as(ali);
    await chat.leaveChatGroupAction(g.data.roomId);
    const room = await ChatRoom.findById(g.data.roomId).lean();
    expect(String(room!.ownerId)).toBe(String(vali._id));
    expect(room!.members.map(String)).toEqual([String(vali._id)]);
    as(vali);
    await chat.leaveChatGroupAction(g.data.roomId);
    expect((await ChatRoom.findById(g.data.roomId).lean())?.hiddenAt).toBeInstanceOf(Date); // hech kim qolmadi — guruh yashirildi (kuzatuvda 30 kun)
  });

  it("guruh nomi va a'zolarsiz guruh rad etiladi", async () => {
    const { ali } = await seed();
    as(ali);
    expect(await chat.createChatGroupAction("ab", [])).toMatchObject({ success: false });
    expect(await chat.createChatGroupAction("Jamoa", [])).toMatchObject({ success: false, error: "Kamida bitta a'zo qo'shing" });
  });
});

describe("chat: moderatsiya", () => {
  it("o'z xabarini o'chiradi, boshqanikini yo'q; mentor taqig'i yozishni to'xtatadi", async () => {
    const { ali, vali, mentor, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    const m = await chat.sendChatMessageAction(general.id, "salom");
    if (!m.success) throw new Error(m.error);
    as(vali);
    expect((await chat.deleteChatMessageAction(m.data.id)).success).toBe(false);
    as(ali);
    expect((await chat.deleteChatMessageAction(m.data.id)).success).toBe(true);
    expect((await core.loadMessages(general.id, {}))[0]).toMatchObject({ deleted: true, text: "" });

    as(mentor);
    expect((await chat.muteChatUserAction(String(vali._id), 2)).success).toBe(true);
    as(vali);
    expect(await chat.sendChatMessageAction(general.id, "...")).toMatchObject({ success: false });
    as(mentor);
    await chat.muteChatUserAction(String(vali._id), 0);
    as(vali);
    expect((await chat.sendChatMessageAction(general.id, "uzr")).success).toBe(true);
  });

  it("bo'sh xabar rad etiladi, uzun xabar 2000 belgiga qisqaradi", async () => {
    const { ali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    expect(await chat.sendChatMessageAction(general.id, "   ")).toMatchObject({ success: false, error: "Xabar bo'sh" });
    const long = await chat.sendChatMessageAction(general.id, "a".repeat(5000));
    expect(long.success && long.data.text.length).toBe(2000);
  });
});

describe("chat: javob, reaksiya, stiker", () => {
  it("javob iqtibos bilan saqlanadi; reaksiya almashadi va qayta bosilsa olinadi; o'zgarish so'rovda keladi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    const q = await chat.sendChatMessageAction(general.id, "Uy vazifa nechanchi bet?");
    if (!q.success) throw new Error(q.error);
    as(vali);
    const a = await chat.sendChatMessageAction(general.id, "45-bet", q.data.id);
    expect(a.success && a.data.replyTo).toMatchObject({ id: q.data.id, senderName: "Ali Valiyev", text: "Uy vazifa nechanchi bet?" });

    const t0 = new Date(Date.now() - 1);
    expect(await chat.toggleChatReactionAction(q.data.id, "👍")).toEqual({ success: true, data: { mine: ["👍"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "❤️")).toEqual({ success: true, data: { mine: ["❤️"] } });
    const changed = await core.loadChanged(general.id, t0);
    expect(changed.map((m) => m.id)).toEqual([q.data.id]);
    expect(changed[0].reactions).toEqual([{ emoji: "❤️", users: [String(vali._id)] }]); // bitta odam — bitta reaksiya
    expect(await chat.toggleChatReactionAction(q.data.id, "❤️")).toEqual({ success: true, data: { mine: [] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "💩")).toMatchObject({ success: false });
  });

  it("Premium egasi guruhlarda o'qiganini yashiradi (shaxsiy suhbatda — yo'q); Premiumsiz yoqib bo'lmaydi, tugasa yana ko'rinadi", async () => {
    const { ali, vali, v } = await seed();
    const group = (await core.listRooms(v(ali))).find((r) => r.kind === "group");
    if (!group) throw new Error("guruh chati yo'q");
    as(ali);
    const q = await chat.sendChatMessageAction(group.id, "Salom");
    if (!q.success) throw new Error(q.error);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    const d = await chat.sendChatMessageAction(dm.data.roomId, "Salom, Vali");
    if (!d.success) throw new Error(d.error);
    await core.markRead(group.id, String(vali._id), q.data.id);
    await core.markRead(dm.data.roomId, String(vali._id), d.data.id);
    const names = async (roomId: string, kind: "group" | "dm") => (await core.roomReaders(roomId, String(ali._id), kind)).map((r) => r.name);

    as(vali);
    expect(await chat.setChatSettingsAction({ hideReads: true })).toMatchObject({ success: false });
    expect(await chat.getChatSettingsAction()).toEqual({
      success: true,
      data: { premium: false, hideReads: false, hideOnline: false, hideTyping: false, noScreenshot: false, hideInstants: false, dmFrom: "all", addFrom: "all", blocked: [] },
    });
    expect(await names(group.id, "group")).toEqual(["Vali Karimov"]);

    await User.updateOne({ _id: vali._id }, { $set: { premiumUntil: new Date(Date.now() + 86_400_000) } });
    expect(await chat.setChatSettingsAction({ hideReads: true })).toMatchObject({ success: true, data: { premium: true, hideReads: true } });
    expect(await names(group.id, "group")).toEqual([]);
    // Ustozga ta'sir qilmaydi
    expect((await core.roomReaders(group.id, String(ali._id), "group", "mentor")).map((r) => r.name)).toEqual(["Vali Karimov"]);
    expect(await names(dm.data.roomId, "dm")).toEqual(["Vali Karimov"]);

    await User.updateOne({ _id: vali._id }, { $set: { premiumUntil: new Date(Date.now() - 1000) } });
    expect(await names(group.id, "group")).toEqual(["Vali Karimov"]);
    expect(await chat.setChatSettingsAction({ hideReads: false })).toMatchObject({ success: true, data: { premium: false, hideReads: false } });
  });

  it("Premium: onlayn va «yozmoqda» o'quvchilardan yashiriladi, ustozga ko'rinadi", async () => {
    const { ali, vali, mentor, v } = await seed();
    const group = (await core.listRooms(v(ali))).find((r) => r.kind === "group");
    if (!group) throw new Error("guruh chati yo'q");
    await User.updateOne({ _id: vali._id }, { $set: { premiumUntil: new Date(Date.now() + 86_400_000), lastActiveAt: new Date() } });
    as(vali);
    expect(await chat.setChatSettingsAction({ hideOnline: true, hideTyping: true })).toMatchObject({ success: true, data: { hideOnline: true, hideTyping: true } });
    await core.setTyping(group.id, v(vali), true);
    expect(await core.typingIn(group.id, String(ali._id), "student")).toEqual([]);
    expect(await core.typingIn(group.id, String(mentor._id), "mentor")).toEqual(["Vali"]);

    const people = async () => {
      const r = await chat.getRoomPeopleAction(group.id);
      if (!r.success) throw new Error(r.error);
      return r.data.people.find((p) => p.id === String(vali._id));
    };
    as(ali);
    expect(await people()).toMatchObject({ online: false, lastActiveAt: null });
    as(mentor);
    expect(await people()).toMatchObject({ online: true });
  });

  it("kim shaxsiy yoza oladi / guruhga qo'sha oladi: hamma, guruhdoshlar, hech kim; ustoz — har doim", async () => {
    const { ali, vali, guli, mentor } = await seed();
    as(vali);
    expect(await chat.setChatSettingsAction({ dmFrom: "group", addFrom: "none" })).toMatchObject({ success: true, data: { dmFrom: "group", addFrom: "none" } });
    expect(await chat.setChatSettingsAction({ dmFrom: "kimdir" as never })).toMatchObject({ success: false });

    as(guli); // boshqa guruh
    expect(await chat.openDirectChatAction(String(vali._id))).toMatchObject({ success: false });
    as(ali); // guruhdosh
    expect(await chat.openDirectChatAction(String(vali._id))).toMatchObject({ success: true });
    expect(await chat.createChatGroupAction("Do'stlar", [String(vali._id)])).toMatchObject({ success: false });
    const g = await chat.createChatGroupAction("Do'stlar", [String(vali._id), String(guli._id)]);
    if (!g.success) throw new Error(g.error);
    const room = await ChatRoom.findById(g.data.roomId).lean();
    expect(room!.members.map(String).sort()).toEqual([String(ali._id), String(guli._id)].sort());

    as(mentor);
    expect(await chat.openDirectChatAction(String(vali._id))).toMatchObject({ success: true });
    const mg = await chat.createChatGroupAction("Ustoz guruhi", [String(vali._id)]);
    expect(mg.success).toBe(true);

    as(vali);
    expect(await chat.setChatSettingsAction({ dmFrom: "none" })).toMatchObject({ success: true });
    as(guli);
    expect(await chat.openDirectChatAction(String(vali._id))).toMatchObject({ success: false });
    as(ali); // boshlangan suhbat ochilaveradi
    expect(await chat.openDirectChatAction(String(vali._id))).toMatchObject({ success: true });
  });

  it("kim reaksiya qilgani ism bilan ko'rinadi; xabarni ko'rmaydigan odamga — yo'q", async () => {
    const { ali, vali, guli, mentor, v } = await seed();
    const group = (await core.listRooms(v(ali))).find((r) => r.kind === "group");
    if (!group) throw new Error("guruh chati yo'q");
    as(ali);
    const q = await chat.sendChatMessageAction(group.id, "Salom");
    if (!q.success) throw new Error(q.error);
    await chat.toggleChatReactionAction(q.data.id, "👍");
    as(vali);
    await chat.toggleChatReactionAction(q.data.id, "❤️");
    as(mentor);
    const r = await chat.getChatReactionUsersAction(q.data.id);
    expect(r.success && [...r.data].sort((a, b) => a.name.localeCompare(b.name))).toEqual([
      { id: String(ali._id), name: "Ali Valiyev", role: "student", emoji: "👍" },
      { id: String(vali._id), name: "Vali Karimov", role: "student", emoji: "❤️" },
    ]);
    as(guli); // boshqa guruh
    expect(await chat.getChatReactionUsersAction(q.data.id)).toMatchObject({ success: false });
  });

  it("stiker faqat to'plamdan; ro'yxatda 'Stiker' deb ko'rinadi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    expect((await chat.sendChatStickerAction(general.id, "<script>")).success).toBe(false);
    const s = await chat.sendChatStickerAction(general.id, "🔥");
    expect(s.success && s.data.sticker).toBe("🔥");
    expect((await core.listRooms(v(vali)))[0].lastText).toBe("Ali: 🔥 Stiker");
  });
});

describe("chat: guruh boshqaruvi va xavfsizlik", () => {
  it("egasi admin tayinlaydi; admin a'zo qo'shadi; 'faqat adminlar yozadi' rejimi", async () => {
    const { ali, vali, guli, v } = await seed();
    as(ali);
    const g = await chat.createChatGroupAction("E'lonlar", [String(vali._id)]);
    if (!g.success) throw new Error(g.error);
    as(vali);
    expect((await chat.setChatAdminAction(g.data.roomId, String(vali._id), true)).success).toBe(false); // o'zini admin qila olmaydi
    as(ali);
    expect((await chat.setChatAdminAction(g.data.roomId, String(vali._id), true)).success).toBe(true);
    as(vali);
    expect((await chat.addChatMembersAction(g.data.roomId, [String(guli._id)])).success).toBe(true);
    expect((await chat.setChatOnlyAdminsAction(g.data.roomId, true)).success).toBe(true);
    as(guli);
    expect(await chat.sendChatMessageAction(g.data.roomId, "salom")).toMatchObject({ success: false, error: "Bu guruhda faqat adminlar yozadi" });
    expect((await chat.removeChatMemberAction(g.data.roomId, String(vali._id))).success).toBe(false);
    as(vali);
    expect((await chat.sendChatMessageAction(g.data.roomId, "Ertaga dars 9:00 da")).success).toBe(true);
    // Yoza olmaydigan oddiy a'zo ham o'qiganini saqlaydi — o'qilgan xabar yana «yangi» bo'lib chiqmaydi
    {
      const room = (await ChatRoom.findById(g.data.roomId).lean())!;
      const { mentor } = { mentor: await User.findOne({ role: "mentor" }).lean() };
      expect([core.canWrite(room, v(guli)), core.canMarkRead(room, v(guli))]).toEqual([false, true]);
      expect(core.canMarkRead(room, { userId: String(mentor!._id), role: "mentor", groupId: null, fullName: "U" })).toBe(false); // kuzatuv
      expect((await core.listRooms(v(guli))).find((r) => r.id === g.data.roomId)!.unread).toBeGreaterThan(0);
      const last = await ChatMessage.findOne({ roomId: g.data.roomId }).sort({ _id: -1 }).lean();
      await core.markRead(g.data.roomId, String(guli._id), String(last!._id));
      expect((await core.listRooms(v(guli))).find((r) => r.id === g.data.roomId)!.unread).toBe(0);
    }
    // Suhbat ochilganda: qaysi xabargacha o'qilgani (belgilashdan oldin) qaytadi, keyin hammasi o'qilgan bo'ladi
    {
      as(vali);
      await chat.sendChatMessageAction(g.data.roomId, "Yangi e'lon");
      as(guli);
      const before = await ChatMessage.find({ roomId: g.data.roomId }).sort({ _id: -1 }).limit(2).lean();
      const open = async () => (await (await messagesRoute.GET(new NextRequest(`http://localhost/api/chat/messages?room=${g.data.roomId}`))).json()).data;
      const d1 = await open();
      expect(d1.readUpTo).toBe(String(before[1]._id)); // yangi e'londan oldingisigacha o'qilgan edi
      expect(d1.messages.find((m: { id: string }) => m.id > d1.readUpTo).text).toBe("Yangi e'lon");
      const d2 = await open();
      expect(d2.readUpTo).toBe(String(before[0]._id)); // endi hammasi o'qilgan
      expect((await core.listRooms(v(guli))).find((r) => r.id === g.data.roomId)!.unread).toBe(0);
    }
    const info = await chat.getChatMembersAction(g.data.roomId);
    expect(info.success && info.data.members.find((m) => m.id === String(vali._id))).toMatchObject({ admin: true, owner: false });
    // Egasi chiqsa — guruh adminga o'tadi
    as(ali);
    await chat.leaveChatGroupAction(g.data.roomId);
    expect(String((await ChatRoom.findById(g.data.roomId).lean())!.ownerId)).toBe(String(vali._id));
    // Egasi (o'quvchi) guruhni o'chiradi — a'zolarga yo'qoladi, xabarlar ustoz kuzatuvida 30 kun qoladi
    as(vali);
    expect((await chat.deleteChatGroupAction(g.data.roomId)).success).toBe(true);
    expect((await core.listRooms(v(guli))).some((r) => r.id === g.data.roomId)).toBe(false);
    expect(await ChatMessage.countDocuments({ roomId: g.data.roomId })).toBeGreaterThan(0);
  });

  it("bloklangan odam shaxsiy xabar yoza olmaydi va guruhga qo'sha olmaydi; ustozni bloklab bo'lmaydi", async () => {
    const { ali, vali, guli, mentor } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    as(vali);
    expect((await chat.setChatBlockAction(String(ali._id), true)).success).toBe(true);
    expect((await chat.setChatBlockAction(String(mentor._id), true)).success).toBe(false);
    as(ali);
    expect(await chat.sendChatMessageAction(dm.data.roomId, "?")).toMatchObject({ success: false, error: "Bu foydalanuvchi sizdan xabar qabul qilmaydi" });
    expect((await chat.openDirectChatAction(String(vali._id))).success).toBe(false);
    const g = await chat.createChatGroupAction("Jamoa", [String(guli._id)]);
    if (!g.success) throw new Error(g.error);
    expect((await chat.addChatMembersAction(g.data.roomId, [String(vali._id)])).success).toBe(false);
    as(vali);
    await chat.setChatBlockAction(String(ali._id), false);
    as(ali);
    expect((await chat.sendChatMessageAction(dm.data.roomId, "uzr")).success).toBe(true);
  });

  it("shikoyat mentorlarga boradi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    const m = await chat.sendChatMessageAction(general.id, "yomon so'z");
    if (!m.success) throw new Error(m.error);
    as(vali);
    expect((await chat.reportChatMessageAction(m.data.id, "haqorat")).success).toBe(true);
    expect(notify.notifyMentors).toHaveBeenCalledWith("chat_message", expect.objectContaining({ roomTitle: "⚠️ Shikoyat" }));
  });

  it("shaxsiy xabar oflayn suhbatdoshga Telegram orqali boradi (10 daqiqada bir marta)", async () => {
    const { ali, vali } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    notify.notifyMany.mockClear();
    await chat.sendChatMessageAction(dm.data.roomId, "salom");
    await chat.sendChatMessageAction(dm.data.roomId, "qalaysan?");
    expect(notify.notifyMany).toHaveBeenCalledTimes(1);
    expect(notify.notifyMany).toHaveBeenCalledWith([String(vali._id)], "chat_message", expect.objectContaining({ text: "salom" }));
  });
});

describe("chat: push va ovozsiz suhbat", () => {
  it("shaxsiy xabar push bo'lib boradi; ovozsiz qilingan suhbatdan push/Telegram kelmaydi va menyu sonida sanalmaydi", async () => {
    const { ali, vali, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    push.sendPush.mockClear();
    await chat.sendChatMessageAction(dm.data.roomId, "salom");
    expect(push.sendPush).toHaveBeenCalledWith([String(vali._id)], expect.objectContaining({ title: "Ali Valiyev", body: "salom", url: `/chat?room=${dm.data.roomId}` }));

    as(vali);
    expect((await chat.setChatRoomMuteAction(dm.data.roomId, true)).success).toBe(true);
    push.sendPush.mockClear();
    notify.notifyMany.mockClear();
    as(ali);
    await chat.sendChatMessageAction(dm.data.roomId, "javob ber");
    expect(push.sendPush).not.toHaveBeenCalled();
    expect(notify.notifyMany).not.toHaveBeenCalled();
    const room = (await core.listRooms(v(vali))).find((r) => r.kind === "dm")!;
    expect(room).toMatchObject({ muted: true, unread: 2 }); // ro'yxatda ko'rinadi
    expect(await core.unreadTotal(v(vali))).toBe(0); // lekin nishonda sanalmaydi
    as(vali);
    await chat.setChatRoomMuteAction(dm.data.roomId, false);
    expect(await core.unreadTotal(v(vali))).toBe(2);
  });

  it("umumiy chatda faqat xabariga javob berilgan odamga push boradi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    const q = await chat.sendChatMessageAction(general.id, "Kim yordam beradi?");
    if (!q.success) throw new Error(q.error);
    push.sendPush.mockClear();
    as(vali);
    await chat.sendChatMessageAction(general.id, "Bu oddiy xabar");
    expect(push.sendPush).not.toHaveBeenCalled();
    await chat.sendChatMessageAction(general.id, "Men!", q.data.id);
    expect(push.sendPush).toHaveBeenCalledWith([String(ali._id)], expect.objectContaining({ body: "Men!" }));
  });
});

describe("chat: Telegram — shaxsiy xabar, belgilash, javob", () => {
  it("guruh chatida @belgilangan o'quvchiga Telegram boradi; oddiy xabar bormaydi; boshqa guruhdagini belgilab bo'lmaydi", async () => {
    const { ali, vali, guli, v } = await seed();
    const g82 = (await core.listRooms(v(ali))).find((r) => r.kind === "group")!;
    as(ali);
    notify.notifyMany.mockClear();
    await chat.sendChatMessageAction(g82.id, "Salom hammaga");
    expect(notify.notifyMany).not.toHaveBeenCalled();

    const m = await chat.sendChatMessageAction(g82.id, "@Vali Karimov uy vazifani tashla", null, [String(vali._id), String(guli._id)]);
    expect(m.success && m.data.mentions).toEqual([{ id: String(vali._id), name: "Vali Karimov" }]); // Guli bu guruhda emas
    expect(notify.notifyMany).toHaveBeenCalledWith([String(vali._id)], "chat_message", expect.objectContaining({ reason: "mention", roomTitle: "8.2 guruhi" }));

    // Matnda "@Ism" yo'q bo'lsa — belgilash hisoblanmaydi
    const n = await chat.sendChatMessageAction(g82.id, "yashirin belgilash", null, [String(vali._id)]);
    expect(n.success && n.data.mentions).toEqual([]);
  });

  it("o'quvchilar guruhida oddiy xabar Telegramga bormaydi (faqat push), javob esa boradi", async () => {
    const { ali, vali } = await seed();
    as(ali);
    const g = await chat.createChatGroupAction("Jamoa", [String(vali._id)]);
    if (!g.success) throw new Error(g.error);
    notify.notifyMany.mockClear();
    push.sendPush.mockClear();
    const q = await chat.sendChatMessageAction(g.data.roomId, "Ertaga uchrashamizmi?");
    if (!q.success) throw new Error(q.error);
    expect(notify.notifyMany).not.toHaveBeenCalled();
    expect(push.sendPush).toHaveBeenCalledWith([String(vali._id)], expect.objectContaining({ title: "Ali Valiyev · Jamoa" }));
    as(vali);
    await chat.sendChatMessageAction(g.data.roomId, "Ha!", q.data.id);
    expect(notify.notifyMany).toHaveBeenCalledWith([String(ali._id)], "chat_message", expect.objectContaining({ reason: "reply", roomTitle: "Jamoa" }));
  });
});

describe("chat: o'chirilgan xabar iqtibosda ko'rinmaydi", () => {
  it("javobdagi iqtibos va ro'yxatdagi oxirgi xabar matni yashiriladi; o'zgarish so'rovda keladi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    const q = await chat.sendChatMessageAction(general.id, "maxfiy gap");
    if (!q.success) throw new Error(q.error);
    as(vali);
    const a = await chat.sendChatMessageAction(general.id, "otay", q.data.id);
    if (!a.success) throw new Error(a.error);
    as(ali);
    const t0 = new Date(Date.now() - 1);
    // Eski yozuv: iqtibosda "deleted" belgisi yo'q — o'qishda baribir yashiriladi
    await ChatMessage.updateOne({ _id: q.data.id }, { $set: { deletedAt: new Date() } });
    let reply = (await core.loadMessages(general.id, {})).find((m) => m.id === a.data.id)!;
    expect(reply.replyTo).toMatchObject({ deleted: true, text: "" });
    // Odatiy yo'l: o'chirish amali
    await ChatMessage.updateOne({ _id: q.data.id }, { $set: { deletedAt: null } });
    expect((await chat.deleteChatMessageAction(q.data.id)).success).toBe(true);
    const changed = await core.loadChanged(general.id, t0);
    reply = changed.find((m) => m.id === a.data.id)!;
    expect(reply.replyTo).toMatchObject({ deleted: true, text: "" });
    const raw = await ChatMessage.findById(a.data.id).lean();
    expect(raw!.replyTo!.text).toBe("");
  });

  it("oxirgi xabar o'chirilsa — izsiz yo'qoladi, ro'yxatda undan oldingisi ko'rinadi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    await chat.sendChatMessageAction(general.id, "salom");
    const m = await chat.sendChatMessageAction(general.id, "maxfiy gap");
    if (!m.success) throw new Error(m.error);
    await chat.deleteChatMessageAction(m.data.id);
    const last = (await core.listRooms(v(vali)))[0].lastText;
    expect(last).toBe("Ali: salom");
    expect(last).not.toContain("o'chirildi");
  });
});

describe("chat: xizmat yozuvlari", () => {
  it("guruhdan chiqish — xizmat yozuvi (oddiy xabar emas); oddiy 'guruhdan chiqdi' matni xabar bo'lib qoladi", async () => {
    const { ali, vali } = await seed();
    as(ali);
    const g = await chat.createChatGroupAction("Robototexnika", [String(vali._id)]);
    const roomId = g.success ? g.data.roomId : "";
    as(vali);
    // Belgi qo'shilgandan keyin (deploydan so'ng) yozilgan oddiy xabar
    vi.useFakeTimers({ now: new Date(Date.UTC(2026, 11, 1)), toFake: ["Date"] });
    expect((await chat.sendChatMessageAction(roomId, "guruhdan chiqdi")).success).toBe(true);
    expect((await chat.leaveChatGroupAction(roomId)).success).toBe(true);
    vi.useRealTimers();
    const msgs = await core.loadMessages(roomId, {});
    const notes = msgs.filter((m) => m.text === "guruhdan chiqdi");
    expect(notes.map((m) => m.system)).toEqual([false, true]);
  });

  it("belgi qo'shilishidan oldingi eski yozuvlar matni bo'yicha taniladi (faqat o'sha sanagacha)", () => {
    const old = new Date(Date.UTC(2026, 10, 27));
    expect(core.isLegacySystemNote("guruhdan chiqdi", old)).toBe(true);
    expect(core.isLegacySystemNote("Vali Karimov guruhga qo'shildi", old)).toBe(true);
    expect(core.isLegacySystemNote('guruh nomini "IT" ga o\'zgartirdi', old)).toBe(true);
    expect(core.isLegacySystemNote("salom hammaga", old)).toBe(false);
    expect(core.isLegacySystemNote("guruhdan chiqdi", new Date(Date.UTC(2026, 11, 1)))).toBe(false);
  });
});

describe("chat: tahrirlash va 'yozmoqda'", () => {
  it("o'z matnli xabarini tahrirlaydi (tahrirlandi belgisi, iqtibos va ro'yxat yangilanadi); boshqanikini va stikerni — yo'q", async () => {
    const { ali, vali } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    const sent = await chat.sendChatMessageAction(dm.data.roomId, "salom, ertaga dars bormi");
    if (!sent.success) throw new Error(sent.error);
    as(vali);
    const answer = await chat.sendChatMessageAction(dm.data.roomId, "ha", sent.data.id);
    expect(await chat.editChatMessageAction(sent.data.id, "buzish")).toMatchObject({ success: false });
    const since = new Date(Date.now() - 1);
    as(ali);
    const edited = await chat.editChatMessageAction(sent.data.id, "  salom, ertaga dars bormi?  ");
    expect(edited.success && edited.data).toMatchObject({ text: "salom, ertaga dars bormi?", edited: true });
    expect(await chat.editChatMessageAction(sent.data.id, "   ")).toMatchObject({ success: false });
    const changed = await core.loadChanged(dm.data.roomId, since);
    expect(changed.find((m) => m.id === sent.data.id)?.text).toBe("salom, ertaga dars bormi?");
    expect(changed.find((m) => answer.success && m.id === answer.data.id)?.replyTo?.text).toBe("salom, ertaga dars bormi?");
    const st = await chat.sendChatStickerAction(dm.data.roomId, "😂");
    if (!st.success) throw new Error(st.error);
    expect(await chat.editChatMessageAction(st.data.id, "matn")).toMatchObject({ success: false });
    const edited2 = await chat.editChatMessageAction(sent.data.id, "oxirgi emas");
    expect(edited2.success).toBe(true);
    expect((await ChatMessage.findById(sent.data.id).lean())?.editedAt).toBeTruthy();
  });

  it("shaxsiy suhbatda yozayotgani suhbatdoshga ham xonada, ham ro'yxatda ko'rinadi", async () => {
    const { ali, vali, v } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    await core.setTyping(dm.data.roomId, v(ali), true);
    expect(await core.typingIn(dm.data.roomId, String(vali._id))).toEqual(["Ali"]);
    expect(await core.typingIn(dm.data.roomId, String(ali._id))).toEqual([]);
    const rooms = await core.listRooms(v(vali), { typing: true });
    expect(rooms.find((r) => r.id === dm.data.roomId)?.typing).toEqual(["Ali"]);
    // bildirishnoma so'rovida (unread) "yozmoqda" so'ralmaydi
    expect((await core.listRooms(v(vali))).find((r) => r.id === dm.data.roomId)?.typing).toEqual([]);
    await core.setTyping(dm.data.roomId, v(ali), false);
    expect((await core.listRooms(v(vali), { typing: true })).find((r) => r.id === dm.data.roomId)?.typing).toEqual([]);
  });
});

describe("chat: ro'yxat menyusi — mahkamlash va o'qilgan deb belgilash", () => {
  it("mahkamlangan suhbat pinnedAt bilan keladi, faqat o'zida; 5 tadan ortig'i rad etiladi", async () => {
    const { ali, vali, v } = await seed();
    const [general, group] = await core.listRooms(v(ali));
    as(ali);
    expect((await chat.setChatRoomPinAction(group.id, true)).success).toBe(true);
    const mine = await core.listRooms(v(ali));
    expect(mine.find((r) => r.id === group.id)?.pinnedAt).toBeTruthy();
    expect(mine.find((r) => r.id === general.id)?.pinnedAt).toBeNull();
    // Valining ro'yxatida mahkamlanmagan
    expect((await core.listRooms(v(vali))).find((r) => r.id === group.id)?.pinnedAt).toBeNull();
    // Qayta mahkamlash — xato emas; olib tashlash
    expect((await chat.setChatRoomPinAction(group.id, true)).success).toBe(true);
    expect((await chat.setChatRoomPinAction(group.id, false)).success).toBe(true);
    expect((await core.listRooms(v(ali))).find((r) => r.id === group.id)?.pinnedAt).toBeNull();

    // Chegara: 5 ta
    const people = await User.create([1, 2, 3, 4, 5].map((i) => ({ login: `p${i}`, fullName: `Odam ${i}`, role: "student" as const, passwordHash: "x" })));
    const dms: string[] = [];
    for (const p of people) {
      const r = await chat.openDirectChatAction(String(p._id));
      if (!r.success) throw new Error(r.error);
      dms.push(r.data.roomId);
    }
    for (const id of dms) expect((await chat.setChatRoomPinAction(id, true)).success).toBe(true);
    expect(await chat.setChatRoomPinAction(general.id, true)).toMatchObject({ success: false });
  });

  it("begona suhbatni mahkamlab ham, o'qilgan deb belgilab ham bo'lmaydi", async () => {
    const { ali, guli, v } = await seed();
    const g82 = (await core.listRooms(v(ali)))[1];
    as(guli);
    expect(await chat.setChatRoomPinAction(g82.id, true)).toMatchObject({ success: false });
    expect(await chat.markChatRoomReadAction(g82.id)).toMatchObject({ success: false });
  });

  it("o'qilgan deb belgilash o'qilmaganlarni nolga tushiradi", async () => {
    const { ali, vali, v } = await seed();
    const general = (await core.listRooms(v(ali)))[0];
    as(ali);
    await chat.sendChatMessageAction(general.id, "Bir");
    await chat.sendChatMessageAction(general.id, "Ikki");
    expect((await core.listRooms(v(vali)))[0].unread).toBe(2);
    as(vali);
    expect((await chat.markChatRoomReadAction(general.id)).success).toBe(true);
    expect((await core.listRooms(v(vali)))[0].unread).toBe(0);
  });
});

describe("chat: xabarni uzatish", () => {
  it("matn boshqa suhbatlarga 'Uzatildi: muallif' belgisi bilan nusxa bo'ladi; qayta uzatishda birinchi muallif qoladi", async () => {
    const { ali, vali, guli, v } = await seed();
    const [general, g82] = await core.listRooms(v(ali));
    as(vali);
    const orig = await chat.sendChatMessageAction(general.id, "Ertaga dars 14:00 da");
    if (!orig.success) throw new Error(orig.error);
    as(ali);
    const dm = await chat.openDirectChatAction(String(guli._id));
    if (!dm.success) throw new Error(dm.error);
    const r = await chat.forwardChatMessageAction(orig.data.id, [g82.id, dm.data.roomId]);
    expect(r).toMatchObject({ success: true, data: { sent: 2, failed: [] } });
    const inGroup = await core.loadMessages(g82.id, { limit: 10 });
    expect(inGroup.at(-1)).toMatchObject({ text: "Ertaga dars 14:00 da", senderName: "Ali Valiyev", forwardedFrom: "Vali Karimov" });
    expect((await core.listRooms(v(guli))).find((x) => x.id === dm.data.roomId)?.lastText).toContain("↪");

    // Guli shaxsiy suhbatdagi nusxani umumiy chatga uzatadi — muallif baribir Vali
    const copy = (await core.loadMessages(dm.data.roomId, { limit: 10 })).at(-1)!;
    as(guli);
    expect((await chat.forwardChatMessageAction(copy.id, [general.id])).success).toBe(true);
    expect((await core.loadMessages(general.id, { limit: 10 })).at(-1)).toMatchObject({ senderName: "Guli Saidova", forwardedFrom: "Vali Karimov" });
  });

  it("ko'ra olmaydigan xabarni, yoza olmaydigan suhbatga va 5 tadan ko'p suhbatga uzatib bo'lmaydi", async () => {
    const { ali, guli, v } = await seed();
    const [general, g82] = await core.listRooms(v(ali));
    const g92 = (await core.listRooms(v(guli)))[1];
    as(ali);
    const msg = await chat.sendChatMessageAction(g82.id, "Faqat 8.2 uchun");
    if (!msg.success) throw new Error(msg.error);
    // Guli 8.2 chatini ko'rmaydi
    as(guli);
    expect(await chat.forwardChatMessageAction(msg.data.id, [g92.id])).toMatchObject({ success: false });
    // Ali 9.2 chatiga yoza olmaydi
    as(ali);
    expect(await chat.forwardChatMessageAction(msg.data.id, [g92.id])).toMatchObject({ success: false });
    const { Types } = await import("mongoose");
    const six = [general.id, g82.id, g92.id, ...[1, 2, 3].map(() => new Types.ObjectId().toString())];
    expect(await chat.forwardChatMessageAction(msg.data.id, six)).toMatchObject({ success: false, error: expect.stringContaining("5 ta") });
  });

  it("o'quvchi uzun matnni uzata olmaydi, mentor uzata oladi", async () => {
    const { ali, mentor, v } = await seed();
    const [general, g82] = await core.listRooms(v(ali));
    as(mentor);
    const long = await chat.sendChatMessageAction(general.id, "Uy vazifasi: ".padEnd(150, "x"));
    if (!long.success) throw new Error(long.error);
    as(ali);
    expect(await chat.forwardChatMessageAction(long.data.id, [g82.id])).toMatchObject({ success: false });
    as(mentor);
    expect((await chat.forwardChatMessageAction(long.data.id, [g82.id])).success).toBe(true);
  });
});

describe("chat: premium reaksiyalar", () => {
  it("oddiy o'quvchi: bitta reaksiya (yangisi eskisini almashtiradi), premium reaksiya qo'ya olmaydi", async () => {
    const { ali, vali, v } = await seed();
    const [general] = await core.listRooms(v(ali));
    as(ali);
    const q = await chat.sendChatMessageAction(general.id, "Salom");
    if (!q.success) throw new Error(q.error);
    as(vali);
    expect(await chat.toggleChatReactionAction(q.data.id, "👍")).toEqual({ success: true, data: { mine: ["👍"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "🎉")).toEqual({ success: true, data: { mine: ["🎉"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "a:fire")).toMatchObject({ success: false, error: expect.stringContaining("Premium") });
  });

  it("premium o'quvchi: 3 tagacha reaksiya, 4-si eng eskisini almashtiradi; animatsiyali reaksiya qo'ya oladi", async () => {
    const { ali, vali, v } = await seed();
    const [general] = await core.listRooms(v(ali));
    as(ali);
    const q = await chat.sendChatMessageAction(general.id, "Bugun imtihon");
    if (!q.success) throw new Error(q.error);
    await User.updateOne({ _id: vali._id }, { $set: { premiumUntil: new Date(Date.now() + 86_400_000) } });
    as(vali);
    await chat.toggleChatReactionAction(q.data.id, "👍");
    await chat.toggleChatReactionAction(q.data.id, "a:fire");
    expect(await chat.toggleChatReactionAction(q.data.id, "❤️")).toEqual({ success: true, data: { mine: ["👍", "a:fire", "❤️"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "🎉")).toEqual({ success: true, data: { mine: ["a:fire", "❤️", "🎉"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "❤️")).toEqual({ success: true, data: { mine: ["a:fire", "🎉"] } });
    const [msg] = (await core.loadMessages(general.id, { limit: 5 })).filter((m) => m.id === q.data.id);
    expect(msg.reactions.map((r) => r.emoji).sort()).toEqual(["a:fire", "🎉"].sort());

    // Premium tugasa: keyingi reaksiya hammasini bittaga almashtiradi, lekin animatsiyalini olib tashlash mumkin
    await User.updateOne({ _id: vali._id }, { $set: { premiumUntil: new Date(Date.now() - 1000) } });
    expect(await chat.toggleChatReactionAction(q.data.id, "a:fire")).toEqual({ success: true, data: { mine: ["🎉"] } });
    expect(await chat.toggleChatReactionAction(q.data.id, "👍")).toEqual({ success: true, data: { mine: ["👍"] } });
  });
});

describe("chat: yangi xabarlar so'rovi (after)", () => {
  it("bir soniyada boshqa serverda yozilgan (id'si kichikroq) xabar tushib qolmaydi; eski joydan — faqat yangilari", async () => {
    const { ali, vali } = await seed();
    as(ali);
    const dm = await chat.openDirectChatAction(String(vali._id));
    if (!dm.success) throw new Error(dm.error);
    const roomId = dm.data.roomId;
    const mongoose = (await import("mongoose")).default;
    const sec = Math.floor(Date.now() / 1000);
    const idA = new mongoose.Types.ObjectId(`${sec.toString(16).padStart(8, "0")}ffffffffff000001`);
    const idB = new mongoose.Types.ObjectId(`${sec.toString(16).padStart(8, "0")}0000000000000001`);
    const base = { roomId, senderName: "x", senderRole: "student" as const };
    await ChatMessage.create({ ...base, _id: idA, senderId: vali._id, text: "A" });
    await ChatMessage.create({ ...base, _id: idB, senderId: vali._id, text: "B (kechroq, lekin id kichik)" });
    const fresh = await core.loadMessages(roomId, { after: String(idA), limit: 30 });
    expect(fresh.map((m) => m.text)).toContain("B (kechroq, lekin id kichik)");
    // Eski xabardan keyin — takrorsiz, oddiy `> after`
    const old = new mongoose.Types.ObjectId(`${(sec - 60).toString(16).padStart(8, "0")}0000000000000009`);
    await ChatMessage.create({ ...base, _id: old, senderId: vali._id, text: "eski" });
    const res = await core.loadMessages(roomId, { after: String(old), limit: 30 });
    expect(res.map((m) => m.text).sort()).toEqual(["A", "B (kechroq, lekin id kichik)"]);
  });
});
