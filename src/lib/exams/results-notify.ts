import { connectToDatabase } from "@/lib/db/connect";
import { Exam } from "@/lib/db/models/exam.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { sendSystemDirect } from "@/lib/chat/direct";

// Natijalar e'lon qilinganda: topshirgan har bir o'quvchiga «ITXiva» tizim chatidan o'z natijasi (bir imtihon — bir marta).
// O'tganlar coin xabarini alohida oladi; o'tmaganlar ham natijasini bilsin.

export function examResultText(title: string, r: { status: string; totalScore: number; maxScore: number; isPassed: boolean }, examId: string): string {
  const link = `https://www.itxiva.uz/exams/${examId}/result`;
  if (r.status !== "graded") return `📋 «${title}» natijalari e'lon qilindi. Sizning javoblaringiz hali tekshirilmoqda — tekshirilgach shu yerda ko'rinadi: ${link}`;
  const pct = r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0;
  return r.isPassed
    ? `🎓 «${title}» natijasi: ${r.totalScore} / ${r.maxScore} (${pct}%) — o'tdingiz, tabriklaymiz! Batafsil: ${link}`
    : `📋 «${title}» natijasi: ${r.totalScore} / ${r.maxScore} (${pct}%) — bu safar o'tish balliga yetmadi. Xatolaringizni ko'rib chiqing: ${link}`;
}

/** Natija xabarlari: yuborilmagan bo'lsa (atomik belgi bilan — ikki marta emas). Natija: nechta o'quvchiga */
export async function notifyExamResults(examId: string): Promise<number> {
  await connectToDatabase();
  const exam = await Exam.findOneAndUpdate(
    { _id: examId, isResultsPublished: true, resultsNotifiedAt: null },
    { $set: { resultsNotifiedAt: new Date() } },
    { returnDocument: "after" }
  )
    .select("title")
    .lean();
  if (!exam) return 0;
  const subs = await ExamSubmission.find({ examId: exam._id, status: { $ne: "in_progress" } })
    .select("studentId status totalScore maxScore isPassed")
    .lean();
  // Bir nechta urinish — baholanganlardan eng yaxshisi (bo'lmasa — tekshirilayotgani)
  const best = new Map<string, (typeof subs)[number]>();
  for (const s of subs) {
    const k = String(s.studentId);
    const b = best.get(k);
    const better = !b || (s.status === "graded" && (b.status !== "graded" || (s.totalScore ?? 0) > (b.totalScore ?? 0)));
    if (better) best.set(k, s);
  }
  let sent = 0;
  for (const [sid, s] of best) {
    sent += await sendSystemDirect([sid], examResultText(exam.title, { status: s.status, totalScore: s.totalScore ?? 0, maxScore: s.maxScore ?? 0, isPassed: Boolean(s.isPassed) }, String(exam._id)), { push: true }).catch(() => 0);
  }
  return sent;
}
