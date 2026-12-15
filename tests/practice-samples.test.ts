import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { actAs, clearDb, guardsMock, sessionFor, startDb, stopDb } from "./helpers";

vi.mock("@/lib/auth/guards", () => guardsMock);
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true, remaining: 99, resetInSeconds: 1 }), resetRateLimit: vi.fn() }));

const { User } = await import("@/lib/db/models/user.model");
const { Group } = await import("@/lib/db/models/group.model");
const actions = await import("@/actions/sample.actions");
const lib = await import("@/lib/practice/samples");

beforeAll(startDb);
afterAll(stopDb);
beforeEach(clearDb);

const as = (u: Parameters<typeof sessionFor>[0]) => actAs(sessionFor(u));

async function seed(grade: number) {
  const g = await Group.create({ name: `XSH-25I${grade}01`, grade });
  const ali = await User.create({ login: "ali", fullName: "Ali Valiyev", role: "student", passwordHash: "x", groupId: g._id });
  const vali = await User.create({ login: "vali", fullName: "Vali Karimov", role: "student", passwordHash: "x", groupId: g._id });
  const mentor = await User.create({ login: "ustoz", fullName: "Ustoz", role: "mentor", passwordHash: "x" });
  return { g, ali, vali, mentor };
}

describe("namuna testlar: ma'lumot", () => {
  it("har sinfga bittadan, 25 test + 5 amaliy = 100 ball, PDF kalitlariga mos", () => {
    expect(lib.SAMPLE_TESTS.map((s) => [s.grade, s.id])).toEqual([[8, "s8-cs"], [9, "s9-backend"], [10, "s10-uxui"], [11, "s11-pro"]]);
    for (const s of lib.SAMPLE_TESTS) {
      expect(s.choice).toHaveLength(25);
      expect(s.tasks).toHaveLength(5);
      expect(lib.sampleMaxScore(s)).toBe(100);
      for (const t of s.tasks) expect(t.rubric.reduce((n, r) => n + r.points, 0)).toBe(5);
      for (const q of s.choice) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
      }
      // PDF fayllari (o'quvchiniki — kalitsiz) joyida
      for (const f of [`${s.id}.pdf`, `${s.id}.student.pdf`]) expect(existsSync(path.join(process.cwd(), "content", "samples", f))).toBe(true);
    }
    const key = (id: Parameters<typeof lib.getSample>[0]) => lib.getSample(id).choice.map((q) => "ABCD"[q.answer]).join("");
    expect(key("s8-cs")).toBe("BCBCBBAAACCDADCCADADABDBD");
    expect(key("s10-uxui")).toBe(key("s8-cs"));
    expect(key("s11-pro")).toBe(key("s8-cs"));
    expect(key("s9-backend")).toBe("DCBACDBAADDCBBABCBCDCADCA");
    expect(lib.sampleForGrade(7)).toBeNull();
  });

  it("o'quvchiga yuboriladigan ko'rinishda javob va mezon yo'q", () => {
    const v = JSON.stringify(lib.sampleView(lib.getSample("s9-backend")));
    expect(v).not.toContain('"answer"');
    expect(v).not.toContain('"rubric"');
  });
});

describe("namuna testlar: yechish", () => {
  it("testlar serverda tekshiriladi, amaliy qism mezon bo'yicha o'zi baholanadi, natija bir marta yakunlanadi", async () => {
    const { ali } = await seed(9);
    as(ali);
    const home = await actions.loadSampleHome();
    expect(home?.sample.id).toBe("s9-backend");
    expect(home?.best).toBeNull();
    const s = lib.getSample("s9-backend");
    // 20 tasi to'g'ri, 3 tasi xato, 2 tasi javobsiz
    const picks = s.choice.map((q, i) => (i < 20 ? q.answer : i < 23 ? (q.answer + 1) % 4 : null));
    const r = await actions.submitSampleAction("s9-backend", picks, ["a", "b", "", "", ""], 1234);
    expect(r.success).toBe(true);
    const review = r.data!;
    expect(review).toMatchObject({ status: "review", choiceScore: 60, score: 60, max: 100 });
    expect(review.answers).toEqual(s.choice.map((q) => q.answer));
    expect(review.correct.filter(Boolean)).toHaveLength(20);
    expect((await actions.loadSampleHome())?.last?.status).toBe("review");

    // 1-topshiriq to'liq (5), 2-topshiriqdan faqat birinchi band (3) + noto'g'ri tuzilgan qiymatlar e'tiborsiz
    const checks = s.tasks.map((t, i) => t.rubric.map((_, j) => i === 0 || (i === 1 && j === 0)));
    const done = await actions.finishSampleAction(review.attemptId, [...checks, [true, true]] as boolean[][]);
    expect(done.data).toMatchObject({ status: "done", taskScore: 8, score: 68 });
    // Qayta yakunlash ballni o'zgartirmaydi
    const again = await actions.finishSampleAction(review.attemptId, s.tasks.map((t) => t.rubric.map(() => true)));
    expect(again.data).toMatchObject({ status: "done", score: 68 });
    expect(await actions.loadSampleHome()).toMatchObject({ attempts: 1, best: 68 });
  });

  it("qayta yechish: baholanmay qolgan urinish yangisi topshirilganda faqat test bali bilan yopiladi", async () => {
    const { ali } = await seed(10);
    as(ali);
    const s = lib.getSample("s10-uxui");
    const first = await actions.submitSampleAction("s10-uxui", s.choice.map((q, i) => (i < 10 ? q.answer : null)), s.tasks.map(() => ""), 1);
    expect(first.data).toMatchObject({ status: "review", score: 30 });
    const second = await actions.submitSampleAction("s10-uxui", s.choice.map((q) => q.answer), s.tasks.map(() => ""), 1);
    expect(second.data?.status).toBe("review");
    expect(await actions.loadSampleReview(first.data!.attemptId)).toMatchObject({ status: "done", score: 30, taskScore: 0 });
    await actions.finishSampleAction(second.data!.attemptId, s.tasks.map((t) => t.rubric.map(() => true)));
    expect(await actions.loadSampleHome()).toMatchObject({ attempts: 2, best: 100, last: { status: "done", score: 100 } });
  });

  it("boshqa sinf namunasini yechib ham, boshqaning natijasini ko'rib ham bo'lmaydi", async () => {
    const { ali, vali } = await seed(8);
    as(ali);
    const s9 = lib.getSample("s9-backend");
    expect(await actions.submitSampleAction("s9-backend", s9.choice.map(() => 0), s9.tasks.map(() => ""), 1)).toMatchObject({ success: false });
    const s8 = lib.getSample("s8-cs");
    expect(await actions.submitSampleAction("s8-cs", [0, 1], [], 1)).toMatchObject({ success: false });
    const r = await actions.submitSampleAction("s8-cs", s8.choice.map((q) => q.answer), s8.tasks.map(() => "x"), 1);
    expect(r.data?.choiceScore).toBe(75);
    as(vali);
    expect(await actions.loadSampleReview(r.data!.attemptId)).toBeNull();
    expect(await actions.finishSampleAction(r.data!.attemptId, [])).toMatchObject({ success: false });
  });

  it("11-sinf UX/UI namunasini ham yechadi, boshqa sinf yecha olmaydi", async () => {
    const { ali } = await seed(11);
    const ux = lib.getSample("s10-uxui");
    as(ali);
    const homes = await actions.loadSampleHomes();
    expect(homes.map((h) => h.sample.id)).toEqual(["s11-pro", "s10-uxui"]);
    expect((await actions.loadSampleHome("s10-uxui"))?.sample.id).toBe("s10-uxui");
    const r = await actions.submitSampleAction("s10-uxui", ux.choice.map((q) => q.answer), ux.tasks.map(() => ""), 1);
    expect(r.success).toBe(true);
    expect(r.data!.choiceScore).toBe(75);
    expect(lib.samplesForGrade(9).map((s) => s.id)).toEqual(["s9-backend"]);
    expect(lib.samplesForGrade(10).map((s) => s.id)).toEqual(["s10-uxui"]);
  });

  it("ustoz guruh natijalarini ko'radi (faqat yakunlanganlar)", async () => {
    const { g, ali, vali, mentor } = await seed(11);
    const s = lib.getSample("s11-pro");
    as(ali);
    const r = await actions.submitSampleAction("s11-pro", s.choice.map((q) => q.answer), s.tasks.map(() => ""), 1);
    await actions.finishSampleAction(r.data!.attemptId, s.tasks.map((t) => t.rubric.map(() => true)));
    as(vali);
    await actions.submitSampleAction("s11-pro", s.choice.map(() => null), s.tasks.map(() => ""), 1);
    await expect(actions.loadSampleGroupResults(String(g._id))).rejects.toThrow();
    as(mentor);
    const all = await actions.loadSampleGroupResults(String(g._id));
    // 11-sinf: asosiy namuna + 10-sinf UX/UI namunasi
    expect(all.map((x) => x.sample?.id)).toEqual(["s11-pro", "s10-uxui"]);
    expect(all[1].rows.every((x) => x.best === null)).toBe(true);
    const res = all[0];
    expect(res.sample?.id).toBe("s11-pro");
    expect(res.rows.map((x) => [x.name, x.best, x.attempts])).toEqual([
      ["Ali Valiyev", 100, 1],
      ["Vali Karimov", null, 0],
    ]);
  });
});
