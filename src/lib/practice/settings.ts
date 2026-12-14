import { connectToDatabase } from "@/lib/db/connect";
import { PracticeMeta } from "@/lib/db/models/practice.model";
import type { PracticeSettings } from "./views";

// Mentor sozlaydigan qiymatlar (bitta yozuv). Server nusxasida qisqa muddat keshlanadi.

export const DEFAULT_PRACTICE_SETTINGS: PracticeSettings = { enabled: true, coinsPerStar: 2, examCoins: 10, dailyCoinCap: 40, examDate: "2026-12-20" };
const KEY = "settings";
const TTL_MS = process.env.VITEST ? 0 : 30_000;
let cached: { at: number; value: PracticeSettings } | null = null;

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function normalizeSettings(raw: unknown): PracticeSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<PracticeSettings>;
  const d = DEFAULT_PRACTICE_SETTINGS;
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : d.enabled,
    coinsPerStar: clampInt(r.coinsPerStar, 0, 20, d.coinsPerStar),
    examCoins: clampInt(r.examCoins, 0, 100, d.examCoins),
    dailyCoinCap: clampInt(r.dailyCoinCap, 0, 500, d.dailyCoinCap),
    examDate: typeof r.examDate === "string" && (r.examDate === "" || /^\d{4}-\d{2}-\d{2}$/.test(r.examDate)) ? r.examDate : d.examDate,
  };
}

export async function getPracticeSettings(): Promise<PracticeSettings> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  await connectToDatabase();
  const row = await PracticeMeta.findOne({ key: KEY }).lean();
  const value = normalizeSettings(row?.value);
  cached = { at: Date.now(), value };
  return value;
}

export async function savePracticeSettings(input: Partial<PracticeSettings>): Promise<PracticeSettings> {
  const value = normalizeSettings({ ...(await getPracticeSettings()), ...input });
  await PracticeMeta.updateOne({ key: KEY }, { $set: { value } }, { upsert: true });
  cached = { at: Date.now(), value };
  return value;
}
