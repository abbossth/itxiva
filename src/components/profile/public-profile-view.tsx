"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Gift as GiftIcon, MessageCircle, UserCheck, UserPlus } from "lucide-react";
import type { PublicProfile } from "@/lib/public-profile";
import { openDirectChatAction } from "@/actions/chat.actions";
import { sendGiftAction, setGiftHiddenAction } from "@/actions/gift.actions";
import { setFollowAction } from "@/actions/follow.actions";
import { GIFTS, GIFT_COLLECTIONS, GIFT_MESSAGE_MAX, RARITY_LABEL, collectionOf, giftOf, rarityOf, type GiftCollection } from "@/lib/gifts";
import { GiftVisual, HonorTag } from "@/components/gifts/gift-visual";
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

const RARITY_TEXT = { common: "text-slate-400", rare: "text-sky-600 dark:text-sky-400", epic: "text-fuchsia-600 dark:text-fuchsia-400", legendary: "text-amber-600 dark:text-amber-400" } as const;
import { cn } from "@/lib/utils";

const TIER_CLS = {
  bronze: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/30",
  silver: "bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-400/10 dark:text-slate-200 dark:ring-slate-400/30",
  gold: "bg-amber-50 text-amber-700 ring-amber-300 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30",
} as const;
const TIER_ICON = { bronze: "🥉", silver: "🥈", gold: "🥇" } as const;

/** Boshqa o'quvchining profili: faqat ommaviy ma'lumotlar, obuna, «Xabar yozish» va sovg'alar */
export function PublicProfileView({ p, viewerIsMentor = false }: { p: PublicProfile; viewerIsMentor?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const now = useNow(30_000);
  const [busy, setBusy] = useState(false);
  const [follow, setFollow] = useState({ on: p.viewerFollows, n: p.followers, busy: false });
  const write = async () => {
    setBusy(true);
    const r = await openDirectChatAction(p.id);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    router.push(`/chat?room=${r.data.roomId}`);
  };
  const toggleFollow = async () => {
    setFollow((f) => ({ ...f, busy: true }));
    const r = await setFollowAction(p.id, !follow.on);
    if (!r.success) {
      setFollow((f) => ({ ...f, busy: false }));
      return toast.error(r.error);
    }
    setFollow({ on: r.data.following, n: r.data.followers, busy: false });
    if (r.data.following) toast.success(`${p.name.split(" ")[0]}ga obuna bo'ldingiz — storislari sizga ham ko'rinadi`);
  };
  const presence = p.online ? "onlayn" : p.lastActiveAt ? presenceText(p.lastActiveAt, now) : null;
  const stats: { label: string; value: number | string; hint: string }[] = [
    { label: "Obunachi", value: follow.n, hint: "Unga obuna bo'lganlar" },
    { label: "Obuna", value: p.following, hint: "U obuna bo'lganlar" },
    ...(p.level ? [{ label: "Daraja", value: p.level.level, hint: p.level.name }] : []),
    { label: "Sovg'a", value: p.gifts.total, hint: "Olingan sovg'alar" },
    ...(p.role === "student" ? [{ label: "Nishon", value: p.badges.length, hint: "Yutuq nishonlari" }] : []),
  ];
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-12 animate-in fade-in">
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-surface">
        <div aria-hidden className="h-24 bg-gradient-to-br from-teal-500/25 via-sky-400/10 to-amber-400/25 sm:h-28" />
        <div className="-mt-12 px-5 pb-5 sm:px-6">
          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-end sm:text-left">
            <span className={cn("relative shrink-0 rounded-full ring-4 ring-white dark:ring-slate-900", titleRing(p.title), p.hasStory && "outline outline-2 outline-offset-2 outline-fuchsia-500")}>
              <Avatar src={p.photoUrl ?? undefined} name={p.name} size="xl" />
              {p.online && <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" aria-label="Onlayn" />}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                <PremiumName name={p.name} style={p.style} />
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 sm:justify-start sm:text-sm">
                {p.role === "mentor" ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>
                ) : (
                  <span className="font-semibold">{p.group ? `${p.group} guruhi${p.grade ? ` · ${p.grade}-sinf` : ""}` : "Guruhsiz"}</span>
                )}
                {presence && (
                  <>
                    <span aria-hidden className="text-slate-300">•</span>
                    <span className={cn(p.online && "font-semibold text-emerald-600 dark:text-emerald-400")}>{presence}</span>
                  </>
                )}
              </div>
              <TitleTags title={p.title} className="justify-center pt-0.5 sm:justify-start" />
              {p.honors.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1.5 pt-1 sm:justify-start" aria-label="Sovg'a unvonlari">
                  {p.honors.map((h) => (
                    <HonorTag key={h.text} text={h.text} rarity={h.rarity} />
                  ))}
                </div>
              )}
            </div>
          </div>

          <dl className="mt-5 grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
            {stats.map((s) => (
              <div key={s.label} title={s.hint} className="rounded-2xl bg-slate-50 px-2 py-2.5 text-center dark:bg-slate-800/60">
                <dd className="text-lg font-black tabular-nums text-slate-900 dark:text-white">{s.value}</dd>
                <dt className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{s.label}</dt>
              </div>
            ))}
          </dl>

          {!p.isMe ? (
            <div className="mt-4 flex gap-2">
              <Button type="button" variant={follow.on ? "outline" : "primary"} isLoading={follow.busy} onClick={() => void toggleFollow()} className="flex-1 gap-1.5">
                {follow.on ? (
                  <>
                    <UserCheck className="h-4 w-4" /> Obunasiz
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" /> Obuna bo&apos;lish
                  </>
                )}
              </Button>
              <Button type="button" variant="outline" isLoading={busy} onClick={() => void write()} className="flex-1 gap-1.5">
                <MessageCircle className="h-4 w-4" /> Xabar yozish
              </Button>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-teal-50 px-3 py-2 text-xs text-teal-800 dark:bg-teal-500/10 dark:text-teal-200">
              👀 Boshqalar profilingizni shunday ko&apos;radi. Login, coin balansi, baholar va shaxsiy ma&apos;lumotlaringiz ko&apos;rinmaydi.
            </p>
          )}
          {viewerIsMentor && p.role === "student" && (
            <a href={`/mentor/students/${p.id}`} className="mt-3 block text-center text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300 sm:text-left">
              To&apos;liq profil (ustoz uchun) →
            </a>
          )}
        </div>
      </section>

      {(p.level || p.look) && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Personaj va daraja</h2>
          <div className={cn("flex flex-col items-center gap-5 sm:flex-row", !p.level && "sm:justify-center")}>
            {p.look && <CharacterSvg look={p.look} size={140} title={`${p.name} personaji`} />}
            {p.level && (
              <div className="flex flex-1 items-center gap-3">
                <LevelBadge level={p.level.level} size="md" />
                <div>
                  <p className="text-lg font-black text-slate-900 dark:text-slate-100">{p.level.level}-daraja</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{p.level.name}</p>
                  <p className="mt-1 text-xs text-slate-400">Daraja vazifa, test va darslardan yig&apos;ilgan XP bo&apos;yicha oshadi.</p>
                </div>
              </div>
            )}
          </div>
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
  const [tab, setTab] = useState<GiftCollection | "all">("all");
  const [msg, setMsg] = useState("");
  const [anon, setAnon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState(p.viewerBalance);
  const canSend = balance !== null;
  const self = p.isMe;
  const first = p.name.split(" ")[0];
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
    const r = await sendGiftAction(p.id, chosen.id, self ? "" : msg, !self && anon);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setBalance(r.data.balance);
    setOpen(false);
    setPick(null);
    setMsg("");
    setAnon(false);
    toast.success(self ? `${chosen.emoji} ${chosen.title} — endi sizniki!` : `${chosen.emoji} ${chosen.title} yuborildi!${anon ? " (anonim)" : " Chatiga xabar ham bordi"}`);
    router.refresh();
  };
  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">🎁 Sovg&apos;alar</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {p.gifts.total ? `Jami ${p.gifts.total} ta sovg'a` : "Coin evaziga sotib olinib, do'stlarga beriladi"}
          </p>
        </div>
        {canSend && (
          <Button type="button" onClick={() => setOpen(true)} className="gap-1.5">
            <GiftIcon className="h-4 w-4" /> {self ? "O'zimga sovg'a olish" : `${first}ga sovg'a berish`}
          </Button>
        )}
      </div>
      {p.gifts.total === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-700">
          <p className="text-4xl">🎁</p>
          <p className="mt-2 text-sm text-slate-500">Hali sovg&apos;a yo&apos;q — birinchi bo&apos;ling!</p>
        </div>
      ) : (
        <>
          <ul className="mb-4 flex flex-wrap gap-2">
            {p.gifts.counts.map((c) => (
              <li key={c.id} title={c.title} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 py-1 pl-1.5 pr-3 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700">
                <GiftVisual gift={giftOf(c.id) ?? { emoji: c.emoji }} size={26} still />
                <span className="text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">×{c.n}</span>
              </li>
            ))}
          </ul>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {p.gifts.recent.map((g) => (
              <li
                key={g.id}
                className={cn(
                  "relative flex flex-col items-center rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 text-center ring-1 ring-inset ring-slate-200 dark:from-slate-800/70 dark:to-slate-900 dark:ring-slate-700",
                  g.limit && "from-amber-50 ring-amber-200 dark:from-amber-400/10 dark:ring-amber-400/30",
                  giftOf(g.gift)?.rarity === "legendary" && "from-amber-100 via-yellow-50 ring-2 ring-amber-300 dark:from-amber-400/20 dark:via-slate-900 dark:ring-amber-400/50",
                  giftOf(g.gift)?.rarity === "epic" && "from-fuchsia-50 ring-fuchsia-200 dark:from-fuchsia-400/10 dark:ring-fuchsia-400/30",
                  g.hidden && "opacity-50"
                )}
              >
                {g.no && (
                  <span className="absolute left-2 top-2 rounded-full bg-amber-100 px-1.5 font-mono text-[10px] font-bold text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                    #{g.no}
                    {g.limit ? `/${g.limit}` : ""}
                  </span>
                )}
                {self && (
                  <button
                    type="button"
                    onClick={() => void toggleHidden(g.id, !g.hidden)}
                    title={g.hidden ? "Profilda ko'rsatish" : "Profilda yashirish"}
                    aria-label={g.hidden ? "Profilda ko'rsatish" : "Profilda yashirish"}
                    className="absolute right-1.5 top-1.5 cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    {g.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                )}
                <GiftVisual gift={giftOf(g.gift) ?? { emoji: g.emoji }} size={64} className="mt-3" />
                <span className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">{g.title}</span>
                {(() => {
                  const def = giftOf(g.gift);
                  const r = def ? rarityOf(def) : "common";
                  return r !== "common" ? <span className={cn("mt-0.5 text-[10px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span> : null;
                })()}
                <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {g.fromId === p.id ? (
                    "O'zi sotib olgan"
                  ) : g.fromId ? (
                    <>
                      <a href={`/u/${g.fromId}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">{g.from}</a>dan
                    </>
                  ) : (
                    <span className="font-semibold">🕶️ Anonim</span>
                  )}
                </span>
                {g.message && <span className="mt-1.5 line-clamp-3 text-xs italic text-slate-600 dark:text-slate-300">«{g.message}»</span>}
                <span className="mt-1.5 text-[10px] text-slate-400">{formatDateUz(g.at)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title={self ? "Sovg'a sotib olish" : `${first}ga sovg'a`} maxWidth="lg">
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Balansingiz: <b className="tabular-nums text-slate-800 dark:text-slate-100">{balance ?? 0}</b> coin. Sovg&apos;a coin evaziga sotib olinadi — u coin emas, qaytarib bo&apos;lmaydi.
          </p>
          <div role="tablist" aria-label="To'plamlar" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {GIFT_COLLECTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={tab === c.id}
                onClick={() => setTab(c.id)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                  tab === c.id ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4">
            {GIFTS.filter((g) => tab === "all" || collectionOf(g) === tab)
              .sort((a, b) => b.price - a.price)
              .map((g) => {
              const r = rarityOf(g);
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
                    "relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border px-1 pb-2.5 pt-4 transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    r === "legendary" && "border-amber-300 bg-gradient-to-b from-amber-50 to-white dark:border-amber-400/40 dark:from-amber-400/10 dark:to-transparent",
                    r === "epic" && "border-fuchsia-200 bg-gradient-to-b from-fuchsia-50 to-white dark:border-fuchsia-400/30 dark:from-fuchsia-400/10 dark:to-transparent",
                    pick === g.id ? "border-teal-500 ring-2 ring-teal-500/40" : r === "common" || r === "rare" ? "border-slate-200 hover:border-slate-300 dark:border-slate-700" : "hover:brightness-105"
                  )}
                >
                  {r !== "common" && <span className={cn("absolute left-1.5 top-1 text-[9px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>}
                  <GiftVisual gift={g} size={52} still={pick !== g.id && r !== "legendary"} />
                  <span className="mt-1 text-center text-xs font-semibold leading-tight text-slate-700 dark:text-slate-200">{g.title}</span>
                  {g.note && <span className="px-1 text-center text-[10px] leading-tight text-slate-500 dark:text-slate-400">{g.note}</span>}
                  <span className="text-xs font-bold tabular-nums text-amber-600">🪙 {g.price}</span>
                  {left !== null && (
                    <span className={cn("text-[10px] font-semibold", left === 0 ? "text-rose-500" : "text-fuchsia-600 dark:text-fuchsia-400")}>
                      {left === 0 ? "Tugadi" : `Sanoqli · ${left} qoldi`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!self && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tilak (ixtiyoriy)</span>
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  maxLength={GIFT_MESSAGE_MAX}
                  rows={2}
                  placeholder={`${first}ga bir-ikki iliq so'z…`}
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
                <span className="block text-right text-[10px] tabular-nums text-slate-400">
                  {msg.length}/{GIFT_MESSAGE_MAX}
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-600" />
                <span className="text-sm">
                  <b>🕶️ Anonim yuborish</b>
                  <span className="block text-xs text-slate-500">
                    {anon ? "Ismingiz hech kimga ko'rinmaydi (ustozlardan tashqari), chatga xabar bormaydi." : `${first}ning chatiga sizdan «Sovg'a yubordim» xabari boradi.`}
                  </span>
                </span>
              </label>
            </>
          )}
          <Button className="w-full" disabled={!chosen} isLoading={busy} onClick={() => void send()}>
            {chosen ? `${chosen.emoji} ${chosen.title} ${self ? "sotib olish" : "yuborish"} — ${chosen.price} coin` : "Sovg'ani tanlang"}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
