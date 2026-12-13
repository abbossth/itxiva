"use client";

import { useState, useTransition } from "react";
import { Check, Crown, Lock, Sparkles } from "lucide-react";
import { buyPremiumAction, setPremiumStyleAction, type MyPremium } from "@/actions/premium.actions";
import {
  AURAS,
  NAME_EFFECTS,
  NAME_FONTS,
  PREMIUM_BADGES,
  PREMIUM_BUBBLES,
  PREMIUM_DAYS,
  PREMIUM_PERKS,
  VERIFIED_COLORS,
  bubbleOf,
  nameStyleOf,
  type PremiumStyle,
} from "@/lib/premium";
import { NAME_FONT_CLASS } from "@/lib/premium-fonts";
import { PREMIUM_STICKERS } from "@/lib/chat/media-catalog";
import { announceBalance } from "@/lib/rewards-client";
import { playRewardSound, unlockSound } from "@/lib/sound";
import { fireConfetti } from "@/lib/confetti";
import { useToast } from "@/components/ui/toast";
import { GoldCoin } from "@/components/ui/gold-coin";
import { AnimatedSticker } from "@/components/chat/animated-sticker";
import { CharacterSvg } from "@/components/character/character-svg";
import { PremiumAura, PremiumName, VerifiedBadge } from "./premium-name";
import { cn } from "@/lib/utils";

// IT Xiva Premium: minimalist settings page. Everything can be tried in the preview; saving needs Premium.

const card = "rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900";
const chip = (on: boolean) =>
  cn(
    "relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold transition-colors",
    on ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900" : "border-slate-200 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-200"
  );

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Swatch({ on, label, bg, onClick, children }: { on: boolean; label: string; bg?: string; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={cn(
        "relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border text-xs font-bold ring-2 ring-offset-2 transition-shadow dark:ring-offset-slate-900",
        on ? "ring-slate-900 dark:ring-white" : "ring-transparent",
        bg ? "border-transparent" : "border-dashed border-slate-300 text-slate-500 dark:border-slate-600"
      )}
      style={bg ? { backgroundImage: bg } : undefined}
    >
      {children}
      {on && bg && <Check className="absolute h-4 w-4 text-white drop-shadow" strokeWidth={3} />}
    </button>
  );
}

export function PremiumView({ initial, name }: { initial: MyPremium; name: string }) {
  const [me, setMe] = useState(initial);
  // Premium bo'lmasa ham tanlab ko'rish mumkin (faqat ko'rinish) — saqlash Premium bilan
  const [draft, setDraft] = useState<PremiumStyle>(initial.style);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const style = me.active ? me.style : draft;
  const first = name.split(" ")[0] || name;

  const buy = () =>
    start(async () => {
      unlockSound();
      const wasActive = me.active;
      const r = await buyPremiumAction();
      if (!r.success || !r.data) {
        toast.error(r.message ?? "Sotib olib bo'lmadi");
        return;
      }
      announceBalance(r.data.balance);
      playRewardSound(0.8);
      void fireConfetti({ particleCount: 140, spread: 100, origin: { y: 0.35 } });
      toast.success(wasActive ? `Premium yana ${PREMIUM_DAYS} kunga uzaytirildi!` : "Tabriklaymiz! Siz endi IT Xiva Premium a'zosisiz ✨");
      // Sinab ko'rilgan uslub darhol saqlanadi
      if (!wasActive) {
        const saved = await setPremiumStyleAction(draft);
        setMe(saved.success && saved.data ? saved.data : r.data);
      } else setMe(r.data);
    });

  const choose = (patch: Partial<PremiumStyle>) => {
    if (!me.active) {
      setDraft((d) => ({ ...d, ...patch }));
      return;
    }
    setMe((m) => ({ ...m, style: { ...m.style, ...patch } }));
    start(async () => {
      const r = await setPremiumStyleAction(patch);
      if (!r.success || !r.data) toast.error(r.message ?? "Saqlab bo'lmadi");
      else setMe(r.data);
    });
  };

  const bubble = bubbleOf(style.bubble);
  const nameStyle = nameStyleOf(style);
  const gradient = (b: { from: string; to: string }) => `linear-gradient(135deg, ${b.from}, ${b.to})`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Holat va sotib olish */}
      <section className={cn(card, "flex flex-wrap items-center gap-4")}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 dark:bg-white dark:text-amber-500">
          <Crown className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-1.5 text-xl font-black text-slate-900 dark:text-white">
            IT Xiva Premium <VerifiedBadge fill={VERIFIED_COLORS[0].fill} />
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {me.active ? `Faol · yana ${me.daysLeft} kun` : `${PREMIUM_DAYS} kun — ${me.price} coin`} · balans {me.balance}
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={buy}
          className="game-btn inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-4 text-sm font-bold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
        >
          <Sparkles className="h-4 w-4" />
          {me.active ? "Uzaytirish" : "Olish"} · <GoldCoin /> {me.price}
        </button>
      </section>

      {/* Jonli ko'rinish */}
      <section className={cn(card, "space-y-3")}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Ko&apos;rinishingiz</p>
          {!me.active && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Lock className="h-3 w-3" /> Sinab ko&apos;rish — saqlash Premium bilan
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
          {/* Chat */}
          <div className="space-y-1.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Chat</p>
            <div
              className={cn("w-fit max-w-full rounded-[20px] rounded-bl-md px-3 py-1.5 text-sm shadow-sm", bubble ? "text-white" : "bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-100")}
              style={bubble ? { backgroundImage: gradient(bubble) } : undefined}
            >
              <p className={cn("mb-0.5 text-xs font-bold", !bubble && "text-teal-700 dark:text-teal-300")}>
                <PremiumName name={name} style={nameStyle} className={bubble ? "[&_.premium-name]:!text-white [&_.premium-name]:![background-image:none]" : undefined} />
              </p>
              Salom! Bugun dars zo&apos;r bo&apos;ldi 🔥
            </div>
          </div>
          {/* Jonli o'yin (proyektor) */}
          <div className="flex flex-col items-center rounded-2xl bg-slate-900 px-6 pb-3 pt-2 dark:bg-black/40">
            <p className="self-start text-[11px] font-bold uppercase tracking-wider text-slate-400">Jonli o&apos;yin</p>
            <div className="relative flex flex-col items-center" style={{ width: 92 }}>
              <PremiumAura aura={style.aura} size={80} />
              <span className="relative z-[1]">
                <CharacterSvg look={me.look} size={80} mood="idle" />
              </span>
              <span className="relative z-[1] -mt-1 max-w-[140px] rounded-xl bg-white px-2 py-0.5 text-sm font-black text-slate-900 shadow-lg">
                <PremiumName name={first} style={nameStyle} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sozlamalar */}
      <section className={cn(card, "space-y-5")}>
        <Row title="Belgi" hint="ismingiz yonida">
          <div className="flex flex-wrap gap-2">
            {VERIFIED_COLORS.map((c) => (
              <Swatch key={c.id} on={style.badge === `v:${c.id}`} label={`Galochka: ${c.label}`} onClick={() => choose({ badge: `v:${c.id}` })}>
                <VerifiedBadge fill={c.fill} className="!h-7 !w-7" />
              </Swatch>
            ))}
            {PREMIUM_BADGES.map((x) => (
              <Swatch key={x} on={style.badge === x} label={x} onClick={() => choose({ badge: x })}>
                <span className="text-xl">{x}</span>
              </Swatch>
            ))}
            <Swatch on={style.badge === "none"} label="Belgisiz" onClick={() => choose({ badge: "none" })}>
              Yo&apos;q
            </Swatch>
          </div>
        </Row>

        <Row title="Shrift" hint="chatda va jonli o'yinda">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAME_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => choose({ font: f.id })}
                aria-pressed={style.font === f.id}
                className={cn(chip(style.font === f.id), "h-14 flex-col gap-0 px-2")}
              >
                <span className={cn("block max-w-full truncate text-base leading-tight", NAME_FONT_CLASS[f.id])}>{first}</span>
                <span className="text-[10px] font-medium opacity-60">{f.label}</span>
              </button>
            ))}
          </div>
        </Row>

        <Row title="Ism rangi">
          <div className="flex flex-wrap gap-2">
            <Swatch on={style.color === "plain"} label="Oddiy" onClick={() => choose({ color: "plain" })}>
              Aa
            </Swatch>
            {PREMIUM_BUBBLES.map((c) => (
              <Swatch key={c.id} on={style.color === c.id} label={c.label} bg={gradient(c)} onClick={() => choose({ color: c.id })} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {NAME_EFFECTS.map((e) => {
              const off = e.id === "shine" && style.color === "plain";
              return (
                <button
                  key={e.id}
                  type="button"
                  disabled={off}
                  title={off ? "Yaltirash gradient rang bilan ishlaydi" : undefined}
                  onClick={() => choose({ effect: e.id })}
                  aria-pressed={style.effect === e.id}
                  className={cn(chip(style.effect === e.id), "disabled:cursor-not-allowed disabled:opacity-40")}
                >
                  {e.label}
                </button>
              );
            })}
          </div>
        </Row>

        <Row title="Xabar foni" hint="xohlasangiz — oddiy">
          <div className="flex flex-wrap gap-2">
            <Swatch on={style.bubble === "none"} label="Fonsiz" onClick={() => choose({ bubble: "none" })}>
              Yo&apos;q
            </Swatch>
            {PREMIUM_BUBBLES.map((c) => (
              <Swatch key={c.id} on={style.bubble === c.id} label={c.label} bg={gradient(c)} onClick={() => choose({ bubble: c.id })} />
            ))}
          </div>
        </Row>

        <Row title="Jonli o'yin aurasi" hint="proyektorda personajingiz atrofida">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => choose({ aura: "none" })} aria-pressed={style.aura === "none"} className={chip(style.aura === "none")}>
              Yo&apos;q
            </button>
            {AURAS.map((a) => (
              <button key={a.id} type="button" onClick={() => choose({ aura: a.id })} aria-pressed={style.aura === a.id} className={chip(style.aura === a.id)}>
                <span>{a.emoji}</span> {a.label}
              </button>
            ))}
          </div>
        </Row>
      </section>

      {/* Imkoniyatlar */}
      <section className={cn(card, "space-y-3")}>
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Premium bilan</p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PREMIUM_PERKS.map((p) => (
            <li key={p.title} className="flex gap-3">
              <span className="text-xl leading-6">{p.icon}</span>
              <span>
                <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">{p.title}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex gap-1 overflow-x-auto pt-1">
          {PREMIUM_STICKERS.map((s) => (
            <AnimatedSticker key={s.id} id={s.id} size={48} />
          ))}
        </div>
      </section>
    </div>
  );
}
