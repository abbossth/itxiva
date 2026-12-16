import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
const notify = { notify: vi.fn(), notifyGroup: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn() };
vi.mock("@/lib/notifications/notify", () => notify);

const { sendGiftAction } = await import("@/actions/gift.actions");
const { getPublicProfile } = await import("@/lib/public-profile");
const { User } = await import("@/lib/db/models/user.model");
const { Gift } = await import("@/lib/db/models/gift.model");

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
    expect(notify.notify).toHaveBeenCalledWith(String(vali._id), "gift_received", expect.objectContaining({ giftTitle: "Tort", message: "Tabriklayman!" }));
    expect(await sendGiftAction(String(vali._id), "rose")).toMatchObject({ success: false }); // coin yetmaydi
    expect(await sendGiftAction(String(ali._id), "rose")).toMatchObject({ success: false }); // o'ziga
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
  });
});
