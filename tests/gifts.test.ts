import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
const notify = { notify: vi.fn(), notifyGroup: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() };
vi.mock("@/lib/notifications/notify", () => notify);

const { sendGiftAction, setGiftHiddenAction } = await import("@/actions/gift.actions");
const { getPublicProfile } = await import("@/lib/public-profile");
const { User } = await import("@/lib/db/models/user.model");
const { Gift, GiftStock } = await import("@/lib/db/models/gift.model");
const { giftOf } = await import("@/lib/gifts");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("sovg'alar", () => {
  it("coin faqat yuboruvchidan yechiladi; yetmasa, o'ziga, bloklagan odamga — yo'q; tilakni faqat oluvchi ko'radi", async () => {
    const mk = (login: string, spendableBalance: number) => User.create({ login, fullName: `${login} Aka`, role: "student", passwordHash: "x", spendableBalance, totalCoins: spendableBalance });
    const ali = await mk("ali", 100);
    const vali = await mk("vali", 0);
    const guli = await mk("guli", 50);
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });

    actAs(sessionFor(ali));
    expect(await sendGiftAction(String(vali._id), "cake", "Tabriklayman!")).toEqual({ success: true, data: { balance: 0 } });
    expect((await User.findById(vali._id).lean())!.spendableBalance).toBe(0); // oluvchiga coin o'tmaydi
    expect((await User.findById(ali._id).lean())!.totalCoins).toBe(100); // reyting hisobi o'zgarmaydi
    // Ismi bilan yuborilgan sovg'a — oluvchining chatiga xabar bo'lib boradi
    const { ChatMessage } = await import("@/lib/db/models/chat.model");
    expect((await ChatMessage.findOne({ senderId: ali._id }).lean())?.text).toContain("Tabriklayman!");
    expect(await sendGiftAction(String(vali._id), "rose")).toMatchObject({ success: false }); // coin yetmaydi
    expect(await sendGiftAction(String(vali._id), "bomba")).toMatchObject({ success: false });

    await User.updateOne({ _id: vali._id }, { $push: { chatBlocked: guli._id } });
    actAs(sessionFor(guli));
    expect(await sendGiftAction(String(vali._id), "rose")).toMatchObject({ success: false });
    actAs(sessionFor(mentor));
    expect(await sendGiftAction(String(vali._id), "rose")).toMatchObject({ success: false }); // ustoz yubormaydi
    expect(await Gift.countDocuments()).toBe(1);

    const asGuli = (await getPublicProfile(String(vali._id), { userId: String(guli._id), role: "student" }))!;
    expect(asGuli.gifts).toMatchObject({ total: 1, counts: [{ id: "cake", n: 1 }], recent: [{ from: "ali Aka", message: null }] });
    expect(asGuli.viewerBalance).toBe(50);
    const own = (await getPublicProfile(String(vali._id), { userId: String(vali._id), role: "student" }))!;
    expect(own.gifts.recent[0].message).toBe("Tabriklayman!");

    // Oluvchi yashirsa — boshqalarga ko'rinmaydi, o'ziga ko'rinadi
    actAs(sessionFor(guli));
    expect(await setGiftHiddenAction(own.gifts.recent[0].id, true)).toMatchObject({ success: false }); // birovniki
    actAs(sessionFor(vali));
    expect(await setGiftHiddenAction(own.gifts.recent[0].id, true)).toEqual({ success: true, data: { hidden: true } });
    expect((await getPublicProfile(String(vali._id), { userId: String(guli._id), role: "student" }))!.gifts.total).toBe(0);
    expect((await getPublicProfile(String(vali._id), { userId: String(vali._id), role: "student" }))!.gifts.recent[0].hidden).toBe(true);
  });

  it("o'ziga sotib olish; sanoqli sovg'a raqamlanadi va tugaydi, to'lov o'tmasa nusxa qaytadi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", spendableBalance: 10_000 });
    const poor = await User.create({ login: "poor", fullName: "Poor", role: "student", passwordHash: "x", spendableBalance: 0 });
    actAs(sessionFor(poor));
    expect(await sendGiftAction(String(poor._id), "unicorn")).toMatchObject({ success: false });
    expect((await GiftStock.findById("unicorn").lean())?.sold ?? 0).toBe(0); // band qilingan nusxa qaytdi

    actAs(sessionFor(ali));
    expect(await sendGiftAction(String(ali._id), "unicorn")).toMatchObject({ success: true, data: { balance: 9_200 } });
    expect(await Gift.findOne({ gift: "unicorn" }).lean()).toMatchObject({ no: 1, coins: 800 });
    await GiftStock.updateOne({ _id: "unicorn" }, { $set: { sold: 30 } });
    expect(await sendGiftAction(String(poor._id), "unicorn")).toMatchObject({ success: false, error: "Bu sanoqli sovg'a tugadi" });
    const p = (await getPublicProfile(String(ali._id), { userId: String(ali._id), role: "student" }))!;
    expect(p.giftStock.unicorn).toBe(0);
    expect(p.gifts.recent[0]).toMatchObject({ title: "Yagona shox", no: 1, limit: 30 });
  });

  it("ismi bilan — oluvchining chatiga xabar boradi; anonim — ism yashirin (ustozdan tashqari), chatga xabar yo'q", async () => {
    const { ChatMessage } = await import("@/lib/db/models/chat.model");
    const mk = (login: string, spendableBalance: number) => User.create({ login, fullName: `${login} Aka`, role: "student", passwordHash: "x", spendableBalance, totalCoins: spendableBalance });
    const ali = await mk("ali", 200);
    const vali = await mk("vali", 0);
    const guli = await mk("guli", 0);
    notify.notify.mockClear();

    actAs(sessionFor(ali));
    expect((await sendGiftAction(String(vali._id), "rose", "Omad!")).success).toBe(true);
    const dm = await ChatMessage.findOne({ senderId: ali._id }).lean();
    expect(dm?.text).toContain("🌹");
    expect(dm?.text).toContain("Omad!");
    expect(notify.notify).not.toHaveBeenCalledWith(String(vali._id), "gift_received", expect.anything()); // chat xabari yetarli

    expect((await sendGiftAction(String(vali._id), "cake", "Sirli tilak", true)).success).toBe(true);
    expect(await ChatMessage.countDocuments()).toBe(1);
    expect(notify.notify).toHaveBeenCalledWith(String(vali._id), "gift_received", expect.objectContaining({ fromName: "Anonim" }));
    const asGuli = (await getPublicProfile(String(vali._id), { userId: String(guli._id), role: "student" }))!;
    expect(asGuli.gifts.recent[0]).toMatchObject({ from: "Anonim", fromId: "", anonymous: true });
    const asVali = (await getPublicProfile(String(vali._id), { userId: String(vali._id), role: "student" }))!;
    expect(asVali.gifts.recent[0]).toMatchObject({ from: "Anonim", message: "Sirli tilak" });
    const asMentor = (await getPublicProfile(String(vali._id), { userId: String(guli._id), role: "mentor" }))!;
    expect(asMentor.gifts.recent[0].from).toBe("ali Aka (anonim)");
  });
  it("unvonli sovg'a: Shaxmat toji (sanoqli) profilda yaltiroq unvon beradi; yashirilsa — boshqalarga ko'rinmaydi", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", spendableBalance: 5_000 });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x", spendableBalance: 0 });
    actAs(sessionFor(ali));
    expect(await sendGiftAction(String(vali._id), "chess-crown", "Qirolga!")).toMatchObject({ success: true, data: { balance: 5_000 - giftOf("chess-crown")!.price } });
    expect(await sendGiftAction(String(vali._id), "chess-queen")).toMatchObject({ success: true });
    const seen = (await getPublicProfile(String(vali._id), { userId: String(ali._id), role: "student" }))!;
    expect(seen.honors.map((h) => h.text)).toEqual(["♔ Shaxmat qiroli", "♛ Shaxmat ustasi"]);
    expect(seen.gifts.recent.find((g) => g.gift === "chess-crown")).toMatchObject({ no: 1, limit: 50 });

    actAs(sessionFor(vali));
    const crown = await Gift.findOne({ gift: "chess-crown" }).lean();
    await setGiftHiddenAction(String(crown!._id), true);
    expect((await getPublicProfile(String(vali._id), { userId: String(ali._id), role: "student" }))!.honors.map((h) => h.text)).toEqual(["♛ Shaxmat ustasi"]);
    expect((await getPublicProfile(String(vali._id), { userId: String(vali._id), role: "student" }))!.honors.map((h) => h.text)).toEqual(["♛ Shaxmat ustasi"]);
  });
});
