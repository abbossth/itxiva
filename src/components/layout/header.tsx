"use client";

import * as React from "react";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { SearchButton } from "@/components/layout/command-palette-trigger";
import { Badge } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { HeaderBalance } from "@/components/layout/header-balance";
import { LiveGameHeaderButton } from "@/components/live/live-game-notice";
import { HeaderAmbience } from "@/components/layout/ambience";
import { LevelHeaderLine } from "@/components/layout/level-ambience";
import { levelColor } from "@/components/gamification/level-badge";
import type { Holiday, Season } from "@/lib/ambience";
import type { GameLook } from "@/lib/character/catalog";
import { AccountAvatar, AccountLinks, AccountMenuDesktop, LogoutButton } from "@/components/layout/account-menu";

interface HeaderProps {
  user: {
    fullName: string;
    role: "mentor" | "student";
    login: string;
  };
  /** O'quvchining sarflanadigan coin balansi (mentorda — yo'q) */
  balance?: number | null;
  /** Fasl/bayram effekti (sozlamalardan) */
  ambience?: { season: Season | null; holiday: Holiday };
  /** O'quvchi darajasi (daraja bezagi yoqilgan bo'lsa): header chizig'i va profil ramkasi shu rangda */
  level?: number | null;
  /** O'quvchi personaji — avatar o'rnida uning yuzi */
  look?: GameLook | null;
}

export function Header({ user, balance = null, ambience, level = null, look = null }: HeaderProps) {
  const [sheetOpen, setSheetOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-bg/80 backdrop-blur-md">
      {ambience && <HeaderAmbience season={ambience.season} holiday={ambience.holiday} />}
      {level ? <LevelHeaderLine level={level} /> : null}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4 lg:gap-8">
          <Logo size="sm" href="/" animated />
          {/* Qidiruv chapda — sahifa va amallarni topish uchun */}
          <SearchButton className="lg:w-72" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Juda tor ekranda (o'quvchida balans ham bor) kun/tun tugmasi pastki varaqqa o'tadi */}
          <div className={balance !== null ? "hidden min-[420px]:block" : undefined}>
            <ThemeToggle />
          </div>
          {/* Server qiymati o'zgarsa (sahifa yangilanganda) komponent yangidan boshlanadi */}
          {user.role === "student" && <LiveGameHeaderButton />}
          {balance !== null && <HeaderBalance key={balance} initial={balance} />}

          {/* Kompyuter: hisob menyusi — profil, personaj, sozlamalar va chiqish bir joyda */}
          <AccountMenuDesktop
            user={user}
            look={look}
            // Daraja bezagi: tugma ramkasi daraja rangida, yuqori darajada yorug'lik bilan
            style={
              level && level > 1
                ? {
                    borderColor: `color-mix(in srgb, ${levelColor(level)} ${30 + level * 5}%, transparent)`,
                    boxShadow: level >= 5 ? `0 0 ${level * 2}px -4px ${levelColor(level)}` : undefined,
                  }
                : undefined
            }
          />

          {/* Mobile Profile Trigger Button */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label="Profil, personaj va sozlamalar"
            className="sm:hidden p-1 min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            {/* Bosh harflar ekran o'quvchisi uchun yashirin — tugma nomi aria-label'dan olinadi */}
            <span aria-hidden="true">
              <AccountAvatar user={user} look={look} />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Profile & Actions BottomSheet */}
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Hisobim"
      >
        <div className="space-y-5 pb-2">
          {/* User Info Card */}
          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
            <AccountAvatar user={user} look={look} size="lg" />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {user.fullName}
              </span>
              <span className="text-xs text-slate-500 font-mono">@{user.login}</span>
              <div className="mt-1.5">
                <Badge variant={user.role === "mentor" ? "gold" : "default"}>
                  {user.role === "mentor" ? "Mentor" : "O'quvchi"}
                </Badge>
              </div>
            </div>
          </div>

          {balance !== null && (
            <div className="flex min-[420px]:hidden items-center justify-between gap-3 rounded-xl px-3 min-h-[44px] text-sm font-semibold text-slate-700 dark:text-slate-200">
              <span>Kun / tun rejimi</span>
              <ThemeToggle />
            </div>
          )}

          {/* Profil, personaj, sozlamalar (ustozda — platforma, Telegram guruhlari, amallar tarixi) */}
          <AccountLinks role={user.role} onPick={() => setSheetOpen(false)} />

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <LogoutButton />
          </div>
        </div>
      </BottomSheet>
    </header>
  );
}
