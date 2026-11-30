import { LiveGame, LIVE_GAME_MODES, type LiveGameMode } from "@/lib/db/models/live-game.model";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { connectToDatabase } from "@/lib/db/connect";
import { countLiveQuestions, pickGradeQuestionSets, pickQuestions } from "@/lib/live-game/questions";
import { bridgeLength, emptyCells, makeCracks } from "@/lib/live-game/adventures";
import { initialTeamCells, isTeamAdventure, teamsFor } from "@/lib/live-game/team-adventures";
import { isTeamMode, LIVE_MODES } from "@/lib/live-game/modes";
import { dateFromKey, toDateKey } from "@/lib/schedule";
import { notifyGroup } from "@/lib/notifications/notify";

// Har kuni kechqurun (Toshkent 21:00) barcha sinflar uchun katta jonli o'yin: turi tasodifiy, har o'quvchiga o'z
// sinfining savollari. Ustoz bo'lmasa ham o'zi boshlanadi va yuradi (proyektor yo'q — server boshqaradi).
// 5 daqiqalik cron chaqiradi; kuniga bir marta. Bu fayl "use server" emas.

export const DAILY_GAME_HOUR = 21;
/** G'oliblar: 1-, 2-, 3-o'rin; jamoaviyda g'olib jamoaning har bir a'zosiga */
export const DAILY_PRIZES = [30, 20, 10];
export const DAILY_TEAM_PRIZE = 20;
const DAILY_QUESTIONS = 10;
/** Kutish zali: "Avto" qoidasi (3+ o'yinchi, 1 daqiqa hech kim qo'shilmasa); shuncha vaqtdan keyin 2 kishi bo'lsa ham boshlanadi */
export const DAILY_HARD_START_MS = 15 * 60_000;

const tashkentHour = (now: Date) => new Date(now.getTime() + 5 * 3_600_000).getUTCHours();

export function dailyGameOptions(mode: LiveGameMode) {
  // Katta o'yin doim final jang bilan tugaydi
  if (mode === "arena") return { minigames: false, arena: true, teamArena: false };
  if (mode === "galaxy" || mode === "zone") return { minigames: false, arena: true, teamArena: false };
  return { minigames: true, arena: true, teamArena: false, zone: true };
}

export function dailyGamePrizes(mode: LiveGameMode): number[] {
  return isTeamMode(mode) ? [DAILY_TEAM_PRIZE, 0, 0] : [...DAILY_PRIZES];
}

/** Bugungi kechki o'yin (bo'lsa) */
export async function todaysDailyGame(now = new Date()) {
  await connectToDatabase();
  return LiveGame.findOne({ daily: true, createdAt: { $gte: dateFromKey(toDateKey(now)) } })
    .select("_id mode status createdAt")
    .sort({ createdAt: -1 })
    .lean();
}

export async function openDailyGame(now = new Date(), rng: () => number = Math.random): Promise<string | null> {
  if (tashkentHour(now) !== DAILY_GAME_HOUR) return null;
  await connectToDatabase();
  if (await todaysDailyGame(now)) return null;
  const host = await User.findOne({ role: "mentor" }).sort({ createdAt: 1 }).select("_id").lean();
  if (!host) return null;
  const groups = await Group.find({ isActive: { $ne: false } }).select("_id grade").lean();
  if (groups.length === 0) return null;
  // Asosiy to'plam — eng ko'p savolli guruhdan; boshqa sinflarga o'z savollari
  const counts = await Promise.all(groups.map((g) => countLiveQuestions(g._id, "all", now)));
  const best = counts.indexOf(Math.max(...counts));
  if (best < 0 || counts[best] === 0) return null;
  const base = groups[best];
  const questions = await pickQuestions(base._id, "all", DAILY_QUESTIONS, now);
  if (questions.length === 0) return null;
  const grade = typeof base.grade === "number" ? base.grade : null;

  const mode = LIVE_GAME_MODES[Math.floor(rng() * LIVE_GAME_MODES.length)];
  const teams = isTeamAdventure(mode) ? teamsFor(mode, 2) : 2;
  const prizes = dailyGamePrizes(mode);
  const game = await LiveGame.create({
    mentorId: host._id,
    groupId: base._id,
    mode,
    source: "all",
    teams,
    prizes,
    questions,
    options: dailyGameOptions(mode),
    cells: mode === "territory" ? emptyCells() : isTeamAdventure(mode) ? initialTeamCells(mode, teams) : [],
    cracks: mode === "bridge" ? makeCracks(bridgeLength(questions.length)) : [],
    allGrades: true,
    gradeQuestions: [...(grade !== null ? [{ grade, questions }] : []), ...(await pickGradeQuestionSets(questions, grade, DAILY_QUESTIONS, now))],
    autoplay: true,
    daily: true,
  });
  for (const g of groups) {
    notifyGroup(g._id, "live_game", {
      gameId: game._id.toString(),
      modeTitle: `Kechki katta o'yin: ${LIVE_MODES[mode].title}`,
      tagline: LIVE_MODES[mode].tagline,
      topPrize: prizes[0] || undefined,
    });
  }
  return game._id.toString();
}
