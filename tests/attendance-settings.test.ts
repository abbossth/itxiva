import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";
import {
  DEFAULT_ATTENDANCE,
  checkInReward,
  parseAttendance,
  rulesFromSettings,
  type AttendanceSettings,
} from "@/lib/attendance/settings";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { AppSettings } = await import("@/lib/db/models/app-settings.model");
const { AttendanceSession } = await import("@/lib/db/models/attendance-session.model");
const { AttendanceRecord } = await import("@/lib/db/models/attendance-record.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const actions = await import("@/actions/attendance.actions");
const settingsActions = await import("@/actions/settings.actions");

// 2026-10-07 — chorshanba. Guruh darsi: Du-Chor-Ju 16:30–18:00 (Toshkent)
const at = (time: string, day = "07") => new Date(`2026-10-${day}T${time}:00+05:00`);
const setNow = (time: string, day?: string) => vi.setSystemTime(at(time, day));

describe("davomat sozlamalari: tekshiruv", () => {
  it("sukut: kelgan +50 coin, lekin XP kamroq (15)", () => {
    const s = parseAttendance(null);
    expect(s).toEqual(DEFAULT_ATTENDANCE);
    expect(s.presentXp).toBeLessThan(s.present);
    expect(rulesFromSettings(s)).toMatchObject({ present: 50, presentXp: 15, late: 20, lateXp: 5, absent: -50, ladder: [50, 100] });
  });

  it("noto'g'ri qiymatlar chegaralanadi, bosqichlar tartiblanadi va takrorlari olib tashlanadi", () => {
    const s = parseAttendance({
      present: -5,
      presentXp: "7",
      late: 99999,
      ladder: [80, 30],
      tiers: [
        { untilMin: 10, coins: 40, xp: 5 },
        { untilMin: 2, coins: 70, xp: 9 },
        { untilMin: 10, coins: 1, xp: 1 },
        { untilMin: "x", coins: 1, xp: 1 },
      ],
      boostMultiplier: 7,
    });
    expect(s.present).toBe(0);
    expect(s.presentXp).toBe(7);
    expect(s.late).toBe(1000);
    // Zinapoya kamaymaydi
    expect(s.ladder).toEqual([80, 80]);
    expect(s.tiers).toEqual([
      { untilMin: 2, coins: 70, xp: 9 },
      { untilMin: 10, coins: 40, xp: 5 },
    ]);
    expect(s.boostMultiplier).toBe(2);
  });

  it("aksiya davrida kelgan/kechikkan coini ko'payadi, XP va jarima o'zgarmaydi", () => {
    const s: AttendanceSettings = {
      ...DEFAULT_ATTENDANCE,
      tiers: [{ untilMin: 5, coins: 60, xp: 20 }],
      boostFrom: "2026-10-01T00:00:00.000Z",
      boostUntil: "2026-10-10T00:00:00.000Z",
      boostMultiplier: 2,
    };
    expect(rulesFromSettings(s, new Date("2026-10-05T10:00:00Z"))).toMatchObject({
      present: 100,
      late: 40,
      presentXp: 15,
      absent: -50,
      boost: 2,
      tiers: [{ untilMin: 5, coins: 120, xp: 20 }],
    });
    expect(rulesFromSettings(s, new Date("2026-10-12T10:00:00Z"))).toMatchObject({ present: 50, boost: 1 });
  });

  it("kelish vaqtiga qarab: bosqichlar, keyin oddiy kelgan, chegaradan keyin kechikkan", () => {
    const rules = rulesFromSettings({
      ...DEFAULT_ATTENDANCE,
      lateAfterMin: 15,
      tiers: [
        { untilMin: 1, coins: 70, xp: 20 },
        { untilMin: 5, coins: 60, xp: 18 },
      ],
    });
    const start = at("16:30");
    const r = (time: string) => checkInReward(rules, start, at(time));
    expect(r("16:20")).toMatchObject({ status: "present", coins: 70, xp: 20, minutes: 0 });
    expect(r("16:30")).toMatchObject({ status: "present", coins: 70 });
    expect(r("16:33")).toMatchObject({ status: "present", coins: 60, xp: 18 });
    expect(r("16:40")).toMatchObject({ status: "present", coins: 50, xp: 15 });
    expect(r("16:45")).toMatchObject({ status: "late", coins: 20, xp: 5 });
    // Dars boshlanishi noma'lum — oddiy kelgan
    expect(checkInReward(rules, null, at("17:30"))).toMatchObject({ status: "present", coins: 50 });
  });
});

describe("davomat sozlamalari: darsda", () => {
  beforeAll(startDb);
  afterAll(stopDb);
  beforeEach(async () => {
    await clearDb();
    vi.useFakeTimers({ toFake: ["Date"] });
    setNow("16:25");
  });
  afterEach(() => vi.useRealTimers());

  async function setup() {
    const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
    const group = await Group.create({ name: "9-A", grade: 9, schedule: { days: [1, 3, 5], startTime: "16:30", endTime: "18:00" } });
    const mk = (login: string) => User.create({ login, fullName: login, role: "student", passwordHash: "x", groupId: group._id });
    const [ali, vali, guli] = await Promise.all([mk("ali"), mk("vali"), mk("guli")]);
    actAs(sessionFor(mentor));
    return { mentor, ali, vali, guli, gid: group._id.toString() };
  }
  const stateOf = async (id: unknown) => {
    const u = await User.findById(id).lean();
    return { coins: u?.spendableBalance, xp: u?.xp ?? 0 };
  };

  it("ustoz sozlagan coin/XP va vaqt bosqichlari QR davomatida qo'llanadi", async () => {
    const { mentor, ali, vali, guli, gid } = await setup();
    const saved = await settingsActions.updateAttendanceSettingsAction({
      ...DEFAULT_ATTENDANCE,
      present: 40,
      presentXp: 8,
      late: 10,
      lateXp: 2,
      lateAfterMin: 10,
      tiers: [{ untilMin: 3, coins: 60, xp: 12 }],
    });
    expect(saved.success).toBe(true);

    const { data } = await actions.startAttendanceSessionAction(gid);
    const session = await AttendanceSession.findById(data!.sessionId).orFail();
    expect(session.coinRules).toMatchObject({ present: 40, presentXp: 8, lateAfterMin: 10 });

    // Dars boshlanishidan oldin — 1-bosqich
    actAs(sessionFor(ali));
    expect((await actions.markAttendanceAction({ code: session.currentCode })).data?.coinsEarned).toBe(60);
    expect(await stateOf(ali._id)).toEqual({ coins: 60, xp: 12 });

    // 16:35 — bosqichdan keyin, kechikishgacha: oddiy kelgan
    setNow("16:35");
    actAs(sessionFor(vali));
    expect((await actions.markAttendanceAction({ code: session.currentCode })).data?.coinsEarned).toBe(40);
    expect(await stateOf(vali._id)).toEqual({ coins: 40, xp: 8 });

    // 16:45 — avtomatik kechikkan
    setNow("16:45");
    actAs(sessionFor(guli));
    const late = await actions.markAttendanceAction({ code: session.currentCode });
    expect(late.data?.coinsEarned).toBe(10);
    expect(late.message).toContain("Kechikib");
    expect(await stateOf(guli._id)).toEqual({ coins: 10, xp: 2 });
    expect((await AttendanceRecord.findOne({ studentId: guli._id }).lean())?.status).toBe("late");
    expect((await AttendanceSession.findById(session._id).lean())?.summary).toMatchObject({ totalPresent: 2, totalLate: 1 });

    // Ustoz kechikkanni "kelgan" qilsa — oddiy kelgan coini; erta kelganni kechikkan qilib qaytarsa — yana o'z mukofoti
    actAs(sessionFor(mentor));
    const set = (studentId: unknown, status: "present" | "late") =>
      actions.manualUpdateAttendanceAction({ sessionId: session._id.toString(), studentId: String(studentId), status });
    await set(guli._id, "present");
    expect(await stateOf(guli._id)).toEqual({ coins: 40, xp: 8 });
    await set(ali._id, "late");
    expect(await stateOf(ali._id)).toEqual({ coins: 10, xp: 2 });
    await set(ali._id, "present");
    expect(await stateOf(ali._id)).toEqual({ coins: 60, xp: 12 });

    // Ledger XP yig'indisi foydalanuvchi XP siga teng
    const ledgerXp = await CoinLedger.aggregate([{ $match: { studentId: ali._id } }, { $group: { _id: null, xp: { $sum: "$xp" } } }]);
    expect(ledgerXp[0].xp).toBe(12);
  });

  it("sozlama o'zgarsa ochiq dars o'z qoidasida qoladi; ustoz zinapoyasi jarimada ishlatiladi", async () => {
    const { ali, vali, gid } = await setup();
    await User.updateOne({ _id: vali._id }, { $set: { spendableBalance: 500, totalCoins: 500 } });
    await settingsActions.updateAttendanceSettingsAction({ ...DEFAULT_ATTENDANCE, ladder: [30, 70] });
    const { data } = await actions.startAttendanceSessionAction(gid);
    const session = await AttendanceSession.findById(data!.sessionId).orFail();

    await settingsActions.updateAttendanceSettingsAction({ ...DEFAULT_ATTENDANCE, present: 5, ladder: [1, 2] });
    actAs(sessionFor(ali));
    expect((await actions.markAttendanceAction({ code: session.currentCode })).data?.coinsEarned).toBe(50);

    actAs(sessionFor(await User.findOne({ login: "ustoz" }).orFail()));
    setNow("18:05");
    await actions.closeAttendanceSessionAction(session._id.toString());
    expect((await stateOf(vali._id)).coins).toBe(470);
  });

  it("aksiya davrida ochilgan darsda coin ko'paytiriladi; o'quvchi oldindan qancha olishini ko'radi", async () => {
    const { ali, gid } = await setup();
    await AppSettings.create({
      key: "global",
      attendance: { ...DEFAULT_ATTENDANCE, boostFrom: at("00:00").toISOString(), boostUntil: at("23:59").toISOString(), boostMultiplier: 3 },
    });
    const { data } = await actions.startAttendanceSessionAction(gid);
    const session = await AttendanceSession.findById(data!.sessionId).orFail();

    actAs(sessionFor(ali));
    expect((await actions.getActiveAttendanceSessionForStudent())?.defaultCoinsReward).toBe(150);
    expect((await actions.markAttendanceAction({ code: session.currentCode })).data?.coinsEarned).toBe(150);
    expect(await stateOf(ali._id)).toEqual({ coins: 150, xp: 15 });
  });

  it("ustoz oldindan 'kelmagan' deb belgilagan o'quvchi ham davomatdan o'ta oladi", async () => {
    const { ali, gid } = await setup();
    const { data } = await actions.startAttendanceSessionAction(gid);
    const session = await AttendanceSession.findById(data!.sessionId).orFail();
    await actions.manualUpdateAttendanceAction({ sessionId: session._id.toString(), studentId: ali._id.toString(), status: "absent" });

    actAs(sessionFor(ali));
    expect((await actions.getActiveAttendanceSessionForStudent())?.hasMarked).toBe(false);
    expect((await actions.markAttendanceAction({ code: session.currentCode })).success).toBe(true);
    expect((await actions.getActiveAttendanceSessionForStudent())?.hasMarked).toBe(true);
  });
});
