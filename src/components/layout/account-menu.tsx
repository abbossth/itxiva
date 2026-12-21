"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/ui/link";
import { ChevronDown, LogOut } from "lucide-react";
import { selectLessonTab } from "@/components/lessons/lesson-tabs";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CharacterSvg } from "@/components/character/character-svg";
import { logoutAction } from "@/actions/auth.actions";
import type { GameLook } from "@/lib/character/catalog";
import { cn } from "@/lib/utils";
import { accountLinksFor, type AccountLink } from "./nav-links";

// Hisob menyusi: sarlavhadagi avatar (o'quvchida — o'z personajining yuzi) bosilganda profil, personaj, sozlamalar va chiqish
// bir joyda. Kompyuterda — ochiladigan ro'yxat, telefonda — pastki varaq (header.tsx). Bandlar ro'yxati — nav-links.ts.

export interface AccountUser {
  fullName: string;
  login: string;
  role: "mentor" | "student";
}

/** O'quvchi personaji yuzi; personaj bo'lmasa — bosh harflar */
export function AccountAvatar({ user, look, size = "sm" }: { user: AccountUser; look?: GameLook | null; size?: "sm" | "lg" }) {
  if (look && user.role === "student") {
    const px = size === "lg" ? 52 : 34;
    return (
      <span
        className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl bg-teal-500/10 ring-1 ring-teal-500/20", size === "lg" ? "h-14 w-14" : "h-9 w-9")}
        aria-hidden
      >
        <CharacterSvg look={look} size={px} headOnly still pedestal={false} />
      </span>
    );
  }
  return <Avatar name={user.fullName} size={size === "lg" ? "lg" : "sm"} variant={user.role === "mentor" ? "gold" : "primary"} />;
}

/** Bandlar: profil sahifasi allaqachon ochiq bo'lsa ham kerakli tabga o'tadi */
export function AccountLinks({ role, onPick, className }: { role: AccountUser["role"]; onPick?: () => void; className?: string }) {
  const pathname = usePathname();
  const links = accountLinksFor(role);
  const pick = (l: AccountLink) => {
    onPick?.();
    if (l.tab && pathname === "/profile") selectLessonTab(l.tab);
  };
  return (
    <div className={cn("space-y-1", className)}>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          onClick={() => pick(l)}
          className="flex min-h-[48px] items-center gap-3 rounded-xl p-2.5 text-sm transition-colors hover:bg-slate-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 dark:hover:bg-slate-800"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
            <l.icon className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-slate-800 dark:text-slate-100">{l.label}</span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{l.hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={cn(
          "flex min-h-[44px] w-full items-center gap-3 rounded-xl p-2.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30",
          className
        )}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-rose-500/10">
          <LogOut className="h-[18px] w-[18px]" />
        </span>
        Tizimdan chiqish
      </button>
    </form>
  );
}

/** Kompyuter: sarlavhadagi hisob tugmasi va ochiladigan menyu */
export function AccountMenuDesktop({ user, look, style }: { user: AccountUser; look?: GameLook | null; style?: React.CSSProperties }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Sahifa almashganda yopiladi
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Profil, personaj va sozlamalar"
        style={style}
        className="flex items-center gap-2.5 rounded-xl border border-slate-200/50 bg-slate-100 py-1 pl-1 pr-2.5 transition-colors hover:border-teal-500/50 hover:bg-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-slate-700/50 dark:bg-slate-800/60 dark:hover:bg-slate-800"
      >
        <AccountAvatar user={user} look={look} />
        <span className="flex flex-col text-left">
          <span className="max-w-[160px] truncate text-xs font-bold leading-tight text-slate-800 dark:text-slate-200">{user.fullName}</span>
          <span className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">@{user.login}</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl animate-in fade-in slide-in-from-top-1 dark:border-slate-800 dark:bg-surface"
        >
          <div className="mb-1 flex items-center gap-3 border-b border-slate-100 px-2 pb-3 pt-1 dark:border-slate-800">
            <AccountAvatar user={user} look={look} size="lg" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">{user.fullName}</span>
              <span className="block text-xs text-slate-500">@{user.login}</span>
              <Badge variant={user.role === "mentor" ? "gold" : "default"} className="mt-1 px-2 py-0 text-[10px]">
                {user.role === "mentor" ? "Mentor" : "O'quvchi"}
              </Badge>
            </span>
          </div>
          <AccountLinks role={user.role} onPick={() => setOpen(false)} />
          <div className="mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
            <LogoutButton />
          </div>
        </div>
      )}
    </div>
  );
}
