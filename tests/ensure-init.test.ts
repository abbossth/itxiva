import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, startDb, stopDb } from "./helpers";

vi.mock("@/lib/notifications/notify", () => ({ notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { awardCoins } = await import("@/lib/gamification/award");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("baza ulanishi bir lahza uzilganda (Model.init xatosi) coin berish to'xtamaydi", () => {
  it("init yiqilsa ham coin beriladi; keyingi safar init qayta uriniladi (yiqilgan natija eslab qolinmaydi)", async () => {
    const u = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x", spendableBalance: 0, totalCoins: 0 });
    // Production'dagidek: indekslar bazada allaqachon bor
    await CoinLedger.init();
    await CoinLedger.syncIndexes();
    // Production'dagi xato: ulanish yo'q paytdagi createCollection
    const spy = vi.spyOn(CoinLedger, "init").mockImplementation(() => Promise.reject(new TypeError("Cannot read properties of undefined (reading 'createCollection')")) as never);
    const r = await awardCoins({ studentId: u._id, coin: 10, type: "bonus", description: "test", idempotencyKey: "k1" });
    expect(r).toMatchObject({ ok: true, applied: true, balance: 10 });
    const again = await awardCoins({ studentId: u._id, coin: 10, type: "bonus", description: "test", idempotencyKey: "k2" });
    expect(again).toMatchObject({ ok: true, applied: true, balance: 20 });
    spy.mockRestore();
    // Takroriy kalit baribir bir marta (bazadagi unique indeks)
    const dup = await awardCoins({ studentId: u._id, coin: 10, type: "bonus", description: "test", idempotencyKey: "k1" });
    expect(dup).toMatchObject({ ok: true, applied: false, balance: 20 });
  });
});
