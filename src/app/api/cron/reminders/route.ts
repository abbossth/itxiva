import { NextRequest, NextResponse } from "next/server";
import { runOfficialExamJobs } from "@/lib/official-exam-jobs";
import { finalizeExpiredAttempts } from "@/lib/exams/finalize";
import { applyReadyPenalty, warnReadyPenalty } from "@/lib/practice/ready-penalty";
import { runTelegramGroupJobs } from "@/lib/telegram/groups";
import { isCronAuthorized } from "@/lib/cron-auth";
import { sendLessonReminders } from "@/lib/notifications/scheduled";
import { closeExpiredSessions } from "@/lib/attendance/core";
import { applyMissedHomeworkPenalties } from "@/lib/homework-penalties";
import { finishStaleLiveGames } from "@/lib/live-game/finish";
import { expireStudentLobbies } from "@/lib/live-game/student-games";
import { applyGamificationFixes } from "@/lib/gamification-fixes";
import { openDailyGame } from "@/lib/live-game/daily";
import { celebrateBirthdays } from "@/lib/birthdays";
import { connectToDatabase } from "@/lib/db/connect";
import { applyLessonDateFixes } from "@/lib/lesson-plan-fixes";
import { autoPublishTodayLessons } from "@/lib/auto-publish";
import { remindPendingExams } from "@/lib/exams/pending";
import { sendHomeworkCountdownReminders } from "@/lib/homework-countdown";

// Har 5 daqiqada GitHub Actions chaqiradi (.github/workflows/lesson-reminders.yml):
// Vercel'ning bepul tarifida cron kuniga bir martadan ortiq ishlamaydi.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Ruxsat berilmagan" }, { status: 401 });
  }

  try {
    await connectToDatabase();
    // Mentor yopishni unutgan davomat sessiyalari shu yerda yopiladi
    // Har qadam mustaqil: bittasi xato bersa ham qolganlari bajariladi
    const [lessons, closedSessions] = await Promise.all([
      sendLessonReminders().catch((error) => {
        console.error("Lesson reminders cron error:", error);
        return null;
      }),
      closeExpiredSessions().catch((error) => {
        console.error("Close attendance sessions cron error:", error);
        return null;
      }),
    ]);
    // Muddati o'tgan uyga vazifalar: topshirmaganlarga jarima (xatosi boshqa ishlarga ta'sir qilmaydi)
    const homeworkPenalties = await applyMissedHomeworkPenalties().catch((error) => {
      console.error("Homework penalty error:", error);
      return null;
    });
    // Mentor yopishni unutgan jonli o'yinlar
    const liveGames = await finishStaleLiveGames().catch((error) => {
      console.error("Live game cron error:", error);
      return null;
    });
    // Hech kim boshlamagan o'quvchi o'yinlari: bekor qilinadi, coin qaytariladi
    const studentLobbies = await expireStudentLobbies().catch((error) => {
      console.error("Student game expiry error:", error);
      return null;
    });
    // Har kuni 21:00 (Toshkent) — barcha sinflar uchun katta jonli o'yin (kuniga bir marta)
    const dailyGame = await openDailyGame().catch((error) => {
      console.error("Daily live game error:", error);
      return null;
    });
    // Tug'ilgan kunlar: +10 coin va guruh chatiga e'lon (dars bo'lsa — dars boshlanganda), yiliga bir marta
    const birthdays = await celebrateBirthdays().catch((error) => {
      console.error("Birthday cron error:", error);
      return null;
    });
    // Bir martalik: jarimada olingan XP qaytariladi, qaytarilgan jarimalar sanoqdan chiqadi
    const gamificationFixes = await applyGamificationFixes().catch((error) => {
      console.error("Gamification fix error:", error);
      return null;
    });
    // Bir martalik: 1-chorak dars sanalari va vazifa muddatlarini jadval bo'yicha to'g'irlash
    const lessonDateFix = await applyLessonDateFixes().catch((error) => {
      console.error("Lesson date fix error:", error);
      return null;
    });
    // Kun darsi dars boshlanishida o'quvchilarga ochiladi (vazifasi va testi bilan)
    const autoPublished = await autoPublishTodayLessons().catch((error) => {
      console.error("Auto publish error:", error);
      return null;
    });
    // Ochiq imtihonni topshirmaganlarga: kuniga 3 marta (08:00, 13:00, 19:00) chatda va Telegram'da eslatma
    // Imtihonni boshlab, brauzerni yopib ketganlarning vaqti tugagan urinishlari — oxirgi saqlangan javoblar bilan yakunlanadi
    const examsFinalized = await finalizeExpiredAttempts({ startedAt: { $lt: new Date(Date.now() - 60_000) } }).catch((error) => {
      console.error("Expired exam attempts cron error:", error);
      return null;
    });
    // «Testlar»: 22-dekabr 23:59:59 dan keyin tayyorligi 90% dan past bo'lganlarga bir martalik −500 coin (zaxira; aniq vaqtda server taymeri)
    const readyPenalty = await applyReadyPenalty().catch((error) => {
      console.error("Practice ready penalty cron error:", error);
      return null;
    });
    // Muddatgacha: 90% dan pastlarga «ITXiva» chatida ogohlantirish (darhol va oxirgi 3 soatda), har bosqich bir marta
    const readyWarn = await warnReadyPenalty().catch((error) => {
      console.error("Practice ready warning cron error:", error);
      return null;
    });
    // Telegram guruhlari: imtihon e'lon/eslatmalari, ustoz e'lonlari, vazifa muddati (guruhga mos)
    // Rasmiy imtihon (maktab grafigi): guruhlarga e'lon va chaqiruv, o'quvchilarga «ITXiva» xabari
    const officialExam = await runOfficialExamJobs().catch((error) => {
      console.error("Official exam jobs error:", error);
      return null;
    });
    const telegramGroups = await runTelegramGroupJobs().catch((error) => {
      console.error("Telegram group jobs cron error:", error);
      return null;
    });
    const examReminders = await remindPendingExams().catch((error) => {
      console.error("Exam reminder error:", error);
      return null;
    });
    // Uyga vazifa: topshirmaganlarga 10, 7, 5, 3 va 1 kun qolganda «ITXiva» chatida eslatma (9:00–21:00)
    const homeworkCountdown = await sendHomeworkCountdownReminders().catch((error) => {
      console.error("Homework countdown error:", error);
      return null;
    });
    return NextResponse.json({ ok: true, homeworkCountdown, officialExam, telegramGroups, readyPenalty, readyWarn, examsFinalized, examReminders, lessons, closedSessions, homeworkPenalties, liveGames, studentLobbies, dailyGame, birthdays, gamificationFixes, lessonDateFix, autoPublished });
  } catch (error) {
    console.error("Reminder cron error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
