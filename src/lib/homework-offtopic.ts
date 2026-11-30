import type mongoose from "mongoose";
import { HomeworkSubmission } from "@/lib/db/models/homework-submission.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { notify } from "@/lib/notifications/notify";
import { penalizeMissedHomework } from "@/lib/homework-penalties";

// Vazifaga tegishli bo'lmagan javob ("..", boshqa narsa, jarimadan qochish uchun yuborilgan): topshirilmagan
// hisoblanadi — javob qaytariladi, muddat o'tgan bo'lsa jarima darhol tushadi, o'tmagan bo'lsa muddat o'tganda.
// Mentor tugmasi ham, AI avtomatik tekshiruvi ham shu yerdan foydalanadi. Bu fayl "use server" emas.

export const OFF_TOPIC_FEEDBACK =
  "Javobing vazifaga tegishli emas — topshirilmagan hisoblanadi. Vazifani bajarib, qayta yubor; muddat o'tgan bo'lsa jarima tushadi.";

export type OffTopicResult = { ok: true; lessonId: string; penalized: boolean } | { ok: false; message: string };

export async function markSubmissionOffTopic(
  submissionId: string,
  { by = null, feedback = OFF_TOPIC_FEEDBACK }: { by?: string | mongoose.Types.ObjectId | null; feedback?: string } = {}
): Promise<OffTopicResult> {
  // Coin berilgan baho bilan chalkashlik bo'lmasin: bunday javob avval qayta baholanadi
  const sub = await HomeworkSubmission.findOneAndUpdate(
    { _id: submissionId, $or: [{ status: { $ne: "graded" } }, { coinsAwarded: { $lte: 0 } }] },
    {
      $set: {
        status: "returned",
        offTopic: true,
        feedback,
        score: null,
        autoGraded: false,
        gradedAt: new Date(),
        gradedBy: by,
        aiGrade: null,
      },
    },
    { returnDocument: "after" }
  );
  if (!sub) return { ok: false, message: "Javob topilmadi yoki unga coin berilgan — avval bahoni 0 coin bilan o'zgartiring" };

  const lesson = await Lesson.findById(sub.lessonId).select("title homework.dueAt").lean();
  const dueAt = lesson?.homework?.dueAt ? new Date(lesson.homework.dueAt) : null;
  const penalized =
    lesson && dueAt && dueAt.getTime() <= Date.now()
      ? await penalizeMissedHomework(sub.studentId, { _id: lesson._id, title: lesson.title, dueAt }, `«${lesson.title}» uyga vazifasiga tegishli bo'lmagan javob yuborilgani uchun`)
      : false;

  await AuditLog.create({
    actorId: by ?? undefined,
    targetUserId: sub.studentId,
    action: "HOMEWORK_OFF_TOPIC",
    details: { submissionId: sub._id, lessonId: sub.lessonId, auto: !by, penalized },
  }).catch(() => {});
  notify(sub.studentId, "homework_graded", {
    lessonId: sub.lessonId.toString(),
    lessonTitle: lesson?.title ?? "Dars",
    returned: true,
    feedback,
  });
  return { ok: true, lessonId: sub.lessonId.toString(), penalized };
}
