import { NextRequest, NextResponse } from "next/server";
import { purgeHiddenChatRooms } from "@/lib/chat/hidden-rooms";
import { isCronAuthorized } from "@/lib/cron-auth";
import { notifyFinishedExams, sendHomeworkDueReminders } from "@/lib/notifications/scheduled";
import { runGamificationCron } from "@/lib/gamification/cron";
import { retryFailedAiWork } from "@/lib/ai/retry";
import { applyMissedHomeworkPenalties, applyMonthlyHomeworkPenalties } from "@/lib/homework-penalties";
import { awardQuizPlaces } from "@/lib/quiz-places";
import { recoverLostCoins } from "@/lib/coin-recovery";
import { settleRecentExamRewards } from "@/lib/exam-rewards";
import { rollForwardLessons } from "@/lib/lesson-plan";
import { deleteObjectsOlderThan } from "@/lib/storage/r2";
import { CHAT_MESSAGE_TTL_DAYS, ensureChatTtl } from "@/lib/db/models/chat.model";

// Vercel Cron kuniga bir marta chaqiradi (vercel.json). Vercel so'rovga
// `Authorization: Bearer <CRON_SECRET>` sarlavhasini o'zi qo'shadi.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Ruxsat berilmagan" }, { status: 401 });
  }

  try {
    // Har qadam mustaqil: bittasi xato bersa ham qolganlari (jarimalar, coin tiklash, chat fayllarini o'chirish) bajariladi
    const [homework, exams] = await Promise.all([
      sendHomeworkDueReminders().catch((error) => {
        console.error("Homework reminders cron error:", error);
        return null;
      }),
      notifyFinishedExams().catch((error) => {
        console.error("Finished exams cron error:", error);
        return null;
      }),
    ]);
    // Gamifikatsiya xatosi boshqa eslatmalarga ta'sir qilmasin
    const gamification = await runGamificationCron().catch((error) => {
      console.error("Gamification cron error:", error);
      return null;
    });
    // AI band bo'lgani uchun bajarilmay qolgan tekshiruvlar (vaqt chegarasi bilan)
    const aiRetry = await retryFailedAiWork({ budgetMs: 30_000 }).catch((error) => {
      console.error("AI retry cron error:", error);
      return null;
    });
    // Zaxira: 5 daqiqalik cron ishlamay qolgan bo'lsa ham vazifa jarimalari qo'llanadi
    const homeworkPenalties = await applyMissedHomeworkPenalties().catch((error) => {
      console.error("Homework penalty cron error:", error);
      return null;
    });
    // Bajarilmagan eski vazifalar: har yangi oyda yana jarima (oyda bir marta)
    const monthlyHomework = await applyMonthlyHomeworkPenalties().catch((error) => {
      console.error("Monthly homework penalty cron error:", error);
      return null;
    });
    // Test reytingi yakunlangan darslar: 1–3 o'ringa bonus coin
    const quizPlaces = await awardQuizPlaces().catch((error) => {
      console.error("Quiz places cron error:", error);
      return null;
    });
    // O'zini o'zi tiklash: oxirgi 2 kunda biror sabab bilan berilmay qolgan coinlar (sovrin, test, kirish bonusi)
    const coinRecovery = await recoverLostCoins(new Date(Date.now() - 2 * 86_400_000)).catch((error) => {
      console.error("Coin recovery cron error:", error);
      return null;
    });
    // Imtihon mukofoti (o'tgan — 100, 90+ — 200 coin): biror sabab bilan berilmay qolganlari
    const examRewards = await settleRecentExamRewards().catch((error) => {
      console.error("Exam rewards cron error:", error);
      return null;
    });
    // Orqada qolgan darslar (sanasi o'tgan, lekin hali o'tilmagan) jadval bo'yicha oldinga suriladi
    const lessonDates = await rollForwardLessons().catch((error) => {
      console.error("Lesson roll-forward error:", error);
      return null;
    });
    // Chat ovozli xabarlari va rasmlari: xabarlarning o'zi CHAT_MESSAGE_TTL_DAYS (30) kunda bazadan o'chadi (TTL), fayllari shu yerda
    await ensureChatTtl().catch((error) => console.error("Chat TTL index error:", error));
    const chatCutoff = new Date(Date.now() - CHAT_MESSAGE_TTL_DAYS * 86_400_000);
    const chatVoiceDeleted = await Promise.all([deleteObjectsOlderThan("chat/voice/", chatCutoff), deleteObjectsOlderThan("chat/img/", chatCutoff), deleteObjectsOlderThan("chat/note/", chatCutoff), deleteObjectsOlderThan("chat/file/", chatCutoff), deleteObjectsOlderThan("stories/", new Date(Date.now() - 2 * 86_400_000))])
      .then((n) => n.reduce((a, b) => a + b, 0))
      .catch((error) => {
        console.error("Chat media cleanup error:", error);
        return null;
      });
    // O'quvchilar o'chirgan (yashirilgan) suhbatlar: 30 kun ustoz kuzatuvida turadi, keyin xonasi ham tozalanadi
    const hiddenRoomsPurged = await purgeHiddenChatRooms(chatCutoff).catch((error) => {
      console.error("Hidden chat rooms purge error:", error);
      return null;
    });
    return NextResponse.json({ ok: true, homework, examsNotified: exams, gamification, aiRetry, homeworkPenalties, monthlyHomework, quizPlaces, coinRecovery, examRewards, lessonDates, chatVoiceDeleted, hiddenRoomsPurged });
  } catch (error) {
    console.error("Daily cron error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
