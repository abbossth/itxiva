import { connectToDatabase } from "@/lib/db/connect";
import { Exam } from "@/lib/db/models/exam.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { aiGradeExamSubmission, ungradedAnswerCounts } from "@/lib/auto-grade";

// Mentor: barcha imtihonlardagi tekshirilmagan (topshirilgan, lekin baholanmagan) urinishlar — oldindan ko'rish va
// bepul AI bilan ketma-ket baholash. Faqat mentor baholaydigan javoblar (loyiha, GitHub, «qo'lda») AI'ga berilmaydi.

export interface PendingGradingExam {
  id: string;
  title: string;
  /** Tekshirilmagan urinishlar */
  pending: number;
  /** Shulardan AI baholay oladiganlari (avtomatik ochiq javobi bor) */
  auto: number;
  /** Mentor o'zi baholashi kerak bo'lgan javobi borlari */
  manual: number;
}

export interface PendingGradingOverview {
  total: number;
  auto: number;
  manual: number;
  exams: PendingGradingExam[];
}

async function pendingSubs() {
  const subs = await ExamSubmission.find({ status: "submitted" }).select("examId answers submittedAt").sort({ submittedAt: 1 }).lean();
  const exams = await Exam.find({ _id: { $in: [...new Set(subs.map((s) => String(s.examId)))] } })
    .select("title questions")
    .lean();
  const byId = new Map(exams.map((e) => [String(e._id), e]));
  return subs.flatMap((s) => {
    const exam = byId.get(String(s.examId));
    if (!exam) return [];
    const c = ungradedAnswerCounts(exam.questions, s.answers);
    return [{ id: String(s._id), examId: String(exam._id), title: exam.title, ...c }];
  });
}

export async function pendingGradingOverview(): Promise<PendingGradingOverview> {
  await connectToDatabase();
  const rows = await pendingSubs();
  const map = new Map<string, PendingGradingExam>();
  for (const r of rows) {
    const e = map.get(r.examId) ?? { id: r.examId, title: r.title, pending: 0, auto: 0, manual: 0 };
    e.pending++;
    if (r.auto > 0) e.auto++;
    if (r.manual > 0) e.manual++;
    map.set(r.examId, e);
  }
  const exams = [...map.values()].sort((a, b) => b.pending - a.pending || a.title.localeCompare(b.title));
  return { total: rows.length, auto: rows.filter((r) => r.auto > 0).length, manual: rows.filter((r) => r.manual > 0).length, exams };
}

/**
 * AI baholay oladigan urinishlarni ketma-ket (bepul tarif — bir vaqtda emas) baholaydi, `budgetMs` ichida.
 * `skip` — shu seansda allaqachon urinilganlari (AI javob bermagani qayta-qayta aylanmasin).
 */
export async function gradePendingExams(opts: { budgetMs?: number; skip?: string[] } = {}): Promise<{ tried: string[]; graded: number; failed: number }> {
  await connectToDatabase();
  const deadline = Date.now() + (opts.budgetMs ?? 40_000);
  const skip = new Set(opts.skip ?? []);
  const rows = (await pendingSubs()).filter((r) => r.auto > 0 && !skip.has(r.id));
  const tried: string[] = [];
  let graded = 0;
  let failed = 0;
  for (const r of rows) {
    if (Date.now() > deadline) break;
    tried.push(r.id);
    const ok = await aiGradeExamSubmission(r.id).catch((error) => {
      console.error("Bulk exam grading error:", error instanceof Error ? error.message : error);
      return false;
    });
    if (ok) graded++;
    else failed++;
  }
  return { tried, graded, failed };
}
