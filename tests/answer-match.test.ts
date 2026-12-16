import { describe, expect, it } from "vitest";
import { caseMatters, isTextAnswerCorrect } from "@/lib/answer-match";
import { autoGradeQuiz } from "@/lib/grading";

describe("yozma javob: katta-kichik harf ahamiyatsiz (maxsus atamalardan tashqari)", () => {
  it("oddiy so'zlar — harf, ko'rinmas belgi va kirillcha o'xshash harflar ahamiyatsiz", () => {
    expect(isTextAnswerCorrect("editor", ["Editor"])).toBe(true);
    expect(isTextAnswerCorrect("EDITOR ", ["Editor"])).toBe(true);
    expect(isTextAnswerCorrect("editor​", ["Editor"])).toBe(true);
    expect(isTextAnswerCorrect("﻿Editоr", ["Editor"])).toBe(true); // kirillcha «о»
    expect(isTextAnswerCorrect("Words Per Minute.", ["words per minute"])).toBe(true);
    expect(isTextAnswerCorrect("wpm", ["WPM"])).toBe(true);
    expect(isTextAnswerCorrect("muharrir", ["Editor"])).toBe(false);
    expect(isTextAnswerCorrect("привет", ["Привет"])).toBe(true); // butunlay kirillcha so'z o'zgarmaydi
  });

  it("maxsus atamalar — harf muhim", () => {
    expect(caseMatters("True")).toBe(true);
    expect(caseMatters("print()")).toBe(true);
    expect(caseMatters("getElementById")).toBe(true);
    expect(caseMatters("Editor")).toBe(false);
    expect(caseMatters("Ctrl+V")).toBe(false);
    expect(caseMatters(".xlsx")).toBe(false);
    expect(caseMatters("iOS")).toBe(false);
    expect(isTextAnswerCorrect("ctrl + v", ["Ctrl + V"])).toBe(true);
    expect(isTextAnswerCorrect("syntaxerror", ["SyntaxError"])).toBe(false);
    expect(isTextAnswerCorrect("true", ["True"])).toBe(false);
    expect(isTextAnswerCorrect("True", ["True"])).toBe(true);
    expect(isTextAnswerCorrect("Print()", ["print()"])).toBe(false);
    expect(isTextAnswerCorrect("getelementbyid", ["getElementById"])).toBe(false);
  });

  it("dars testidagi qisqa javob ham shu qoida bilan", () => {
    const q = { _id: "q1", type: "short_answer", text: "?", options: [], correctAnswers: ["Editor"], points: 2 } as never;
    const r = autoGradeQuiz({ questions: [q], submittedAnswers: [{ questionId: "q1", value: "editor​" }] });
    expect(r.totalScore).toBe(2);
  });
});
