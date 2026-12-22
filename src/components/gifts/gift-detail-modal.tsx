"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Store, Tag } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { GiftVisual, HonorTag } from "@/components/gifts/gift-visual";
import { Gift3D } from "@/components/gifts/gift-3d";
import { COLLECTION_LABEL, RARITY_STAGE, RARITY_TEXT } from "@/components/gifts/gift-styles";
import { setGiftHiddenAction } from "@/actions/gift.actions";
import { buyListedGiftAction, listGiftAction, unlistGiftAction } from "@/actions/gift-market.actions";
import { MARKET_LISTINGS_PER_DAY, RARITY_LABEL, collectionOf, giftOf, rarityOf, sellerShare } from "@/lib/gifts";
import type { ProfileGift } from "@/lib/public-profile";
import { cn, formatDateUz, formatNumberUz } from "@/lib/utils";

/** Profildagi sovg'a bosilganda: katta ko'rinish, barcha ma'lumot, egasiga — yashirish va sotish, boshqaga — sotib olish */
export function GiftDetailModal({
  item,
  ownerId,
  ownerName,
  isMe,
  viewerBalance,
  onClose,
}: {
  item: ProfileGift | null;
  ownerId: string;
  ownerName: string;
  isMe: boolean;
  /** Ko'ruvchi o'quvchi bo'lsa — balansi (sotib olish uchun) */
  viewerBalance: number | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"sell" | "buy" | null>(null);
  const [three, setThree] = useState(false);
  const def = item ? giftOf(item.gift) : null;
  const close = () => {
    if (busy) return;
    setConfirm(null);
    setThree(false);
    onClose();
  };
  if (!item || !def) return <Modal isOpen={false} onClose={onClose}>{null}</Modal>;
  const r = rarityOf(def);
  const dark = r === "mythic";
  const share = sellerShare(def.price);
  const run = async (fn: () => Promise<{ success: true } | { success: false; error: string }>, ok: string) => {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.success) return toast.error(res.error);
    toast.success(ok);
    setConfirm(null);
    onClose();
    router.refresh();
  };
  const hide = () => run(() => setGiftHiddenAction(item.id, !item.hidden), item.hidden ? "Profilingizda ko'rinadi" : "Profilingizda yashirildi");
  const sell = () => run(() => listGiftAction(item.id), `Sotuvga qo'yildi — sotilsa sizga ${share} coin tushadi`);
  const unlist = () => run(() => unlistGiftAction(item.id), "Sotuvdan olindi");
  const buy = () => run(() => buyListedGiftAction(item.id), `${def.emoji} ${def.title} endi sizniki!`);
  const first = ownerName.split(" ")[0];

  const facts: [string, React.ReactNode][] = [
    ["Narxi", <span key="p" className="tabular-nums">🪙 {formatNumberUz(def.price)}</span>],
    ["Nusxa", item.no ? <span key="n" className="font-mono">#{item.no} / {item.limit}</span> : def.limit === 1 ? "Yagona" : "Cheklanmagan"],
    [
      item.viaMarket ? "Bozordan" : "Kimdan",
      item.fromId === "" ? (
        "🕶️ Anonim"
      ) : item.fromId === ownerId && !item.viaMarket ? (
        "O'zi sotib olgan"
      ) : (
        <a key="f" href={`/u/${item.fromId}`} className="text-teal-700 hover:underline dark:text-teal-300">
          {item.from}
          {item.viaMarket ? "dan" : ""}
        </a>
      ),
    ],
    [item.viaMarket ? "Sotib olingan" : "Olingan sana", formatDateUz(item.at)],
    ["To'plam", COLLECTION_LABEL[collectionOf(def)]],
    ...(item.resales > 0 ? ([["Qayta sotilgan", `${item.resales} marta`]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <Modal isOpen onClose={close} maxWidth="md" className="p-0 sm:p-0">
      <div className={cn("relative -mt-2 flex flex-col items-center px-6 pb-6 pt-12", RARITY_STAGE[r])}>
        {item.no && (
          <span className={cn("absolute left-4 top-4 rounded-full px-2.5 py-1 font-mono text-xs font-black", dark ? "bg-white/10 text-rose-200" : "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300")}>
            #{item.no} / {item.limit}
          </span>
        )}
        {item.listed && (
          <span className="absolute right-12 top-4 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-black text-white shadow">
            <Tag className="h-3 w-3" /> Sotuvda
          </span>
        )}
        <div className={cn("grid place-items-center", three ? "min-h-[280px]" : "min-h-[180px]")}>{three ? <Gift3D gift={def} size={210} /> : <GiftVisual gift={def} size={150} />}</div>
        <button
          type="button"
          onClick={() => setThree((v) => !v)}
          className="mt-3 inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/35 px-3 py-1 text-xs font-black text-white shadow backdrop-blur transition hover:bg-black/50"
        >
          {three ? "✨ Oddiy" : "🧊 3D ko'rish"}
        </button>
        <h2 className={cn("mt-3 text-center text-2xl font-black tracking-tight", dark ? "text-white" : "text-slate-900 dark:text-white")}>{def.title}</h2>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
          <span className={cn("text-xs font-black uppercase tracking-[0.18em]", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>
          {def.limit === 1 && <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-400">Dunyoda yagona</span>}
          {def.limit && def.limit > 1 && def.limit <= 10 && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-500">Atigi {def.limit} ta</span>}
        </div>
        {def.honor && (
          <div className="mt-3">
            <HonorTag text={def.honor} rarity={r} />
          </div>
        )}
        {def.note && <p className={cn("mt-2 text-center text-sm", dark ? "text-rose-100/80" : "text-slate-500 dark:text-slate-400")}>{def.note}</p>}
      </div>

      <div className="space-y-4 px-5 pb-5 pt-4">
        <dl className="grid grid-cols-2 gap-2">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{k}</dt>
              <dd className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{v}</dd>
            </div>
          ))}
        </dl>
        {item.message && <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm italic text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">«{item.message}»</p>}

        {isMe ? (
          <div className="space-y-2">
            {item.sellable &&
              (item.listed ? (
                <Button type="button" variant="outline" className="w-full" isLoading={busy} onClick={() => void unlist()}>
                  Sotuvdan olish
                </Button>
              ) : item.availableAt ? (
                <p className="rounded-2xl bg-slate-50 px-3 py-2 text-center text-xs text-slate-500 dark:bg-slate-800/60">
                  ⏳ Olgandan keyin 3 kun kutiladi — {formatDateUz(item.availableAt)} dan sotish mumkin
                </p>
              ) : confirm === "sell" ? (
                <div className="space-y-2 rounded-2xl bg-emerald-50 p-3 text-sm dark:bg-emerald-500/10">
                  <p className="text-slate-700 dark:text-slate-200">
                    Xaridor <b>{def.price}</b> coin to&apos;laydi. Sizga <b className="text-emerald-600 dark:text-emerald-400">{share} coin</b> (80%), {def.price - share} coin (20%) — tizim komissiyasi.
                  </p>
                  <p className="text-xs text-slate-500">Kuniga ko&apos;pi bilan {MARKET_LISTINGS_PER_DAY} ta sovg&apos;a sotuvga qo&apos;yiladi. Sotilguncha istalgan payt olib qo&apos;yishingiz mumkin.</p>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" className="flex-1" onClick={() => setConfirm(null)} disabled={busy}>
                      Bekor
                    </Button>
                    <Button type="button" className="flex-1" isLoading={busy} onClick={() => void sell()}>
                      Sotuvga qo&apos;yish
                    </Button>
                  </div>
                </div>
              ) : (
                <Button type="button" className="w-full gap-1.5" onClick={() => setConfirm("sell")}>
                  <Store className="h-4 w-4" /> Sotish — sizga {share} coin
                </Button>
              ))}
            <Button type="button" variant="ghost" className="w-full gap-1.5" isLoading={busy && confirm === null} onClick={() => void hide()}>
              {item.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {item.hidden ? "Profilda ko'rsatish" : "Profilda yashirish"}
            </Button>
          </div>
        ) : item.listed ? (
          viewerBalance === null ? (
            <p className="text-center text-xs text-slate-500">{first} bu sovg&apos;ani «Sovg&apos;a bozori»da sotmoqda — {def.price} coin.</p>
          ) : confirm === "buy" ? (
            <div className="space-y-2 rounded-2xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
              <p className="text-slate-700 dark:text-slate-200">
                <b>{def.price}</b> coin yechiladi (balansingiz: {formatNumberUz(viewerBalance)}). Sovg&apos;a sizning profilingizga o&apos;tadi.
              </p>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setConfirm(null)} disabled={busy}>
                  Bekor
                </Button>
                <Button type="button" variant="gold" className="flex-1" isLoading={busy} onClick={() => void buy()}>
                  Sotib olish
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="gold"
              className="w-full gap-1.5"
              onClick={() => (viewerBalance < def.price ? toast.error(`Mablag' yetarli emas: yana ${formatNumberUz(def.price - viewerBalance)} coin kerak`) : setConfirm("buy"))}
            >
              <Tag className="h-4 w-4" /> Sotib olish — {formatNumberUz(def.price)} coin
            </Button>
          )
        ) : null}
        <a href="/market" className="flex items-center justify-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
          <Store className="h-3.5 w-3.5" /> Sovg&apos;a bozori →
        </a>
      </div>
    </Modal>
  );
}
