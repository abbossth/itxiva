import {
  Gamepad2,
  Users,
  BookOpen,
  Trophy,
  ShieldCheck,
  GraduationCap,
  QrCode,
  User,
  BarChart3,
  ShoppingBag,
  Store,
  PackageCheck,
  FileSpreadsheet,
  ClipboardCheck,
  LayoutDashboard,
  Package,
  Settings,
  SlidersHorizontal,
  Target,
  Medal,
  ListChecks,
  Inbox,
  Coins,
  Megaphone,
  MessagesSquare,
  Crown,
  Sparkles,
  Send,
  type LucideIcon,
} from "lucide-react";

/** Desktop sidebar yig'ilgan/yoyilgan holati shu cookie'da saqlanadi ("1" — yig'ilgan) */
export const SIDEBAR_COOKIE = "itxiva_sidebar";

export interface NavLink {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  /** Mobil pastki panelda ko'rinadi (qolganlari "Yana" ichida) */
  primary?: boolean;
  /** Son ko'rsatiladigan havola: buyurtmalar yoki uyga vazifalar */
  badge?: NavBadgeKind;
  /** Sondagi ishlar ro'yxati: son bosilganda shu sahifa ochiladi (bo'lim sahifasining o'zi emas) */
  badgeHref?: string;
  /** Shu bo'limga kiradigan boshqa sahifalar: ular ochiq bo'lganda ham havola faol ko'rinadi */
  match?: string[];
  /** Faqat gamifikatsiya yoqilganda ko'rinadi */
  gamification?: boolean;
  /** Gamifikatsiya yoqilganda mobil pastki paneldagi o'rni (`primary` o'rniga) */
  primaryWithGamification?: boolean;
  /** false — kompyuter yon menyusida ko'rinmaydi (u yerda boshqa joydan ochiladi, masalan profil kartasi) */
  sidebar?: false;
  /** Kamroq ishlatiladigan: yon menyuda yig'iladigan "Boshqalar" bo'limida */
  more?: true;
}

export type NavBadgeKind = "orders" | "homework" | "quests" | "chat" | "promos" | "exams";
export type NavBadges = Partial<Record<NavBadgeKind, number>>;

export const MENTOR_LINKS: NavLink[] = [
  { href: "/", label: "Bosh sahifa", shortLabel: "Bosh", icon: LayoutDashboard, primary: true },
  // Davomat guruhlar ichida: dars davomati sahifalari (/mentor/attendance/...) ham shu bo'limga kiradi
  { href: "/mentor/groups", label: "Guruhlar", shortLabel: "Guruhlar", icon: Users, primary: true, match: ["/mentor/attendance"] },
  // Uyga vazifalar darsning bir qismi: tekshirish sahifalari (/mentor/homework/...) ham shu bo'limga kiradi
  { href: "/mentor/lessons", label: "Darslar", shortLabel: "Darslar", icon: BookOpen, primary: true, badge: "homework", badgeHref: "/mentor/homework", match: ["/mentor/homework"] },
  { href: "/mentor/exams", label: "Imtihonlar", shortLabel: "Imtihon", icon: GraduationCap, primary: true },
  { href: "/mentor/practice", label: "Testlar", shortLabel: "Testlar", icon: ListChecks },
  { href: "/mentor/live", label: "Jonli o'yin", shortLabel: "O'yin", icon: Gamepad2 },
  { href: "/chat", label: "Chat", shortLabel: "Chat", icon: MessagesSquare, badge: "chat" },
  { href: "/mentor/quests", label: "Topshiriqlar", shortLabel: "Topshiriq", icon: Target, badge: "quests", badgeHref: "/mentor/quests/review", gamification: true, more: true },
  { href: "/leaderboard", label: "Reyting", shortLabel: "Reyting", icon: Trophy, more: true },
  { href: "/mentor/shop", label: "Do'kon", shortLabel: "Do'kon", icon: ShoppingBag, badge: "orders", match: ["/mentor/orders"], more: true },
  { href: "/mentor/announcements", label: "E'lonlar", shortLabel: "E'lon", icon: Megaphone, more: true },
  { href: "/mentor/reports", label: "Hisobotlar", shortLabel: "Hisobot", icon: BarChart3, more: true },
  { href: "/profile", label: "Sozlamalar", shortLabel: "Sozlama", icon: Settings, match: ["/mentor/settings", "/mentor/import", "/mentor/audit"] },
];

/** Bir bo'limning ichki sahifalari — sahifa tepasida tab sifatida ko'rinadi (SectionTabs) */
export interface NavTab {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: NavBadgeKind;
  gamification?: boolean;
}

export const MENTOR_SECTIONS: { label: string; tabs: NavTab[] }[] = [
  {
    label: "Topshiriqlar",
    tabs: [
      { href: "/mentor/quests", label: "Barcha topshiriqlar", icon: ListChecks, gamification: true },
      { href: "/mentor/quests/review", label: "Tekshiruv navbati", icon: Inbox, badge: "quests", gamification: true },
      { href: "/mentor/quests/badges", label: "Marralar va nishonlar", icon: Medal, gamification: true },
    ],
  },
  {
    label: "Testlar",
    tabs: [
      { href: "/mentor/practice", label: "Statistika", icon: BarChart3 },
      { href: "/mentor/practice/questions", label: "Savollar banki", icon: ListChecks },
    ],
  },
  {
    label: "Hisobotlar",
    tabs: [
      { href: "/mentor/reports", label: "Umumiy", icon: BarChart3, gamification: true },
      { href: "/mentor/reports/economy", label: "Coin iqtisodiyoti", icon: Coins, gamification: true },
    ],
  },
  {
    label: "Do'kon",
    tabs: [
      { href: "/mentor/shop", label: "Mahsulotlar", icon: Package },
      { href: "/mentor/orders", label: "Buyurtmalar", icon: PackageCheck, badge: "orders" },
      { href: "/mentor/shop/promos", label: "Bosh sahifa e'lonlari", icon: Megaphone, badge: "promos" },
      { href: "/market", label: "Sovg'a bozori", icon: Store },
    ],
  },
  {
    label: "Sozlamalar",
    tabs: [
      { href: "/profile", label: "Profil va Telegram", icon: User },
      { href: "/mentor/settings", label: "Platforma", icon: SlidersHorizontal },
      { href: "/mentor/import", label: "Excel import", icon: FileSpreadsheet },
      { href: "/mentor/audit", label: "Amallar tarixi", icon: ShieldCheck },
    ],
  },
];

// O'quvchi menyusi ixcham: darslar, vazifalar va imtihonlar bitta "Darslarim" bo'limida, Yutuqlarim — Topshiriqlar
// ichida (sahifa tepasidagi tablar orqali). Profil yon menyuning pastidagi kartadan ochiladi.
export const STUDENT_LINKS: NavLink[] = [
  { href: "/", label: "Bosh sahifa", shortLabel: "Bosh", icon: LayoutDashboard, primary: true },
  { href: "/lessons", label: "Darslarim", shortLabel: "Darslar", icon: BookOpen, primary: true, badge: "homework", badgeHref: "/homework", match: ["/homework"] },
  // Imtihonlar — alohida bo'lim (nishon: hozir ochiq, lekin hali topshirilmagan imtihonlar soni)
  { href: "/exams", label: "Imtihonlar", shortLabel: "Imtihon", icon: GraduationCap, badge: "exams" },
  { href: "/quests", label: "Topshiriqlar", shortLabel: "Topshiriq", icon: Target, gamification: true, primaryWithGamification: true, match: ["/achievements"] },
  // Imtihon mavsumi: testlar mobil pastki panelda (Reyting "Yana" ichiga o'tdi)
  { href: "/practice", label: "Testlar", shortLabel: "Testlar", icon: ListChecks, primary: true },
  { href: "/attendance", label: "Davomat", shortLabel: "Davomat", icon: QrCode, primary: true },
  { href: "/leaderboard", label: "Reyting", shortLabel: "Reyting", icon: Trophy },
  { href: "/live", label: "Jonli o'yin", shortLabel: "O'yin", icon: Gamepad2, match: ["/live/"] },
  { href: "/chat", label: "Chat", shortLabel: "Chat", icon: MessagesSquare, badge: "chat" },
  { href: "/shop", label: "Coin do'koni", shortLabel: "Do'kon", icon: ShoppingBag, badge: "orders" },
  { href: "/market", label: "Sovg'a bozori", shortLabel: "Bozor", icon: Store },
  { href: "/premium", label: "IT Xiva Premium", shortLabel: "Premium", icon: Crown },
  { href: "/profile", label: "Mening profilim", shortLabel: "Profil", icon: User, sidebar: false },
];

export const STUDENT_SECTIONS: { label: string; tabs: NavTab[] }[] = [
  {
    label: "Darslarim",
    tabs: [
      { href: "/lessons", label: "Darslar", icon: BookOpen },
      { href: "/homework", label: "Vazifalar", icon: ClipboardCheck, badge: "homework" },
    ],
  },
  {
    label: "Topshiriqlar",
    tabs: [
      { href: "/quests", label: "Topshiriqlar", icon: Target, gamification: true },
      { href: "/achievements", label: "Yutuqlarim", icon: Medal, gamification: true },
    ],
  },
];

/**
 * Hisob menyusi (sarlavhadagi avatar, mobil varaq, yon menyu pastidagi tugmalar va qidiruv): profil, personaj, sozlamalar —
 * bir joyda, har ekrandan bir bosishda. `tab` — profil sahifasining ichki tabi (sahifa ochiq bo'lsa ham o'tadi).
 */
export interface AccountLink {
  href: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tab?: string;
  keywords: string;
}

export function accountLinksFor(role: "mentor" | "student"): AccountLink[] {
  if (role === "student") {
    return [
      { href: "/profile?tab=profile", tab: "profile", label: "Mening profilim", hint: "Natijalar, baholar, tarix", icon: User, keywords: "profil natija baho tarix coin xp" },
      { href: "/profile?tab=character", tab: "character", label: "Personajim", hint: "Kiyim, rang, kuch, harakatlar", icon: Sparkles, keywords: "personaj qahramon character kiyim skin rang kuch emote avatar" },
      { href: "/profile?tab=settings", tab: "settings", label: "Sozlamalar", hint: "Ma'lumotlar, Telegram, parol", icon: Settings, keywords: "sozlama parol telegram malumot shaxsiy rasm bayram animatsiya" },
    ];
  }
  return [
    { href: "/profile?tab=profile", tab: "profile", label: "Mening profilim", hint: "O'zim haqimda, obunalar, ko'rinish", icon: User, keywords: "profil obuna obunachi ozim haqimda maxfiylik" },
    { href: "/profile?tab=character", tab: "character", label: "Personajim", hint: "Hamma kiyim va harakatlar ochiq", icon: Sparkles, keywords: "personaj qahramon character kiyim skin rang kuch emote avatar" },
    { href: "/profile?tab=settings", tab: "settings", label: "Profil sozlamalari", hint: "Telegram, parol, salyut", icon: Settings, keywords: "profil parol telegram bildirishnoma salyut" },
    { href: "/mentor/settings", label: "Platforma sozlamalari", hint: "Chorak, davomat, gamifikatsiya", icon: SlidersHorizontal, keywords: "sozlama platforma chorak davomat gamifikatsiya bezak arxiv" },
    { href: "/mentor/settings?tab=telegram", label: "Telegram guruhlari", hint: "Bot qo'shilgan guruhlar", icon: Send, keywords: "telegram guruh bot eslatma" },
    { href: "/mentor/audit", label: "Amallar tarixi", hint: "Kim, qachon, nima qildi", icon: ShieldCheck, keywords: "audit tarix amallar log" },
  ];
}

/** Rol bo'yicha menyu havolalari; gamifikatsiya o'chiq bo'lsa uning sahifalari ko'rinmaydi */
export function navLinksFor(role: "mentor" | "student", gamification: boolean): NavLink[] {
  return (role === "mentor" ? MENTOR_LINKS : STUDENT_LINKS)
    .filter((l) => gamification || !l.gamification)
    .map((l) => (gamification && l.primaryWithGamification !== undefined ? { ...l, primary: l.primaryWithGamification } : l));
}

/** Bo'limlar (tablar); bitta sahifa qolgan bo'lim chiqarib tashlanadi */
export function sectionsFor(role: "mentor" | "student", gamification: boolean): { label: string; tabs: NavTab[] }[] {
  return (role === "mentor" ? MENTOR_SECTIONS : STUDENT_SECTIONS)
    .map((s) => ({ ...s, tabs: s.tabs.filter((t) => gamification || !t.gamification) }))
    .filter((s) => s.tabs.length > 1);
}

export function isNavLinkActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Havolaning o'zi yoki uning bo'limiga kiradigan sahifalardan biri ochiqmi */
export function isLinkActive(link: Pick<NavLink, "href" | "match">, pathname: string): boolean {
  return [link.href, ...(link.match ?? [])].some((href) => isNavLinkActive(href, pathname));
}
