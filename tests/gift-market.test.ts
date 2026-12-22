import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Types } from "mongoose";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
const sent: { to: string[]; text: string }[] = [];
vi.mock("@/lib/chat/direct", () => ({ sendSystemDirect: async (to: string[], text: string) => (sent.push({ to, text }), to.length) }));

const market = await import("@/actions/gift-market.actions");
const { User } = await import("@/lib/db/models/user.model");
const { Gift, GiftMarketLog } = await import("@/lib/db/models/gift.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { giftOf, sellerShare } = await import("@/lib/gifts");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sent.length = 0;
});

const OLD = new Date(Date.now() - 4 * 86_400_000);
const mk = (login: string, balance = 0) => User.create({ login, fullName: login.toUpperCase(), role: "student", passwordHash: "x", spendableBalance: balance, totalCoins: 100 });
const own = async (toId: Types.ObjectId, gift = "u-dragon", ownedSince: Date | null = OLD, no = 1) => (await Gift.create([{ fromId: toId, toId, gift, coins: giftOf(gift)!.price, no, ownedSince }]))[0];

describe("Sovg'a bozori", () => {
  it("sotuvga qo'yish: faqat sanoqli, 3 kun kutish, kuniga 3 ta; o'quvchi o'zinikini", async () => {
    const a = await mk("ali");
    const fresh = await own(a._id, "u-dragon", new Date());
    const rose = await own(a._id, "rose", OLD, 0);
    actAs(sessionFor(a));
    expect(await market.listGiftAction(String(fresh._id))).toMatchObject({ success: false, error: expect.stringContaining("3 kun") });
    expect(await market.listGiftAction(String(rose._id))).toMatchObject({ success: false, error: expect.stringContaining("noyob") });
    // Ko'p nusxali sanoqli sovg'a (archa — 300 ta, Shaxmat toji — 50 ta) ham sotilmaydi
    for (const id of ["xmas-tree", "chess-crown", "unicorn"]) {
      const d = await own(a._id, id, OLD, 5);
      expect(await market.listGiftAction(String(d._id))).toMatchObject({ success: false });
    }
    const docs = await Promise.all([1, 2, 3, 4].map((n) => own(a._id, "u-phoenix", OLD, n)));
    for (const d of docs.slice(0, 3)) expect(await market.listGiftAction(String(d._id))).toMatchObject({ success: true });
    expect(await market.listGiftAction(String(docs[3]._id))).toMatchObject({ success: false, error: expect.stringContaining("3 ta") });
    expect(await market.listGiftAction(String(docs[0]._id))).toMatchObject({ success: false });
    expect(await market.unlistGiftAction(String(docs[0]._id))).toMatchObject({ success: true });

    const b = await mk("vali");
    actAs(sessionFor(b));
    expect(await market.listGiftAction(String(docs[3]._id))).toMatchObject({ success: false });
    const m = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(m));
    expect(await market.listGiftAction(String(docs[3]._id))).toMatchObject({ success: false });
  });

  it("sotib olish: xaridordan to'liq narx, sotuvchiga 80%, 20% komissiya; egasi almashadi; reyting o'zgarmaydi; ITXiva xabari", async () => {
    const seller = await mk("sotuvchi", 0);
    const poor = await mk("kambag'al", 100);
    const buyer = await mk("xaridor", 5000);
    const g = await own(seller._id, "u-dragon", OLD, 3);
    actAs(sessionFor(seller));
    await market.listGiftAction(String(g._id));
    expect(await market.buyListedGiftAction(String(g._id))).toMatchObject({ success: false });

    actAs(sessionFor(poor));
    expect(await market.buyListedGiftAction(String(g._id))).toMatchObject({ success: false, error: expect.stringContaining("yetarli") });
    expect((await Gift.findById(g._id).lean())?.lockBuyer).toBeNull();

    actAs(sessionFor(buyer));
    const price = giftOf("u-dragon")!.price;
    const r = await market.buyListedGiftAction(String(g._id));
    expect(r).toMatchObject({ success: true, data: { balance: 5000 - price } });
    const after = (await Gift.findById(g._id).lean())!;
    expect(String(after.toId)).toBe(String(buyer._id));
    expect(String(after.fromId)).toBe(String(seller._id));
    expect(after).toMatchObject({ listedAt: null, lockBuyer: null, viaMarket: true, resales: 1, no: 3 });
    const s = (await User.findById(seller._id).lean())!;
    expect(s.spendableBalance).toBe(sellerShare(price));
    expect(s.totalCoins).toBe(100);
    expect(sellerShare(price)).toBe(Math.floor(price * 0.8));
    expect(await CoinLedger.countDocuments({ studentId: seller._id, type: "gift_sale", amount: sellerShare(price) })).toBe(1);
    expect(await GiftMarketLog.findOne({ kind: "sale" }).lean()).toMatchObject({ price, sellerGot: sellerShare(price), fee: price - sellerShare(price) });
    expect(sent[0]?.to).toEqual([String(seller._id)]);

    // Endi sotuvda emas — ikkinchi marta sotib bo'lmaydi; yangi egasi 3 kun kutadi
    actAs(sessionFor(poor));
    expect(await market.buyListedGiftAction(String(g._id))).toMatchObject({ success: false });
    actAs(sessionFor(buyer));
    expect(await market.listGiftAction(String(g._id))).toMatchObject({ success: false, error: expect.stringContaining("3 kun") });
  });

  it("ikki xaridor bir vaqtda: faqat bittasi oladi, ikkinchisidan coin yechilmaydi", async () => {
    const seller = await mk("s2");
    const b1 = await mk("b1", 9000);
    const b2 = await mk("b2", 9000);
    const g = await own(seller._id, "a-astrolabe", OLD, 1);
    actAs(sessionFor(seller));
    await market.listGiftAction(String(g._id));
    actAs(sessionFor(b1));
    const p1 = market.buyListedGiftAction(String(g._id));
    actAs(sessionFor(b2));
    const p2 = market.buyListedGiftAction(String(g._id));
    const res = await Promise.all([p1, p2]);
    expect(res.filter((x) => x.success)).toHaveLength(1);
    const balances = (await User.find({ _id: { $in: [b1._id, b2._id] } }).lean()).map((u) => u.spendableBalance).sort();
    expect(balances).toEqual([9000 - giftOf("a-astrolabe")!.price, 9000]);
  });

  it("bozor ro'yxati: sotuvdagilar, o'zimning sanoqlilarim va ustozga statistika", async () => {
    const seller = await mk("s3");
    const g = await own(seller._id, "u-ringed-planet", OLD, 2);
    actAs(sessionFor(seller));
    await market.listGiftAction(String(g._id));
    const r = await market.getGiftMarketAction();
    expect(r.success && r.data.listings[0]).toMatchObject({ gift: "u-ringed-planet", no: 2, mine: true });
    expect(r.success && r.data.mine[0]).toMatchObject({ listed: true, get: sellerShare(giftOf("u-ringed-planet")!.price) });
    const m = await User.create({ login: "ustoz2", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    actAs(sessionFor(m));
    const rm = await market.getGiftMarketAction();
    expect(rm.success && rm.data.stats).toMatchObject({ sales: 0, fees: 0 });
  });

  it("qoida: faqat 1–10 nusxali afsonaviy/noyob; eski sotuvdagi oddiy sanoqli sovg'a bozordan olinadi", async () => {
    const { isSellable, GIFTS } = await import("@/lib/gifts");
    const sellable = GIFTS.filter(isSellable).map((g) => g.id);
    expect(sellable).toEqual(expect.arrayContaining(["u-dragon", "a-astrolabe", "x-hypercar", "x-phone"]));
    expect(sellable).not.toEqual(expect.arrayContaining(["xmas-tree"]));
    expect(sellable).not.toContain("chess-crown");
    const a = await mk("eski");
    const tree = await Gift.create({ fromId: a._id, toId: a._id, gift: "xmas-tree", coins: 120, no: 9, listedAt: new Date() });
    actAs(sessionFor(a));
    const r = await market.getGiftMarketAction();
    expect(r.success && r.data.listings).toHaveLength(0);
    expect((await Gift.findById(tree._id).lean())?.listedAt).toBeNull();
  });
});
