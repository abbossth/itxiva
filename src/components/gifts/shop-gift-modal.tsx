"use client";

import { useEffect, useState } from "react";
import { Gift as GiftIcon, Search, ShoppingBag, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { GiftVisual, HonorTag } from "@/components/gifts/gift-visual";
import { Gift3D } from "@/components/gifts/gift-3d";
import { COLLECTION_LABEL, RARITY_STAGE, RARITY_TEXT } from "@/components/gifts/gift-styles";
import { searchChatPeopleAction, type ChatPerson } from "@/actions/chat.actions";
import { GIFT_MESSAGE_MAX, RARITY_LABEL, collectionOf, rarityOf, sellerShare, type GiftDef } from "@/lib/gifts";
import { cn, formatNumberUz } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

/** Har bir noyob sovg'aning qisqa «afsonasi» — oynada ko'rinadi */
const STORY: Record<string, string> = {
  "ny-2027": "2027-yilning birinchi yulduzi. Atigi 27 kishi uni yangi yilga olib kiradi.",
  "chess-crown": "Taxtadagi eng kuchli figuraning toji. Uni taqqan odam — haqiqiy shaxmat qiroli.",
  "u-ringed-planet": "Oltin halqali sayyora — koinotda o'z orbitasi bor, profilingizda ham.",
  "u-crystal-castle": "Billurdan qurilgan qasr: har bir minorasi nurda tovlanadi.",
  "u-phoenix": "Kuldan qayta tug'iladigan qush — hech qachon taslim bo'lmaydiganlar uchun.",
  "u-dragon": "Xazinasini ming yil qo'riqlagan oltin ajdar endi sizni qo'riqlaydi.",
  "a-golden-jug": "Qadimiy ustalar qo'lida yasalgan oltin ko'za. Dunyoda atigi ikkita.",
  "a-pocket-watch": "Bobolardan qolgan cho'ntak soati — vaqtni qadrlaydiganlarga.",
  "a-minaret": "Ichan qal'aning ramzi — Xiva minorasining oltin nusxasi. Faqat ikkita.",
  "a-jewel-egg": "Zargarlar yillab yasagan qimmatbaho tuxum. Butun dunyoda bitta.",
  "a-astrolabe": "Buyuk Al-Xorazmiy yulduzlarni o'lchagan asbob. Yagona nusxa — yagona vorisga.",
  "x-phone": "Eng so'nggi flagman: titan korpus, uch kamerali. Atigi uchta.",
  "x-watch": "Oltin xronograf — har soniyasi hashamat. Atigi uchta.",
  "x-supercar-yellow": "Quyosh rangidagi superkar: 0 dan 100 gacha — bir zumda. Atigi ikkita.",
  "x-supercar-red": "Poyga trekining qiroli — qizil superkar. Atigi ikkita.",
  "x-yacht": "Shaxsiy yaxta: ochiq dengiz, quyosh va erkinlik. Dunyoda bitta.",
  "x-jet": "Shaxsiy samolyot — istalgan joyga, istalgan vaqtda. Dunyoda bitta.",
  "x-hypercar": "Bozordagi eng qimmat va eng tez sovg'a. Dunyoda bitta — kim birinchi?",
};

/**
 * «Sovg'a bozori» do'konidagi noyob sovg'a bosilganda: katta sahna, afsona, nimalar beradi, nechta qolgani,
 * o'ziga olish yoki boshqa odamga sovg'a qilish (qidiruv + xabar + anonim). Har sovg'a uchun `key` bilan qayta yaratiladi (holat toza).
 */
export function ShopGiftModal({
  gift,
  left,
  balance,
  canBuy,
  busy,
  onClose,
  onBuy,
}: {
  gift: GiftDef | null;
  left: number;
  balance: number | null;
  /** Faqat o'quvchi sotib oladi */
  canBuy: boolean;
  busy: boolean;
  onClose: () => void;
  onBuy: (toId: string | null, message: string, anonymous: boolean, toName: string | null) => void;
}) {
  const [mode, setMode] = useState<"view" | "self" | "friend">("view");
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<ChatPerson[]>([]);
  const [to, setTo] = useState<ChatPerson | null>(null);
  const [msg, setMsg] = useState("");
  const [anon, setAnon] = useState(false);
  const [three, setThree] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (mode !== "friend" || to) return;
    let alive = true;
    const t = setTimeout(async () => {
      const r = await searchChatPeopleAction(q);
      if (alive && r.success) setPeople(r.data);
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, mode, to]);

  if (!gift) return <Modal isOpen={false} onClose={onClose}>{null}</Modal>;
  const r = rarityOf(gift);
  const dark = r === "mythic";
  const limit = gift.limit ?? 0;
  const taken = Math.max(0, limit - left);
  const poor = balance !== null && balance < gift.price;
  const soldOut = left === 0;

  const need = gift.price - (balance ?? 0);
  // Puli yetmasa ham tugma bosiladi — bosganda tushuntiriladi
  const go = (m: "self" | "friend") => (poor ? toast.error(`Mablag' yetarli emas: yana ${formatNumberUz(need)} coin kerak`) : setMode(m));

  const perks: [string, string][] = [
    ["🔢", limit === 1 ? "Yagona nusxa — faqat bitta odamda" : `Raqamlangan nusxa #${taken + 1} / ${limit}`],
    ["✨", "Profil tepasida charaqlab turadi"],
    ...(gift.honor ? ([["🏅", `Unvon: ${gift.honor}`]] as [string, string][]) : []),
    ["💱", `Bozorda qayta sotiladi — sizga ${formatNumberUz(sellerShare(gift.price))} coin`],
  ];

  return (
    <Modal isOpen onClose={() => !busy && onClose()} maxWidth="md" className="p-0 sm:p-0">
      <div className="-mt-2">
        {/* Sahna */}
        <div className={cn("relative flex flex-col items-center overflow-hidden px-6 pb-5 pt-12", RARITY_STAGE[r])}>
          <span aria-hidden className="shop-rays pointer-events-none absolute left-1/2 top-[40%] h-[28rem] w-[28rem] rounded-full" />
          <span className={cn("absolute left-4 top-4 rounded-full px-2.5 py-1 text-xs font-black", soldOut ? "bg-slate-500 text-white" : "bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.6)]")}>
            {soldOut ? "Tugadi" : limit === 1 ? "Dunyoda yagona" : `${left} / ${limit} qoldi`}
          </span>
          <button
            type="button"
            onClick={() => setThree((v) => !v)}
            className="absolute right-14 top-4 z-10 inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-xs font-black text-white backdrop-blur transition hover:bg-black/50"
          >
            {three ? "✨ Oddiy" : "🧊 3D"}
          </button>
          <div className={cn("relative grid w-full place-items-center", three ? "h-[290px]" : "h-[215px]")}>{three ? <Gift3D gift={gift} size={215} /> : <GiftVisual gift={gift} size={160} still={soldOut} />}</div>
          <h2 className={cn("relative mt-3 text-center text-2xl font-black tracking-tight", dark ? "text-white" : "text-slate-900 dark:text-white")}>{gift.title}</h2>
          <div className="relative mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className={cn("text-[11px] font-black uppercase tracking-[0.18em]", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>
            <span className={cn("text-xs", dark ? "text-rose-100/60" : "text-slate-400")}>•</span>
            <span className={cn("text-xs font-semibold", dark ? "text-rose-100/80" : "text-slate-500")}>{COLLECTION_LABEL[collectionOf(gift)]}</span>
          </div>
          {gift.honor && (
            <div className="relative mt-2.5">
              <HonorTag text={gift.honor} rarity={r} />
            </div>
          )}
        </div>

        <div className="space-y-4 px-5 pb-2 pt-4">
          {STORY[gift.id] && <p className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-sm italic leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">«{STORY[gift.id]}»</p>}

          {limit > 1 && (
            <div>
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-500">
                <span>{taken > 0 ? `${taken} tasi egasini topdi` : "Hali hech kim olmagan — birinchi bo'ling!"}</span>
                <span className="tabular-nums">
                  {taken}/{limit}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-500" style={{ width: `${Math.max(4, (taken / limit) * 100)}%` }} />
              </div>
            </div>
          )}

          <ul className="grid grid-cols-2 gap-2">
            {perks.map(([icon, text]) => (
              <li key={text} className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-snug text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                <span className="text-base leading-none">{icon}</span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pastki panel: narx va harakat — doim ko'rinadi */}
        <div className="sticky bottom-0 z-10 space-y-3 border-t border-slate-100 bg-white/95 px-5 pb-5 pt-3 backdrop-blur dark:border-slate-800 dark:bg-surface/95">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Narxi</span>
            <span className="text-right">
              <span className="block text-xl font-black tabular-nums text-amber-600 dark:text-amber-400">🪙 {formatNumberUz(gift.price)}</span>
              {canBuy && balance !== null && <span className={cn("block text-[11px] tabular-nums", poor ? "text-rose-500" : "text-slate-400")}>Balans: {formatNumberUz(balance)}</span>}
            </span>
          </div>
        {!canBuy ? (
          <p className="text-center text-xs text-slate-500">Sovg&apos;ani o&apos;quvchilar sotib oladi.</p>
        ) : soldOut ? (
          <p className="rounded-2xl bg-slate-50 px-3 py-2 text-center text-sm text-slate-500 dark:bg-slate-800/60">Hammasi olib bo&apos;lingan. Egasi bozorga qo&apos;ysa — «Sotuvda» bo&apos;limida chiqadi.</p>
        ) : mode === "view" ? (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="gold" className="gap-1.5" onClick={() => go("self")}>
              <ShoppingBag className="h-4 w-4" /> O&apos;zimga olish
            </Button>
            <Button type="button" className="gap-1.5" onClick={() => go("friend")}>
              <GiftIcon className="h-4 w-4" /> Sovg&apos;a qilish
            </Button>
          </div>
        ) : mode === "self" ? (
          <div className="space-y-2 rounded-2xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
            <p className="text-slate-700 dark:text-slate-200">
              <b>{formatNumberUz(gift.price)}</b> coin yechiladi{balance !== null ? ` (balansingiz: ${formatNumberUz(balance)})` : ""}. Sovg&apos;a profilingizga tushadi.
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="flex-1" disabled={busy} onClick={() => setMode("view")}>
                Ortga
              </Button>
              <Button type="button" variant="gold" className="flex-1" isLoading={busy} onClick={() => onBuy(null, "", false, null)}>
                Ha, olaman
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl bg-teal-50 p-3 text-sm dark:bg-teal-500/10">
            {to ? (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                <span className="min-w-0 truncate font-semibold text-slate-800 dark:text-slate-100">
                  🎁 {to.name}
                  {to.group ? <span className="font-normal text-slate-400"> · {to.group}</span> : null}
                </span>
                <button type="button" aria-label="Boshqa odam tanlash" className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setTo(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-900">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kimga? Ismini yozing…" className="w-full bg-transparent text-sm outline-hidden placeholder:text-slate-400" />
                </label>
                <ul className="max-h-44 space-y-0.5 overflow-y-auto">
                  {people.map((p) => (
                    <li key={p.id}>
                      <button type="button" className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white dark:hover:bg-slate-900" onClick={() => setTo(p)}>
                        <span className="truncate font-medium text-slate-800 dark:text-slate-100">{p.name}</span>
                        <span className="shrink-0 text-xs text-slate-400">{p.role === "mentor" ? "Ustoz" : p.group ?? ""}</span>
                      </button>
                    </li>
                  ))}
                  {people.length === 0 && <li className="px-2 py-1.5 text-xs text-slate-400">Hech kim topilmadi</li>}
                </ul>
              </>
            )}
            {to && (
              <>
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value.slice(0, GIFT_MESSAGE_MAX))}
                  rows={2}
                  placeholder="Tilak yozing (ixtiyoriy)"
                  className="w-full resize-none rounded-xl bg-white px-3 py-2 text-sm outline-hidden placeholder:text-slate-400 dark:bg-slate-900"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="accent-teal-600" />
                  🕶️ Anonim yuborish (ismim ko&apos;rinmasin)
                </label>
              </>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="flex-1" disabled={busy} onClick={() => setMode("view")}>
                Ortga
              </Button>
              <Button type="button" variant="gold" className="flex-1" disabled={!to} isLoading={busy} onClick={() => to && onBuy(to.id, msg, anon, to.name)}>
                🎁 Yuborish — {formatNumberUz(gift.price)}
              </Button>
            </div>
          </div>
        )}
        </div>
      </div>
    </Modal>
  );
}
