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

describe("chatga fayl yuborish", () => {
  const send = (room: string, file: File, caption = "") => {
    const fd = new FormData();
    fd.set("room", room);
    fd.set("kind", "file");
    fd.set("file", file);
    if (caption) fd.set("caption", caption);
    return POST(new NextRequest("http://localhost/api/chat/media", { method: "POST", body: fd }));
  };
  const bytes = (n: number, name: string, type = "application/pdf") => new File([new Uint8Array(n)], name, { type });

  it("o'quvchi 2 MB gacha, Premium 5 MB gacha; dastur fayli rad; nomi bilan yuklab olinadi; chat/file/ ostida", async () => {
    const ali = await User.create({ login: "ali", fullName: "Ali", role: "student", passwordHash: "x" });
    const vali = await User.create({ login: "vali", fullName: "Vali", role: "student", passwordHash: "x" });
    const room = await ChatRoom.create({ kind: "dm", dmKey: core.dmKeyOf(String(ali._id), String(vali._id)), members: [ali._id, vali._id] });
    const id = String(room._id);
    const MB = 1024 * 1024;

    actAs(sessionFor(ali));
    const big = await send(id, bytes(3 * MB, "katta.pdf"));
    expect(big.status).toBe(400);
    expect((await big.json()).error).toMatch(/2 MB gacha \(Premium bilan 5 MB/);
    expect((await send(id, bytes(1000, "virus.exe"))).status).toBe(400);
    const ok = await (await send(id, bytes(MB, "../../loyiha.zip", "application/zip"), "mana")).json();
    expect(ok).toMatchObject({ success: true, data: { file: { name: "loyiha.zip", size: MB }, text: "mana" } });
    const saved = await ChatMessage.findById(ok.data.id).lean();
    expect(saved?.file?.key).toMatch(new RegExp(`^chat/file/${id}/.+\\.zip$`));
    expect(core.previewOf({ file: { name: "loyiha.zip" } })).toBe("📎 loyiha.zip");

    // Premium — 5 MB gacha
    await User.updateOne({ _id: ali._id }, { $set: { premiumUntil: new Date(Date.now() + 86_400_000) } });
    expect((await send(id, bytes(4 * MB, "katta.pdf"))).status).toBe(200);
    expect((await send(id, bytes(6 * MB, "juda-katta.pdf"))).status).toBe(400);

    const r2 = await import("@/lib/storage/r2");
    actAs(sessionFor(vali));
    expect((await GET(new NextRequest(`http://localhost/api/chat/media?m=${ok.data.id}`))).status).toBe(302);
    expect(vi.mocked(r2.getDownloadPresignedUrl)).toHaveBeenLastCalledWith(expect.objectContaining({ downloadName: "loyiha.zip" }));
  });
});
