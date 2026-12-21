"use server";

import { cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { getCurrentUser, requireStudent } from "@/lib/auth/guards";
import { getAppSettings } from "@/lib/settings";
import { buildLevels, levelProgress } from "@/lib/gamification/levels";
import { dailyCheckIn } from "@/lib/gamification/quests";
import { dayKey } from "@/lib/gamification/periods";

export interface LevelSummary {
  level: number;
  name: string;
  xp: number;
  /** Keyingi daraja chegarasi; oxirgi darajada null */
  nextXp: number | null;
  nextName: string | null;
  percent: number;
  toNext: number;
  balance: number;
}

export interface LevelUpInfo {
  level: number;
  name: string;
  xp: number;
  bonus: number;
  nextLevel: number | null;
  nextName: string | null;
  nextXp: number | null;
}

/** Yon menyu va sarlavha uchun: o'quvchining darajasi va tabrik oynasi (gamifikatsiya yoqilgan bo'lsa) */
export async function getStudentLevelState(): Promise<{ summary: LevelSummary; levelUp: LevelUpInfo | null; celebrationsEnabled: boolean; look: GameLook | null } | null> {
  const session = await getCurrentUser();
  if (session?.role !== "student") return null;
  const { gamification } = await getAppSettings();
  if (!gamification.enabled) return null;

  await connectToDatabase();
  // Har sahifada bitta o'qish. Kuniga birinchi ochilishda: seriya va "Platformaga kiring" topshirig'i
  // (shundan keyin XP/balans o'zgargan bo'lishi mumkin — qayta o'qiladi)
  const SEL = "xp level spendableBalance pendingLevelUp celebrationsEnabled streak.lastDayKey character";
  let user = await User.findById(session.userId).select(SEL).lean();
  if (!user) return null;
  if (user.streak?.lastDayKey !== dayKey()) {
    try {
      await dailyCheckIn(session.userId);
      user = (await User.findById(session.userId).select(SEL).lean()) ?? user;
    } catch (error) {
      console.error("Daily check-in error:", error);
    }
  }

  const levels = buildLevels(gamification.levelThresholds);
  const p = levelProgress(user.xp ?? 0, levels);
  const summary: LevelSummary = {
    level: p.current.level,
    name: p.current.name,
    xp: p.xp,
    nextXp: p.next?.minXp ?? null,
    nextName: p.next?.name ?? null,
    percent: p.percent,
    toNext: p.toNext,
    balance: user.spendableBalance ?? 0,
  };

  const pending = user.pendingLevelUp ?? null;
  const reached = pending ? levels[pending - 1] : null;
  const after = pending ? levels[pending] ?? null : null;
  const levelUp: LevelUpInfo | null = reached
    ? {
        level: reached.level,
        name: reached.name,
        xp: p.xp,
        bonus: gamification.levelUpBonus,
        nextLevel: after?.level ?? null,
        nextName: after?.name ?? null,
        nextXp: after?.minXp ?? null,
      }
    : null;
  // Sarlavha va yon menyudagi avatar — o'quvchining o'z personaji (yuzi)
  const lvl = Math.max(1, user.level ?? summary.level);
  const raw = (user.character?.look ?? null) as Record<string, unknown> | null;
  const look = gameLook(cleanLook(raw, user.character?.owned ?? [], lvl, user.character?.power ?? 0, raw?.color), lvl);
  return { summary, levelUp, celebrationsEnabled: user.celebrationsEnabled !== false, look };
}

/** Tabrik oynasi yopildi — qayta ko'rsatilmaydi */
export async function acknowledgeLevelUpAction(): Promise<void> {
  const session = await requireStudent();
  await connectToDatabase();
  await User.updateOne({ _id: session.userId }, { $set: { pendingLevelUp: null } });
}
