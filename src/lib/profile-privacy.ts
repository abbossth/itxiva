// O'quvchining ommaviy profili: nimani boshqalarga ko'rsatishni o'zi belgilaydi. Ustoz va egasi doim hammasini ko'radi
// (egasiga yashirilganlari «faqat siz» belgisi bilan). Sof funksiyalar — brauzerda ham ishlatiladi.

export const PROFILE_FIELDS = [
  { key: "photo", label: "Rasmim", hint: "Yuklagan suratingiz (yashirsangiz — bosh harflar)", def: true },
  { key: "group", label: "Guruhim va sinfim", hint: "Profilda va qidiruvda (Reyting sahifasida guruh bo'yicha ro'yxat baribir bor)", def: true },
  { key: "about", label: "«O'zim haqimda» matni", hint: "Profilingizga yozgan qisqa matn", def: true },
  { key: "level", label: "Darajam va XP", hint: "Daraja, nomi va keyingisigacha qancha qolgani", def: true },
  { key: "character", label: "Personajim", hint: "O'yindagi qahramoningiz", def: true },
  { key: "streak", label: "Kirish seriyam", hint: "Necha kun ketma-ket kirgansiz", def: true },
  { key: "rank", label: "Guruhdagi o'rnim", hint: "Profilda (Reyting sahifasida baribir ko'rinadi)", def: true },
  { key: "readiness", label: "Testlarga tayyorligim", hint: "«Testlar» bo'limidagi tayyorlik foizi", def: false },
  { key: "badges", label: "Nishonlarim", hint: "Yutuq nishonlari", def: true },
  { key: "gifts", label: "Sovg'alarim", hint: "Olgan sovg'alaringiz (alohidasini sovg'a ustida yashirish mumkin)", def: true },
  { key: "follows", label: "Obunachilarim va obunalarim", hint: "Sonlari", def: true },
  { key: "joined", label: "Platformaga qo'shilgan sanam", hint: "Qachondan beri platformadasiz", def: true },
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number]["key"];

/** Ustoz profilida ma'noga ega bandlar (guruh, daraja, seriya, o'rin, nishon — o'quvchilarniki) */
export const MENTOR_PROFILE_FIELDS: readonly ProfileField[] = ["photo", "about", "character", "gifts", "follows", "joined"];

/** Rol bo'yicha sozlanadigan bandlar */
export const fieldsFor = (role: "mentor" | "student"): readonly ProfileField[] => (role === "mentor" ? MENTOR_PROFILE_FIELDS : PROFILE_FIELDS.map((f) => f.key));
export type ProfilePrivacy = Record<ProfileField, boolean>;

export const ABOUT_MAX = 160;

export const DEFAULT_PRIVACY: ProfilePrivacy = Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, f.def])) as ProfilePrivacy;

/** Saqlangan qiymatdan to'liq sozlama (noma'lum kalitlar tashlanadi, yo'qlari — standart) */
export function cleanPrivacy(raw: unknown): ProfilePrivacy {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, typeof r[f.key] === "boolean" ? (r[f.key] as boolean) : f.def])) as ProfilePrivacy;
}

/** «O'zim haqimda»: bitta-ikki qator, ortiqcha bo'shliqsiz, ABOUT_MAX belgigacha */
export function cleanAbout(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .replace(/\n{2,}/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
    .slice(0, ABOUT_MAX);
}
