"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db/connect";
import { AppSettings } from "@/lib/db/models/app-settings.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { requireMentor } from "@/lib/auth/guards";
import { forgetAppSettings, isAcademicYear } from "@/lib/settings";
import { isAccentId } from "@/lib/theme-accents";
import { gamificationSettingsSchema } from "@/lib/validations/gamification.schema";
import { ensureSystemQuests } from "@/lib/gamification/quests";
import { parseAmbience, SEASON_MODES } from "@/lib/ambience";
import { parseStudentGames } from "@/lib/live-game/student-games-config";
import { parseAttendance } from "@/lib/attendance/settings";
import { isPremiumPrice, PREMIUM_PRICE_MAX, PREMIUM_PRICE_MIN } from "@/lib/premium";
import type { ActionResult } from "./auth.actions";

/** Joriy o'quv yili, chorak va asosiy rang — barcha foydalanuvchilar uchun */
export async function updateAppSettingsAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const { academicYear, quarter, accent, studentProfileEdit } = (input ?? {}) as Record<string, unknown>;

  if (!isAcademicYear(academicYear)) return { success: false, message: "O'quv yili noto'g'ri (masalan: 2026-2027)" };
  if (typeof quarter !== "number" || !Number.isInteger(quarter) || quarter < 1 || quarter > 4) {
    return { success: false, message: "Chorak 1 dan 4 gacha bo'lishi kerak" };
  }
  if (!isAccentId(accent)) return { success: false, message: "Rang noto'g'ri tanlangan" };
  if (typeof studentProfileEdit !== "boolean") return { success: false, message: "Sozlama noto'g'ri" };

  await connectToDatabase();
  await AppSettings.updateOne({ key: "global" }, { $set: { academicYear, quarter, accent, studentProfileEdit } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({
    actorId: mentor.userId,
    action: "UPDATE_SETTINGS",
    details: { academicYear, quarter, accent, studentProfileEdit },
  });

  // Rang va standart chorak barcha sahifalarga ta'sir qiladi
  revalidatePath("/", "layout");
  return { success: true, message: "Sozlamalar saqlandi" };
}

/** Gamifikatsiya: yoqish kaliti, darajalar va coin iqtisodiyoti chegaralari */
export async function updateGamificationSettingsAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const parsed = gamificationSettingsSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };

  await connectToDatabase();
  await AppSettings.updateOne({ key: "global" }, { $set: { gamification: parsed.data } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({ actorId: mentor.userId, action: "UPDATE_GAMIFICATION", details: parsed.data });
  // Yoqilganda kunlik odatlar (test, material, kirish) topshiriq sifatida paydo bo'ladi
  if (parsed.data.enabled) await ensureSystemQuests(parsed.data);

  // Menyu, reyting va o'quvchi sahifalari shu kalitga bog'liq
  revalidatePath("/", "layout");
  return {
    success: true,
    message: parsed.data.enabled ? "Gamifikatsiya sozlamalari saqlandi" : "Saqlandi — gamifikatsiya o'chiq",
  };
}

/** Bezaklar: fasl effektlari (avtomatik / o'chiq / aniq fasl), bayram bezagi va o'quvchi darajasiga mos bezak */
export async function updateAmbienceSettingsAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const raw = (input ?? {}) as Record<string, unknown>;
  if (!SEASON_MODES.includes(raw.season as never) || typeof raw.levelEffects !== "boolean" || typeof raw.holidays !== "boolean") {
    return { success: false, message: "Sozlama noto'g'ri" };
  }
  const ambience = parseAmbience(raw);

  await connectToDatabase();
  await AppSettings.updateOne({ key: "global" }, { $set: { ambience } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({ actorId: mentor.userId, action: "UPDATE_SETTINGS", details: { ambience } });
  revalidatePath("/", "layout");
  return { success: true, message: "Bezak sozlamalari saqlandi" };
}

/** O'quvchilar yaratadigan jonli o'yinlar: yoqish, dars vaqtida taqiq, narxlar, sinf uchun ruxsat, kunlik limit */
export async function updateStudentGamesSettingsAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const studentGames = parseStudentGames(input);
  await connectToDatabase();
  await AppSettings.updateOne({ key: "global" }, { $set: { studentGames } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({ actorId: mentor.userId, action: "UPDATE_SETTINGS", details: { studentGames } });
  revalidatePath("/mentor/live");
  revalidatePath("/live");
  return { success: true, message: studentGames.enabled ? "Saqlandi — o'quvchilar o'yin yarata oladi" : "Saqlandi — o'quvchilar o'yini o'chirildi" };
}

/** Davomat: kelgan/kechikkan/sababli coin va XP, jarima zinapoyasi, vaqtga qarab coin va aksiya davri */
export async function updateAttendanceSettingsAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const raw = (input ?? {}) as Record<string, unknown>;
  if (raw.boostFrom && raw.boostUntil && Date.parse(String(raw.boostUntil)) <= Date.parse(String(raw.boostFrom))) {
    return { success: false, message: "Aksiya tugash vaqti boshlanishidan keyin bo'lishi kerak" };
  }
  const attendance = parseAttendance(raw);
  if (attendance.lateAfterMin > 0 && attendance.tiers.some((t) => t.untilMin > attendance.lateAfterMin)) {
    return { success: false, message: `Vaqt bosqichlari kechikish chegarasidan (${attendance.lateAfterMin} daqiqa) oshmasligi kerak` };
  }
  await connectToDatabase();
  await AppSettings.updateOne({ key: "global" }, { $set: { attendance } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({ actorId: mentor.userId, action: "UPDATE_SETTINGS", details: { attendance } });
  revalidatePath("/attendance");
  revalidatePath("/mentor/attendance");
  revalidatePath("/mentor/groups", "layout");
  return { success: true, message: "Davomat sozlamalari saqlandi — keyingi ochiladigan darslardan amal qiladi" };
}

/** IT Xiva Premium narxi (coin, 1 oy uchun) — keyingi xaridlardan boshlab amal qiladi */
export async function updatePremiumPriceAction(price: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  if (!isPremiumPrice(price)) return { success: false, message: `Narx ${PREMIUM_PRICE_MIN} dan ${PREMIUM_PRICE_MAX} coingacha butun son bo'lishi kerak` };
  await connectToDatabase();
  const before = await AppSettings.findOne({ key: "global" }).select("premiumPrice").lean();
  await AppSettings.updateOne({ key: "global" }, { $set: { premiumPrice: price } }, { upsert: true });
  forgetAppSettings();
  await AuditLog.create({ actorId: mentor.userId, action: "UPDATE_PREMIUM_PRICE", details: { from: before?.premiumPrice ?? null, to: price } });
  revalidatePath("/premium");
  revalidatePath("/mentor/shop");
  return { success: true, message: `Premium narxi: ${price} coin / oy` };
}
