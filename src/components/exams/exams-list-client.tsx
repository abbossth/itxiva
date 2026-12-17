"use client";

import { useMemo, useState } from "react";
import Link from "@/components/ui/link";
import { IExamData } from "@/lib/db/models/exam.model";
import { IExamSubmissionData } from "@/lib/db/models/exam-submission.model";
import { ExamCard } from "./exam-card";
import { EmptyState } from "@/components/shared/empty-state";
import { GraduationCap, Clock, CheckCircle2, ArrowRight, Hourglass } from "lucide-react";
import { formatDateTimeUz } from "@/lib/utils";

interface ExamsListClientProps {
  active: Array<{ exam: IExamData; submission: IExamSubmissionData | null; canRetake?: boolean }>;
  upcoming: Array<{ exam: IExamData }>;
  past: Array<{ exam: IExamData; submission: IExamSubmissionData | null }>;
}

export function ExamsListClient({ active, upcoming, past }: ExamsListClientProps) {
  const [currentTab, setCurrentTab] = useState<"active" | "upcoming" | "past">("active");
  const isDone = (s: IExamSubmissionData | null) => s?.status === "submitted" || s?.status === "graded";
  // Topshirilmaganlar birinchi: davom etayotgan, keyin tugashi yaqinroq bo'lganlar
  const sorted = useMemo(
    () =>
      [...active].sort((a, b) => {
        const rank = (x: (typeof active)[number]) => (x.submission?.status === "in_progress" ? 0 : isDone(x.submission) ? 2 : 1);
        return rank(a) - rank(b) || new Date(a.exam.endTime).getTime() - new Date(b.exam.endTime).getTime();
      }),
    [active]
  );
  const done = active.filter((a) => isDone(a.submission)).length;
  const next = sorted.find((a) => !isDone(a.submission));
  const pct = active.length ? Math.round((done / active.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {active.length > 0 && (
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-emerald-600 p-5 text-white shadow-lg shadow-teal-500/20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-white/80">Ochiq imtihonlar</p>
              <p className="mt-1 text-2xl font-black tabular-nums">
                {done} / {active.length} topshirildi
              </p>
              <p className="mt-1 text-sm text-white/85">
                {next
                  ? next.submission?.status === "in_progress"
                    ? `«${next.exam.title}» davom etmoqda — vaqt ketyapti`
                    : `Keyingisi: «${next.exam.title}» · ${formatDateTimeUz(next.exam.endTime)} gacha`
                  : "Barakalla! Hammasini topshirdingiz 🎉"}
              </p>
            </div>
            {next && (
              <Link
                href={`/exams/${next.exam._id}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white px-4 py-2 text-sm font-black text-teal-700 shadow hover:bg-teal-50"
              >
                {next.submission?.status === "in_progress" ? <Hourglass className="h-4 w-4" /> : null}
                {next.submission?.status === "in_progress" ? "Davom ettirish" : "Boshlash"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => setCurrentTab("active")}
          className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap min-h-[44px] ${
            currentTab === "active"
              ? "border-teal-500 text-teal-600 dark:text-teal-400"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Faol imtihonlar</span>
          {active.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-teal-500/10 text-teal-600 dark:text-teal-400 font-extrabold">
              {active.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab("upcoming")}
          className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap min-h-[44px] ${
            currentTab === "upcoming"
              ? "border-teal-500 text-teal-600 dark:text-teal-400"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Kutilayotgan</span>
          {upcoming.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-extrabold">
              {upcoming.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab("past")}
          className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap min-h-[44px] ${
            currentTab === "past"
              ? "border-teal-500 text-teal-600 dark:text-teal-400"
              : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Yakunlangan</span>
          {past.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-extrabold">
              {past.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      {currentTab === "active" && (
        <div>
          {active.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Ayni paytda faol imtihonlar yo'q"
              description="Guruhingiz uchun yangi imtihon e'lon qilinganda bu yerda ko'rinadi."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {sorted.map(({ exam, submission, canRetake }) => (
                <ExamCard
                  key={exam._id.toString()}
                  exam={exam}
                  submission={submission}
                  category="active"
                  canRetake={canRetake}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {currentTab === "upcoming" && (
        <div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Kutilayotgan imtihonlar yo'q"
              description="Kelgusida rejalashtirilgan imtihonlar bu yerda aks etadi."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {upcoming.map(({ exam }) => (
                <ExamCard
                  key={exam._id.toString()}
                  exam={exam}
                  submission={null}
                  category="upcoming"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {currentTab === "past" && (
        <div>
          {past.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Tugagan imtihonlar tarixi bo'sh"
              description="Siz topshirgan o'tgan imtihonlar shu yerda saqlanadi."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {past.map(({ exam, submission }) => (
                <ExamCard
                  key={exam._id.toString()}
                  exam={exam}
                  submission={submission}
                  category="past"
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
