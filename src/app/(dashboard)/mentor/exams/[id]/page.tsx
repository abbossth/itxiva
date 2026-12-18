import { notFound } from "next/navigation";
import Link from "@/components/ui/link";
import { requireMentorPage } from "@/lib/auth/guards";
import {
  getExamByIdForMentor,
  getExamSubmissionsForMentor,
} from "@/actions/exam.actions";
import { Card } from "@/components/ui/card";
import { ExamSubmissionsTable } from "@/components/mentor/exam-submissions-table";
import { connectDB } from "@/lib/db/connect";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import mongoose from "mongoose";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AiGradeButton } from "@/components/mentor/ai-grade-button";
import { ExamUnlockButton } from "@/components/mentor/exam-unlock-button";
import { MAX_EXAM_VIOLATIONS } from "@/lib/exam-proctoring";
import {
  ArrowLeft,
  Clock,
  FileCheck,
  Edit,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";
import { formatDateTimeUz } from "@/lib/utils";

interface ExamSubmissionsPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sinf?: string; guruh?: string }>;
}

export const metadata = {
  title: "Topshiriqlar va Baholash — ITXiva",
};

export default async function ExamSubmissionsPage({ params, searchParams }: ExamSubmissionsPageProps) {
  await requireMentorPage();
  const [resolvedParams, query] = await Promise.all([params, searchParams]);

  const [examRes, submissionsRes] = await Promise.all([
    getExamByIdForMentor(resolvedParams.id),
    getExamSubmissionsForMentor(resolvedParams.id),
  ]);

  if (!examRes.success || !examRes.data) {
    notFound();
  }

  const exam = examRes.data;
  const submissions = submissionsRes.data || [];
  const needsReview = submissions.filter((s) => s.status === "submitted").length;

  // Imtihon guruhlari va ulardagi o'quvchilar soni — sinf/guruh filtri uchun
  await connectDB();
  const examGroupIds = exam.groupIds.map(String).filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));
  const [groupDocs, sizes] = await Promise.all([
    Group.find({ _id: { $in: examGroupIds } }).select("name grade").lean<{ _id: mongoose.Types.ObjectId; name: string; grade: number }[]>(),
    User.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
      { $match: { role: "student", groupId: { $in: examGroupIds }, isActive: { $ne: false } } },
      { $group: { _id: "$groupId", n: { $sum: 1 } } },
    ]),
  ]);
  const sizeOf = new Map(sizes.map((x) => [String(x._id), x.n]));
  const examGroups = groupDocs.map((g) => ({ id: String(g._id), name: g.name, grade: g.grade, students: sizeOf.get(String(g._id)) ?? 0 }));
  const initialGroup = query.guruh && examGroups.some((g) => g.id === query.guruh) ? query.guruh : null;
  const initialGrade = initialGroup
    ? examGroups.find((g) => g.id === initialGroup)!.grade
    : examGroups.some((g) => g.grade === Number(query.sinf))
      ? Number(query.sinf)
      : null;
  const hasAutoOpen = exam.questions.some((q) => q.type === "open_ended" && q.grading !== "manual");

  return (
    <div className="space-y-4 animate-in fade-in pb-16">
      <div>
        <Link
          href="/mentor/exams"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 min-h-[44px] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Imtihonlar ro&apos;yxatiga qaytish
        </Link>
      </div>

      {/* Exam Overview Banner */}
      <Card className="p-6 rounded-2xl border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
              {exam.quarter}-chorak
            </span>
            {exam.isResultsPublished ? (
              <Badge variant="teal">Natijalar ochiq</Badge>
            ) : (
              <Badge variant="secondary">Natijalar yashiringan</Badge>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
            {exam.title}
          </h1>
          <p className="text-xs text-slate-500">
            Davomiyligi: {exam.durationMinutes} daqiqa &bull; Savollar: {exam.questions.length} ta &bull;
            O&apos;tish: {exam.passingScore}%
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/mentor/exams/${exam._id}/edit`}
            className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5" })}
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Tahrirlash</span>
          </Link>
        </div>
      </Card>

      {/* Topshiriqlar: sinf/guruh filtri bilan */}
      <ExamSubmissionsTable
        groups={examGroups}
        initial={{ grade: initialGrade, group: initialGroup }}
        actions={hasAutoOpen && needsReview > 0 ? <AiGradeButton kind="exam" id={String(exam._id)} pending={needsReview} /> : null}
        empty={
          <Card className="p-12 text-center rounded-3xl border-dashed border-slate-200 dark:border-slate-800 space-y-2">
            <FileCheck className="w-8 h-8 text-slate-500 dark:text-slate-400 mx-auto" />
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-200">Hozircha hech kim topshirmagan</h2>
            <p className="text-xs text-slate-500">O&apos;quvchilar imtihonni topshirishi bilan ularning javoblari shu yerda ko&apos;rinadi.</p>
          </Card>
        }
        columns={[
                { key: "student", label: "O'quvchi", thClassName: "px-4 py-3", tdClassName: "px-4 py-3.5", filter: "text" },
                { key: "group", label: "Guruh", thClassName: "px-4 py-3", tdClassName: "px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300" },
                { key: "submittedAt", label: "Topshirilgan vaqt", thClassName: "px-4 py-3", tdClassName: "px-4 py-3.5 text-xs text-slate-500", filter: false },
                { key: "status", label: "Holat", thClassName: "px-4 py-3", tdClassName: "px-4 py-3.5", filter: "options" },
                { key: "score", label: "Ball", thClassName: "px-4 py-3", tdClassName: "px-4 py-3.5 font-bold font-mono text-slate-900 dark:text-slate-100" },
                { key: "actions", label: "Amal", thClassName: "px-4 py-3 text-right", tdClassName: "px-4 py-3.5 text-right", controls: false },
              ]}
              rows={submissions.map((sub) => {
                const isGraded = sub.status === "graded";
                const isNeedsReview = sub.status === "submitted";
                const statusLabel = sub.lockedForViolations
                  ? "Bloklangan"
                  : isGraded
                    ? sub.isPassed
                      ? "O'tdi"
                      : "Yetmadi"
                    : isNeedsReview
                      ? "Tekshirish kerak"
                      : "Yechmoqda";
                return {
                  key: sub._id,
                  groupId: sub.groupId,
                  grade: sub.grade,
                  studentKey: sub.studentLogin,
                  done: sub.status !== "in_progress",
                  needsReview: isNeedsReview,
                  className: `hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors ${sub.isMain || sub.status === "in_progress" ? "" : "opacity-60"}`,
                  values: {
                    student: sub.studentName,
                    group: sub.groupName,
                    submittedAt: sub.submittedAt ? new Date(sub.submittedAt).toISOString() : null,
                    status: statusLabel,
                    score: sub.maxScore > 0 ? Math.round((sub.totalScore / sub.maxScore) * 100) : sub.totalScore,
                  },
                  cells: [
                    <>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{sub.studentName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{sub.studentLogin}</div>
                      {exam.maxAttempts > 1 && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{sub.attemptNumber}-urinish</span>
                          {sub.isMain ? <Badge variant="teal">Asosiy</Badge> : sub.status !== "in_progress" && <span>· oldingi</span>}
                        </div>
                      )}
                    </>,
                    sub.groupName,
                    sub.submittedAt ? formatDateTimeUz(sub.submittedAt) : "Topshirilmagan",
                    <>
                      {sub.lockedForViolations ? (
                        <Badge variant="rose" className="text-xs flex items-center gap-1 w-fit">
                          <ShieldAlert className="w-3 h-3" />
                          <span>Bloklangan</span>
                        </Badge>
                      ) : isGraded ? (
                        <Badge variant={sub.isPassed ? "teal" : "rose"} className="text-xs">
                          {sub.isPassed ? "O'tdi" : "Yetmadi"}
                        </Badge>
                      ) : isNeedsReview ? (
                        <Badge variant="amber" className="text-xs flex items-center gap-1 w-fit">
                          <Clock className="w-3 h-3" />
                          <span>Tekshirish kerak</span>
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          Yechmoqda
                        </Badge>
                      )}
                      {(sub.violations > 0 || sub.lockedForViolations) && (
                        <div className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          {sub.lockedForViolations
                            ? `${MAX_EXAM_VIOLATIONS} ta ogohlantirish — 0 ball`
                            : `${sub.violations}/${MAX_EXAM_VIOLATIONS} ogohlantirish`}
                        </div>
                      )}
                    </>,
                    `${sub.totalScore} / ${sub.maxScore}`,
                    <div key="a" className="inline-flex flex-wrap items-center justify-end gap-2">
                      {sub.lockedForViolations && <ExamUnlockButton submissionId={sub._id} studentName={sub.studentName} />}
                      <Link
                        href={`/mentor/exams/${exam._id}/submissions/${sub._id}`}
                        className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
                      >
                        <span>Baholash</span>
                        <ExternalLink className="w-3 h-3 ml-1" />
                      </Link>
                    </div>,
                  ],
                };
              })}
      />
    </div>
  );
}
