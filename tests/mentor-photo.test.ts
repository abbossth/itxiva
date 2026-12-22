import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/storage/r2", () => ({ getDownloadPresignedUrl: async ({ key }: { key: string }) => `https://cdn.test/${key}` }));

const { setMentorPhotoAction } = await import("@/actions/profile-privacy.actions");
const { getPublicProfile } = await import("@/lib/public-profile");
const { User } = await import("@/lib/db/models/user.model");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

describe("ustoz profil rasmi", () => {
  it("faqat o'z papkasidagi rasm; ochiq profilda ko'rinadi, yashirsa o'quvchiga yo'q; olib tashlash", async () => {
    const m = await User.create({ login: "ustoz_ph", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const s = await User.create({ login: "oq_ph", fullName: "O'quvchi", role: "student", passwordHash: "x" });
    actAs(sessionFor(m));
    expect(await setMentorPhotoAction(`avatars/${String(s._id)}/a.webp`)).toMatchObject({ success: false });
    expect(await setMentorPhotoAction(`avatars/${String(m._id)}/../x.webp`)).toMatchObject({ success: false });
    const key = `avatars/${String(m._id)}/1-a.webp`;
    expect(await setMentorPhotoAction(key)).toMatchObject({ success: true, data: { photoUrl: `https://cdn.test/${key}` } });

    const view = await getPublicProfile(String(m._id), { userId: String(s._id), role: "student" });
    expect(view?.photoUrl).toBe(`https://cdn.test/${key}`);
    await User.updateOne({ _id: m._id }, { $set: { profilePrivacy: { photo: false } } });
    expect((await getPublicProfile(String(m._id), { userId: String(s._id), role: "student" }))?.photoUrl).toBeNull();
    expect((await getPublicProfile(String(m._id), { userId: String(m._id), role: "mentor" }))?.photoUrl).toBe(`https://cdn.test/${key}`);

    expect(await setMentorPhotoAction(null)).toMatchObject({ success: true, data: { photoUrl: null } });
    expect((await User.findById(m._id).lean())?.photoKey).toBeNull();

    actAs(sessionFor(s));
    await expect(setMentorPhotoAction(null)).rejects.toThrow();
  });
});
