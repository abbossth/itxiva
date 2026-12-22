"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { GiftVisual } from "@/components/gifts/gift-visual";
import { RARITY_TEXT } from "@/components/gifts/gift-styles";
import { sendGiftAction } from "@/actions/gift.actions";
import { GIFTS, GIFT_MESSAGE_MAX, RARITY_LABEL, rarityOf, type GiftDef } from "@/lib/gifts";
import { cn, formatNumberUz } from "@/lib/utils";

type Tab = "all" | "plain" | "unique";
const TABS: { id: Tab; label: string; test: (g: GiftDef) => boolean }[] = [
  { id: "all", label: "🎁 Hammasi", test: () => true },
  { id: "plain", label: "Oddiy", test: (g) => !g.limit },
  { id: "unique", label: "💎 Unikal", test: (g) => Boolean(g.limit) },
];

/**
 * Sovg'a tanlash va yuborish (profilda): tablar (hammasi / oddiy / unikal — sanoqli), arzondan qimmatga,
 * tanlangan sovg'a pastda katta ko'rinadi. Puli yetmasa ham bosiladi — «Mablag' yetarli emas» deydi.
 */
export function GiftPickerModal({
  open,
  onClose,
  toId,
  toName,
  self,
  balance,
  stock,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  toId: string;
  /** Oluvchining ismi (birinchi so'z) */
  toName: string;
  self: boolean;
  balance: number;
  stock: Record<string, number>;
  onSent: (balance: number) => void;
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [pick, setPick] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);

  const sorted = useMemo(() => [...GIFTS].sort((a, b) => a.price - b.price || a.title.localeCompare(b.title)), []);
  const list = sorted.filter(TABS.find((t) => t.id === tab)!.test);
  const chosen = GIFTS.find((g) => g.id === pick) ?? null;
  const leftOf = (g: GiftDef) => (g.limit ? stock[g.id] ?? g.limit : null);

  const close = () => {
    if (busy) return;
    onClose();
  };
  const send = async () => {
    if (!chosen) return;
    if (balance < chosen.price) return toast.error(`Mablag' yetarli emas: yana ${formatNumberUz(chosen.price - balance)} coin kerak`);
    setBusy(true);
    const r = await sendGiftAction(toId, chosen.id, self ? "" : msg, !self && anon);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    toast.success(self ? `${chosen.emoji} ${chosen.title} — endi sizniki!` : `${chosen.emoji} ${chosen.title} yuborildi!${anon ? " (anonim)" : " Chatiga xabar ham bordi"}`);
    setPick(null);
    setMsg("");
    setAnon(false);
    onSent(r.data.balance);
    onClose();
  };

  return (
    <Modal isOpen={open} onClose={close} maxWidth="lg" className="p-0 sm:p-0">
      <div className="-mt-2 flex max-h-[88dvh] flex-col">
        {/* Sarlavha */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 pb-3 pr-14 pt-5 dark:border-slate-800">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-400 to-amber-400 text-xl shadow-sm">🎁</span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-black text-slate-900 dark:text-white">{self ? "O'zimga sovg'a" : `${toName}ga sovg'a`}</h2>
            <p className="text-xs text-slate-500">
              Balans: <b className="tabular-nums text-amber-600 dark:text-amber-400">🪙 {formatNumberUz(balance)}</b>
            </p>
          </div>
        </div>

        {/* Tablar */}
        <div className="px-5 pt-3">
          <div role="tablist" aria-label="Sovg'a turlari" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "cursor-pointer rounded-xl px-2 py-1.5 text-xs font-bold transition-all",
                  tab === t.id ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                {t.label} <span className="font-semibold opacity-60">{sorted.filter(t.test).length}</span>
              </button>
            ))}
          </div>
          {tab === "unique" && <p className="mt-2 text-[11px] text-slate-500">Sanoqli sovg&apos;alar raqamlanadi. 1–10 nusxalilarini keyin «Sovg&apos;a bozori»da sotish mumkin (sizga 80%).</p>}
        </div>

        {/* Sovg'alar — arzondan qimmatga */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {list.map((g) => {
              const r = rarityOf(g);
              const left = leftOf(g);
              const out = left === 0;
              const poor = balance < g.price;
              const sel = pick === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={out}
                  aria-pressed={sel}
                  onClick={() => setPick(g.id)}
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl border px-1 pb-2 pt-4 transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    r === "mythic" && "border-rose-400/70 bg-gradient-to-b from-rose-950 via-fuchsia-950 to-slate-950 text-white",
                    r === "legendary" && "border-amber-300 bg-gradient-to-b from-amber-50 to-white dark:border-amber-400/40 dark:from-amber-400/10 dark:to-transparent",
                    r === "epic" && "border-fuchsia-200 bg-gradient-to-b from-fuchsia-50 to-white dark:border-fuchsia-400/30 dark:from-fuchsia-400/10 dark:to-transparent",
                    (r === "common" || r === "rare") && "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900",
                    sel ? "scale-[1.03] border-teal-500 ring-2 ring-teal-500/50" : "hover:-translate-y-0.5 hover:shadow-md"
                  )}
                >
                  {r !== "common" && <span className={cn("absolute left-1.5 top-1 text-[8px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>}
                  {left !== null && (
                    <span className={cn("absolute right-1.5 top-1 text-[8px] font-black", out ? "text-rose-500" : r === "mythic" ? "text-rose-200" : "text-fuchsia-600 dark:text-fuchsia-400")}>{out ? "Tugadi" : `${left} ta`}</span>
                  )}
                  <GiftVisual gift={g} size={50} still={!sel} />
                  <span className={cn("mt-1 line-clamp-1 px-0.5 text-center text-[11px] font-semibold leading-tight", r === "mythic" ? "text-white" : "text-slate-700 dark:text-slate-200")}>{g.title}</span>
                  <span className={cn("rounded-full px-1.5 text-[11px] font-black tabular-nums", poor ? "text-rose-500" : "text-amber-600 dark:text-amber-400")}>🪙 {formatNumberUz(g.price)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tanlangan sovg'a va yuborish */}
        <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/80 px-5 pb-5 pt-3 dark:border-slate-800 dark:bg-slate-900/60">
          {chosen ? (
            <div className="flex items-center gap-3">
              <GiftVisual gift={chosen} size={54} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-black text-slate-900 dark:text-white">{chosen.title}</p>
                <p className="text-xs text-slate-500">
                  <span className={cn("font-bold tabular-nums", balance < chosen.price ? "text-rose-500" : "text-amber-600 dark:text-amber-400")}>🪙 {formatNumberUz(chosen.price)}</span>
                  {chosen.note ? ` · ${chosen.note}` : ""}
                </p>
              </div>
            </div>
          ) : (
            <p className="py-1 text-center text-sm text-slate-500">Yuqoridan sovg&apos;ani tanlang</p>
          )}
          {chosen && !self && (
            <>
              <div className="relative">
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value.slice(0, GIFT_MESSAGE_MAX))}
                  rows={2}
                  placeholder={`${toName}ga bir-ikki iliq so'z (ixtiyoriy)…`}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 pr-12 text-sm outline-hidden focus:border-teal-500 dark:border-slate-700 dark:bg-slate-950"
                />
                <span className="absolute bottom-2 right-2.5 text-[10px] tabular-nums text-slate-400">
                  {msg.length}/{GIFT_MESSAGE_MAX}
                </span>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="h-4 w-4 accent-teal-600" />
                <span>
                  🕶️ <b>Anonim</b> — {anon ? "ismingiz ko'rinmaydi, chatga xabar bormaydi" : `${toName}ning chatiga sizdan xabar boradi`}
                </span>
              </label>
            </>
          )}
          <Button className="w-full" variant="gold" disabled={!chosen} isLoading={busy} onClick={() => void send()}>
            {chosen ? `🎁 ${self ? "Sotib olish" : "Yuborish"} — ${formatNumberUz(chosen.price)} coin` : "Sovg'ani tanlang"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
