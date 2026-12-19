import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const { CoinLedger } = await import("@/lib/db/models/coin-ledger.model");
const { PracticeAttempt, PracticeQuestion, PracticeProgress, PracticeMeta } = await import("@/lib/db/models/practice.model");
const { resetPracticeBankCache, syncPracticeBank } = await import("@/lib/practice/seed");
const { BANK } = await import("@/lib/practice/bank");
const actions = await import("@/actions/practice.actions");
const mentorActions = await import("@/actions/practice-mentor.actions");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  resetPracticeBankCache();
});

async function setup(grade = 8) {
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  const group = await Group.create({ name: `${grade}-A`, grade });
  const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", groupId: group._id });
  const vali = await User.create({ login: "vali", fullName: "Vali Aliyev", role: "student", passwordHash: "x", groupId: group._id });
  return { mentor, group, ali, vali };
}

/** Urinishdagi savolning to'g'ri (yoki ataylab xato) javobi — ko'rsatish tartibida */
async function answerFor(attemptId: string, index: number, correct = true): Promise<number | string> {
  const a = await PracticeAttempt.findById(attemptId).lean();
  const it = a!.items[index];
  const q = await PracticeQuestion.findById(it.questionId).lean();
  if (q!.type === "choice") {
    const shown = it.order.indexOf(q!.correctIndex);
    return correct ? shown : (shown + 1) % it.order.length;
  }
  return correct ? q!.answers[0] : "bilmayman-xato-javob";
}

async function solve(attemptId: string, correctCount: number) {
  const a = await PracticeAttempt.findById(attemptId).lean();
  for (let i = 0; i < a!.items.length; i++) {
    const r = await actions.answerPracticeAction(attemptId, i, await answerFor(attemptId, i, i < correctCount));
    expect(r.success, r.message).toBe(true);
  }
}

describe("savollar bankini bazaga yozish", () => {
  it("hamma savollar qo'shiladi, ikkinchi marta o'tkazib yuboriladi", async () => {
    const r1 = await syncPracticeBank();
    expect(r1.skipped).toBe(false);
    expect(await PracticeQuestion.countDocuments({ source: "bank", active: true })).toBe(BANK.length);
    const r2 = await syncPracticeBank();
    expect(r2.skipped).toBe(true);
  });

  it("mentor tahrirlagan savol bank yangilanganda ustidan yozilmaydi; koddan olingan savol nofaol bo'ladi", async () => {
    await syncPracticeBank();
    const q = await PracticeQuestion.findOne({ key: BANK[0].key }).lean();
    await mentorActionsAs(async () => {
      const r = await mentorActions.savePracticeQuestionAction(String(q!._id), {
        course: q!.course,
        topic: q!.topic,
        level: q!.level,
        type: "choice",
        prompt: "Mentor yozgan yangi matn",
        options: ["A", "B", "C"],
        correctIndex: 1,
        explanation: "Izoh",
      });
      expect(r.success, r.message).toBe(true);
    });
    // Koddan o'chirilgan bank savolini taqlid qilish
    await PracticeQuestion.create({ course: "cs8", topic: "os", level: 1, type: "text", prompt: "Eski savol", answers: ["x"], key: "cs8.os.old", source: "bank" });
    await PracticeMeta.updateOne({ key: "bank-hash" }, { $set: { value: "eski" } });
    const r = await syncPracticeBank();
    expect(r.skipped).toBe(false);
    const after = await PracticeQuestion.findById(q!._id).lean();
    expect(after!.prompt).toBe("Mentor yozgan yangi matn");
    expect(after!.correctIndex).toBe(1);
    expect(after!.edited).toBe(true);
    expect((await PracticeQuestion.findOne({ key: "cs8.os.old" }).lean())!.active).toBe(false);
    expect(await PracticeQuestion.countDocuments({ key: BANK[0].key })).toBe(1);
  });
});

let mentorSession: ReturnType<typeof sessionFor> | null = null;
async function mentorActionsAs<T>(fn: () => Promise<T>): Promise<T> {
  const prev = mentorSession;
  if (!mentorSession) {
    const m = (await User.findOne({ role: "mentor" })) ?? (await User.create({ login: "m2", fullName: "M", role: "mentor", passwordHash: "x" }));
    mentorSession = sessionFor(m);
  }
  actAs(mentorSession);
  try {
    return await fn();
  } finally {
    mentorSession = prev;
  }
}

describe("o'quvchi: bosqichlar", () => {
  it("guruh sinfiga mos kurs va bosh sahifa", async () => {
    const { ali } = await setup(9);
    actAs(sessionFor(ali));
    const hub = await actions.loadPracticeHub();
    expect(hub.state).toBe("ok");
    if (hub.state !== "ok") return;
    expect(hub.hub.course.id).toBe("py9");
    expect(hub.hub.totalQuestions).toBeGreaterThanOrEqual(500);
    expect(hub.hub.readiness).toBe(0);
    expect(hub.hub.next).toEqual({ topic: "intro", level: 1 });
  });

  it("guruhsiz yoki 7-sinf o'quvchisi — kurs yo'q", async () => {
    const s = await User.create({ login: "x", fullName: "X", role: "student", passwordHash: "x" });
    actAs(sessionFor(s));
    expect((await actions.loadPracticeHub()).state).toBe("no-course");
  });

  it("bosqichni yechish: yulduz, coin, keyingi daraja ochiladi; qayta yechsa coin takrorlanmaydi", async () => {
    const { ali } = await setup(8);
    actAs(sessionFor(ali));
    const locked = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 2 });
    expect(locked.success).toBe(false);

    const s = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 1 });
    expect(s.success, s.message).toBe(true);
    const id = s.data!.id;
    const view = await actions.loadPracticeAttempt(id);
    expect(view!.questions).toHaveLength(10);
    // Javoblar mijozga yuborilmaydi
    expect(view!.questions.every((q) => q.feedback === null)).toBe(true);
    expect(JSON.stringify(view)).not.toContain("correctIndex");

    await solve(id, 10);
    const fin = await actions.finishPracticeAction(id);
    expect(fin.success).toBe(true);
    expect(fin.data!.result!.stars).toBe(3);
    expect(fin.data!.result!.coins).toBe(6);
    expect((await User.findById(ali._id).lean())!.spendableBalance).toBe(6);
    expect(await CoinLedger.countDocuments({ studentId: ali._id, type: "practice" })).toBe(3);

    // Ikki marta yakunlash — mukofot bir marta
    const again = await actions.finishPracticeAction(id);
    expect(again.data!.result!.coins).toBe(6);
    expect((await User.findById(ali._id).lean())!.spendableBalance).toBe(6);

    // Qayta yechish — yangi yulduz yo'q, coin yo'q
    const s2 = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 1 });
    await solve(s2.data!.id, 10);
    const fin2 = await actions.finishPracticeAction(s2.data!.id);
    expect(fin2.data!.result!.coins).toBe(0);
    expect((await User.findById(ali._id).lean())!.spendableBalance).toBe(6);

    const l2 = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 2 });
    expect(l2.success, l2.message).toBe(true);
  });

  it("1 yulduzdan keyin 3 yulduz: faqat yangi yulduzlar uchun coin", async () => {
    const { ali } = await setup(8);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "os", level: 1 });
    await solve(s.data!.id, 6);
    const f = await actions.finishPracticeAction(s.data!.id);
    expect(f.data!.result!.stars).toBe(1);
    expect(f.data!.result!.coins).toBe(2);
    const s2 = await actions.startPracticeAction({ kind: "stage", topic: "os", level: 1 });
    await solve(s2.data!.id, 10);
    const f2 = await actions.finishPracticeAction(s2.data!.id);
    expect(f2.data!.result!.coins).toBe(4);
  });

  it("bir savolga ikki marta javob — bitta hisoblanadi, izoh qaytadi", async () => {
    const { ali } = await setup(9);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "operators", level: 1 });
    const id = s.data!.id;
    const good = await answerFor(id, 0, true);
    const [r1, r2] = await Promise.all([actions.answerPracticeAction(id, 0, good), actions.answerPracticeAction(id, 0, good)]);
    expect(r1.success && r2.success).toBe(true);
    expect([r1.data!.saved, r2.data!.saved].filter(Boolean)).toHaveLength(1);
    expect(r1.data!.feedback!.correct).toBe(true);
    expect((await PracticeAttempt.findById(id).lean())!.correctCount).toBe(1);
    expect(await PracticeProgress.countDocuments({ studentId: ali._id })).toBe(1);
  });

  it("xatolar takrorlash ro'yxatiga tushadi va tuzatilganda chiqadi", async () => {
    const { ali } = await setup(8);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "algo", level: 1 });
    await solve(s.data!.id, 7);
    await actions.finishPracticeAction(s.data!.id);
    const hub = await actions.loadPracticeHub();
    expect(hub.state === "ok" && hub.hub.dueCount).toBe(3);
    const r = await actions.startPracticeAction({ kind: "review" });
    expect(r.success, r.message).toBe(true);
    const items = (await PracticeAttempt.findById(r.data!.id).lean())!.items;
    expect(items).toHaveLength(3);
    await solve(r.data!.id, 3);
    await actions.finishPracticeAction(r.data!.id);
    const empty = await actions.startPracticeAction({ kind: "review" });
    expect(empty.success).toBe(false);
  });

  it("yangi mashq boshlanganda tugallanmagani yopiladi", async () => {
    const { ali } = await setup(8);
    actAs(sessionFor(ali));
    const a = await actions.startPracticeAction({ kind: "stage", topic: "files", level: 1 });
    const same = await actions.startPracticeAction({ kind: "stage", topic: "files", level: 1 });
    expect(same.data!.id).toBe(a.data!.id);
    await actions.answerPracticeAction(a.data!.id, 0, await answerFor(a.data!.id, 0));
    await actions.startPracticeAction({ kind: "mix" });
    const old = await PracticeAttempt.findById(a.data!.id).lean();
    expect(old!.status).toBe("finished");
    expect(old!.abandoned).toBe(true);
  });

  it("boshqa o'quvchining urinishini ko'ra olmaydi", async () => {
    const { ali, vali } = await setup(8);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 1 });
    actAs(sessionFor(vali));
    expect(await actions.loadPracticeAttempt(s.data!.id)).toBeNull();
    const r = await actions.answerPracticeAction(s.data!.id, 0, 0);
    expect(r.success).toBe(false);
  });
});

describe("o'quvchi: imtihon sinovi", () => {
  it("25 + 5 savol, izohlar faqat yakunda, ball 100 lik, o'tsa kuniga bir marta coin", async () => {
    const { ali } = await setup(11);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "exam" });
    expect(s.success, s.message).toBe(true);
    const id = s.data!.id;
    const a = await PracticeAttempt.findById(id).lean();
    expect(a!.items).toHaveLength(30);
    expect(a!.deadline).toBeTruthy();
    const qs = await PracticeQuestion.find({ _id: { $in: a!.items.map((i) => i.questionId) } }).lean();
    expect(qs.filter((q) => q.type === "text")).toHaveLength(5);
    expect(new Set(a!.items.map((i) => i.topic)).size).toBeGreaterThanOrEqual(10);

    // Javobni o'zgartirish mumkin, izoh berilmaydi
    const r = await actions.answerPracticeAction(id, 0, await answerFor(id, 0, false));
    expect(r.data!.feedback).toBeNull();
    await solve(id, 30);
    const view = await actions.loadPracticeAttempt(id);
    expect(view!.questions.every((q) => q.feedback === null)).toBe(true);

    const f = await actions.finishPracticeAction(id);
    expect(f.data!.result!.score).toBe(100);
    expect(f.data!.result!.passed).toBe(true);
    expect(f.data!.result!.coins).toBe(10);
    expect(f.data!.questions.every((q) => q.feedback !== null)).toBe(true);

    const s2 = await actions.startPracticeAction({ kind: "exam" });
    await solve(s2.data!.id, 30);
    const f2 = await actions.finishPracticeAction(s2.data!.id);
    // Imtihon sinovi coini kuniga bir marta; qolgani — tayyorlik bosqichi bonusi (30% — +100)
    const ledger = await CoinLedger.find({ studentId: ali._id }).lean();
    expect(ledger.filter((l) => String(l.idempotencyKey).startsWith("practice-exam:"))).toHaveLength(1);
    const ready = ledger.filter((l) => String(l.idempotencyKey).startsWith("exam-ready:")).reduce((n, l) => n + l.amount, 0);
    expect(f.data!.result!.coins + f2.data!.result!.coins).toBe(10 + ready);
  });

  it("vaqti tugagan imtihon avtomatik yakunlanadi va javob qabul qilinmaydi", async () => {
    const { ali } = await setup(9);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "exam" });
    const id = s.data!.id;
    await actions.answerPracticeAction(id, 0, await answerFor(id, 0, true));
    await PracticeAttempt.updateOne({ _id: id }, { $set: { deadline: new Date(Date.now() - 5 * 60_000) } });
    const r = await actions.answerPracticeAction(id, 1, await answerFor(id, 1, true));
    expect(r.data!.expired).toBe(true);
    const a = await PracticeAttempt.findById(id).lean();
    expect(a!.status).toBe("finished");
    expect(a!.score).toBe(3);
  });
});

describe("mentor", () => {
  it("guruh statistikasi va o'quvchi tafsiloti", async () => {
    const { mentor, group, ali } = await setup(8);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "hardware", level: 1 });
    await solve(s.data!.id, 8);
    await actions.finishPracticeAction(s.data!.id);

    actAs(sessionFor(mentor));
    const st = await mentorActions.loadPracticeGroupStats(String(group._id));
    expect(st.success, st.message).toBe(true);
    const row = st.data!.students.find((r) => r.id === String(ali._id))!;
    expect(row.seen).toBe(10);
    expect(row.accuracy).toBe(80);
    expect(row.stars).toBe(2);
    expect(row.week).toBe(10);
    expect(row.topics.hardware).toBe(80);
    expect(st.data!.summary.activeWeek).toBe(1);
    expect(st.data!.topicStats.find((t) => t.id === "hardware")!.accuracy).toBe(80);

    const d = await mentorActions.loadPracticeStudent(String(ali._id));
    expect(d.success, d.message).toBe(true);
    expect(d.data!.mistakes).toHaveLength(2);
    expect(d.data!.attempts[0].stars).toBe(2);

    const view = await mentorActions.loadPracticeAttemptForMentor(s.data!.id);
    expect(view.data!.studentName).toBe("Ali Valiyev");
    expect(view.data!.questions.every((q) => q.feedback)).toBe(true);

    const adv = await mentorActions.practiceGroupAdviceAction(String(group._id));
    expect(adv.success).toBe(true);
    expect(adv.data!.source).toBe("rules");
  });

  it("savollar: ro'yxat, qo'shish, tahrir, o'chirish; o'quvchi o'zgarishni ko'radi", async () => {
    const { mentor, ali } = await setup(8);
    actAs(sessionFor(mentor));
    const list = await mentorActions.listPracticeQuestions({ course: "cs8", topic: "git" });
    expect(list.success).toBe(true);
    expect(list.data!.rows.every((r) => r.topic === "git")).toBe(true);
    expect(list.data!.total).toBeGreaterThan(20);

    const bad = await mentorActions.savePracticeQuestionAction(null, { course: "cs8", topic: "git", level: 1, type: "choice", prompt: "Savol?", options: ["A", "A"], correctIndex: 0 });
    expect(bad.success).toBe(false);
    const created = await mentorActions.savePracticeQuestionAction(null, {
      course: "cs8",
      topic: "git",
      level: 1,
      type: "text",
      prompt: "Git'da o'zgarishlarni saqlash buyrug'i?",
      answers: ["git commit", "commit"],
      explanation: "git commit — snapshot",
    });
    expect(created.success, created.message).toBe(true);
    const search = await mentorActions.listPracticeQuestions({ course: "cs8", q: "saqlash buyrug'i", source: "mentor" });
    expect(search.data!.rows).toHaveLength(1);

    const bankQ = list.data!.rows[0];
    const del = await mentorActions.deletePracticeQuestionAction(bankQ.id);
    expect(del.data!.result).toBe("deactivated");
    const del2 = await mentorActions.deletePracticeQuestionAction(created.data!.id);
    expect(del2.data!.result).toBe("deleted");

    // Sozlamalar: coin o'chirilsa — yulduz uchun coin berilmaydi
    const set = await mentorActions.savePracticeSettingsAction({ coinsPerStar: 0 });
    expect(set.data!.coinsPerStar).toBe(0);
    actAs(sessionFor(ali));
    const s = await actions.startPracticeAction({ kind: "stage", topic: "web", level: 1 });
    await solve(s.data!.id, 10);
    const f = await actions.finishPracticeAction(s.data!.id);
    expect(f.data!.result!.coins).toBe(0);

    // Bo'lim yopilsa
    actAs(sessionFor(mentor));
    await mentorActions.savePracticeSettingsAction({ enabled: false });
    actAs(sessionFor(ali));
    expect((await actions.loadPracticeHub()).state).toBe("closed");
    expect((await actions.startPracticeAction({ kind: "mix" })).success).toBe(false);
  });

  it("o'quvchi mentor amallarini chaqira olmaydi", async () => {
    const { ali, group } = await setup(8);
    actAs(sessionFor(ali));
    await expect(mentorActions.loadPracticeGroupStats(String(group._id))).resolves.toMatchObject({ success: false });
    await expect(mentorActions.savePracticeSettingsAction({ enabled: false })).resolves.toMatchObject({ success: false });
    expect(mongoose.isValidObjectId(String(group._id))).toBe(true);
  });
});

describe("tayyorlik: faqat faol savollar", () => {
  it("hamma faol savol to'g'ri — 100%, bankdan olib tashlangan savoldagi eski xato pasaytirmaydi va takrorlashga to'sqinlik qilmaydi", async () => {
    const { ali } = await setup(8);
    await syncPracticeBank();
    const { getPracticeCourse } = await import("@/lib/practice/courses");
    const { topicStats } = await import("@/lib/practice/service");
    const { readiness } = await import("@/lib/practice/engine");
    const course = getPracticeCourse("cs8");
    // Har mavzudan 10 ta faol savol — hammasi to'g'ri
    const docs: Record<string, unknown>[] = [];
    for (const t of course.topics) {
      const qs = await PracticeQuestion.find({ course: "cs8", topic: t.id, active: true }).limit(10).select("_id").lean();
      for (const q of qs) docs.push({ studentId: ali._id, questionId: q._id, course: "cs8", topic: t.id, seen: 1, correct: 1, lastCorrect: true, box: 1, dueAt: new Date(Date.now() + 86_400_000) });
    }
    // Bitta savol keyin bankdan olib tashlangan (nofaol) — unga eski xato javob
    const retired = await PracticeQuestion.findOne({ course: "cs8", topic: course.topics[0].id, active: true }).skip(20).lean();
    await PracticeQuestion.updateOne({ _id: retired!._id }, { $set: { active: false } });
    docs.push({ studentId: ali._id, questionId: retired!._id, course: "cs8", topic: course.topics[0].id, seen: 1, wrong: 1, lastCorrect: false, box: 0, dueAt: new Date(0) });
    await PracticeProgress.insertMany(docs);

    const stats = await topicStats(ali._id, "cs8");
    const list = [...stats.values()].map((s) => ({ topic: s._id, answered: s.answered, correct: s.correct }));
    expect(readiness(course.topics.map((t) => t.id), list)).toBe(100);
    // «Xatolar ustida ishlash»: faqat nofaol savol xato — takrorlanadigan savol yo'q, tayyorlik baribir 100
    actAs(sessionFor(ali));
    const r = await actions.startPracticeAction({ kind: "review" });
    expect(r.success).toBe(false);
  });
});

describe("Testlar reytingi", () => {
  it("bir sinfdagi barcha guruhlar, tayyorlik bo'yicha; boshqa sinf va reytingdan yashirilgan o'quvchi kirmaydi; coin/login yo'q", async () => {
    const { ali } = await setup(8);
    await syncPracticeBank();
    const g2 = await Group.create({ name: "8-B", grade: 8 });
    const g9 = await Group.create({ name: "9-A", grade: 9 });
    const zarina = await User.create({ login: "zarina", fullName: "Zarina", role: "student", passwordHash: "x", groupId: g2._id });
    await User.create({ login: "eski", fullName: "Eski", role: "student", passwordHash: "x", groupId: g2._id, isHiddenFromLeaderboard: true });
    await User.create({ login: "toqqiz", fullName: "To'qqizinchi", role: "student", passwordHash: "x", groupId: g9._id });
    // Zarina — har mavzudan 10 ta to'g'ri (100%)
    const docs: Record<string, unknown>[] = [];
    const { getPracticeCourse } = await import("@/lib/practice/courses");
    for (const t of getPracticeCourse("cs8").topics) {
      const qs = await PracticeQuestion.find({ course: "cs8", topic: t.id, active: true }).limit(10).select("_id").lean();
      for (const q of qs) docs.push({ studentId: zarina._id, questionId: q._id, course: "cs8", topic: t.id, seen: 1, correct: 1, lastCorrect: true, box: 1, dueAt: new Date(Date.now() + 86_400_000) });
    }
    await PracticeProgress.insertMany(docs);

    actAs(sessionFor(ali));
    const res = (await actions.loadPracticeBoard())!;
    expect(res.meId).toBe(String(ali._id));
    expect(res.board.rows.map((r) => [r.name, r.readiness])).toEqual([
      ["Zarina", 100],
      [ali.fullName, 0],
      ["Vali Aliyev", 0],
    ]);
    expect(res.board.rows[0]).toMatchObject({ group: "8-B" });
    expect(Object.keys(res.board.rows[0]).sort()).toEqual(["accuracy", "bestExam", "group", "groupId", "id", "name", "readiness", "seen", "stars", "week"]);
  });
});
