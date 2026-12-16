"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Gift as GiftIcon, MessageCircle } from "lucide-react";
import type { PublicProfile } from "@/lib/public-profile";
import { openDirectChatAction } from "@/actions/chat.actions";
import { sendGiftAction, setGiftHiddenAction } from "@/actions/gift.actions";
import { GIFTS, GIFT_MESSAGE_MAX } from "@/lib/gifts";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { PremiumName } from "@/components/premium/premium-name";
import { TitleTags, titleRing } from "@/components/premium/title-tag";
import { LevelBadge } from "@/components/gamification/level-badge";
import { CharacterSvg } from "@/components/character/character-svg";
import { presenceText, useNow } from "@/components/chat/chat-ui";
import { formatDateUz } from "@/lib/utils";
import { cn } from "@/lib/utils";

const TIER_CLS = {
  bronze: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/30",
  silver: "bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-400/10 dark:text-slate-200 dark:ring-slate-400/30",
  gold: "bg-amber-50 text-amber-700 ring-amber-300 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30",
} as const;
const TIER_ICON = { bronze: "🥉", silver: "🥈", gold: "🥇" } as const;

/** Boshqa o'quvchining profili: faqat ommaviy ma'lumotlar va «Xabar yozish» */
export function PublicProfileView({ p, viewerIsMentor = false }: { p: PublicProfile; viewerIsMentor?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const now = useNow(30_000);
  const [busy, setBusy] = useState(false);
  const write = async () => {
    setBusy(true);
    const r = await openDirectChatAction(p.id);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    router.push(`/chat?room=${r.data.roomId}`);
  };
  const presence = p.online ? "onlayn" : p.lastActiveAt ? presenceText(p.lastActiveAt, now) : null;
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-12 animate-in fade-in">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-surface">
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-teal-500/10 via-transparent to-amber-400/10" />
        <div className="relative flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:items-center sm:text-left">
          <span className={cn("relative shrink-0", titleRing(p.title))}>
            <Avatar src={p.photoUrl ?? undefined} name={p.name} size="xl" />
            {p.online && <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />}
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              <PremiumName name={p.name} style={p.style} />
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400 sm:justify-start sm:text-sm">
              {p.role === "mentor" ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>
              ) : (
                <span className="font-semibold">{p.group ? `${p.group} guruhi${p.grade ? ` · ${p.grade}-sinf` : ""}` : "Guruhsiz"}</span>
              )}
              {presence && <span className={cn(p.online && "font-semibold text-emerald-600 dark:text-emerald-400")}>{presence}</span>}
            </div>
            <TitleTags title={p.title} className="pt-0.5" />
            {viewerIsMentor && p.role === "student" && (
              <a href={`/mentor/students/${p.id}`} className="block pt-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
                To&apos;liq profil (ustoz uchun) →
              </a>
            )}
          </div>
          {!p.isMe && (
            <Button type="button" size="sm" isLoading={busy} onClick={() => void write()} className="gap-1.5">
              <MessageCircle className="h-4 w-4" /> Xabar yozish
            </Button>
          )}
        </div>
      </section>

      {(p.level || p.look) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {p.look && (
            <div className="flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-surface">
              <CharacterSvg look={p.look} size={150} title={`${p.name} personaji`} />
            </div>
          )}
          {p.level && (
            <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-slate-200/80 bg-white p-5 text-center dark:border-slate-800/80 dark:bg-surface">
              <LevelBadge level={p.level.level} size="md" />
              <p className="text-lg font-black text-slate-900 dark:text-slate-100">{p.level.level}-daraja</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{p.level.name}</p>
            </div>
          )}
        </section>
      )}

      <GiftShelf p={p} />

      {p.role === "student" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Nishonlar ({p.badges.length})</h2>
          {p.badges.length === 0 ? (
            <p className="text-sm text-slate-500">Hali nishon olinmagan</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {p.badges.map((b) => (
                <li key={b.id} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset", TIER_CLS[b.tier])}>
                  <span aria-hidden>{TIER_ICON[b.tier]}</span>
                  {b.title}
                </li>
              ))}
            </ul>
          )}
          {p.joinedAt && <p className="mt-4 text-xs text-slate-400">Platformada {formatDateUz(p.joinedAt)} dan</p>}
        </section>
      )}
    </div>
  );
}

/** Olingan sovg'alar va «Sovg'a yuborish» */
function GiftShelf({ p }: { p: PublicProfile }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState(p.viewerBalance);
  const canSend = balance !== null;
  const self = p.isMe;
  const toggleHidden = async (id: string, hidden: boolean) => {
    const r = await setGiftHiddenAction(id, hidden);
    if (!r.success) return toast.error(r.error);
    toast.success(hidden ? "Profilingizda yashirildi" : "Profilingizda ko'rinadi");
    router.refresh();
  };
  if (!canSend && p.gifts.total === 0) return null;
  const chosen = GIFTS.find((g) => g.id === pick) ?? null;
  const send = async () => {
    if (!chosen) return;
    setBusy(true);
    const r = await sendGiftAction(p.id, chosen.id, self ? "" : msg);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setBalance(r.data.balance);
    setOpen(false);
    setPick(null);
    setMsg("");
    toast.success(self ? `${chosen.emoji} ${chosen.title} — endi sizniki!` : `${chosen.emoji} ${chosen.title} yuborildi!`);
    router.refresh();
  };
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sovg&apos;alar ({p.gifts.total})</h2>
        {canSend && (
          <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)} className="gap-1.5">
            <GiftIcon className="h-4 w-4" /> {self ? "O'zimga sovg'a olish" : "Sovg'a yuborish"}
          </Button>
        )}
      </div>
      {p.gifts.total === 0 ? (
        <p className="text-sm text-slate-500">Hali sovg&apos;a yo&apos;q — birinchi bo&apos;ling!</p>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2">
            {p.gifts.counts.map((c) => (
              <li key={c.id} title={c.title} className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-sm ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700">
                <span aria-hidden className="text-lg leading-none">{c.emoji}</span>
                <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">×{c.n}</span>
              </li>
            ))}
          </ul>
          <ul className="mt-3 space-y-1.5">
            {p.gifts.recent.map((g) => (
              <li key={g.id} className={cn("flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400", g.hidden && "opacity-50")}>
                <span aria-hidden className="text-base leading-none">{g.emoji}</span>
                <span className="min-w-0 flex-1">
                  {g.fromId === p.id ? (
                    <span className="font-semibold text-slate-800 dark:text-slate-200">O&apos;zi sotib olgan</span>
                  ) : (
                    <a href={`/u/${g.fromId}`} className="font-semibold text-slate-800 hover:underline dark:text-slate-200">{g.from}</a>
                  )}{" "}
                  — {g.title}
                  {g.no && (
                    <span className="ml-1 rounded-full bg-amber-50 px-1.5 font-mono text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30">
                      #{g.no}
                      {g.limit ? ` / ${g.limit}` : ""}
                    </span>
                  )}
                  {g.message && <span className="block italic text-slate-500">«{g.message}»</span>}
                </span>
                {self && (
                  <button
                    type="button"
                    onClick={() => void toggleHidden(g.id, !g.hidden)}
                    title={g.hidden ? "Profilda ko'rsatish" : "Profilda yashirish"}
                    aria-label={g.hidden ? "Profilda ko'rsatish" : "Profilda yashirish"}
                    className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    {g.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title={self ? "Sovg'a sotib olish" : `${p.name.split(" ")[0]}ga sovg'a`} maxWidth="md">
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Balansingiz: <b className="tabular-nums text-slate-800 dark:text-slate-100">{balance ?? 0}</b> coin. Sovg&apos;a coin evaziga sotib olinadi — u coin emas, qaytarib bo&apos;lmaydi.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {GIFTS.map((g) => {
              const left = g.limit ? p.giftStock[g.id] ?? g.limit : null;
              const poor = (balance ?? 0) < g.price || left === 0;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={poor}
                  aria-pressed={pick === g.id}
                  onClick={() => setPick(g.id)}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl border px-1 py-2.5 transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    pick === g.id ? "border-teal-500 bg-teal-50 ring-2 ring-teal-500/30 dark:bg-teal-500/10" : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
                  )}
                >
                  <span aria-hidden className="text-3xl leading-none">{g.emoji}</span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">{g.title}</span>
                  <span className="text-[11px] font-bold tabular-nums text-amber-600">🪙 {g.price}</span>
                  {left !== null && (
                    <span className={cn("text-[10px] font-semibold", left === 0 ? "text-rose-500" : "text-fuchsia-600 dark:text-fuchsia-400")}>
                      {left === 0 ? "Tugadi" : `Sanoqli · ${left} qoldi`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!self && <input
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            maxLength={GIFT_MESSAGE_MAX}
            placeholder="Tilak (ixtiyoriy) — uni faqat oluvchi ko'radi"
            aria-label="Tilak"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />}
          <Button className="w-full" disabled={!chosen} isLoading={busy} onClick={() => void send()}>
            {chosen ? `${chosen.emoji} ${chosen.title} ${self ? "sotib olish" : "yuborish"} — ${chosen.price} coin` : "Sovg'ani tanlang"}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
