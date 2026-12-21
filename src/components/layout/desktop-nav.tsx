"use client";

import { useLiveBadges } from "@/lib/chat/unread-store";
import { useEffect, useState } from "react";
import Link from "@/components/ui/link";
import { usePathname } from "next/navigation";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { SIDEBAR_COOKIE, accountLinksFor, isLinkActive, navLinksFor, type NavBadges } from "./nav-links";
import { AccountAvatar } from "./account-menu";
import { selectLessonTab } from "@/components/lessons/lesson-tabs";
import type { GameLook } from "@/lib/character/catalog";
import { NavPending } from "./nav-pending";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { LevelBadge, XpBar, levelColor } from "@/components/gamification/level-badge";
import type { LevelSummary } from "@/actions/gamification.actions";
import { formatNumberUz } from "@/lib/utils";

const MORE_KEY = "itxiva_nav_more";

interface DesktopNavProps {
  user: {
    fullName: string;
    role: "mentor" | "student";
    login: string;
    totalCoins?: number;
  };
  /** Havolalar yonidagi sonlar (yangi buyurtmalar, tekshirilmagan / topshirilmagan vazifalar) */
  badges?: NavBadges;
  /** Holat cookie'da saqlanadi va serverda o'qiladi — sahifa ochilganda sidebar "sakramaydi" */
  defaultCollapsed?: boolean;
  /** O'quvchi darajasi (gamifikatsiya yoqilgan bo'lsa) — menyu pastida mini panel */
  level?: LevelSummary | null;
  /** Gamifikatsiya sahifalari (Topshiriqlar, Yutuqlarim) menyuda ko'rinadimi */
  gamification?: boolean;
  /** O'quvchi personaji — pastdagi kartada uning yuzi */
  look?: GameLook | null;
}

export function DesktopNav({ user, badges: serverBadges = {}, defaultCollapsed = false, level = null, gamification = false, look = null }: DesktopNavProps) {
  const badges = useLiveBadges(serverBadges);
  const pathname = usePathname();
  const role = user.role;
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const links = navLinksFor(role, gamification).filter((l) => l.sidebar !== false);

  const renderLink = (link: (typeof links)[number]) => {
          const Icon = link.icon;
          const isActive = isLinkActive(link, pathname);
          const count = link.badge ? badges[link.badge] ?? 0 : 0;

          // Son alohida havola: bosilsa ishlar ro'yxati ochiladi (havola ichida havola bo'lmasligi uchun yonma-yon turadi)
          const badgeLink = count > 0 && link.badgeHref && !collapsed ? link.badgeHref : null;

          return (
            <div key={link.href} className="relative">
            <Link
              href={link.href}
              title={collapsed ? link.label : undefined}
              aria-label={collapsed ? (count > 0 ? `${link.label} (${count})` : link.label) : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-xl text-sm font-medium transition-colors select-none min-h-[40px]",
                "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                collapsed ? "justify-center px-0" : "px-3 py-2",
                isActive
                  ? "bg-teal-500/10 text-teal-700 dark:text-teal-300 font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
              )}
            >
              {isActive && (
                <span aria-hidden className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-teal-600 dark:bg-teal-400" />
              )}
              <Icon
                className={cn(
                  "w-5 h-5 shrink-0 transition-colors",
                  isActive ? "text-teal-600 dark:text-teal-400" : "text-slate-500 dark:text-slate-400"
                )}
              />
              {!collapsed && <span className="truncate flex-1">{link.label}</span>}
              {count > 0 &&
                (collapsed ? (
                  <span aria-hidden className="absolute top-1.5 right-2.5 h-2 w-2 rounded-full bg-amber-500" />
                ) : (
                  <span
                    aria-hidden={badgeLink ? true : undefined}
                    className={cn(
                      "min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold font-mono flex items-center justify-center",
                      badgeLink && "invisible"
                    )}
                  >
                    {count}
                  </span>
                ))}
              {!collapsed && <NavPending />}
            </Link>
            {badgeLink && (
              <Link
                href={badgeLink}
                title={role === "student" ? `Topshirish kerak bo'lgan vazifalar: ${count} ta` : `Tekshirilmagan vazifa javoblari: ${count} ta`}
                aria-label={`${role === "student" ? "Topshirish kerak bo'lgan vazifalar" : "Tekshirilmagan vazifa javoblari"}: ${count} ta — ro'yxatni ochish`}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 min-w-8 items-center justify-center px-1.5 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 group/badge"
              >
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold font-mono flex items-center justify-center group-hover/badge:scale-110 group-hover/badge:bg-amber-400 transition-transform">
                  {count}
                </span>
              </Link>
            )}
            </div>
          );
        };

  // Kam ishlatiladiganlar: yig'iladi (holati eslab qolinadi); ichidagi sahifa ochiq bo'lsa — doim yoyiq
  const main = links.filter((l) => !l.more && l.href !== "/profile");
  const more = links.filter((l) => l.more);
  const bottom = links.filter((l) => !l.more && l.href === "/profile");
  const [moreOpen, setMoreOpenState] = useState(false);
  // Saqlangan holat sahifa ochilgach o'qiladi (server bilan bir xil boshlansin)
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (window.localStorage.getItem(MORE_KEY) === "1") setMoreOpenState(true);
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const setMoreOpen = (v: boolean) => {
    setMoreOpenState(v);
    try {
      window.localStorage.setItem(MORE_KEY, v ? "1" : "0");
    } catch {}
  };
  const showMore = moreOpen || more.some((l) => isLinkActive(l, pathname));
  const moreCount = more.reduce((n, l) => n + (l.badge ? badges[l.badge] ?? 0 : 0), 0);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "hidden md:flex flex-col shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 sticky top-16 h-[calc(100dvh-4rem)] overflow-y-auto overflow-x-hidden justify-between bg-white/40 dark:bg-bg/40 backdrop-blur-xs select-none transition-[width] duration-200",
        collapsed ? "w-[76px] p-3" : "w-64 p-4"
      )}
    >
      <nav aria-label="Asosiy menyu" className="space-y-0.5">
        <div className={cn("flex items-center mb-1", collapsed ? "justify-center" : "justify-between pl-3")}>
          {!collapsed && (
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Asosiy menyu
            </span>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Menyuni yoyish" : "Menyuni yig'ish"}
            aria-expanded={!collapsed}
            title={collapsed ? "Menyuni yoyish" : "Menyuni yig'ish"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {main.map(renderLink)}

        {more.length > 0 &&
          (collapsed ? (
            <>
              <div aria-hidden className="mx-3 my-2 border-t border-slate-200/80 dark:border-slate-800/80" />
              {more.map(renderLink)}
            </>
          ) : (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setMoreOpen(!showMore)}
                aria-expanded={showMore}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
              >
                <span className="flex-1 text-left">Boshqalar</span>
                {!showMore && moreCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 font-mono text-[10px] text-slate-950">{moreCount}</span>
                )}
                <ChevronDown className={cn("h-4 w-4 transition-transform", showMore && "rotate-180")} />
              </button>
              {showMore && <div className="mt-0.5 space-y-0.5">{more.map(renderLink)}</div>}
            </div>
          ))}

        {bottom.length > 0 && (
          <div className="mt-2 border-t border-slate-200/80 pt-2 dark:border-slate-800/80">{bottom.map(renderLink)}</div>
        )}
      </nav>

      {level && (
        <Link
          href="/achievements"
          title={collapsed ? `${level.level}-daraja · ${level.name} · ${level.xp} XP` : undefined}
          className={cn(
            "mt-4 flex items-center gap-3 rounded-2xl border border-transparent bg-slate-100/80 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors",
            collapsed ? "justify-center p-1.5" : "p-3"
          )}
          // Daraja rangidagi ramka: daraja oshgan sari yorqinroq
          style={
            level.level > 1
              ? {
                  borderColor: `color-mix(in srgb, ${levelColor(level.level)} ${25 + level.level * 6}%, transparent)`,
                  background: `linear-gradient(135deg, color-mix(in srgb, ${levelColor(level.level)} ${4 + level.level * 1.5}%, transparent), transparent)`,
                  boxShadow: level.level >= 6 ? `0 6px 22px -12px ${levelColor(level.level)}` : undefined,
                }
              : undefined
          }
        >
          <LevelBadge level={level.level} />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">{level.name}</span>
              <span className="block font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {formatNumberUz(level.xp)}
                {level.nextXp !== null ? ` / ${formatNumberUz(level.nextXp)}` : ""} XP
              </span>
              <XpBar percent={level.percent} className="mt-1.5" />
            </span>
          )}
        </Link>
      )}

      {/* Pastdagi hisob kartasi: o'quvchida personaj yuzi; ostida profil, personaj va sozlamalarga tez tugmalar */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/80 mt-4">
        <Link
          href={role === "student" ? "/profile?tab=profile" : "/profile"}
          onClick={() => role === "student" && pathname === "/profile" && selectLessonTab("profile")}
          title={collapsed ? user.fullName : undefined}
          className={cn(
            "flex items-center gap-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors group",
            collapsed ? "justify-center p-1.5" : "p-2.5"
          )}
        >
          <AccountAvatar user={user} look={look} />
          {!collapsed && (
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                {user.fullName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">@{user.login}</span>
                <Badge variant={role === "mentor" ? "gold" : "teal"} className="text-[9px] py-0 px-1.5 leading-tight">
                  {role === "mentor" ? "Mentor" : "O'quvchi"}
                </Badge>
              </div>
            </div>
          )}
        </Link>
        <div className={cn("mt-1.5 gap-1", collapsed ? "flex flex-col items-center" : "grid grid-cols-2")}>
          {accountLinksFor(role)
            .filter((l) => l.tab !== "profile" && l.href !== "/profile" && l.href !== "/mentor/audit")
            .slice(0, 2)
            .map((l) => {
              // Profil tablari manzil so'rovida — bu yerda faol ko'rsatilmaydi (tab sahifaning o'zida ko'rinadi)
              const active = !l.tab && !l.href.includes("?") && pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => l.tab && pathname === "/profile" && selectLessonTab(l.tab)}
                  title={l.label}
                  aria-label={l.label}
                  className={cn(
                    "flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border text-[11px] font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                    collapsed ? "w-9" : "px-2",
                    active
                      ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                      : "border-slate-200/80 text-slate-600 hover:border-teal-500/40 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-teal-950/30 dark:hover:text-teal-300"
                  )}
                >
                  <l.icon className="h-3.5 w-3.5 shrink-0" />
                  {!collapsed && <span className="truncate">{l.label.replace(" sozlamalari", "")}</span>}
                </Link>
              );
            })}
        </div>
      </div>
    </aside>
  );
}
