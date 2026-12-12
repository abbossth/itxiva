import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// Bu testlar jarima/davomat MANTIG'INI tekshiradi — eski raqamlar bilan (yangi qiymatlar: tests/coin-rules.test.ts)
vi.mock("@/lib/penalty-ladder", async (orig) => {
  const m = await orig<typeof import("@/lib/penalty-ladder")>();
  const ladder = [10, 30, 50];
  return { ...m, PENALTY_LADDER: ladder, HOMEWORK_PENALTY: 20, PENALTY_LADDER_LABEL: "−10 / −30 / −50", penaltyAmount: (no: number) => ladder[Math.min(Math.max(no, 1), 3) - 1] };
});
vi.mock("@/lib/attendance-status", async (orig) => ({
  ...(await orig<typeof import("@/lib/attendance-status")>()),
  ATTENDANCE_COINS: { present: 10, late: 5, excused: 0, absent: -10, absentLadder: true },
}));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");
const { Group } = await import("@/lib/db/models/group.model");
const { AttendanceSession } = await import("@/lib/db/models/attendance-session.model");
const { AttendanceRecord } = await import("@/lib/db/models/attendance-record.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const actions = await import("@/actions/attendance.actions");
const { closeExpiredSessions } = await import("@/lib/attendance/core");

// 2026-10-07 — chorshanba. Guruh darsi: Du-Chor-Ju 16:30–18:00 (Toshkent)
const at = (time: string, day = "07") => new Date(`2026-10-${day}T${time}:00+05:00`);
const setNow = (time: string, day?: string) => vi.setSystemTime(at(time, day));

async function setup(coins = { ali: 0, vali: 3, guli: 20 }) {
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  const group = await Group.create({ name: "9-A", grade: 9, schedule: { days: [1, 3, 5], startTime: "16:30", endTime: "18:00" } });
  const mk = (login: keyof typeof coins) =>
    User.create({ login, fullName: login, role: "student", passwordHash: "x", groupId: group._id, totalCoins: coins[login], spendableBalance: coins[login] });
  const [ali, vali, guli] = await Promise.all([mk("ali"), mk("vali"), mk("guli")]);
  actAs(sessionFor(mentor));
  return { mentor, group, ali, vali, guli, gid: group._id.toString() };
}

const coinsOf = async (id: unknown) => {
  const u = await User.findById(id).lean();
  return [u?.totalCoins, u?.spendableBalance];
};

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  // Mentor sozlamasi: eski test raqamlari (XP = coin, zinapoya 10/30/50)
  await AppSettings.create({
    key: "global",
    attendance: { present: 10, presentXp: 10, late: 5, lateXp: 5, excused: 0, absentLadder: true, ladder: [10, 30, 50] },
  });
  vi.useFakeTimers({ toFake: ["Date"] });
  setNow("16:40");
});
afterEach(() => vi.useRealTimers());

describe("davomat: sessiyani ochish", () => {
  it("dars vaqtidan tashqari va dars kuni bo'lmaganda ochilmaydi", async () => {
    const { gid } = await setup();
    setNow("14:00");
    const early = await actions.startAttendanceSessionAction(gid);
    expect(early.success).toBe(false);
    expect(early.message).toContain("faqat dars vaqtida");

    setNow("16:40", "08"); // payshanba — dars yo'q
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(false);

    setNow("16:09"); // boshlanishidan 21 daqiqa oldin — hali erta
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(false);

    setNow("16:10"); // boshlanishidan 20 daqiqa oldin — mumkin
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(true);
    expect(await AttendanceSession.countDocuments()).toBe(1);
  });

  it("dars tugaganidan 20 daqiqa keyingacha ochiladi, undan keyin yo'q", async () => {
    const { gid } = await setup();
    setNow("18:21"); // tugaganidan 21 daqiqa keyin
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(false);

    setNow("18:20"); // tugaganidan 20 daqiqa keyin — mumkin
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(true);
  });

  it("bir darsga ikkinchi sessiya ochilmaydi", async () => {
    const { gid } = await setup();
    const first = await actions.startAttendanceSessionAction(gid);
    const again = await actions.startAttendanceSessionAction(gid);
    // Ochiq sessiya bo'lsa o'sha qaytadi
    expect(again.data?.sessionId).toBe(first.data?.sessionId);

    await actions.closeAttendanceSessionAction(first.data!.sessionId);
    const afterClose = await actions.startAttendanceSessionAction(gid);
    expect(afterClose.success).toBe(false);
    expect(afterClose.message).toContain("allaqachon olingan");
    expect(await AttendanceSession.countDocuments()).toBe(1);
  });
});

describe("davomat: coin qoidasi", () => {
  it("kelgan +10; yopilganda kelmaganga −10, lekin balans 0 dan pastga tushmaydi", async () => {
    const { gid, ali, vali, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    const session = await AttendanceSession.findById(data!.sessionId);

    actAs(sessionFor(ali));
    const marked = await actions.markAttendanceAction({ code: session!.currentCode });
    expect(marked.data?.coinsEarned).toBe(10);
    expect(await coinsOf(ali._id)).toEqual([10, 10]);

    actAs(sessionFor(await User.findOne({ login: "ustoz" }).orFail()));
    setNow("18:05"); // dars tugagan
    await actions.closeAttendanceSessionAction(data!.sessionId);

    expect(await coinsOf(vali._id)).toEqual([0, 0]); // 3 coini bor edi — faqat 3 tasi olindi
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
    const closed = await AttendanceSession.findById(data!.sessionId).lean();
    expect(closed?.summary).toMatchObject({ totalPresent: 1, totalAbsent: 2 });
    expect(closed?.finalizedAt).toBeTruthy();
  });

  it("kelmagan → sababli aynan olingan miqdorni qaytaradi; qayta bosish yig'ilmaydi", async () => {
    const { gid, vali, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    setNow("18:05");
    await actions.closeAttendanceSessionAction(data!.sessionId);
    const sid = data!.sessionId;
    const set = (studentId: unknown, status: "present" | "late" | "excused" | "absent") =>
      actions.manualUpdateAttendanceAction({ sessionId: sid, studentId: String(studentId), status });

    await set(vali._id, "excused");
    expect(await coinsOf(vali._id)).toEqual([3, 3]); // 10 emas, olingan 3 qaytdi
    await set(guli._id, "excused");
    expect(await coinsOf(guli._id)).toEqual([20, 20]);

    await set(guli._id, "present");
    expect(await coinsOf(guli._id)).toEqual([30, 30]);
    await set(guli._id, "late");
    expect(await coinsOf(guli._id)).toEqual([25, 25]);
    await set(guli._id, "late"); // o'zgarmagan holat — coin qimirlamaydi
    expect(await coinsOf(guli._id)).toEqual([25, 25]);
    // "Sababli" qilinganda jarima bekor bo'lgan — qayta "kelmagan" yana oydagi 1-jarima (−10)
    await set(guli._id, "absent"); // +5 qaytariladi va −10 jarima
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
    await set(guli._id, "absent");
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
  });

  it("do'konda sarflangan balans alohida hisoblanadi", async () => {
    const { gid, guli } = await setup();
    await User.updateOne({ _id: guli._id }, { $set: { spendableBalance: 2 } }); // reyting 20, balans 2
    const { data } = await actions.startAttendanceSessionAction(gid);
    setNow("18:05");
    await actions.closeAttendanceSessionAction(data!.sessionId);
    expect(await coinsOf(guli._id)).toEqual([10, 0]);

    await actions.manualUpdateAttendanceAction({ sessionId: data!.sessionId, studentId: guli._id.toString(), status: "excused" });
    expect(await coinsOf(guli._id)).toEqual([20, 2]);
  });

  it("eski (qoidasiz) sessiya o'z davridagi hisobda qoladi", async () => {
    const { group, mentor, guli } = await setup();
    const old = await AttendanceSession.create({
      groupId: group._id, mentorId: mentor._id, date: at("16:30", "05"), startTime: at("16:30", "05"),
      status: "closed", currentCode: "OLDOLD", currentToken: "old-token", defaultCoinsReward: 10,
    });
    const set = (status: "present" | "absent") =>
      actions.manualUpdateAttendanceAction({ sessionId: old._id.toString(), studentId: guli._id.toString(), status });
    await set("present");
    expect(await coinsOf(guli._id)).toEqual([30, 30]);
    await set("absent"); // eski qoidada jarima yo'q
    expect(await coinsOf(guli._id)).toEqual([20, 20]);
  });
});

describe("davomat: eski darsni yangi qoidaga o'tkazish", () => {
  it("kelgan +10 o'zgarmaydi, kelmagan 0 → −10; ikkinchi marta o'tkazib bo'lmaydi", async () => {
    const { group, mentor, ali, guli } = await setup({ ali: 10, vali: 3, guli: 20 });
    const old = await AttendanceSession.create({
      groupId: group._id, mentorId: mentor._id, date: at("16:30", "05"), startTime: at("16:30", "05"),
      status: "closed", currentCode: "OLDOLD", currentToken: "old-token-2", defaultCoinsReward: 10,
    });
    await AttendanceRecord.create({ sessionId: old._id, studentId: ali._id, groupId: group._id, status: "present", method: "code", coinsAwarded: 10 });
    await AttendanceRecord.create({ sessionId: old._id, studentId: guli._id, groupId: group._id, status: "absent", method: "manual", coinsAwarded: 0 });

    const res = await actions.convertAttendanceRulesAction(old._id.toString());
    expect(res.data).toEqual({ changed: 1 });
    expect(await coinsOf(ali._id)).toEqual([10, 10]);
    expect(await coinsOf(guli._id)).toEqual([10, 10]);

    expect((await actions.convertAttendanceRulesAction(old._id.toString())).success).toBe(false);
    expect(await coinsOf(ali._id)).toEqual([10, 10]);

    // Endi yangi qoida ishlaydi: kelmagan → sababli jarimani qaytaradi
    await actions.manualUpdateAttendanceAction({ sessionId: old._id.toString(), studentId: guli._id.toString(), status: "excused" });
    expect(await coinsOf(guli._id)).toEqual([20, 20]);
  });
});

describe("davomat: qo'lda kiritish", () => {
  it("faqat jadvaldagi dars kuniga, kuniga bitta", async () => {
    const { gid } = await setup();
    setNow("20:00");
    expect((await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-06" })).success).toBe(false); // seshanba
    expect((await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-09" })).success).toBe(false); // kelajak

    const first = await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-05" });
    expect(first.success).toBe(true);
    const again = await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-05" });
    expect(again.data?.sessionId).toBe(first.data?.sessionId);
    expect(await AttendanceSession.countDocuments()).toBe(1);
  });

  it("bugungi dars boshlanmaguncha kiritib bo'lmaydi", async () => {
    const { gid } = await setup();
    setNow("10:00");
    expect((await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-07" })).success).toBe(false);
  });

  it("jarima faqat yakunlangandan keyin qo'llanadi", async () => {
    const { gid, ali, guli } = await setup();
    setNow("20:00");
    const { data } = await actions.createManualSessionAction({ groupId: gid, dateKey: "2026-10-05" });
    const sid = data!.sessionId;
    expect(await coinsOf(guli._id)).toEqual([20, 20]); // hali jarima yo'q

    await actions.manualUpdateAttendanceAction({ sessionId: sid, studentId: ali._id.toString(), status: "present" });
    expect(await coinsOf(ali._id)).toEqual([10, 10]);

    expect((await actions.finalizeAttendanceSessionAction(sid)).success).toBe(true);
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
    expect(await coinsOf(ali._id)).toEqual([10, 10]);

    // Ikkinchi marta yakunlash hech narsani o'zgartirmaydi
    await actions.finalizeAttendanceSessionAction(sid);
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
  });
});

describe("davomat: o'chirish va avtomatik yopilish", () => {
  it("o'chirilganda barcha coinlar qaytadi va yozuvlar yo'qoladi", async () => {
    const { gid, ali, vali, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    await actions.manualUpdateAttendanceAction({ sessionId: data!.sessionId, studentId: ali._id.toString(), status: "present" });
    setNow("18:05");
    await actions.closeAttendanceSessionAction(data!.sessionId);
    expect(await coinsOf(ali._id)).toEqual([10, 10]);

    const res = await actions.deleteAttendanceSessionAction(data!.sessionId);
    expect(res.success).toBe(true);
    expect(await coinsOf(ali._id)).toEqual([0, 0]);
    expect(await coinsOf(vali._id)).toEqual([3, 3]);
    expect(await coinsOf(guli._id)).toEqual([20, 20]);
    expect(await AttendanceSession.countDocuments()).toBe(0);
    expect(await AttendanceRecord.countDocuments()).toBe(0);
    // Tarix saqlanadi: har bir harakat va uning qaytarilishi
    expect(await CoinLedger.countDocuments({ studentId: guli._id })).toBe(2);

    // O'chirilgach shu kunga yana ochish mumkin (dars vaqtida)
    setNow("16:50");
    expect((await actions.startAttendanceSessionAction(gid)).success).toBe(true);
  });

  it("o'quvchi davomatni o'chira olmaydi", async () => {
    const { gid, ali } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    actAs(sessionFor(ali));
    await expect(actions.deleteAttendanceSessionAction(data!.sessionId)).rejects.toThrow();
    expect(await AttendanceSession.countDocuments()).toBe(1);
  });

  it("yopish unutilgan sessiya dars tugagach avtomatik yopiladi", async () => {
    const { gid, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);

    expect(await closeExpiredSessions(at("18:20"))).toBe(0); // 30 daqiqa hali o'tmagan
    expect(await closeExpiredSessions(at("18:31"))).toBe(1);
    const s = await AttendanceSession.findById(data!.sessionId).lean();
    expect(s?.status).toBe("closed");
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
  });
});

describe("davomat: jarima dars tugagach", () => {
  it("dars boshida yopilgan sessiyada jarima darhol olinmaydi; kechikkan faqat +5 oladi; dars tugagach qolganlardan −10", async () => {
    const { gid, vali, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    const sid = data!.sessionId;

    setNow("16:45");
    await actions.closeAttendanceSessionAction(sid);
    const early = await AttendanceSession.findById(sid).lean();
    expect(early?.status).toBe("closed");
    expect(early?.finalizedAt).toBeNull();
    // Belgilanmaganlar "kelmagan" bo'ldi, lekin coin olinmadi
    expect(await AttendanceRecord.countDocuments({ sessionId: sid, status: "absent" })).toBe(3);
    expect(await coinsOf(guli._id)).toEqual([20, 20]);
    expect((await actions.getAttendanceSessionDetail(sid))?.session.penaltyAt).toBe(at("18:00").toISOString());

    // Dars o'rtasida kelgan o'quvchi
    setNow("17:10");
    await actions.manualUpdateAttendanceAction({ sessionId: sid, studentId: guli._id.toString(), status: "late" });
    expect(await coinsOf(guli._id)).toEqual([25, 25]);
    expect(await CoinLedger.countDocuments({ studentId: guli._id, amount: { $lt: 0 } })).toBe(0);

    // Dars tugashidan oldin cron jarima qo'llamaydi, tugagach qo'llaydi
    await closeExpiredSessions(at("17:59"));
    expect(await coinsOf(vali._id)).toEqual([3, 3]);
    await closeExpiredSessions(at("18:00"));
    expect(await coinsOf(vali._id)).toEqual([0, 0]);
    expect(await coinsOf(guli._id)).toEqual([25, 25]);
    expect((await AttendanceSession.findById(sid).lean())?.finalizedAt).toBeTruthy();
    expect((await actions.getAttendanceSessionDetail(sid))?.session.penaltyAt).toBeNull();

  });

  it("mentor dars tugashini kutmay yakunlay oladi", async () => {
    const { gid, guli } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    await actions.closeAttendanceSessionAction(data!.sessionId);
    expect(await coinsOf(guli._id)).toEqual([20, 20]);
    expect((await actions.finalizeAttendanceSessionAction(data!.sessionId)).success).toBe(true);
    expect(await coinsOf(guli._id)).toEqual([10, 10]);
  });

  it("kelmaganlarni birdan sababli qilish; sababli o'quvchi keyin kelsa QR bilan 'kelgan' bo'ladi", async () => {
    const { gid, mentor, ali, vali, guli } = await setup();
    const other = await Group.create({ name: "9-B", grade: 9 });
    const stranger = await User.create({ login: "begona", fullName: "Begona", role: "student", passwordHash: "x", groupId: other._id, totalCoins: 10, spendableBalance: 10 });
    const { data } = await actions.startAttendanceSessionAction(gid);
    const sid = data!.sessionId;

    const ids = [vali._id.toString(), guli._id.toString(), stranger._id.toString()];
    // Sababsiz "sababli" qilib bo'lmaydi
    for (const notes of [undefined, "", "  a "]) {
      const refused = await actions.bulkSetAttendanceStatusAction({ sessionId: sid, studentIds: ids, status: "excused", notes });
      expect(refused).toMatchObject({ success: false, message: "Sababini yozing" });
    }
    expect(await AttendanceRecord.countDocuments({ sessionId: sid, status: "excused" })).toBe(0);

    const res = await actions.bulkSetAttendanceStatusAction({ sessionId: sid, studentIds: ids, status: "excused", notes: " Kasal " });
    expect(res.success).toBe(true);
    expect((await AttendanceRecord.findOne({ sessionId: sid, studentId: vali._id }).lean())?.notes).toBe("Kasal");
    expect(res.data?.changed).toBe(2); // boshqa guruh o'quvchisi o'tkazib yuboriladi
    expect(await AttendanceRecord.countDocuments({ studentId: stranger._id })).toBe(0);

    // Projektor: sababli o'quvchilar "kelganlar" emas
    const projector = await actions.getAttendanceSessionForProjector(sid);
    expect(projector?.absentStudents.map((s) => s.login)).toEqual(["ali"]);
    expect(projector?.lessonEndsAt).toBe(at("18:00").toISOString());

    // Guli kelib qoldi va kod kiritdi
    const session = await AttendanceSession.findById(sid).lean();
    actAs(sessionFor(guli));
    const marked = await actions.markAttendanceAction({ code: session!.currentCode });
    expect(marked.success).toBe(true);
    expect(await coinsOf(guli._id)).toEqual([30, 30]);
    expect((await actions.markAttendanceAction({ code: session!.currentCode })).success).toBe(false);

    actAs(sessionFor(mentor));
    setNow("18:05");
    await actions.closeAttendanceSessionAction(sid);
    expect(await coinsOf(vali._id)).toEqual([3, 3]); // sababli — jarima yo'q
    expect(await AttendanceRecord.findOne({ sessionId: sid, studentId: ali._id }).lean()).toMatchObject({ status: "absent" });
    expect(await AttendanceSession.findById(sid).lean()).toMatchObject({ summary: { totalPresent: 1, totalExcused: 1, totalAbsent: 1 } });

    actAs(sessionFor(vali));
    await expect(actions.bulkSetAttendanceStatusAction({ sessionId: sid, studentIds: [ali._id.toString()], status: "excused", notes: "Kasal" })).rejects.toThrow();
  });
});

describe("davomat: o'chirilgan o'quvchi", () => {
  it("davomat paytida o'chirilgan o'quvchining yozuvi ekranni buzmaydi", async () => {
    const { gid, ali, vali } = await setup();
    const started = await actions.startAttendanceSessionAction(gid);
    const sessionId = String(started.data?.sessionId ?? (await AttendanceSession.findOne())!._id);
    await AttendanceRecord.create([
      { sessionId, studentId: ali._id, groupId: gid, status: "present", method: "code", markedAt: new Date() },
      { sessionId, studentId: vali._id, groupId: gid, status: "present", method: "code", markedAt: new Date() },
    ]);
    await User.deleteOne({ _id: ali._id });

    const projector = await actions.getAttendanceSessionForProjector(sessionId);
    expect(projector?.records).toHaveLength(1);
    expect(projector?.records.every((r: { studentId: unknown }) => r.studentId)).toBe(true);
    expect(projector?.totalStudents).toBe(2);

    const detail = await actions.getAttendanceSessionDetail(sessionId);
    expect(detail?.roster.map((r) => r.login).sort()).toEqual(["guli", "vali"]);
  });
});
