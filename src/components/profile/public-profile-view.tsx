"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import type { PublicProfile } from "@/lib/public-profile";
import { openDirectChatAction } from "@/actions/chat.actions";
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
