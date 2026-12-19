// Chatga fayl (hujjat, arxiv, kod…) yuborish qoidalari — server ham, brauzer ham shu yerdan oladi.
// Fayllar xabarlar kabi 30 kundan keyin o'chadi: xabar bazadan (TTL), fayl esa ombordan (kunlik cron, chat/file/).

export const MB = 1024 * 1024;
/** O'quvchi — 2 MB, Premium o'quvchi — 5 MB, ustoz — 10 MB */
export const CHAT_FILE_MAX = { student: 2 * MB, premium: 5 * MB, mentor: 10 * MB } as const;

export function chatFileLimit(role: "mentor" | "student", premium: boolean): number {
  return role === "mentor" ? CHAT_FILE_MAX.mentor : premium ? CHAT_FILE_MAX.premium : CHAT_FILE_MAX.student;
}

/** Ishga tushadigan (virus tarqatishi mumkin) fayllar qabul qilinmaydi */
const BLOCKED_EXT = new Set(["exe", "msi", "bat", "cmd", "com", "scr", "pif", "vbs", "vbe", "wsf", "ps1", "psm1", "hta", "cpl", "dll", "sys", "lnk", "reg", "jar", "apk", "aab", "ipa", "app", "dmg", "pkg", "deb", "rpm", "appimage", "iso", "msix", "appx"]);

export function fileExt(name: string): string {
  const m = /\.([a-z0-9]{1,10})$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : "";
}

export function isBlockedFile(name: string): boolean {
  return BLOCKED_EXT.has(fileExt(name));
}

/** Fayl nomi: yo'l qismlari va boshqaruv belgilarisiz, 120 belgigacha (kengaytma saqlanadi) */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const s = base.replace(/[\u0000-\u001f\u007f<>:"|?*]+/g, "_").replace(/\s+/g, " ").trim();
  if (!s) return "fayl";
  if (s.length <= 120) return s;
  const ext = fileExt(s);
  return ext ? `${s.slice(0, 119 - ext.length)}.${ext}` : s.slice(0, 120);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / MB).toFixed(1).replace(/\.0$/, "")} MB`;
}
