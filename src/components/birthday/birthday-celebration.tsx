"use client";

import { useEffect, useState, useTransition } from "react";
import { Cake, PartyPopper } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { fireConfetti, prefersReducedMotion } from "@/lib/confetti";
import { congratulateBirthdayAction } from "@/actions/birthday.actions";

export interface BirthdayInfo {
  dateKey: string;
  /** Bugun o'zining tug'ilgan kuni */
  me: { name: string } | null;
  /** Tabriklash mumkin bo'lganlar (o'quvchiga — guruhdoshlari, ustozga — hamma) */
  mates: { id: string; name: string; groupName: string }[];
  coins: number;
}

const firstName = (name: string) => name.split(" ")[0] || name;

function seenKey(info: BirthdayInfo) {
  return `itxiva:bday:${info.dateKey}:${info.me ? "me" : ""}:${info.mates.map((m) => m.id).join(",")}`;
}

/** Tug'ilgan kun: egasiga — bayram bezagi, lenta va tabrik oynasi; guruhdoshlar va ustozga — e'lon va "Tabriklash" */
export function BirthdayCelebration({ info }: { info: BirthdayInfo }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const has = Boolean(info.me) || info.mates.length > 0;

  // Oyna kuniga bir marta (boshqa oynalar bilan to'qnashmasin — biroz kechikib)
  useEffect(() => {
    if (!has) return;
    let seen = false;
    try {
      seen = localStorage.getItem(seenKey(info)) === "1";
    } catch {
      /* brauzer xotirasi yopiq — har kirganda ko'rinadi */
    }
    if (seen) return;
    const t = setTimeout(() => {
      setOpen(true);
      void fireConfetti({ particleCount: 140, spread: 100, origin: { y: 0.4 } });
    }, 1800);
    return () => clearTimeout(t);
  }, [has, info]);

  const close = () => {
    setOpen(false);
    try {
      localStorage.setItem(seenKey(info), "1");
    } catch {
      /* e'tiborsiz */
    }
  };

  const congratulate = (id: string) =>
    start(async () => {
      const r = await congratulateBirthdayAction(id);
      if (r.success) {
        setSent((s) => new Set(s).add(id));
        toast.success(r.message);
        void fireConfetti({ particleCount: 60, spread: 60 });
      } else toast.error(r.error);
    });

  if (!has) return null;
  const mateNames = info.mates.map((m) => firstName(m.name)).join(", ");

  return (
    <>
      {info.me && <BirthdayBackdrop />}
      {/* Kun bo'yi har sahifada: lenta */}
      <div className="relative z-10 bg-gradient-to-r from-rose-500 via-amber-400 to-violet-500 px-3 py-1.5 text-center text-xs font-black text-white shadow sm:text-sm">
        {info.me ? (
          <>🎂 Tug&apos;ilgan kuningiz bilan, {firstName(info.me.name)}! Bugun platforma siz uchun bezatildi 🎉</>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="cursor-pointer underline-offset-2 hover:underline">
            🎂 Bugun {mateNames}ning tug&apos;ilgan kuni — tabriklang! 🎉
          </button>
        )}
      </div>

      <Modal isOpen={open} onClose={close} title={info.me ? "Tug'ilgan kuningiz bilan!" : "Bugun tug'ilgan kun!"} maxWidth="md">
        <div className="space-y-4 text-center">
          <div className="text-6xl" aria-hidden>
            🎂
          </div>
          {info.me && (
            <div className="space-y-2">
              <p className="text-lg font-black text-slate-900 dark:text-slate-100">Tabriklaymiz, {firstName(info.me.name)}! 🎉</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Butun ITXiva jamoasi va guruhdoshlaringiz sizni tabriklaydi. Baxt, sog&apos;lik va yangi yutuqlar tilaymiz! Sovg&apos;a sifatida{" "}
                <b>+{info.coins} coin</b> berildi.
              </p>
            </div>
          )}
          {info.mates.length > 0 && (
            <div className="space-y-2 text-left">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                <PartyPopper className="h-4 w-4 text-rose-500" /> Bugun tug&apos;ilgan kun:
              </p>
              <ul className="space-y-2">
                {info.mates.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                    <Cake className="h-5 w-5 shrink-0 text-rose-500" />
                    <span className="min-w-0 flex-1 text-sm">
                      <b className="text-slate-900 dark:text-slate-100">{m.name}</b>
                      {m.groupName && <span className="text-slate-500 dark:text-slate-400"> · {m.groupName}</span>}
                    </span>
                    <Button type="button" size="sm" onClick={() => congratulate(m.id)} disabled={pending || sent.has(m.id)}>
                      {sent.has(m.id) ? "Tabriklandi ✓" : "Tabriklash 🎉"}
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tabrigingiz guruh chatiga sizning nomingizdan yuboriladi.</p>
            </div>
          )}
          <Button type="button" variant="secondary" onClick={close} className="w-full">
            Yopish
          </Button>
        </div>
      </Modal>
    </>
  );
}

const BALLOONS = ["🎈", "🎉", "🎂", "🎁", "🎈", "✨", "🎈", "🎊"];

/** Tug'ilgan kun egasining ekranida kun bo'yi: suzib yuruvchi sharlar (harakat kamaytirilgan bo'lsa — qimirlamaydi) */
function BirthdayBackdrop() {
  const [still, setStill] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setStill(prefersReducedMotion()), 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-rose-100/60 via-transparent to-amber-100/50 dark:from-rose-500/10 dark:to-amber-500/10" />
      {BALLOONS.map((b, i) => (
        <span
          key={i}
          className="absolute text-3xl opacity-60 sm:text-4xl"
          style={{
            left: `${(i * 13 + 5) % 95}%`,
            bottom: still ? `${10 + ((i * 23) % 70)}%` : "-10%",
            animation: still ? undefined : `bday-float ${14 + (i % 4) * 3}s linear ${i * 1.7}s infinite`,
          }}
        >
          {b}
        </span>
      ))}
      <style>{`@keyframes bday-float{0%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-55vh) rotate(6deg)}100%{transform:translateY(-115vh) rotate(-6deg)}}`}</style>
    </div>
  );
}
