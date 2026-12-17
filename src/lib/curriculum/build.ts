import type { PracticeCourseId } from "@/lib/practice/types";
import type { CoursePlan, LessonDraft, PlanLesson, TopicDraft } from "./types";

// Qisqa yozilgan mavzu/dars qoralamalaridan to'liq reja yig'adi: kalitlar tartib bo'yicha beriladi,
// konspekt va vazifa matnlari bir xil ko'rinishda chiqadi.

export const DEFAULT_QUIZ_SIZE = 10;

export function konspektText(d: Pick<LessonDraft, "goal" | "points" | "example" | "terms">): string {
  const parts = [`🎯 Dars maqsadi: ${d.goal}`, ["Asosiy fikrlar:", ...d.points.map((p) => `• ${p}`)].join("\n")];
  if (d.example) parts.push(`Misol:\n${d.example.replace(/^\n+|\s+$/g, "")}`);
  if (d.terms?.length) parts.push(`Tayanch tushunchalar: ${d.terms.join(", ")}.`);
  return parts.join("\n\n");
}

export function homeworkText(d: Pick<LessonDraft, "homework" | "submit">): string {
  if (d.homework.length === 0) return "";
  const lines = d.homework.map((h, i) => `${i + 1}. ${h}`);
  if (d.submit) lines.push("", `Topshirish: ${d.submit}`);
  return lines.join("\n");
}

export function buildPlan(course: PracticeCourseId, title: string, topics: TopicDraft[], quarter = 1): CoursePlan {
  const lessons: PlanLesson[] = [];
  for (const t of topics) {
    t.lessons.forEach((d) => {
      const n = lessons.length + 1;
      lessons.push({
        key: `${course}-q${quarter}-${String(n).padStart(2, "0")}`,
        quarter,
        chapter: t.chapter,
        topic: t.topic,
        title: d.title,
        practice: d.practice ?? t.practice,
        quizSize: d.quiz?.length ?? d.quizSize ?? DEFAULT_QUIZ_SIZE,
        konspekt: konspektText(d),
        homework: homeworkText(d),
        links: d.links ?? [],
        ...(d.quiz?.length ? { questions: d.quiz } : {}),
      });
    });
  }
  return { course, quarter, title, lessons };
}
