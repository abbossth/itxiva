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
const { Lesson } = await import("@/lib/db/models/lesson.model");
const { HomeworkSubmission } = await import("@/lib/db/models/homework-submission.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { Penalty } = await import("@/lib/db/models/penalty.model");
const attendance = await import("@/actions/attendance.actions");
const penaltyActions = await import("@/actions/penalty.actions");
const { applyMissedHomeworkPenalties } = await import("@/lib/homework-penalties");
const { penaltyAmount } = await import("@/lib/penalty-ladder");

// Guruh darsi: Du-Chor-Ju 16:30–18:00 (Toshkent)
const at = (date: string, time = "20:00") => new Date(`${date}T${time}:00+05:00`);

async function setup(balance = 200) {
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  const group = await Group.create({ name: "9-A", grade: 9, schedule: { days: [1, 3, 5], startTime: "16:30", endTime: "18:00" } });
  const mk = (login: string, coins: number) =>
    User.create({
      login,
      fullName: login,
      role: "student",
      passwordHash: "x",
      groupId: group._id,
      totalCoins: coins,
      spendableBalance: coins,
      createdAt: at("2026-09-01"),
    });
  const [guli, ali] = await Promise.all([mk("guli", balance), mk("ali", 0)]);
  actAs(sessionFor(mentor));
  return { mentor, group, guli, ali, gid: group._id.toString() };
}

const coinsOf = async (id: unknown) => {
  const u = await User.findById(id).lean();
  return [u?.totalCoins, u?.spendableBalance];
};

/** Shu kungi darsni qo'lda kiritadi, `present` dagilarni "kelgan" qiladi va yakunlaydi (qolganlar — sababsiz) */
async function lessonDay(gid: string, dateKey: string, present: string[] = []) {
  vi.setSystemTime(at(dateKey));
  const { data } = await attendance.createManualSessionAction({ groupId: gid, dateKey });
  const sid = data!.sessionId;
  for (const studentId of present) {
    await attendance.manualUpdateAttendanceAction({ sessionId: sid, studentId, status: "present" });
  }
  expect((await attendance.finalizeAttendanceSessionAction(sid)).success).toBe(true);
  return sid;
}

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
});
afterEach(() => vi.useRealTimers());

describe("jarima zinapoyasi", () => {
  it("1-marta −10, 2-marta −30, keyin har safar −50", () => {
    expect([1, 2, 3, 4, 7].map(penaltyAmount)).toEqual([10, 30, 50, 50, 50]);
  });
});

describe("sababsiz dars qoldirish", () => {
  it("bir oy ichida jarima oshib boradi va har biri alohida yoziladi", async () => {
    const { gid, guli } = await setup();
    const balances: number[] = [];
    for (const day of ["2026-10-05", "2026-10-07", "2026-10-09", "2026-10-12"]) {
      await lessonDay(gid, day);
      balances.push((await coinsOf(guli._id))[1]!);
    }
    expect(balances).toEqual([190, 160, 110, 60]);

    const penalties = await Penalty.find({ studentId: guli._id }).sort({ no: 1 }).lean();
    expect(penalties.map((p) => [p.no, p.wanted, p.applied, p.monthKey])).toEqual([
      [1, 10, 10, "2026-10"],
      [2, 30, 30, "2026-10"],
      [3, 50, 50, "2026-10"],
      [4, 50, 50, "2026-10"],
    ]);
    expect(penalties[1].reason).toBe("Darsga sababsiz kelmagani uchun (oktabrda 2-marta)");
    expect(await CoinLedger.countDocuments({ studentId: guli._id, type: "penalty" })).toBe(4);
  });

  it("kelgan +10 oladi va jarima hisobiga kirmaydi", async () => {
    const { gid, guli } = await setup();
    await lessonDay(gid, "2026-10-05", [guli._id.toString()]);
    expect(await coinsOf(guli._id)).toEqual([210, 210]);
    await lessonDay(gid, "2026-10-07");
    expect(await coinsOf(guli._id)).toEqual([200, 200]); // oydagi birinchi sababsiz — −10
  });

  it("yangi oyda hisob qaytadan boshlanadi", async () => {
    const { gid, guli } = await setup();
    await lessonDay(gid, "2026-10-28");
    await lessonDay(gid, "2026-10-30");
    expect(await coinsOf(guli._id)).toEqual([160, 160]);
    await lessonDay(gid, "2026-11-02");
    expect(await coinsOf(guli._id)).toEqual([150, 150]);
    expect((await Penalty.findOne({ studentId: guli._id, monthKey: "2026-11" }).lean())?.no).toBe(1);
  });

  it("'sababli' qilinsa coin qaytadi va jarima o'chadi; keyingi jarimalar o'z tartibida qoladi", async () => {
    const { gid, guli } = await setup();
    const first = await lessonDay(gid, "2026-10-05");
    await lessonDay(gid, "2026-10-07");
    expect(await coinsOf(guli._id)).toEqual([160, 160]);

    await attendance.manualUpdateAttendanceAction({ sessionId: first, studentId: guli._id.toString(), status: "excused" });
    expect(await coinsOf(guli._id)).toEqual([170, 170]);
    expect(await Penalty.countDocuments({ studentId: guli._id })).toBe(1);

    // Oyda endi bitta jarima bor — keyingisi 2-marta (−30)
    await lessonDay(gid, "2026-10-09");
    expect(await coinsOf(guli._id)).toEqual([140, 140]);
  });

  it("balans yetmasa borini oladi, 0 dan pastga tushmaydi", async () => {
    const { gid, guli } = await setup(15);
    await lessonDay(gid, "2026-10-05");
    await lessonDay(gid, "2026-10-07");
    expect(await coinsOf(guli._id)).toEqual([0, 0]);
    const second = await Penalty.findOne({ studentId: guli._id, no: 2 }).lean();
    expect(second).toMatchObject({ wanted: 30, applied: 5 });
  });

  it("o'chirilgan dars jarimasi ham o'chadi", async () => {
    const { gid, guli } = await setup();
    const sid = await lessonDay(gid, "2026-10-05");
    expect((await attendance.deleteAttendanceSessionAction(sid)).success).toBe(true);
    expect(await coinsOf(guli._id)).toEqual([200, 200]);
    expect(await Penalty.countDocuments()).toBe(0);
  });
});

describe("jarima XP ga tegmaydi (faqat coin)", () => {
  const xpOf = async (id: unknown) => (await User.findById(id).lean())?.xp ?? 0;

  it("sababsiz qoldirish: faqat coin olinadi, XP o'zgarmaydi; kelgan deb tuzatilsa mukofot XP beriladi", async () => {
    const { gid, guli, ali } = await setup();
    await User.updateOne({ _id: guli._id }, { $set: { xp: 100 } });
    await User.updateOne({ _id: ali._id }, { $set: { xp: 4 } });
    const first = await lessonDay(gid, "2026-10-05");
    expect(await xpOf(guli._id)).toBe(100);
    expect(await xpOf(ali._id)).toBe(4);
    await lessonDay(gid, "2026-10-07");
    expect(await xpOf(guli._id)).toBe(100);
    await attendance.manualUpdateAttendanceAction({ sessionId: first, studentId: guli._id.toString(), status: "excused" });
    expect(await xpOf(guli._id)).toBe(100);
    // Kelgan deb tuzatilsa: mukofot XP beriladi
    await attendance.manualUpdateAttendanceAction({ sessionId: first, studentId: guli._id.toString(), status: "present" });
    expect(await xpOf(guli._id)).toBe(110);
    const ledger = await CoinLedger.find({ studentId: guli._id, type: "penalty" }).lean();
    expect(ledger.length).toBeGreaterThan(0);
    expect(ledger.every((l) => (l.xp ?? 0) === 0)).toBe(true);
  });

  it("uyga vazifa jarimasi: doimiy 20 coin, XP olinmaydi", async () => {
    const { group, guli } = await setup();
    await User.updateOne({ _id: guli._id }, { $set: { xp: 25 } });
    await Lesson.create({
      groupId: group._id,
      quarter: 2,
      order: 1,
      title: "CSS",
      isPublished: true,
      homework: { isEnabled: true, instructions: "x", attachments: [], dueAt: at("2026-11-11", "16:30"), coinsReward: 20 },
    });
    await applyMissedHomeworkPenalties(at("2026-11-11", "16:35"));
    expect(await xpOf(guli._id)).toBe(25);
    expect((await CoinLedger.findOne({ studentId: guli._id, type: "penalty" }).lean())).toMatchObject({ xp: 0, amount: -20 });
  });
});

describe("topshirilmagan uyga vazifa", () => {
  async function homeworkLesson(groupId: import("mongoose").Types.ObjectId, dueAt: Date, title = "HTML") {
    return Lesson.create({
      groupId,
      quarter: 2,
      order: 1,
      title,
      isPublished: true,
      homework: { isEnabled: true, instructions: "Sahifa yarating", attachments: [], dueAt, coinsReward: 20 },
    });
  }

  it("muddat o'tgach topshirmaganlardan olinadi, topshirganlarga tegmaydi; takror ishlash bitta jarima", async () => {
    const { group, guli, ali } = await setup();
    await User.updateOne({ _id: ali._id }, { $set: { totalCoins: 50, spendableBalance: 50 } });
    const lesson = await homeworkLesson(group._id, at("2026-11-11", "16:30"));
    await HomeworkSubmission.create({ lessonId: lesson._id, groupId: group._id, studentId: ali._id, text: "Tayyor" });

    expect(await applyMissedHomeworkPenalties(at("2026-11-11", "16:00"))).toEqual({ lessons: 0, penalized: 0 }); // muddat hali o'tmagan
    expect(await applyMissedHomeworkPenalties(at("2026-11-11", "16:35"))).toEqual({ lessons: 1, penalized: 1 });
    expect(await coinsOf(guli._id)).toEqual([180, 180]);
    expect(await coinsOf(ali._id)).toEqual([50, 50]);

    expect(await applyMissedHomeworkPenalties(at("2026-11-11", "16:40"))).toEqual({ lessons: 0, penalized: 0 });
    expect(await coinsOf(guli._id)).toEqual([180, 180]);
    const p = await Penalty.findOne({ studentId: guli._id }).lean();
    expect(p).toMatchObject({ kind: "homework", no: 1, wanted: 20, applied: 20 });
    expect(p?.reason).toBe("«HTML» uyga vazifasi muddatida topshirilmagani uchun (noyabrda 1-marta)");
  });

  it("muddatdan keyin guruhga ko'chirilgan o'quvchiga bu vazifa uchun jarima (oylik ham) yo'q", async () => {
    const { mentor, group, guli, ali } = await setup();
    await User.updateOne({ _id: ali._id }, { $set: { totalCoins: 100, spendableBalance: 100 } });
    await homeworkLesson(group._id, at("2026-11-11", "16:30"));
    const { AuditLog } = await import("@/lib/db/models/audit-log.model");
    // Ali 15-noyabrda boshqa guruhdan ko'chirildi (newGroupId — satr ko'rinishida, moveStudentAction kabi)
    await AuditLog.create({ actorId: mentor._id, action: "MOVE_STUDENT", targetUserId: ali._id, details: { oldGroupId: null, newGroupId: group._id.toString() }, createdAt: at("2026-11-15", "10:00") });
    // Kech ishlagan cron (muddatdan keyin, ko'chirishdan keyin)
    expect(await applyMissedHomeworkPenalties(at("2026-11-16", "09:00"))).toEqual({ lessons: 1, penalized: 1 });
    expect(await coinsOf(ali._id)).toEqual([100, 100]);
    const { applyMonthlyHomeworkPenalties } = await import("@/lib/homework-penalties");
    await applyMonthlyHomeworkPenalties(at("2026-12-12", "09:00"));
    expect(await coinsOf(ali._id)).toEqual([100, 100]);
    expect(await Penalty.countDocuments({ studentId: guli._id })).toBe(2); // Guli guruhda edi: muddat + 1-oy
  });

  it("ilgari noto'g'ri yozilgan jarimalar: ko'chirilganniki topiladi va qaytariladi, guruhda bo'lganlarniki — yo'q", async () => {
    const { mentor, group, guli, ali } = await setup();
    await User.updateOne({ _id: ali._id }, { $set: { totalCoins: 100, spendableBalance: 100 } });
    const other = await Group.create({ name: "9-B", grade: 9 });
    const vali = await User.create({ login: "vali", fullName: "vali", role: "student", passwordHash: "x", groupId: group._id, totalCoins: 100, spendableBalance: 100, createdAt: at("2026-09-01") });
    const lesson = await homeworkLesson(group._id, at("2026-11-11", "16:30"));
    const { AuditLog } = await import("@/lib/db/models/audit-log.model");
    type Oid = import("mongoose").Types.ObjectId;
    const move = (who: Oid, from: Oid, to: Oid, when: Date) =>
      AuditLog.create({ actorId: mentor._id, action: "MOVE_STUDENT", targetUserId: who, details: { oldGroupId: from, newGroupId: String(to) }, createdAt: when });
    // Ali muddat paytida 9-B da edi, keyin ko'chirildi; Vali 9-A da edi, ketib, qaytib keldi
    await move(ali._id, other._id, group._id, at("2026-11-15", "10:00"));
    await move(vali._id, group._id, other._id, at("2026-11-15", "10:00"));
    await move(vali._id, other._id, group._id, at("2026-11-20", "10:00"));
    // Eski xato holat: hammaga jarima yozilgan (muddat + 1-oy)
    const hw = await import("@/lib/homework-penalties");
    const due = { _id: lesson._id, title: lesson.title, dueAt: at("2026-11-11", "16:30") };
    for (const u of [guli, ali, vali]) await hw.penalizeMissedHomework(u._id, due);
    await hw.penalizeMissedHomework(ali._id, { _id: hw.monthlyHomeworkRef(lesson._id, 1), title: lesson.title, dueAt: at("2026-12-11", "17:00") }, "oylik");
    expect(await coinsOf(ali._id)).toEqual([60, 60]);

    const found = await hw.findMovedHomeworkPenalties(at("2026-12-12", "09:00"));
    expect(found.map((f) => [f.studentName, f.monthly, f.amount])).toEqual([
      ["ali", false, 20],
      ["ali", true, 20],
    ]);

    actAs(sessionFor(mentor));
    const { refundMovedHomeworkPenaltiesAction } = await import("@/actions/coin-admin.actions");
    const r = await refundMovedHomeworkPenaltiesAction([...found.map((f) => f.penaltyId), "begona"]);
    expect(r).toMatchObject({ success: true, data: { refunded: 2, coins: 40 } });
    expect(await coinsOf(ali._id)).toEqual([100, 100]);
    expect(await coinsOf(vali._id)).toEqual([80, 80]);
    expect(await Penalty.countDocuments({ studentId: ali._id, voidedAt: { $ne: null } })).toBe(2);
    expect(await hw.findMovedHomeworkPenalties(at("2026-12-12", "09:00"))).toEqual([]);
    expect((await refundMovedHomeworkPenaltiesAction(found.map((f) => f.penaltyId))).success).toBe(false); // ikkinchi marta — hech narsa
  });

  it("vazifa jarimasi davomatdan alohida: har safar bir xil 20 coin (oy ichida oshmaydi)", async () => {
    const { gid, group, guli } = await setup();
    await lessonDay(gid, "2026-11-09"); // davomat: −10
    await homeworkLesson(group._id, at("2026-11-11", "16:30"), "HTML");
    await homeworkLesson(group._id, at("2026-11-13", "16:30"), "CSS");
    await applyMissedHomeworkPenalties(at("2026-11-14", "09:00"));
    // davomat −10, vazifa −20 va −20
    expect(await coinsOf(guli._id)).toEqual([150, 150]);
  });

  it("muddat uzaytirilsa yangi muddat o'tgach qayta tekshiriladi, lekin ikki marta olinmaydi", async () => {
    const { group, guli } = await setup();
    const lesson = await homeworkLesson(group._id, at("2026-11-11", "16:30"));
    await applyMissedHomeworkPenalties(at("2026-11-11", "17:00"));
    await Lesson.updateOne({ _id: lesson._id }, { $set: { "homework.dueAt": at("2026-11-12", "16:30") } });
    expect((await applyMissedHomeworkPenalties(at("2026-11-12", "17:00"))).lessons).toBe(1);
    expect(await coinsOf(guli._id)).toEqual([180, 180]);
  });

  it("qoida kuchga kirgunga qadar tugagan muddatlar va keyin qo'shilgan o'quvchilar jarimasiz", async () => {
    const { group, guli } = await setup();
    await homeworkLesson(group._id, at("2026-11-05", "16:30"), "Eski");
    const lesson = await homeworkLesson(group._id, at("2026-11-11", "16:30"), "Yangi");
    const late = await User.create({
      login: "yangi",
      fullName: "yangi",
      role: "student",
      passwordHash: "x",
      groupId: group._id,
      totalCoins: 40,
      spendableBalance: 40,
      createdAt: at("2026-11-12"),
    });
    await applyMissedHomeworkPenalties(at("2026-11-12", "10:00"));
    expect(await Penalty.countDocuments({ studentId: guli._id })).toBe(1);
    expect((await Penalty.findOne({ studentId: guli._id }).lean())?.refId.toString()).toBe(lesson._id.toString());
    expect(await coinsOf(late._id)).toEqual([40, 40]);
  });
});

describe("saytdagi jarima oynasi", () => {
  it("ko'rilmagan jarimalar bir marta ko'rsatiladi", async () => {
    const { gid, guli } = await setup();
    await lessonDay(gid, "2026-10-05");
    await lessonDay(gid, "2026-10-07");

    actAs(sessionFor(guli));
    const notice = await penaltyActions.getUnseenPenaltiesAction();
    expect(notice?.items.map((i) => i.applied)).toEqual([10, 30]);
    expect(notice).toMatchObject({ total: 40, balance: 160, next: { absence: 50 } });

    await penaltyActions.acknowledgePenaltiesAction(notice!.items.map((i) => i.id));
    expect(await penaltyActions.getUnseenPenaltiesAction()).toBeNull();
  });

  it("boshqa o'quvchining jarimasini ko'rilgan qilib bo'lmaydi", async () => {
    const { gid, guli, ali } = await setup();
    await lessonDay(gid, "2026-10-05");
    const ids = (await Penalty.find({ studentId: guli._id }).lean()).map((p) => p._id.toString());
    actAs(sessionFor(ali));
    await penaltyActions.acknowledgePenaltiesAction(ids);
    actAs(sessionFor(guli));
    expect((await penaltyActions.getUnseenPenaltiesAction())?.items).toHaveLength(1);
  });
});


describe("mentor jarimani qaytarsa — oy ichidagi sanoq ham qaytadi", () => {
  it("xato jarima bekor qilingach keyingi haqiqiy jarima birinchidek (−10) hisoblanadi", async () => {
    const { gid, guli, mentor } = await setup();
    await lessonDay(gid, "2026-10-05"); // 1-jarima: −10
    const wrong = (await CoinLedger.findOne({ studentId: guli._id, type: "penalty" }).lean())!;
    actAs(sessionFor(mentor));
    const admin = await import("@/actions/coin-admin.actions");
    expect((await admin.editCoinEntryAction({ entryId: wrong._id.toString(), coin: 0, xp: 0, reason: "Xato jarima" })).success).toBe(true);
    await lessonDay(gid, "2026-10-07"); // haqiqiy jarima — birinchi sifatida
    const real = await CoinLedger.find({ studentId: guli._id, type: "penalty", voidedAt: null }).lean();
    expect(real.map((l) => l.amount)).toEqual([-10]);
  });
});


describe("bir martalik tuzatish", () => {
  it("jarimada olingan XP qaytariladi; qaytarilgan jarima sanoqdan chiqadi; ikkinchi marta ishlamaydi", async () => {
    const { guli } = await setup();
    const { Penalty } = await import("@/lib/db/models/penalty.model");
    const { applyGamificationFixes } = await import("@/lib/gamification-fixes");
    await User.updateOne({ _id: guli._id }, { $set: { xp: 50 } });
    const ref = new (await import("mongoose")).default.Types.ObjectId();
    await CoinLedger.create({ studentId: guli._id, amount: -10, xp: -10, type: "penalty", description: "eski", referenceId: ref });
    await CoinLedger.create({ studentId: guli._id, amount: 0, xp: 0, type: "penalty", description: "qaytarilgan", referenceId: ref, voidedAt: new Date() });
    await Penalty.create({ studentId: guli._id, kind: "absence", refId: ref, monthKey: "2026-11", no: 1, wanted: 10, applied: 10, reason: "x" });
    // eski sukut (20) — 40 ga; mentor qo'ygan boshqa qiymat (30) — o'zgarmaydi
    const gid = String((await User.findById(guli._id).lean())!.groupId);
    const mkLesson = (order: number, coinsReward: number) =>
      Lesson.create({ groupId: gid, quarter: 1, order, title: `L${order}`, homework: { isEnabled: true, instructions: "x", attachments: [], dueAt: null, coinsReward } });
    const old20 = await mkLesson(91, 20);
    const own30 = await mkLesson(92, 30);
    const r = await applyGamificationFixes();
    expect(r).toMatchObject({ xpRestored: 1, penaltiesVoided: 1, homeworkRewards: 1 });
    expect((await Lesson.findById(old20._id).lean())?.homework?.coinsReward).toBe(40);
    expect((await Lesson.findById(own30._id).lean())?.homework?.coinsReward).toBe(30);
    expect((await User.findById(guli._id).lean())?.xp).toBe(60);
    expect((await Penalty.findOne({ refId: ref }).lean())?.voidedAt).toBeTruthy();
    expect(await applyGamificationFixes()).toBeNull();
  });
});
