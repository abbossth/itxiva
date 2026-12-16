import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));
vi.mock("@/lib/notifications/notify", () => ({ notify: vi.fn(), notifyMany: vi.fn(), notifyMentors: vi.fn(), notifyUser: vi.fn(), notifyAllStudents: vi.fn() }));
vi.mock("@/lib/push", () => ({ sendPush: vi.fn(async () => 1), pushPublicKey: () => null }));
vi.mock("@/lib/storage/r2", () => ({
  uploadBuffer: vi.fn(async () => {}),
  getDownloadPresignedUrl: vi.fn(async () => "https://r2.example/x"),
  getUploadPresignedUrl: vi.fn(async ({ key }: { key: string }) => ({ uploadUrl: `https://r2.example/put/${key}`, key })),
}));

const { POST, GET } = await import("@/app/api/chat/media/route");
const { User } = await import("@/lib/db/models/user.model");
const { ChatRoom, ChatMessage } = await import("@/lib/db/models/chat.model");
const core = await import("@/lib/chat/core");
const { setChatSettingsAction } = await import("@/actions/chat.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const json = (body: object) => POST(new NextRequest("http://localhost/api/chat/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

describe("dumaloq video xabar va skrinshot himoyasi", () => {
  it("imzolangan havola → xabar; 60 s va 12 MB chegarasi; begona kalit rad; himoya belgisi boshqalarga", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x" });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x" });
    const sami = await User.create({ login: "sami", fullName: "Sami", role: "student", passwordHash: "x" });
    const room = await ChatRoom.create({ kind: "dm", dmKey: core.dmKeyOf(String(ali._id), String(vali._id)), members: [ali._id, vali._id] });
    const base = { room: String(room._id), mime: "video/webm", duration: 12, size: 500_000 };

    actAs(sessionFor(sami));
    expect((await json({ ...base, action: "note-sign" })).status).toBe(404); // suhbat a'zosi emas

    actAs(sessionFor(ali));
    expect((await json({ ...base, action: "note-sign", duration: 61 })).status).toBe(400);
    expect((await json({ ...base, action: "note-sign", size: 13 * 1024 * 1024 })).status).toBe(400);
    expect((await json({ ...base, action: "note-sign", mime: "video/x-msvideo" })).status).toBe(400);
    const signed = await (await json({ ...base, action: "note-sign" })).json();
    expect(signed.data.key).toMatch(new RegExp(`^chat/note/${room._id}/${ali._id}-.+\\.webm$`));
    expect((await json({ ...base, action: "note", key: `chat/note/${room._id}/${vali._id}-1.webm` })).status).toBe(400);
    const made = await (await json({ ...base, action: "note", key: signed.data.key })).json();
    expect(made).toMatchObject({ success: true, data: { videoNote: { duration: 12 } } });
    expect(core.previewOf({ videoNote: { duration: 12 } })).toBe("📹 Video xabar");

    actAs(sessionFor(vali));
    expect((await GET(new NextRequest(`http://localhost/api/chat/media?m=${made.data.id}`))).status).toBe(302);
    let [item] = await core.withSenders(await core.loadMessages(String(room._id), { limit: 10 }));
    expect(item.senderGuard).toBeUndefined();

    actAs(sessionFor(ali));
    expect(await setChatSettingsAction({ noScreenshot: true })).toMatchObject({ success: true, data: { noScreenshot: true } });
    [item] = await core.withSenders(await core.loadMessages(String(room._id), { limit: 10 }));
    expect(item.senderGuard).toBe(true);
    expect(await ChatMessage.countDocuments()).toBe(1);
  });
});
