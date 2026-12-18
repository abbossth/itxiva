"use server";

import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { getCurrentUser } from "@/lib/auth/guards";
import { NEWS, NEWS_MAX_AGE_DAYS, NEWS_MAX_BATCH, pendingNewsList, type NewsItem } from "@/lib/whats-new";
import { cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";

// "Yangilik" modali: o'quvchiga hali ko'rsatilmagan yangilik va uning personaji (slaydlarda o'zi ko'rinsin).

/** Ko'rilmagan e'lonlar (bir oynada ketma-ket ko'rsatiladi): `item` — birinchisi, `items` — hammasi */
export async function getPendingNewsAction(): Promise<{ item: NewsItem; items: NewsItem[]; look: GameLook } | null> {
  const me = await getCurrentUser();
  if (!me || (me.role !== "student" && me.role !== "mentor")) return null;
  await connectToDatabase();
  const u = await User.findById(me.userId).select("seenNews character level").lean();
  if (!u) return null;
  const items = pendingNewsList(u.seenNews ?? [], me.role);
  const item = items[0];
  if (!item) return null;
  const lvl = Math.max(1, u.level ?? 1);
  const raw = (u.character?.look ?? null) as Record<string, unknown> | null;
  return { item, items, look: gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl) };
}

/** Boshqa qurilmada ko'rilgan e'lon shu qurilmada ham chiqadi, agar shuncha kundan yangi bo'lsa */
const DEVICE_NEWS_DAYS = 7;

/**
 * Qurilma bo'yicha: «ko'rildi» har bir qurilmada alohida (kompyuterda ko'rilgani telefonda ham chiqadi).
 * `device` — shu qurilmada ko'rsatilgan e'lonlar; `null` — qurilma hali ro'yxat yuritmagan: unda akkauntdagidek
 * ishlaydi va `seed` (akkauntda ko'rilganlar) qaytadi — qurilma o'z ro'yxatini shundan boshlaydi (eski e'lonlar qayta chiqmaydi).
 */
export async function getDeviceNewsAction(device: string[] | null): Promise<{ items: NewsItem[]; look: GameLook | null; seed: string[] | null }> {
  const me = await getCurrentUser();
  if (!me || (me.role !== "student" && me.role !== "mentor")) return { items: [], look: null, seed: null };
  await connectToDatabase();
  const u = await User.findById(me.userId).select("seenNews character level").lean();
  if (!u) return { items: [], look: null, seed: null };
  const account = new Set(u.seenNews ?? []);
  const now = Date.now();
  const since = now - NEWS_MAX_AGE_DAYS * 86_400_000;
  const fresh = now - DEVICE_NEWS_DAYS * 86_400_000;
  let items: NewsItem[];
  let seed: string[] | null = null;
  if (!Array.isArray(device)) {
    items = pendingNewsList([...account], me.role, now);
    seed = NEWS.filter((n) => n.audience === me.role && account.has(n.id) && Date.parse(n.date) >= since).map((n) => n.id);
  } else {
    const local = new Set(device.filter((x) => typeof x === "string").slice(-300));
    items = NEWS.filter((n) => {
      if (n.audience !== me.role || local.has(n.id)) return false;
      const at = Date.parse(n.date);
      return at >= since && (!account.has(n.id) || at >= fresh);
    }).slice(0, NEWS_MAX_BATCH);
  }
  if (items.length === 0) return { items, look: null, seed };
  const lvl = Math.max(1, u.level ?? 1);
  const raw = (u.character?.look ?? null) as Record<string, unknown> | null;
  return { items, look: gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl), seed };
}

/** Ko'rildi deb belgilaydi: bitta yoki bir nechta (faqat shu rolning e'lonlari) */
export async function markNewsSeenAction(id: string | string[]): Promise<void> {
  const me = await getCurrentUser();
  if (!me) return;
  const ids = (Array.isArray(id) ? id : [id]).filter((x) => typeof x === "string" && NEWS.some((n) => n.id === x && n.audience === me.role)).slice(0, 50);
  if (ids.length === 0) return;
  await connectToDatabase();
  await User.updateOne({ _id: me.userId }, { $addToSet: { seenNews: { $each: ids } } });
}
