"use server";

import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { getCurrentUser } from "@/lib/auth/guards";
import { NEWS, pendingNewsList, type NewsItem } from "@/lib/whats-new";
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

/** Ko'rildi deb belgilaydi: bitta yoki bir nechta (faqat shu rolning e'lonlari) */
export async function markNewsSeenAction(id: string | string[]): Promise<void> {
  const me = await getCurrentUser();
  if (!me) return;
  const ids = (Array.isArray(id) ? id : [id]).filter((x) => typeof x === "string" && NEWS.some((n) => n.id === x && n.audience === me.role)).slice(0, 50);
  if (ids.length === 0) return;
  await connectToDatabase();
  await User.updateOne({ _id: me.userId }, { $addToSet: { seenNews: { $each: ids } } });
}
