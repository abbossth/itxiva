"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Store, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { GiftVisual } from "@/components/gifts/gift-visual";
import { ShopGiftModal } from "@/components/gifts/shop-gift-modal";
import { RARITY_CARD, RARITY_TEXT } from "@/components/gifts/gift-styles";
import { buyListedGiftAction, listGiftAction, unlistGiftAction, type MarketData } from "@/actions/gift-market.actions";
import { sendGiftAction } from "@/actions/gift.actions";
import { GIFTS, MARKET_LISTINGS_PER_DAY, RARITY_LABEL, giftOf, isTreasure, rarityOf } from "@/lib/gifts";
import { cn, formatDateUz, formatNumberUz } from "@/lib/utils";

/** «Sovg'a bozori»: noyob sovg'alar do'koni, qayta sotuvdagilar va o'quvchining o'z sanoqli sovg'alari */
export function GiftMarketView({ data }: { data: MarketData }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [balance, setBalance] = useState(data.balance);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<{ success: true; data?: unknown } | { success: false; error: string }>, ok: string) => {
    setBusy(key);
    const r = await fn();
    setBusy(null);
    setConfirm(null);
    if (!r.success) return toast.error(r.error);
    setOpen(null);
    const b = (r.data as { balance?: number } | undefined)?.balance;
    if (typeof b === "number") setBalance(b);
    toast.success(ok);
    router.refresh();
  };

  const fresh = GIFTS.filter(isTreasure).sort((a, b) => b.price - a.price);
  const others = data.listings.filter((l) => !l.mine);
  const mineListed = data.listings.filter((l) => l.mine);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12 animate-in fade-in">
      <header className="overflow-hidden rounded-3xl border border-amber-300/40 bg-[radial-gradient(circle_at_85%_0%,rgba(244,63,94,0.25),transparent_45%),radial-gradient(circle_at_0%_100%,rgba(251,191,36,0.3),transparent_50%)] p-5 dark:border-amber-400/20 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              <Store className="h-7 w-7 text-amber-500" /> Sovg&apos;a bozori
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-300">Noyob va sanoqli sovg&apos;alar: do&apos;kondan oling, profilingizda ko&apos;z-ko&apos;z qiling yoki boshqa o&apos;quvchiga soting.</p>
          </div>
          {balance !== null && (
            <span className="rounded-2xl bg-white/70 px-4 py-2 text-sm font-bold tabular-nums text-slate-800 shadow-sm dark:bg-slate-900/60 dark:text-slate-100">🪙 {formatNumberUz(balance)}</span>
          )}
        </div>
        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
          {["Sotuvchiga 80% · tizimga 20% komissiya", "Faqat unikal va noyob sovg'alar (1–10 nusxa)", "Olgandan keyin 3 kun kutiladi", `Kuniga ${MARKET_LISTINGS_PER_DAY} ta sotuvga qo'yish`].map((t) => (
            <li key={t} className="rounded-full bg-white/70 px-3 py-1 text-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
              {t}
            </li>
          ))}
        </ul>
      </header>

      {data.stats && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
          <h2 className="mb-3 font-black text-slate-900 dark:text-white">📊 Bozor statistikasi</h2>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Sotuvlar", data.stats.sales],
              ["Aylanma", `${formatNumberUz(data.stats.volume)} 🪙`],
              ["Komissiya (20%)", `${formatNumberUz(data.stats.fees)} 🪙`],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-2xl bg-slate-50 px-2 py-3 dark:bg-slate-800/60">
                <dd className="text-lg font-black tabular-nums text-slate-900 dark:text-white">{v}</dd>
                <dt className="text-[11px] font-semibold text-slate-500">{k}</dt>
              </div>
            ))}
          </dl>
          {data.stats.recent.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {data.stats.recent.map((r, i) => {
                const def = giftOf(r.gift);
                return (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      {def?.emoji} <b>{def?.title}</b>
                      {r.no ? ` #${r.no}` : ""} · {r.seller} → {r.buyer}
                    </span>
                    <span className="text-xs tabular-nums text-slate-500">
                      {r.price} 🪙 (komissiya {r.fee}) · {formatDateUz(r.at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-3 text-lg font-black text-slate-900 dark:text-white">🏷️ Sotuvda ({others.length})</h2>
        {others.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700">Hozircha hech kim sovg&apos;a sotmayapti</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {others.map((l) => {
              const def = giftOf(l.gift);
              if (!def) return null;
              const r = rarityOf(def);
              const poor = balance !== null && balance < l.price;
              return (
                <li key={l.id} className={cn("relative flex flex-col items-center rounded-2xl bg-gradient-to-b p-3 text-center ring-1 ring-inset", RARITY_CARD[r])}>
                  {l.no && <span className="absolute left-2 top-2 rounded-full bg-black/10 px-1.5 font-mono text-[10px] font-black dark:bg-white/10">#{l.no}/{def.limit}</span>}
                  <GiftVisual gift={def} size={70} className="mt-3" />
                  <span className={cn("mt-3 text-sm font-bold", r === "mythic" ? "text-white" : "text-slate-800 dark:text-slate-100")}>{def.title}</span>
                  <span className={cn("text-[10px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>
                  <a href={`/u/${l.sellerId}`} className={cn("mt-1 text-xs hover:underline", r === "mythic" ? "text-rose-100/80" : "text-slate-500")}>
                    {l.sellerName}
                    {l.sellerGroup ? ` · ${l.sellerGroup}` : ""}
                  </a>
                  {data.isStudent &&
                    (confirm === l.id ? (
                      <div className="mt-2 flex w-full gap-1">
                        <Button type="button" size="sm" variant="ghost" className="flex-1" onClick={() => setConfirm(null)}>
                          Yo&apos;q
                        </Button>
                        <Button type="button" size="sm" variant="gold" className="flex-1" isLoading={busy === l.id} onClick={() => void run(l.id, () => buyListedGiftAction(l.id), `${def.emoji} ${def.title} endi sizniki!`)}>
                          Ha, olaman
                        </Button>
                      </div>
                    ) : (
                      <Button type="button" size="sm" variant="gold" className="mt-2 w-full gap-1" onClick={() => (poor ? toast.error(`Mablag' yetarli emas: yana ${formatNumberUz(l.price - (balance ?? 0))} coin kerak`) : setConfirm(l.id))}>
                        <Tag className="h-3.5 w-3.5" /> {l.price} coin
                      </Button>
                    ))}
                  {!data.isStudent && <span className="mt-2 text-xs font-bold tabular-nums text-amber-600">🪙 {l.price}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data.isStudent && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">🎒 Sotsa bo&apos;ladigan sovg&apos;alarim</h2>
            <span className="text-xs text-slate-500">
              Bugun sotuvga qo&apos;yildi: {data.listedToday}/{MARKET_LISTINGS_PER_DAY}
            </span>
          </div>
          {data.mine.length === 0 ? (
            <p className="text-sm text-slate-500">Sizda hali unikal yoki noyob sovg&apos;a yo&apos;q. Quyidagi noyob sovg&apos;alardan oling yoki bozordan sotib oling.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {data.mine.map((m) => {
                const def = giftOf(m.gift);
                if (!def) return null;
                return (
                  <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <GiftVisual gift={def} size={44} still />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                        {def.title} {m.no ? <span className="font-mono text-xs text-slate-400">#{m.no}/{def.limit}</span> : null}
                      </p>
                      <p className="text-xs text-slate-500">
                        {m.listed ? "Sotuvda" : m.availableAt ? `${formatDateUz(m.availableAt)} dan sotish mumkin` : `Sotilsa sizga ${m.get} coin (narxi ${m.price})`}
                      </p>
                    </div>
                    {m.listed ? (
                      <Button type="button" size="sm" variant="outline" isLoading={busy === m.id} onClick={() => void run(m.id, () => unlistGiftAction(m.id), "Sotuvdan olindi")}>
                        Olib qo&apos;yish
                      </Button>
                    ) : confirm === m.id ? (
                      <Button type="button" size="sm" isLoading={busy === m.id} onClick={() => void run(m.id, () => listGiftAction(m.id), `Sotuvga qo'yildi — sotilsa ${m.get} coin`)}>
                        Tasdiqlash
                      </Button>
                    ) : (
                      <Button type="button" size="sm" disabled={Boolean(m.availableAt) || data.listedToday >= MARKET_LISTINGS_PER_DAY} onClick={() => setConfirm(m.id)}>
                        Sotish
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {mineListed.length > 0 && <p className="mt-3 text-xs text-slate-500">Sotuvdagi sovg&apos;alaringiz boshqalarga «Sotuvda» ro&apos;yxatida ko&apos;rinadi.</p>}
        </section>
      )}

      <section>
        <h2 className="mb-1 text-lg font-black text-slate-900 dark:text-white">💎 Do&apos;kondagi noyob sovg&apos;alar</h2>
        <p className="mb-3 text-xs text-slate-500">Har biri raqamlangan va cheklangan. Tugasa — faqat bozorda, egasi sotsagina topiladi.</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {fresh.map((g, i) => {
            const r = rarityOf(g);
            const left = data.stock[g.id] ?? g.limit ?? 0;
            const delay = `${(i * 0.37) % 3}s`;
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => setOpen(g.id)}
                  style={{ animationDelay: delay }}
                  className={cn(
                    "group relative flex h-full w-full cursor-pointer flex-col items-center overflow-hidden rounded-2xl bg-gradient-to-b p-3 text-center ring-1 ring-inset transition-transform duration-300 hover:-translate-y-1.5 hover:scale-[1.02] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                    RARITY_CARD[r],
                    left === 0 ? "opacity-60" : cn("shop-card", r === "mythic" ? "treasure-card-mythic" : "treasure-card-legendary")
                  )}
                >
                  {left > 0 && <span aria-hidden className="treasure-gleam" style={{ animationDelay: delay }} />}
                  <span className={cn("absolute left-2 top-2 z-10 rounded-full px-1.5 text-[10px] font-black", left === 0 ? "bg-slate-500 text-white" : "bg-rose-500 text-white")}>
                    {left === 0 ? "Tugadi" : g.limit === 1 ? "Yagona" : `${left}/${g.limit} qoldi`}
                  </span>
                  <span className="mt-4 transition-transform duration-300 group-hover:scale-110">
                    <GiftVisual gift={g} size={74} still={left === 0} />
                  </span>
                  <span className={cn("mt-3 text-sm font-bold", r === "mythic" ? "text-white" : "text-slate-800 dark:text-slate-100")}>{g.title}</span>
                  <span className={cn("text-[10px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>
                  {g.honor && <span className={cn("mt-0.5 text-[10px]", r === "mythic" ? "text-rose-100/80" : "text-slate-500")}>Unvon: {g.honor}</span>}
                  <span className="mt-auto pt-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-3 py-1 text-sm font-black tabular-nums text-amber-950 shadow-sm">
                      🪙 {formatNumberUz(g.price)}
                    </span>
                  </span>
                  <span className={cn("mt-1.5 text-[10px] font-semibold opacity-0 transition-opacity group-hover:opacity-100", r === "mythic" ? "text-rose-100" : "text-slate-500")}>Batafsil →</span>
                </button>
              </li>
            );
          })}
        </ul>
        {(() => {
          const g = fresh.find((x) => x.id === open) ?? null;
          return (
            <ShopGiftModal
              key={open ?? "none"}
              gift={g}
              left={g ? data.stock[g.id] ?? g.limit ?? 0 : 0}
              balance={balance}
              canBuy={data.isStudent}
              busy={busy === `new:${open}`}
              onClose={() => setOpen(null)}
              onBuy={(toId, message, anonymous, toName) =>
                g && void run(`new:${g.id}`, () => sendGiftAction(toId ?? data.me, g.id, message, anonymous), toName ? `🎁 ${g.title} — ${toName}ga yuborildi!` : `${g.emoji} ${g.title} endi sizniki!`)
              }
            />
          );
        })()}
      </section>
    </div>
  );
}
