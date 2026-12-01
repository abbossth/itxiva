import { z } from "zod";
import {
  HOMEWORK_MAX_FILES,
  HOMEWORK_MAX_LINKS,
  HOMEWORK_MAX_TEXT,
} from "@/lib/homework-status";

const httpUrl = z
  .string()
  .trim()
  .max(500, "Havola juda uzun")
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "Havola http:// yoki https:// bilan boshlanishi kerak");

export const homeworkFileSchema = z.object({
  key: z.string().min(1).max(400),
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().max(150).optional(),
  size: z.number().nonnegative().optional(),
});

/** Matndagi harf va raqamlar soni (HTML teglarsiz): ".." yoki "-" kabi javob vazifa hisoblanmaydi */
export function meaningfulChars(text: string): number {
  return (text.replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/gi, " ").match(/[\p{L}\p{N}]/gu) ?? []).length;
}
/** Havola va fayl bo'lmasa, matnda kamida shuncha harf/raqam bo'lishi kerak */
export const HOMEWORK_MIN_TEXT_CHARS = 5;

export const homeworkSubmitSchema = z
  .object({
    lessonId: z.string().min(1),
    text: z.string().max(HOMEWORK_MAX_TEXT, `Matn ${HOMEWORK_MAX_TEXT} belgidan oshmasligi kerak`).default(""),
    links: z.array(httpUrl).max(HOMEWORK_MAX_LINKS, `Ko'pi bilan ${HOMEWORK_MAX_LINKS} ta havola`).default([]),
    files: z.array(homeworkFileSchema).max(HOMEWORK_MAX_FILES, `Ko'pi bilan ${HOMEWORK_MAX_FILES} ta fayl`).default([]),
    /** Yozish jarayoni (brauzer o'lchaydi; faqat plagiat/AI tekshiruvi uchun) */
    authoring: z
      .object({
        typed: z.number().int().min(0).max(1_000_000),
        pasted: z.number().int().min(0).max(1_000_000),
        pastes: z.number().int().min(0).max(10_000),
        ms: z.number().int().min(0).max(86_400_000),
        leaves: z.number().int().min(0).max(100_000).optional(),
        awayMs: z.number().int().min(0).max(7 * 86_400_000).optional(),
        blocked: z.number().int().min(0).max(100_000).optional(),
      })
      .nullish(),
  })
  .refine((v) => v.text.trim().length > 0 || v.links.length > 0 || v.files.length > 0, {
    message: "Javob bo'sh: matn yozing, havola qo'shing yoki fayl yuklang",
  })
  .refine((v) => v.links.length > 0 || v.files.length > 0 || meaningfulChars(v.text) >= HOMEWORK_MIN_TEXT_CHARS, {
    message: "Bu javob vazifa hisoblanmaydi: vazifani bajarib, yechimni yozing, havola yoki fayl qo'shing",
  });

export const homeworkGradeSchema = z.object({
  submissionId: z.string().min(1),
  score: z.coerce.number().int("Ball butun son bo'lishi kerak").min(0).max(100, "Ball 0 dan 100 gacha"),
  feedback: z.string().trim().max(3000, "Izoh juda uzun").default(""),
  coins: z.coerce.number().int().min(0),
});

export const homeworkReturnSchema = z.object({
  submissionId: z.string().min(1),
  feedback: z.string().trim().min(3, "Nimani tuzatish kerakligini yozing").max(3000, "Izoh juda uzun"),
});

export const homeworkAppealSchema = z.object({
  submissionId: z.string().min(1),
  reason: z.string().trim().min(10, "Nima uchun baho noto'g'ri deb o'ylashingizni batafsilroq yozing (kamida 10 belgi)").max(1000, "Juda uzun (1000 belgigacha)"),
});

export const homeworkAppealRejectSchema = z.object({
  submissionId: z.string().min(1),
  answer: z.string().trim().min(3, "O'quvchiga nima uchun baho o'zgarmaganini yozing").max(2000, "Juda uzun"),
});

export type HomeworkSubmitInput = z.input<typeof homeworkSubmitSchema>;
export type HomeworkGradeInput = z.input<typeof homeworkGradeSchema>;
