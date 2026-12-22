"use client";

import { useState } from "react";
import { Eye, Lock, Settings, Sparkles, User } from "lucide-react";
import { OwnPhoto } from "@/components/profile/own-photo";
import { Badge } from "@/components/ui/badge";
import { PasswordForm } from "@/components/auth/password-form";
import { TelegramSection } from "@/components/profile/telegram-section";
import { CelebrationSetting } from "@/components/profile/celebration-setting";
import { ProfilePrivacyEditor } from "@/components/profile/profile-privacy-editor";
import { FollowListModal, type FollowKind } from "@/components/profile/follow-list-modal";
import { CharacterEditor } from "@/components/character/character-editor";
import { CharacterSvg } from "@/components/character/character-svg";
import { LessonTabPanel, LessonTabs, selectLessonTab, type LessonTabDef } from "@/components/lessons/lesson-tabs";
import type { TelegramStatus } from "@/actions/telegram.actions";
import type { MyCharacter } from "@/actions/character.actions";
import type { ProfilePrivacy } from "@/lib/profile-privacy";

interface ProfileViewProps {
  user: { id: string; fullName: string; login: string; photoUrl: string | null };
  telegram: TelegramStatus;
  celebrationsEnabled: boolean;
  character: MyCharacter | null;
  privacy: ProfilePrivacy;
  about: string;
  follows: { followers: number; following: number };
}

const TABS: LessonTabDef[] = [
  { id: "profile", label: "Profil", icon: "profile" },
  { id: "character", label: "Personajim", icon: "character" },
  { id: "settings", label: "Sozlamalar", icon: "settings" },
];

/** Ustoz profili: o'quvchilardagi kabi — personaj, «O'zim haqimda», obunalar, nimani ko'rsatish; hisob sozlamalari */
export function ProfileView({ user, telegram, celebrationsEnabled, character, privacy, about, follows }: ProfileViewProps) {
  const [followList, setFollowList] = useState<FollowKind | null>(null);
  const look = character && !character.fresh ? { ...character.look, level: character.level } : null;
  return (
    <div className="space-y-4 max-w-3xl animate-in fade-in pb-12">
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
          <User className="w-7 h-7 text-teal-600 dark:text-teal-400" />
          Mening profilim
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">Profilim, personajim, obunalarim va hisob sozlamalari</p>
      </div>

      <LessonTabs tabs={TABS} ariaLabel="Profil bo'limlari">
        <LessonTabPanel id="profile" className="space-y-4">
          <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800/80 dark:bg-surface">
            <div aria-hidden className="h-20 bg-[linear-gradient(135deg,rgba(245,158,11,0.35),rgba(245,158,11,0.08)_55%,rgba(20,184,166,0.2))]" />
            <div className="-mt-10 flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-6">
              <span className="shrink-0 rounded-full ring-4 ring-white dark:ring-slate-900">
                <OwnPhoto mentor userId={user.id} fullName={user.fullName} initialUrl={user.photoUrl} />
              </span>
              {look && (
                <button
                  type="button"
                  onClick={() => selectLessonTab("character")}
                  title="Personajni o'zgartirish"
                  className="order-last hidden shrink-0 cursor-pointer rounded-2xl transition-transform hover:-translate-y-0.5 sm:block"
                >
                  <CharacterSvg look={look} size={96} still pedestal={false} />
                </button>
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <h2 className="break-words text-xl font-black tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">{user.fullName}</h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono text-teal-700 dark:text-teal-300">@{user.login}</span>
                  <Badge variant="gold">Ustoz</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(
                    [
                      ["followers", follows.followers, "obunachi"],
                      ["following", follows.following, "obuna"],
                    ] as const
                  ).map(([k, n, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFollowList(k)}
                      className="cursor-pointer rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-teal-500/10 dark:hover:text-teal-300"
                    >
                      <b className="tabular-nums text-slate-900 dark:text-white">{n}</b> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {about && (
              <p className="mx-5 mb-5 whitespace-pre-line rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200 sm:mx-6">
                <span aria-hidden className="mr-1">💬</span>
                {about}
              </p>
            )}
            <div className="grid gap-2 border-t border-slate-100 p-4 dark:border-slate-800 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => selectLessonTab("character")}
                className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-500/50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:text-teal-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {look ? "Personajni o'zgartirish" : "Personaj yaratish"}
              </button>
              <a
                href={`/u/${user.id}`}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-500/50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:text-teal-300"
              >
                <Eye className="h-3.5 w-3.5" />
                O&apos;quvchilar qanday ko&apos;radi
              </a>
              <button
                type="button"
                onClick={() => selectLessonTab("settings")}
                className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-500/50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:text-teal-300"
              >
                <Settings className="h-3.5 w-3.5" />
                Sozlamalar
              </button>
            </div>
          </section>

          <ProfilePrivacyEditor initial={privacy} initialAbout={about} role="mentor" profileHref={`/u/${user.id}`} />

          <FollowListModal userId={user.id} name={user.fullName} kind={followList} counts={follows} onClose={() => setFollowList(null)} onKind={setFollowList} />
        </LessonTabPanel>

        <LessonTabPanel id="character" className="space-y-4">
          {character ? <CharacterEditor initial={character} /> : <p className="text-sm text-slate-500">Personajni yuklab bo&apos;lmadi</p>}
        </LessonTabPanel>

        <LessonTabPanel id="settings" className="space-y-4">
          <TelegramSection initial={telegram} role="mentor" />

          <CelebrationSetting initialEnabled={celebrationsEnabled} />

          <div className="p-6 rounded-3xl bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Lock className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">Parolni yangilash</h2>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Parol almashtirilgach, boshqa qurilmalarda ochiq qolgan sessiyalar avtomatik yopiladi.
            </p>

            <PasswordForm requireCurrent idPrefix="profile" submitLabel="Parolni saqlash" className="max-w-md" buttonClassName="font-semibold" />
          </div>
        </LessonTabPanel>
      </LessonTabs>
    </div>
  );
}
