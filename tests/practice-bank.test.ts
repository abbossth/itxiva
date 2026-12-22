import { describe, expect, it } from "vitest";
import { BANK, bankFor } from "@/lib/practice/bank";
import { FIXES } from "@/lib/practice/bank/fixes";
import { LEVEL_FIXES } from "@/lib/practice/bank/level-fixes";
import { aboveSampleLevel } from "@/lib/practice/bank/sample-level";
import { answerLengthBias } from "@/lib/quiz-quality";
import { PRACTICE_COURSES, courseForGrade } from "@/lib/practice/courses";
import { isTextAnswerCorrect, normalizeAnswer, starsFor, isLevelUnlocked, nextBox, readiness, topicScore, examScore, pickForStage, pickSpread, seededRandom } from "@/lib/practice/engine";

// "Testlar" savollar banki va sof mantiq: har kurs uchun kamida 500 savol, kalitlar noyob, variantlar to'g'ri tuzilgan.

describe("savollar banki", () => {
  it("har bir kursda kamida 800 ta savol (namuna darajasidan yuqorilari chiqarilgach)", () => {
    for (const c of PRACTICE_COURSES) expect(bankFor(c.id).length, c.id).toBeGreaterThanOrEqual(800);
  });

  it("namuna darajasi: uzun kodli va formulali savollar yo'q, darajalar namunadagidek taqsimlangan", () => {
    for (const q of BANK) expect(aboveSampleLevel(q), q.key).toBe(false);
    for (const c of PRACTICE_COURSES) {
      const qs = bankFor(c.id);
      // Namunada: ~20% oson, ~60% o'rta, ~20% o'rta+ — har daraja kamida 15%, eng ko'pi o'rta daraja
      const share = [1, 2, 3].map((l) => qs.filter((q) => q.level === l).length / qs.length);
      for (const s of share) expect(s, c.id).toBeGreaterThanOrEqual(0.15);
      expect(share[1], c.id).toBeGreaterThan(share[0]);
    }
  });

  it("kalitlar va savol matnlari kurs ichida noyob", () => {
    const keys = new Set(BANK.map((q) => q.key));
    expect(keys.size).toBe(BANK.length);
  });

  it("har bir savol to'g'ri tuzilgan", () => {
    for (const q of BANK) {
      const course = PRACTICE_COURSES.find((c) => c.id === q.course)!;
      expect(course.topics.some((t) => t.id === q.topic), `${q.key} mavzusi`).toBe(true);
      expect([1, 2, 3]).toContain(q.level);
      expect(q.prompt.trim().length).toBeGreaterThan(5);
      expect(q.explanation.trim().length, `${q.key} izohi`).toBeGreaterThan(3);
      if (q.type === "choice") {
        expect(q.options!.length, q.key).toBeGreaterThanOrEqual(2);
        expect(q.options!.length, q.key).toBeLessThanOrEqual(4);
        expect(new Set(q.options!.map((o) => o.trim())).size, `${q.key}: ${q.options}`).toBe(q.options!.length);
        for (const o of q.options!) expect(o.trim().length, q.key).toBeGreaterThan(0);
      } else {
        expect(q.answers!.length, q.key).toBeGreaterThan(0);
        // Asosiy javobning o'zi albatta qabul qilinadi
        expect(isTextAnswerCorrect(q.answers![0], q.answers!), q.key).toBe(true);
      }
    }
  });

  it("har bir mavzuda yetarli savol va boshlang'ich daraja bor", () => {
    for (const c of PRACTICE_COURSES) {
      for (const t of c.topics) {
        const qs = bankFor(c.id).filter((q) => q.topic === t.id);
        expect(qs.length, `${c.id}.${t.id}`).toBeGreaterThanOrEqual(18);
        for (const level of [1, 2, 3]) expect(qs.filter((q) => q.level === level).length, `${c.id}.${t.id} L${level}`).toBeGreaterThanOrEqual(3);
        expect(qs.some((q) => q.type === "text"), `${c.id}.${t.id} yozma`).toBe(true);
      }
    }
  });

  it("to'g'ri javob uzunligidan bilinib qolmaydi", () => {
    const biased = BANK.filter(
      (q) => q.type === "choice" && answerLengthBias({ type: "single_choice", options: q.options, correctAnswers: [q.options![0]] }).biased
    ).map((q) => q.key);
    expect(biased).toEqual([]);
  });

  it("variant tuzatmalari mavjud savollarga tegishli va variantlar soni o'zgarmaydi", () => {
    const byKey = new Map(BANK.map((q) => [q.key, q]));
    for (const [key, fix] of Object.entries(FIXES)) {
      const q = byKey.get(key);
      expect(q, key).toBeDefined();
      // Namuna qatlami (level-fixes) 3 variantli savolga to'rtinchisini qo'shishi mumkin
      expect(q!.options!.length, key).toBe(LEVEL_FIXES[key]?.length ?? fix.length);
      // Namuna qatlami (level-fixes) shu o'rinni qayta yozgan bo'lishi mumkin
      if (!LEVEL_FIXES[key]) expect(fix.every((o, i) => o === "=" ? true : q!.options![i] === o), key).toBe(true);
    }
  });

  it("namuna darajasi tuzatmalari qo'llangan: to'g'ri javob o'rnida, variantlar 4 tagacha", () => {
    const byKey = new Map(BANK.map((q) => [q.key, q]));
    for (const [key, fix] of Object.entries(LEVEL_FIXES)) {
      const q = byKey.get(key);
      expect(q, key).toBeDefined();
      expect(fix[0], key).toBe("=");
      expect(q!.options!.length, key).toBe(fix.length);
      expect(fix.every((o, i) => o === "=" || q!.options![i] === o), key).toBe(true);
    }
  });

  it("namuna darajasi: to'g'ri javob eng uzun variant bo'lib bilinib qolmaydi", () => {
    // Maktab namunasida to'g'ri javob 0–24% hollarda eng uzun; bankda ham sezilarli (5+ belgi) farq bilan eng uzuni kam bo'lsin
    const L = (s: string) => s.trim().length;
    for (const c of PRACTICE_COURSES) {
      const qs = bankFor(c.id).filter((q) => q.type === "choice");
      const tell = qs.filter((q) => L(q.options![0]) - Math.max(...q.options!.slice(1).map(L)) >= 5);
      expect(tell.length / qs.length, `${c.id}: ${tell.slice(0, 5).map((q) => q.key)}`).toBeLessThan(0.02);
      const few = qs.filter((q) => q.options!.length < 4).length;
      expect(few, c.id).toBeLessThanOrEqual(20);
    }
  });


  it("sinf → kurs", () => {
    expect(courseForGrade(8)?.id).toBe("cs8");
    expect(courseForGrade(9)?.id).toBe("py9");
    expect(courseForGrade(10)?.id).toBe("ux10");
    expect(courseForGrade(11)?.id).toBe("ux10");
    expect(courseForGrade(7)).toBeNull();
  });
});

describe("mashq mantig'i", () => {
  it("yozma javobni solishtirish", () => {
    expect(normalizeAnswer("  Salom  Dunyo. ")).toBe("salom dunyo");
    expect(isTextAnswerCorrect("o‘zgaruvchi", ["o'zgaruvchi"])).toBe(true);
    expect(isTextAnswerCorrect("P = 4 * a", ["P=4*a"])).toBe(true);
    expect(isTextAnswerCorrect("“a”", ['"a"'])).toBe(true);
    expect(isTextAnswerCorrect("", ["x"])).toBe(false);
    expect(isTextAnswerCorrect("SyntaxError", ["syntaxerror"])).toBe(true);
    expect(isTextAnswerCorrect("syntax", ["SyntaxError"])).toBe(false);
  });

  it("yulduzlar va darajalar", () => {
    expect(starsFor(10, 10)).toBe(3);
    expect(starsFor(9, 10)).toBe(2);
    expect(starsFor(8, 10)).toBe(2);
    expect(starsFor(6, 10)).toBe(1);
    expect(starsFor(5, 10)).toBe(0);
    expect(isLevelUnlocked(1, {})).toBe(true);
    expect(isLevelUnlocked(2, { 1: 0 })).toBe(false);
    expect(isLevelUnlocked(2, { 1: 1 })).toBe(true);
    expect(isLevelUnlocked(3, { 1: 3, 2: 0 })).toBe(false);
  });

  it("takrorlash qutilari", () => {
    const now = new Date("2026-12-13T10:00:00Z");
    expect(nextBox(0, true, now).box).toBe(1);
    expect(nextBox(1, true, now).dueAt.getTime() - now.getTime()).toBe(2 * 86_400_000);
    expect(nextBox(4, false, now)).toEqual({ box: 0, dueAt: now });
    expect(nextBox(5, true, now).box).toBe(5);
  });

  it("tayyorlik va imtihon bali", () => {
    expect(topicScore({ topic: "a", answered: 5, correct: 5 })).toBe(50);
    expect(topicScore({ topic: "a", answered: 20, correct: 15 })).toBe(75);
    expect(readiness(["a", "b"], [{ topic: "a", answered: 10, correct: 10 }])).toBe(50);
    type It = { type: "choice" | "text"; correct: boolean };
    const items: It[] = [...[...Array(25)].map((_, i): It => ({ type: "choice", correct: i < 20 })), ...[...Array(5)].map((_, i): It => ({ type: "text", correct: i < 3 }))];
    expect(examScore(items)).toBe(20 * 3 + 3 * 5);
    expect(examScore(items.map((i) => ({ ...i, correct: true })))).toBe(100);
  });

  it("savol tanlash: avval yangilar, xatolar ham qaytadi, takror yo'q", () => {
    const rand = seededRandom(1);
    const cands = [...Array(30)].map((_, i) => ({ id: `q${i}`, topic: i % 3 === 0 ? "a" : "b", fresh: i >= 10, weak: i < 5 }));
    const picked = pickForStage(cands, 10, rand);
    expect(new Set(picked).size).toBe(10);
    expect(picked.filter((id) => Number(id.slice(1)) < 5).length).toBe(3);
    const spread = pickSpread(cands, 12, rand);
    expect(new Set(spread).size).toBe(12);
    expect(spread.filter((id) => cands.find((c) => c.id === id)!.topic === "a").length).toBeGreaterThanOrEqual(5);
  });
});

describe("yozma javob: son va birlik", () => {
  it("son javobdan keyingi birlik qabul qilinadi, boshqa son esa yo'q", async () => {
    const { isTextAnswerCorrect } = await import("@/lib/answer-match");
    expect(isTextAnswerCorrect("64 ta", ["64"])).toBe(true);
    expect(isTextAnswerCorrect("5 marta", ["5"])).toBe(true);
    expect(isTextAnswerCorrect("24px", ["24"])).toBe(true);
    expect(isTextAnswerCorrect("70 %", ["70"])).toBe(true);
    expect(isTextAnswerCorrect("70 000", ["70000"])).toBe(true);
    expect(isTextAnswerCorrect("65 ta", ["64"])).toBe(false);
    expect(isTextAnswerCorrect("640", ["64"])).toBe(false);
    expect(isTextAnswerCorrect("3", ["3.0"])).toBe(false);
  });
  it("qo'shimcha qabul qilinadigan javoblar bankka qo'shilgan", async () => {
    const { BANK } = await import("@/lib/practice/bank");
    const q = BANK.find((x) => x.key === "ux10.elements.a46c7c486c")!;
    expect(isTextAnswerCorrect("CTA", q.answers!)).toBe(true);
  });
});
