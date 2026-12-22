import { redirect } from "next/navigation";
import { OFFICIAL_EXAM } from "@/lib/official-exam";
import { cookies } from "next/headers";
import { unreadTotal } from "@/lib/chat/core";
import { getCurrentUser } from "@/lib/auth/guards";
import { Header } from "@/components/layout/header";
import { DesktopNav } from "@/components/layout/desktop-nav";
import { SectionTabs } from "@/components/layout/section-tabs";
import { MobileNav } from "@/components/layout/mobile-nav";
import { CommandPaletteTrigger } from "@/components/layout/command-palette-trigger";
import { SIDEBAR_COOKIE } from "@/components/layout/nav-links";
import { getOrdersBadgeCount } from "@/actions/shop.actions";
import { getHomeworkBadgeCount } from "@/actions/homework.actions";
import { getAppSettings } from "@/lib/settings";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Promo } from "@/lib/db/models/promo.model";
import { getStudentLevelState } from "@/actions/gamification.actions";
import { getMentorLook } from "@/lib/character/mentor-look";
import { getQuestsBadgeCount } from "@/actions/quest-review.actions";
import { LevelUpModal } from "@/components/gamification/level-up-modal";
import { WhatsNewModal } from "@/components/news/whats-new-modal";
import { ExamReminder } from "@/components/practice/exam-reminder";
import { getPracticeSettings } from "@/lib/practice/settings";
import { daysUntil } from "@/lib/practice/service";
import { RewardCelebration } from "@/components/gamification/reward-celebration";
import { LiveGameNotice } from "@/components/live/live-game-notice";
import { PasteLimit } from "@/components/anti-cheat/paste-limit";
import { PenaltyNotice } from "@/components/gamification/penalty-notice";
import { accentCss } from "@/lib/theme-accents";
import { resolveAmbience } from "@/lib/ambience";
import { toDateKey } from "@/lib/schedule";
import { LevelBackdrop } from "@/components/layout/level-ambience";
import { AnnouncementModal } from "@/components/announcements/announcement-modal";
import { ChatDock } from "@/components/chat/chat-dock";
import { ExamQuiet } from "@/components/exams/exam-quiet";
import { pendingExamCount } from "@/lib/exams/pending";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { BirthdayCelebration, type BirthdayInfo } from "@/components/birthday/birthday-celebration";
import { BIRTHDAY_COINS, todaysBirthdays } from "@/lib/birthdays";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentUser();

  if (!session) {
    redirect("/login");
  }

  if (session.mustChangePassword) {
    redirect("/change-password");
  }
  await connectToDatabase();

  const [orders, homework, quests, chat, cookieStore, settings, levelState, exams] = await Promise.all([
    getOrdersBadgeCount(),
    getHomeworkBadgeCount(),
    getQuestsBadgeCount(),
    // Chat nishoni xato bersa ham sahifa ochilaveradi
    unreadTotal({ userId: session.userId, role: session.role, groupId: session.groupId ?? null, fullName: session.fullName }).catch(() => 0),
    cookies(),
    getAppSettings(),
    session.role === "student" ? getStudentLevelState() : null,
    session.role === "student" ? pendingExamCount(session.userId, session.groupId).catch(() => 0) : 0,
  ]);
  // Balans va bezak sozlamasi daraja holati bilan birga o'qiladi; gamifikatsiya o'chiq bo'lsagina alohida so'rov
  const me =
    session.role !== "student"
      ? null
      : levelState
        ? { spendableBalance: levelState.summary.balance, celebrationsEnabled: levelState.celebrationsEnabled }
        : await User.findById(session.userId).select("spendableBalance celebrationsEnabled").lean();
  const balance = session.role === "student" ? me?.spendableBalance ?? 0 : null;
  // Ustoz personaji (yaratgan bo'lsa) — yuqoridagi avatarda yuzi
  const look = levelState?.look ?? (session.role === "mentor" ? await getMentorLook(session.userId).catch(() => null) : null);
  const accentStyle = accentCss(settings.accent);
  const sidebarCollapsed = cookieStore.get(SIDEBAR_COOKIE)?.value === "1";
  const gamification = settings.gamification.enabled;
  const promos = session.role === "mentor" ? await Promo.countDocuments({ status: "pending" }).catch(() => 0) : 0;
  const badges = { orders, homework, quests, chat, promos, exams };
  // Tug'ilgan kun: egasining ekrani kun bo'yi bezatiladi; guruhdoshlar va ustozga — tabrik (dars bo'lsa — dars paytidan)
  const birthdays = await todaysBirthdays().catch(() => []);
  const myBirthday = session.role === "student" ? birthdays.find((p) => p.id === session.userId) : undefined;
  // Imtihon eslatmasi: yakuniy nazoratgacha 14 kun qolganidan boshlab o'quvchilarga har kuni
  const practice = session.role === "student" ? await getPracticeSettings().catch(() => null) : null;
  // Rasmiy imtihon sanasi (maktab grafigi) sozlamadagidan keyin bo'lsa — shu sanaga sanaladi
  const examDate = practice ? (OFFICIAL_EXAM.date > practice.examDate ? OFFICIAL_EXAM.date : practice.examDate) : "";
  const examDaysLeft = practice?.enabled ? daysUntil(examDate) : null;
  const birthday: BirthdayInfo = {
    dateKey: toDateKey(),
    me: myBirthday ? { name: myBirthday.name } : null,
    mates: birthdays
      .filter((p) => p.open && p.id !== session.userId && (session.role === "mentor" || (p.groupId !== null && p.groupId === session.groupId)))
      .map((p) => ({ id: p.id, name: p.name, groupName: session.role === "mentor" ? p.groupName : "" })),
    coins: BIRTHDAY_COINS,
  };
  // Bezaklar: o'quvchi profilida effektlarni o'chirgan bo'lsa — ko'rsatilmaydi
  const effectsOn = session.role !== "student" || me?.celebrationsEnabled !== false;
  const ambience = effectsOn ? resolveAmbience(settings.ambience, toDateKey()) : null;
  const studentLevel =
    effectsOn && gamification && settings.ambience.levelEffects && session.role === "student" ? levelState?.summary.level ?? null : null;

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-slate-50 dark:bg-bg">
      {studentLevel && <LevelBackdrop level={studentLevel} />}
      {/* Mentor tanlagan asosiy rang: qiymatlar faqat koddagi tayyor shkalalardan olinadi */}
      {accentStyle && <style>{accentStyle}</style>}
      {/* Lokal ishlab chiqishda: bu yerdagi o'zgarishlar (masalan, parol tiklash) itxiva.uz ga ta'sir qilmaydi */}
      {process.env.NODE_ENV !== "production" && (
        <div className="bg-amber-400 text-amber-950 text-xs font-bold text-center px-3 py-1.5">
          LOKAL TEST BAZASI — bu yerdagi o&apos;zgarishlar itxiva.uz saytiga ta&apos;sir qilmaydi
        </div>
      )}

      {(birthday.me || birthday.mates.length > 0) && (
        <ExamQuiet>
          <BirthdayCelebration info={birthday} />
        </ExamQuiet>
      )}

      {/* Sticky Top Header */}
      <Header user={session} balance={balance} ambience={ambience ?? undefined} level={studentLevel} look={look} />

      {/* Main body with sticky desktop sidebar */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <DesktopNav
          user={session}
          badges={badges}
          defaultCollapsed={sidebarCollapsed}
          level={levelState?.summary}
          look={look}
          gamification={gamification}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 pt-4 sm:pt-5 pb-28 md:pb-8">
          <SectionTabs role={session.role} badges={badges} gamification={gamification} />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileNav role={session.role} badges={badges} gamification={gamification} />

      {/* Imtihon paytida: quyidagi oynalar, tabriklar, chat oynasi va takliflar chiqmaydi (imtihon tugagach — chiqadi) */}
      <ExamQuiet>
      {/* Yangi daraja: o'quvchi keyingi kirishida bir marta tabriklanadi */}
      {levelState?.levelUp && <LevelUpModal key={levelState.levelUp.level} info={levelState.levelUp} />}

      {/* Coin yoki XP olinganda: o'yindagidek tabrik (daraja oynasidan keyin) */}
      {/* Jarima (sababsiz qoldirish, topshirilmagan vazifa): qancha coin olingani va sababi — tabrikdan oldin */}
      {/* Guruhda jonli o'yin ochilganda: ekran o'rtasida "Qo'shilish" (header tugmasi ham shu holatdan) */}
      {session.role === "student" && <LiveGameNotice />}
      <ChatDock me={session.userId} role={session.role} />
      {/* Ilova (PWA) rejimida: tepadan pastga tortib yangilash */}
      <PullToRefresh />
      {session.role === "student" && <PenaltyNotice waitForLevelUp={Boolean(levelState?.levelUp)} />}
      {session.role === "student" && <RewardCelebration waitForLevelUp={Boolean(levelState?.levelUp)} />}

      {/* Mentor e'lonlari: kirishda modal oynada (daraja va mukofot oynalari bilan navbat bilan) */}
      {session.role === "student" && <AnnouncementModal waitForLevelUp={Boolean(levelState?.levelUp)} effects={effectsOn} />}

      {/* Platforma yangiliklari: yangi imkoniyat chiqqanda bir marta slaydlar bilan tushuntiriladi (lib/whats-new.ts) */}
      {/* O'quvchiga — o'quvchilarga tegishli, mentorga — mentorga tegishli o'zgarishlar */}
      <WhatsNewModal waitForLevelUp={Boolean(levelState?.levelUp)} />
      {practice && examDaysLeft !== null && examDaysLeft <= 14 && <ExamReminder daysLeft={examDaysLeft} examDate={examDate} todayKey={toDateKey()} />}
      </ExamQuiet>
      {/* O'quvchi: 100 belgidan uzun matnni nusxalab ham, yozish maydonlariga qo'yib ham bo'lmaydi */}
      {session.role === "student" && <PasteLimit />}

      {/* Ctrl+K: sahifalar va amallarni qidirish (kontenti birinchi ochilganda yuklanadi) */}
      <CommandPaletteTrigger role={session.role} gamification={gamification} />
    </div>
  );
}
