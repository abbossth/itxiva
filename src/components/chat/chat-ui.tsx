"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Globe, Users, UsersRound } from "lucide-react";
import type { ChatRoomItem } from "@/lib/chat/core";
import { CharacterSvg } from "@/components/character/character-svg";
import { PremiumName } from "@/components/premium/premium-name";
import { TitleTags } from "@/components/premium/title-tag";
import { Initials } from "./people-picker";
import { cn } from "@/lib/utils";

// Chat uchun umumiy ko'rinish bo'laklari: sana yozuvlari, suhbat rasmi va nomi (Premium bilan).

const TZ = "Asia/Tashkent";
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const WEEKDAYS = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];

/** Toshkent vaqti bo'yicha sana qismlari (brauzer qaysi zonada bo'lishidan qat'i nazar) */
function parts(d: Date) {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { y: Number(get("year")), m: Number(get("month")) - 1, d: Number(get("day")), wd, time: `${get("hour")}:${get("minute")}` };
}
const dayNo = (x: { y: number; m: number; d: number }) => Date.UTC(x.y, x.m, x.d) / 86_400_000;

/** Ro'yxatda: bugun — soat, kecha — "Kecha", shu hafta — kun nomi, eskiroq — "29 noy" */
export function chatListTime(iso: string): string {
  const a = parts(new Date(iso));
  const diff = dayNo(parts(new Date())) - dayNo(a);
  if (diff <= 0) return a.time;
  if (diff === 1) return "Kecha";
  if (diff < 7) return WEEKDAYS[a.wd] ?? "";
  return `${a.d} ${MONTHS_SHORT[a.m]}`;
}

/** Xabarlar orasidagi sana: "Bugun", "Kecha", "29-noyabr" (boshqa yil bo'lsa — yili bilan) */
export function chatDayLabel(iso: string): string {
  const a = parts(new Date(iso));
  const now = parts(new Date());
  const diff = dayNo(now) - dayNo(a);
  if (diff === 0) return "Bugun";
  if (diff === 1) return "Kecha";
  return `${a.d}-${MONTHS[a.m]}${a.y !== now.y ? ` ${a.y}` : ""}`;
}

/** Ikki vaqt bir kunmi (Toshkent) */
export const sameChatDay = (a: string, b: string) => dayNo(parts(new Date(a))) === dayNo(parts(new Date(b)));

const ROOM_ICON = { general: Globe, group: Users, custom: UsersRound, dm: undefined } as const;
const SIZE = { sm: "h-9 w-9", md: "h-12 w-12" } as const;

/** Suhbat rasmi: guruh rasmi → shaxsiy xabarda suhbatdosh personaji → bosh harflar/ikonka */
export function RoomAvatar({ room, size = "md", className }: { room: Pick<ChatRoomItem, "kind" | "title" | "avatar" | "peer">; size?: "sm" | "md"; className?: string }) {
  if (room.avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- himoyalangan manzil (sessiya bilan), next/image optimallashtira olmaydi
      <img src={room.avatar} alt="" className={cn("shrink-0 rounded-full object-cover ring-1 ring-black/5 dark:ring-white/10", SIZE[size], className)} />
    );
  }
  if (room.kind === "dm" && room.peer?.look) {
    return (
      <span className={cn("flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-b from-sky-100 to-indigo-200 dark:from-slate-700 dark:to-slate-800", SIZE[size], className)} aria-hidden>
        <CharacterSvg look={room.peer.look} size={size === "md" ? 46 : 34} headOnly still pedestal={false} />
      </span>
    );
  }
  return <Initials name={room.title} mentor={room.kind === "general" || room.peer?.role === "mentor"} icon={ROOM_ICON[room.kind]} size={size === "md" ? "md" : "sm"} className={cn(size === "md" && "!h-12 !w-12", className)} />;
}

/** «Onlayn» chegarasi (serverdagi ONLINE_MS bilan bir xil) */
export const ONLINE_WINDOW_MS = 90_000;

export function isOnlineNow(lastActiveAt: string | null | undefined, now: number): boolean {
  return Boolean(lastActiveAt) && now - new Date(lastActiveAt!).getTime() < ONLINE_WINDOW_MS;
}

/** «onlayn», «5 daqiqa oldin faol edi», «bugun 14:20 da faol edi», «kecha …», «12-dekabr faol edi» */
export function presenceText(lastActiveAt: string | null | undefined, now: number): string {
  if (!lastActiveAt) return "yaqinda faol bo'lmagan";
  const t = new Date(lastActiveAt).getTime();
  const diff = now - t;
  if (diff < ONLINE_WINDOW_MS) return "onlayn";
  if (diff < 2 * 60_000) return "hozirgina faol edi";
  if (diff < 60 * 60_000) return `${Math.floor(diff / 60_000)} daqiqa oldin faol edi`;
  const a = parts(new Date(t));
  const n = parts(new Date(now));
  const days = dayNo(n) - dayNo(a);
  if (days <= 0) return `bugun ${a.time} da faol edi`;
  if (days === 1) return `kecha ${a.time} da faol edi`;
  return `${a.d}-${MONTHS[a.m]}${a.y !== n.y ? ` ${a.y}` : ""} faol edi`;
}

/** Avatar burchagidagi yashil nuqta */
export function OnlineDot({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  return (
    <span
      aria-label="onlayn"
      className={cn(
        "absolute bottom-0 right-0 block rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900",
        size === "md" ? "h-3.5 w-3.5" : "h-2.5 w-2.5",
        className
      )}
    />
  );
}

/** Joriy vaqt (har 30 s yangilanadi) — «N daqiqa oldin» yozuvlari va onlayn nuqtalar uchun */
export function useNow(stepMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), stepMs);
    return () => clearInterval(id);
  }, [stepMs]);
  return now;
}

/** Suhbat nomi: shaxsiy xabarda Premium o'quvchining shrifti va galochkasi */
export function RoomTitle({ room, className }: { room: Pick<ChatRoomItem, "kind" | "title" | "peer">; className?: string }) {
  const name = room.kind === "dm" && room.peer?.style ? <PremiumName name={room.title} style={room.peer.style} className={className} /> : <span className={cn("truncate", className)}>{room.title}</span>;
  if (room.kind !== "dm" || !room.peer?.title) return name;
  return (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
      {name}
      <TitleTags title={room.peer.title} compact />
    </span>
  );
}

/** Rasmni kvadrat qilib (markazdan) 256 px WEBP ga kichraytiradi — guruh rasmi uchun */
export async function squareAvatar(file: File, px = 256): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, px, px);
  bmp.close?.();
  return await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Rasmni tayyorlab bo'lmadi"))), "image/webp", 0.86));
}

/** Guruh rasmini yuklash (fayl yo'q — olib tashlash). Natija: yangi manzil yoki xato matni */
export async function uploadRoomAvatar(roomId: string, file: File | null): Promise<{ ok: true; avatar: string | null } | { ok: false; error: string }> {
  const form = new FormData();
  form.set("room", roomId);
  form.set("kind", "avatar");
  if (file) form.set("file", await squareAvatar(file), "avatar.webp");
  try {
    const res = await fetch("/api/chat/media", { method: "POST", body: form });
    const d = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: { avatar: string | null } };
    return d.success && d.data ? { ok: true, avatar: d.data.avatar } : { ok: false, error: d.error ?? "Rasmni yuklab bo'lmadi" };
  } catch {
    return { ok: false, error: "Internet aloqasini tekshiring" };
  }
}

// ---- Qoralama: yozib, yubormay chiqib ketilgan matn shu brauzerda suhbat bo'yicha saqlanadi ----
const DRAFT_PREFIX = "itxiva:chat-draft:";

export function readDraft(roomId: string): string {
  try {
    return typeof window === "undefined" ? "" : (window.localStorage.getItem(DRAFT_PREFIX + roomId) ?? "");
  } catch {
    return "";
  }
}

export function saveDraft(roomId: string, text: string) {
  try {
    if (text.trim()) window.localStorage.setItem(DRAFT_PREFIX + roomId, text.slice(0, 2000));
    else window.localStorage.removeItem(DRAFT_PREFIX + roomId);
  } catch {
    // xotira to'la yoki yopiq — qoralama shunchaki saqlanmaydi
  }
}

// ---- Shu qurilmadagi chat sozlamalari (brauzerda saqlanadi): Enter bilan yuborish, matn o'lchami, ikki bosishda ❤️ ----
export type ChatFontSize = "sm" | "md" | "lg";
export interface ChatPrefs {
  /** Enter — yuborish (o'chirilsa: Enter — yangi qator, Ctrl/⌘+Enter — yuborish) */
  enterSends: boolean;
  fontSize: ChatFontSize;
  /** Xabarni ikki marta bosish — ❤️ */
  doubleTapHeart: boolean;
}
const PREFS_KEY = "itxiva:chat-prefs";
const DEFAULT_PREFS: ChatPrefs = { enterSends: true, fontSize: "md", doubleTapHeart: true };
const prefsListeners = new Set<() => void>();
let prefsCache: { raw: string | null; value: ChatPrefs } | null = null;

function readPrefs(): ChatPrefs {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PREFS_KEY);
  } catch {
    raw = null;
  }
  if (prefsCache && prefsCache.raw === raw) return prefsCache.value;
  let value = DEFAULT_PREFS;
  try {
    const p = raw ? (JSON.parse(raw) as Partial<ChatPrefs>) : {};
    value = {
      enterSends: typeof p.enterSends === "boolean" ? p.enterSends : DEFAULT_PREFS.enterSends,
      fontSize: p.fontSize === "sm" || p.fontSize === "lg" ? p.fontSize : "md",
      doubleTapHeart: typeof p.doubleTapHeart === "boolean" ? p.doubleTapHeart : DEFAULT_PREFS.doubleTapHeart,
    };
  } catch {
    value = DEFAULT_PREFS;
  }
  prefsCache = { raw, value };
  return value;
}

export function setChatPrefs(patch: Partial<ChatPrefs>) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), ...patch }));
  } catch {
    // xotira yopiq — sozlama shu safar saqlanmaydi
  }
  prefsListeners.forEach((l) => l());
}

export function useChatPrefs(): ChatPrefs {
  return useSyncExternalStore(
    (cb) => {
      prefsListeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === PREFS_KEY && cb();
      window.addEventListener("storage", onStorage);
      return () => {
        prefsListeners.delete(cb);
        window.removeEventListener("storage", onStorage);
      };
    },
    readPrefs,
    () => DEFAULT_PREFS
  );
}

/** Xabar matni o'lchami (pufakchadagi matn) */
export const CHAT_FONT_CLASS: Record<ChatFontSize, string> = { sm: "text-[13px]", md: "text-sm", lg: "text-base" };
