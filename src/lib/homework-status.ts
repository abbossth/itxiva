import type { HomeworkStatus } from "@/lib/db/models/homework-submission.model";

/** "missing" — o'quvchi hali hech narsa yubormagan (bazada yozuv yo'q) */
export type HomeworkState = HomeworkStatus | "missing";

export const HOMEWORK_STATE_LABELS: Record<HomeworkState, string> = {
  missing: "Topshirilmagan",
  submitted: "Tekshirilmoqda",
  returned: "Qayta ishlash kerak",
  graded: "Baholangan",
};

export const HOMEWORK_STATE_BADGE: Record<HomeworkState, "secondary" | "warning" | "danger" | "success"> = {
  missing: "secondary",
  submitted: "warning",
  returned: "danger",
  graded: "success",
};

/** 100 ball uchun beriladigan coin — sukut qiymati */
export const DEFAULT_HOMEWORK_COINS = 40;
/** Uyga vazifa XP si — berilgan coinning yarmi */
export const homeworkXpFor = (coins: number): number => Math.round(Math.max(coins, 0) / 2);
export const HOMEWORK_MAX_TEXT = 20000;
/** Havolalar soni amalda cheklanmaydi: bu faqat suiiste'molga qarshi yuqori chegara */
export const HOMEWORK_MAX_LINKS = 50;
export const HOMEWORK_MAX_FILES = 5;
/** O'quvchi yuklaydigan har qanday fayl (vazifa javobi, imtihon loyihasi) uchun yuqori chegara */
export const STUDENT_MAX_UPLOAD_MB = 5;
export const HOMEWORK_MAX_FILE_MB = STUDENT_MAX_UPLOAD_MB;
/** Bajariladigan fayllar qabul qilinmaydi */
export const HOMEWORK_BLOCKED_EXTENSIONS = [".exe", ".bat", ".cmd", ".msi", ".scr", ".apk", ".sh", ".com", ".vbs"];

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * O'quvchi maydonga yozgan yoki joylagan havola(lar): bo'sh joy, yangi qator yoki vergul bilan ajratilgan bir nechta
 * havola bo'lishi mumkin. Protokolsiz yozilgani https:// bilan to'ldiriladi, takrorlari olib tashlanadi.
 */
export function parseLinkDraft(raw: string): { links: string[]; invalid: string[] } {
  const links: string[] = [];
  const invalid: string[] = [];
  const tokens = raw
    .split(/\s+/)
    // "a.com,https://b.com" — vergul faqat keyingi havoladan oldin bo'lsa ajratadi (havola ichidagi vergul saqlanadi)
    .flatMap((t) => t.split(/,(?=(?:https?:\/\/|www\.))/i))
    .map((t) => t.replace(/[,;]+$/, ""))
    .filter(Boolean);
  for (const token of tokens) {
    const url = /^https?:\/\//i.test(token) ? token : `https://${token}`;
    if (!isHttpUrl(url)) invalid.push(token);
    else if (!links.includes(url)) links.push(url);
  }
  return { links, invalid };
}

/** Muddatdan keyin topshirilgan vazifaga vaqtida topshirilganga nisbatan shuncha ulush coin (20% kam) */
export const LATE_HOMEWORK_FACTOR = 0.8;

/** Shu javob uchun berilishi mumkin bo'lgan eng ko'p coin: kechikkan bo'lsa — 20% kam */
export function maxHomeworkCoins(coinsReward: number, isLate: boolean): number {
  return isLate ? Math.round(coinsReward * LATE_HOMEWORK_FACTOR) : coinsReward;
}

/** Ballga mutanosib coin taklifi; kechikkan javobga vaqtida topshirilganga nisbatan 20% kam */
export function suggestHomeworkCoins(score: number, coinsReward: number, isLate: boolean): number {
  const safeScore = Math.max(0, Math.min(100, score));
  return Math.round((maxHomeworkCoins(coinsReward, isLate) * safeScore) / 100);
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

/** Muddat holati: o'tganmi va qancha qolgani ("2 kun qoldi", "3 soat qoldi") */
export function describeDue(dueAt: string | Date | null | undefined, now: Date = new Date()): {
  overdue: boolean;
  remaining: string;
} | null {
  if (!dueAt) return null;
  const diffMs = new Date(dueAt).getTime() - now.getTime();
  if (Number.isNaN(diffMs)) return null;
  if (diffMs <= 0) return { overdue: true, remaining: "Muddat o'tgan" };
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours >= 48) return { overdue: false, remaining: `${Math.floor(hours / 24)} kun qoldi` };
  if (hours >= 1) return { overdue: false, remaining: `${hours} soat qoldi` };
  return { overdue: false, remaining: `${Math.max(1, Math.floor(diffMs / 60_000))} daqiqa qoldi` };
}
