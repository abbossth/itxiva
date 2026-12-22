import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { getFollowListAction } = await import("@/actions/follow.actions");
const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { Follow } = await import("@/lib/db/models/follow.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const mk = (login: string, extra: Record<string, unknown> = {}) =>
  User.create({ login, fullName: login.toUpperCase(), role: "student", passwordHash: "x", ...extra });

describe("obunachilar / obunalar ro'yxati", () => {
  it("boshqa o'quvchi ko'radi (yangilari birinchi); ro'yxatdagining guruhi — o'z sozlamasi bo'yicha; «siz» va obuna holati", async () => {
    const g = await Group.create({ name: "XSH-25I0802", grade: 8 });
    const ali = await mk("ali", { groupId: g._id });
    const vali = await mk("vali", { groupId: g._id });
    const soli = await mk("soli", { groupId: g._id, profilePrivacy: { group: false } });
    await Follow.create({ followerId: vali._id, followeeId: ali._id, createdAt: new Date(Date.now() - 60_000) });
    await Follow.create({ followerId: soli._id, followeeId: ali._id });
    await Follow.create({ followerId: vali._id, followeeId: soli._id });

    actAs(sessionFor(vali));
    const r = await getFollowListAction(String(ali._id), "followers");
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.total).toBe(2);
    expect(r.data.people.map((p) => p.name)).toEqual(["SOLI", "VALI"]);
    expect(r.data.people[0]).toMatchObject({ group: null, viewerFollows: true, isMe: false });
    expect(r.data.people[1]).toMatchObject({ group: expect.stringContaining("8"), isMe: true });

    const f = await getFollowListAction(String(vali._id), "following");
    expect(f.success && f.data.people.map((p) => p.name).sort()).toEqual(["ALI", "SOLI"]);
  });

  it("obunalarini yashirgan: boshqa o'quvchiga yo'q, o'ziga va ustozga bor", async () => {
    const ali = await mk("ali", { profilePrivacy: { follows: false } });
    const vali = await mk("vali");
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    await Follow.create({ followerId: vali._id, followeeId: ali._id });

    actAs(sessionFor(vali));
    expect(await getFollowListAction(String(ali._id), "followers")).toMatchObject({ success: false });
    actAs(sessionFor(ali));
    expect(await getFollowListAction(String(ali._id), "followers")).toMatchObject({ success: true, data: { total: 1 } });
    actAs(sessionFor(mentor));
    expect(await getFollowListAction(String(ali._id), "following")).toMatchObject({ success: true, data: { total: 0 } });
    actAs(null);
    expect(await getFollowListAction(String(ali._id), "followers")).toMatchObject({ success: false });
    actAs(sessionFor(vali));
    expect(await getFollowListAction("bad", "followers")).toMatchObject({ success: false });
  });
});
