import mongoose from "mongoose";
import { AI_READABLE_TYPES } from "@/lib/ai/claude";
import { reviewHomeworkWithAi, type HomeworkReview, type HomeworkReviewInput } from "@/lib/ai/review-homework";
import { downloadBuffer } from "@/lib/storage/r2";
import { connectToDatabase } from "@/lib/db/connect";
import { HomeworkSubmission } from "@/lib/db/models/homework-submission.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Group } from "@/lib/db/models/group.model";
import { findSimilarSubmissions } from "@/lib/homework-integrity";
import { budgetSources, collectLinkContents, fileToText, type SourceContent } from "@/lib/homework-sources";
import { transcribeImageWithWorkersAi, VISION_PROMPT } from "@/lib/ai/workers-ai";
import { isMistralConfigured, transcribeImageWithMistral } from "@/lib/ai/mistral";
import { aiCacheKey, cachedAi } from "@/lib/ai/cache";

// Uyga vazifa javobini AI bilan ko'rib chiqish: mentorning "AI bilan tekshirish" tugmasi ham, javob yuborilgach
// fonda ishlaydigan avtomatik baholash ham shu yerdan foydalanadi. Natija keshlanadi (bir xil javob — bir so'rov).

const REVIEW_MAX_FILES = 6;
const REVIEW_MAX_FILE_BYTES = 5 * 1024 * 1024;
const REVIEW_MAX_TOTAL_BYTES = 15 * 1024 * 1024;
/** Bir tekshiruvda nechta rasm o'qiladi (bepul limitni tejash uchun) */
const MAX_IMAGE_READS = 4;

export interface SimilarSubmission {
  studentId: string;
  fullName: string;
  groupName: string;
  lessonId: string;
  percent: number;
}

/** Qaysi havola/fayl ochildi va AI'ga berildi (mentorga ko'rsatiladi) */
export interface ReviewSource {
  ref: string;
  kind: "link" | "file";
  ok: boolean;
  note: string;
}

export type HomeworkReviewResult = HomeworkReview & {
  similar: SimilarSubmission[];
  sources: ReviewSource[];
  /** O'quvchining mazmuni o'qilmagan rasmlari */
  unreadImages: string[];
};

export type ReviewOutcome = { ok: true; review: HomeworkReviewResult } | { ok: false; message: string; unreadable?: boolean };

/** Javobni AI'ga ko'rsatadi. AI xatosi (band, limit, hudud) — AiError bo'lib otiladi */
export async function reviewSubmission(
  submissionId: string,
  { fresh = false, deadlineMs }: { fresh?: boolean; deadlineMs?: number } = {}
): Promise<ReviewOutcome> {
  if (!mongoose.isValidObjectId(submissionId)) return { ok: false, message: "Javob topilmadi" };
  await connectToDatabase();
  const submission = await HomeworkSubmission.findById(submissionId).select("lessonId studentId text links files attempt").lean();
  if (!submission) return { ok: false, message: "Javob topilmadi" };
  const lesson = await Lesson.findById(submission.lessonId).select("title topic groupId homework linkId").lean();
  if (!lesson) return { ok: false, message: "Dars topilmadi" };
  const group = await Group.findById(lesson.groupId).select("grade").lean();

  const candidates = [
    ...(lesson.homework?.attachments ?? [])
      .filter((a) => a.type === "file")
      .map((a) => ({ key: a.urlOrKey, name: a.title, mimeType: a.mimeType, size: a.fileSize, source: "task" as const })),
    ...(submission.files ?? []).map((f) => ({ ...f, source: "student" as const })),
  ];

  const files: HomeworkReviewInput["files"] = [];
  const unreadFiles: string[] = [];
  const fileSources: SourceContent[] = [];
  let totalBytes = 0;
  // Kod, matn, Word/PowerPoint/Excel, zip, Jupyter, PDF — matni olinadi (har qanday AI o'qiy oladi)
  for (const f of submission.files ?? []) {
    if ((f.size ?? 0) > REVIEW_MAX_FILE_BYTES || AI_READABLE_TYPES.includes(f.mimeType ?? "") && f.mimeType !== "application/pdf") continue;
    try {
      const buffer = await downloadBuffer(f.key);
      const t = fileToText(buffer, f.name, f.mimeType ?? "");
      if (t) fileSources.push({ ref: f.name, kind: "file", ok: true, note: t.note, text: t.text });
    } catch (error) {
      console.error("AI review file text failed:", error);
    }
  }
  const textRead = new Set(fileSources.map((x) => x.ref));
  const imageJobs: Promise<SourceContent | null>[] = [];
  const studentImages: string[] = [];
  for (const f of candidates) {
    const readable =
      AI_READABLE_TYPES.includes(f.mimeType ?? "") &&
      files.length < REVIEW_MAX_FILES &&
      (f.size ?? 0) <= REVIEW_MAX_FILE_BYTES &&
      totalBytes + (f.size ?? 0) <= REVIEW_MAX_TOTAL_BYTES;
    if (!readable) {
      if (f.source === "student" && !textRead.has(f.name)) unreadFiles.push(f.name);
      continue;
    }
    try {
      const buffer = await downloadBuffer(f.key);
      if (buffer.length > REVIEW_MAX_FILE_BYTES || totalBytes + buffer.length > REVIEW_MAX_TOTAL_BYTES) {
        if (f.source === "student") unreadFiles.push(f.name);
        continue;
      }
      totalBytes += buffer.length;
      files.push({ mimeType: f.mimeType!, data: buffer.toString("base64"), name: f.name, source: f.source });
      // O'quvchining rasmi: bepul vision model rasmdagi kod/matnni aynan ko'chiradi (rasmni ko'rmaydigan model ham tekshira olsin)
      if (f.source === "student" && f.mimeType?.startsWith("image/")) studentImages.push(f.name);
      if (f.source === "student" && f.mimeType?.startsWith("image/") && imageJobs.length < MAX_IMAGE_READS) {
        const b64 = buffer.toString("base64");
        const mime = f.mimeType;
        const name = f.name;
        // Bir xil rasm qayta o'qilmaydi (natija keshlanadi — mentor tugmasi tayyor natijani oladi)
        imageJobs.push(
          cachedAi(aiCacheKey("img-text:v1", [b64]), async () => {
            // Aniq model (qwen) skrinshotni ~50 s o'qiydi — tez model bilan parallel; baholashga ham vaqt qolsin
            const budget = Math.min(65_000, deadlineMs ? deadlineMs * 0.45 : 65_000);
            // Mistral (kalit bo'lsa) — tez va kunlik limiti katta; bo'lmasa yoki o'qiy olmasa — bepul Workers AI
            const t =
              (isMistralConfigured() ? await transcribeImageWithMistral(b64, mime, VISION_PROMPT, budget * 0.6) : null) ??
              (await transcribeImageWithWorkersAi(b64, mime, budget));
            if (!t) throw new Error("o'qilmadi");
            return t;
          })
            .then((text) => ({ ref: name, kind: "file" as const, ok: true, note: "rasmdagi kod/matn o'qildi", text }))
            .catch(() => null)
        );
      }
    } catch (error) {
      console.error("AI review file download failed:", error);
      if (f.source === "student") unreadFiles.push(f.name);
    }
  }

  // Havolalar birma-bir ochiladi (GitHub, Google Docs/Sheets/Slides, Drive, CodePen, Scratch, sayt) — rasmlar bilan parallel
  const [linkSources, imageSources] = await Promise.all([
    (submission.links ?? []).length > 0 ? collectLinkContents(submission.links ?? []) : Promise.resolve([]),
    Promise.all(imageJobs),
  ]);
  const readImages = new Set(imageSources.filter((x) => x?.ok).map((x) => x!.ref));
  const unreadImages = studentImages.filter((n) => !readImages.has(n));
  const sources = budgetSources([...fileSources, ...imageSources.filter((x): x is SourceContent => Boolean(x)), ...linkSources]);

  const studentText = submission.text ?? "";
  if (!studentText.trim() && !files.some((f) => f.source === "student") && !sources.some((x) => x.ok)) {
    return {
      ok: false,
      unreadable: true,
      message: "AI bu javobni o'qiy olmaydi: matn yo'q, havolalar ochilmadi, fayllardan matn olib bo'lmadi. Javobni o'zingiz tekshiring",
    };
  }

  const instructions = lesson.homework?.instructions ?? "";
  const [similar, previous] = await Promise.all([
    findSimilarSubmissions(submission, lesson, instructions),
    HomeworkSubmission.find({ studentId: submission.studentId, _id: { $ne: submission._id }, text: { $ne: "" } })
      .sort({ submittedAt: -1 })
      .limit(3)
      .select("text")
      .lean(),
  ]);

  const review = await reviewHomeworkWithAi(
    {
      lessonTitle: lesson.title,
      lessonTopic: lesson.topic ?? "",
      grade: group?.grade ?? null,
      instructions,
      studentText,
      links: submission.links ?? [],
      attempt: submission.attempt ?? 1,
      files,
      unreadFiles,
      // AI'ga boshqa o'quvchilarning ismi yuborilmaydi
      similarAnswers: similar.map((s) => ({ percent: s.percent, text: s.text })),
      previousAnswers: previous.map((p) => p.text ?? "").filter((t) => t.trim()),
      sources,
      unreadImages,
    },
    { fresh, deadlineMs }
  );
  return {
    ok: true,
    review: {
      ...review,
      similar: similar.map((s) => ({
        studentId: s.studentId.toString(),
        fullName: s.fullName,
        groupName: s.groupName,
        lessonId: s.lessonId.toString(),
        percent: s.percent,
      })),
      sources: sources.map(({ ref, kind, ok, note }) => ({ ref, kind, ok, note })),
      unreadImages,
    },
  };
}
