"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeOff, Gift as GiftIcon, MessageCircle, UserCheck, UserPlus } from "lucide-react";
import type { ProfileGift, PublicProfile } from "@/lib/public-profile";
import { GiftDetailModal } from "@/components/gifts/gift-detail-modal";
import { RARITY_CARD, RARITY_TEXT } from "@/components/gifts/gift-styles";
import { openDirectChatAction } from "@/actions/chat.actions";
import { sendGiftAction } from "@/actions/gift.actions";
import { setFollowAction } from "@/actions/follow.actions";
import { GIFTS, GIFT_COLLECTIONS, GIFT_MESSAGE_MAX, RARITY_LABEL, collectionOf, giftOf, rarityOf, type GiftCollection } from "@/lib/gifts";
import { GiftVisual, HonorTag } from "@/components/gifts/gift-visual";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { PremiumName } from "@/components/premium/premium-name";
import { TitleTags, titleRing } from "@/components/premium/title-tag";
import { XpBar, levelColor } from "@/components/gamification/level-badge";
import { ProfilePrivacyEditor } from "@/components/profile/profile-privacy-editor";
import { FollowListModal, type FollowKind } from "@/components/profile/follow-list-modal";
import { PROFILE_FIELDS, type ProfileField } from "@/lib/profile-privacy";
import { CharacterSvg } from "@/components/character/character-svg";
import { presenceText, useNow } from "@/components/chat/chat-ui";
import { formatDateUz, formatNumberUz } from "@/lib/utils";

import { cn } from "@/lib/utils";

const TIER_CLS = {
  bronze: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/30",
  silver: "bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-400/10 dark:text-slate-200 dark:ring-slate-400/30",
  gold: "bg-amber-50 text-amber-700 ring-amber-300 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/30",
} as const;
const TIER_ICON = { bronze: "🥉", silver: "🥈", gold: "🥇" } as const;

/** O'quvchi (yoki ustoz) profili: o'quvchi o'zi tanlagan ma'lumotlar, obuna, «Xabar yozish», yutuqlar va sovg'alar.
 *  Egasiga — shu yerning o'zida «Profilim ko'rinishi» sozlamalari; yashirilgan bo'limlar «faqat siz» belgisi bilan */
export function PublicProfileView({ p, viewerIsMentor = false }: { p: PublicProfile; viewerIsMentor?: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const now = useNow(30_000);
  const [busy, setBusy] = useState(false);
  const [follow, setFollow] = useState({ on: p.viewerFollows, n: p.followers, busy: false });
  const hidden = new Set<ProfileField>(p.hiddenFields);
  const lock = (k: ProfileField) => (hidden.has(k) ? <PrivateTag mentor={!p.isMe} /> : null);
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
  const showFollows = p.followers >= 0;
  const [followList, setFollowList] = useState<FollowKind | null>(null);
  const [giftOpen, setGiftOpen] = useState<ProfileGift | null>(null);
  const stats: { label: string; value: number | string; hint: string; open?: FollowKind }[] = [
    ...(showFollows
      ? [
          { label: "Obunachi", value: follow.n, hint: "Obunachilar ro'yxati", open: "followers" as const },
          { label: "Obuna", value: p.following, hint: "Kimlarga obuna bo'lgan", open: "following" as const },
        ]
      : []),
    ...(p.level ? [{ label: "Daraja", value: p.level.level, hint: p.level.name }] : []),
    ...(p.gifts.total > 0 || p.isMe ? [{ label: "Sovg'a", value: p.gifts.total, hint: "Olingan sovg'alar" }] : []),
    ...(p.role === "student" && p.badges.length > 0 ? [{ label: "Nishon", value: p.badges.length, hint: "Yutuq nishonlari" }] : []),
  ];
  const accent = p.role === "mentor" ? "#f59e0b" : p.level ? levelColor(p.level.level) : "#14b8a6";
  const tiles = [
    p.progress && p.level && {
      key: "level" as const,
      icon: "⚡",
      title: `${p.level.level}-daraja · ${p.level.name}`,
      body: (
        <>
          <XpBar percent={p.progress.percent} className="mt-2 h-2" />
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {formatNumberUz(p.progress.xp)} XP{p.progress.nextName ? ` · ${p.progress.nextName}gacha ${formatNumberUz(p.progress.toNext)} XP` : " · eng yuqori daraja"}
          </p>
        </>
      ),
      wide: true,
    },
    p.streak && {
      key: "streak" as const,
      icon: "🔥",
      title: `${p.streak.current} kun`,
      body: <p className="text-[11px] text-slate-500 dark:text-slate-400">Kirish seriyasi · eng uzuni {p.streak.best} kun</p>,
    },
    p.rank && {
      key: "rank" as const,
      icon: p.rank.place <= 3 ? ["🥇", "🥈", "🥉"][p.rank.place - 1] : "🏆",
      title: `${p.rank.place}-o'rin`,
      body: <p className="text-[11px] text-slate-500 dark:text-slate-400">Guruhda {p.rank.of} o&apos;quvchidan</p>,
    },
    p.readiness !== null && {
      key: "readiness" as const,
      icon: "📚",
      title: `${p.readiness}%`,
      body: (
        <>
          <XpBar percent={p.readiness} className="mt-1 h-1.5" />
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Testlarga tayyorlik</p>
        </>
      ),
    },
  ].filter(Boolean) as { key: ProfileField; icon: string; title: string; body: React.ReactNode; wide?: boolean }[];

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-12 animate-in fade-in">
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-surface">
        <div
          aria-hidden
          className="relative h-28 sm:h-32"
          style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 35%, transparent), color-mix(in srgb, ${accent} 8%, transparent) 55%, rgba(251,191,36,0.25))` }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(255,255,255,0.35),transparent_45%)] dark:bg-[radial-gradient(circle_at_20%_120%,rgba(255,255,255,0.08),transparent_45%)]" />
          {p.look && (
            <div className="absolute -bottom-3 right-3 hidden sm:block" title={`${p.name} personaji`}>
              <CharacterSvg look={p.look} size={130} pedestal={false} />
            </div>
          )}
        </div>
        <div className="-mt-12 px-5 pb-5 sm:px-6">
          <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-end sm:text-left">
            <span className={cn("relative shrink-0 rounded-full ring-4 ring-white dark:ring-slate-900", titleRing(p.title), p.hasStory && "outline outline-2 outline-offset-2 outline-fuchsia-500")}>
              <Avatar src={p.photoUrl ?? undefined} name={p.name} size="xl" />
              {p.online && <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" aria-label="Onlayn" />}
            </span>
            <div className="min-w-0 flex-1 space-y-1 sm:pr-32">
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                <PremiumName name={p.name} style={p.style} />
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400 sm:justify-start sm:text-sm">
                {p.role === "mentor" ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>
                ) : p.group ? (
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {p.group} guruhi{p.grade ? ` · ${p.grade}-sinf` : ""}
                    {lock("group")}
                  </span>
                ) : null}
                {presence && (
                  <>
                    {(p.role === "mentor" || p.group) && <span aria-hidden className="text-slate-300">•</span>}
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

          {p.treasures.length > 0 && <TreasureShowcase items={p.treasures} name={p.name} onOpen={setGiftOpen} />}

          {p.about && (
            <p className="mt-4 whitespace-pre-line rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              <span aria-hidden className="mr-1">💬</span>
              {p.about}
              {lock("about")}
            </p>
          )}

          {stats.length > 0 && (
            <dl className="mt-4 grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
              {stats.map((s) =>
                s.open ? (
                  <button
                    key={s.label}
                    type="button"
                    title={s.hint}
                    onClick={() => setFollowList(s.open!)}
                    className="cursor-pointer rounded-2xl bg-slate-50 px-2 py-2.5 text-center transition-colors hover:bg-teal-50 hover:ring-1 hover:ring-teal-500/30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 dark:bg-slate-800/60 dark:hover:bg-teal-500/10"
                  >
                    <dd className="text-lg font-black tabular-nums text-slate-900 dark:text-white">{s.value}</dd>
                    <dt className="truncate text-[11px] font-semibold text-teal-700 dark:text-teal-300">{s.label}</dt>
                  </button>
                ) : (
                  <div key={s.label} title={s.hint} className="rounded-2xl bg-slate-50 px-2 py-2.5 text-center dark:bg-slate-800/60">
                    <dd className="text-lg font-black tabular-nums text-slate-900 dark:text-white">{s.value}</dd>
                    <dt className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{s.label}</dt>
                  </div>
                )
              )}
            </dl>
          )}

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
              👀 Boshqalar profilingizni shunday ko&apos;radi. <PrivateTag /> belgili bo&apos;limlarni faqat siz{p.role === "student" ? " (va ustoz)" : ""} ko&apos;rasiz — quyida o&apos;zgartirish mumkin.
            </p>
          )}
          {viewerIsMentor && p.role === "student" && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {p.hiddenFields.length > 0 && (
                <span className="text-slate-500">
                  O&apos;quvchi boshqalardan yashirgan: {p.hiddenFields.map((k) => PROFILE_FIELDS.find((f) => f.key === k)?.label).filter(Boolean).join(", ")}
                </span>
              )}
              <a href={`/mentor/students/${p.id}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
                To&apos;liq profil (ustoz uchun) →
              </a>
            </div>
          )}
        </div>
      </section>

      <GiftDetailModal item={giftOpen} ownerId={p.id} ownerName={p.name} isMe={p.isMe} viewerBalance={p.viewerBalance} onClose={() => setGiftOpen(null)} />

      <FollowListModal userId={p.id} name={p.name} kind={followList} counts={{ followers: follow.n, following: p.following }} onClose={() => setFollowList(null)} onKind={setFollowList} />

      {p.isMe && p.privacy && <ProfilePrivacyEditor initial={p.privacy} initialAbout={p.about} role={p.role} collapsible />}

      {tiles.length > 0 && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tiles.map((t) => (
            <div
              key={t.key}
              className={cn("rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-surface", t.wide && "col-span-2 sm:col-span-3")}
            >
              <div className="flex items-center gap-2">
                <span aria-hidden className="text-xl">{t.icon}</span>
                <span className="font-black text-slate-900 dark:text-slate-100">{t.title}</span>
                {lock(t.key)}
              </div>
              {t.body}
            </div>
          ))}
        </section>
      )}

      {p.look && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface sm:hidden">
          <h2 className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Personaj {lock("character")}</h2>
          <div className="flex justify-center">
            <CharacterSvg look={p.look} size={150} title={`${p.name} personaji`} />
          </div>
        </section>
      )}

      {p.gifts.total > 0 || p.viewerBalance !== null ? (
        <div className="relative">
          {hidden.has("gifts") && <span className="absolute right-4 top-4 z-10">{lock("gifts")}</span>}
          <GiftShelf p={p} onOpen={setGiftOpen} />
        </div>
      ) : null}

      {p.role === "student" && p.badges.length > 0 && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 dark:border-slate-800/80 dark:bg-surface">
          <h2 className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Nishonlar ({p.badges.length}) {lock("badges")}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {p.badges.map((b) => (
              <li key={b.id} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset", TIER_CLS[b.tier])}>
                <span aria-hidden>{TIER_ICON[b.tier]}</span>
                {b.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.joinedAt && (
        <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          Platformada {formatDateUz(p.joinedAt)} dan {lock("joined")}
        </p>
      )}
    </div>
  );
}

/** «Faqat siz» — boshqa o'quvchilarga ko'rinmaydigan bo'lim (ustozga: «yashirgan») */
function PrivateTag({ mentor = false }: { mentor?: boolean }) {
  return (
    <span
      title={mentor ? "O'quvchi buni boshqalardan yashirgan" : "Buni faqat siz va ustoz ko'radi"}
      className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-slate-200/80 px-1.5 py-0.5 align-middle text-[10px] font-bold normal-case tracking-normal text-slate-600 dark:bg-slate-700 dark:text-slate-300"
    >
      <EyeOff className="h-3 w-3" /> {mentor ? "yashirgan" : "faqat siz"}
    </span>
  );
}

/** Olingan sovg'alar va «Sovg'a yuborish» */
function GiftShelf({ p, onOpen }: { p: PublicProfile; onOpen: (g: ProfileGift) => void }) {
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
            {p.gifts.recent.map((g) => {
              const def = giftOf(g.gift);
              const r = def ? rarityOf(def) : "common";
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(g)}
                    className={cn(
                      "relative flex h-full w-full cursor-pointer flex-col items-center rounded-2xl bg-gradient-to-b p-3 text-center ring-1 ring-inset transition-transform hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                      RARITY_CARD[r],
                      g.hidden && "opacity-50"
                    )}
                  >
                    {g.no && (
                      <span className={cn("absolute left-2 top-2 rounded-full px-1.5 font-mono text-[10px] font-bold", r === "mythic" ? "bg-white/10 text-rose-200" : "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300")}>
                        #{g.no}
                        {g.limit ? `/${g.limit}` : ""}
                      </span>
                    )}
                    {g.listed && <span className="absolute right-2 top-2 rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-white">Sotuvda</span>}
                    {!g.listed && g.hidden && <EyeOff className="absolute right-2 top-2 h-3.5 w-3.5 text-slate-400" />}
                    <GiftVisual gift={def ?? { emoji: g.emoji }} size={64} className="mt-3" />
                    <span className={cn("mt-3 text-sm font-bold", r === "mythic" ? "text-white" : "text-slate-800 dark:text-slate-100")}>{g.title}</span>
                    {r !== "common" && <span className={cn("mt-0.5 text-[10px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>}
                    <span className={cn("mt-0.5 text-xs", r === "mythic" ? "text-rose-100/80" : "text-slate-500 dark:text-slate-400")}>
                      {g.fromId === "" ? "🕶️ Anonim" : g.fromId === p.id && !g.viaMarket ? "O'zi sotib olgan" : g.viaMarket ? `Bozordan · ${g.from}dan` : `${g.from}dan`}
                    </span>
                    {g.message && <span className="mt-1.5 line-clamp-2 text-xs italic text-slate-600 dark:text-slate-300">«{g.message}»</span>}
                    <span className="mt-1.5 text-[10px] text-slate-400">{formatDateUz(g.at)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Modal isOpen={open} onClose={() => !busy && setOpen(false)} title={self ? "Sovg'a sotib olish" : `${first}ga sovg'a`} maxWidth="lg">
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Balansingiz: <b className="tabular-nums text-slate-800 dark:text-slate-100">{balance ?? 0}</b> coin. Oddiy sovg&apos;ani qaytarib bo&apos;lmaydi. Unikal va noyob sovg&apos;ani (1–10 nusxa) esa keyin «Sovg&apos;a bozori»da sotish mumkin (sizga 80%).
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
                    r === "mythic" && "border-rose-400 bg-gradient-to-b from-rose-950 via-fuchsia-950 to-slate-950 text-white shadow-[0_0_16px_rgba(244,63,94,0.35)]",
                    r === "legendary" && "border-amber-300 bg-gradient-to-b from-amber-50 to-white dark:border-amber-400/40 dark:from-amber-400/10 dark:to-transparent",
                    r === "epic" && "border-fuchsia-200 bg-gradient-to-b from-fuchsia-50 to-white dark:border-fuchsia-400/30 dark:from-fuchsia-400/10 dark:to-transparent",
                    pick === g.id ? "border-teal-500 ring-2 ring-teal-500/40" : r === "common" || r === "rare" ? "border-slate-200 hover:border-slate-300 dark:border-slate-700" : "hover:brightness-105"
                  )}
                >
                  {r !== "common" && <span className={cn("absolute left-1.5 top-1 text-[9px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{RARITY_LABEL[r]}</span>}
                  <GiftVisual gift={g} size={52} still={pick !== g.id && r !== "legendary" && r !== "mythic"} />
                  <span className={cn("mt-1 text-center text-xs font-semibold leading-tight", r === "mythic" ? "text-white" : "text-slate-700 dark:text-slate-200")}>{g.title}</span>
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

/** Kartochka ichidagi uchqunlar joyi (foizda), o'lchami va kechikishi */
const SPARKS = [
  { x: "12%", y: "30%", s: 10, d: 0 },
  { x: "80%", y: "22%", s: 13, d: 0.8 },
  { x: "74%", y: "58%", s: 9, d: 1.5 },
  { x: "18%", y: "62%", s: 11, d: 2 },
];

/** Profil tepasida: qimmat sanoqli (afsonaviy va noyob) sovg'alar — aylanuvchi oltin hoshiyada, bosilsa batafsil */
function TreasureShowcase({ items, name, onOpen }: { items: ProfileGift[]; name: string; onOpen: (g: ProfileGift) => void }) {
  const mythic = items.some((g) => giftOf(g.gift)?.rarity === "mythic");
  return (
    <div className="treasure-frame mt-4 rounded-3xl p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase tracking-[0.2em] text-amber-600 dark:text-amber-300">{mythic ? "👑 Noyob xazina" : "✨ Noyob kolleksiya"}</h2>
        <span className="text-[11px] text-slate-400">{name.split(" ")[0]}ning sanoqli sovg&apos;alari</span>
      </div>
      <ul className="-mx-2 flex gap-3 overflow-x-auto px-2 pb-3 pt-2 [scrollbar-width:thin]">
        {items.map((g, i) => {
          const def = giftOf(g.gift);
          if (!def) return null;
          const r = rarityOf(def);
          // Har kartochka o'z vaqtida tebranadi — hammasi birdan qimirlamasin
          const delay = `${(i * 0.45) % 2.7}s`;
          return (
            <li key={g.id} className="shrink-0 pt-1">
              <button
                type="button"
                onClick={() => onOpen(g)}
                title={`${def.title}${g.no ? ` #${g.no}/${g.limit}` : ""}`}
                style={{ animationDelay: delay }}
                className={cn(
                  "treasure-card relative flex w-28 cursor-pointer flex-col items-center rounded-2xl bg-gradient-to-b px-2 pb-2.5 pt-5 text-center ring-1 ring-inset transition-transform hover:-translate-y-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                  r === "mythic" ? "treasure-card-mythic" : "treasure-card-legendary",
                  RARITY_CARD[r]
                )}
              >
                <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                  <span className="treasure-gleam" style={{ animationDelay: delay }} />
                </span>
                {SPARKS.map((sp, k) => (
                  <span
                    key={k}
                    aria-hidden
                    className={cn("treasure-spark pointer-events-none absolute leading-none", r === "mythic" ? "text-rose-200" : "text-amber-400")}
                    style={{ left: sp.x, top: sp.y, fontSize: sp.s, animationDelay: `${(i * 0.3 + sp.d) % 2.4}s` }}
                  >
                    ✦
                  </span>
                ))}
                {g.no && (
                  <span className={cn("absolute left-1.5 top-1.5 rounded-full px-1.5 font-mono text-[9px] font-black", r === "mythic" ? "bg-white/10 text-rose-200" : "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300")}>
                    #{g.no}/{g.limit}
                  </span>
                )}
                {g.listed && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" aria-label="Sotuvda" />}
                <span className="treasure-wobble inline-block" style={{ animationDelay: delay }}>
                  <GiftVisual gift={def} size={58} />
                </span>
                <span className={cn("mt-2 line-clamp-1 text-xs font-bold", r === "mythic" ? "text-white" : "text-slate-800 dark:text-slate-100")}>{def.title}</span>
                <span className={cn("text-[9px] font-black uppercase tracking-wider", RARITY_TEXT[r])}>{def.limit === 1 ? "Yagona" : RARITY_LABEL[r]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
