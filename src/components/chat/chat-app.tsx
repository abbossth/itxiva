"use client";

import { setChatUnread } from "@/lib/chat/unread-store";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, CheckCheck, Eraser, LogOut, MessageCirclePlus, MessageSquare, MessagesSquare, Pin, PinOff, Search, Settings, Shield, SquarePen, Trash2, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { createChatGroupAction, getChatSettingsAction, markChatRoomReadAction, setChatBlockAction, setChatSettingsAction, type ChatSettings, openDirectChatAction, setChatRoomMuteAction, setChatRoomPinAction, type ChatPerson } from "@/actions/chat.actions";
import type { ChatRoomItem } from "@/lib/chat/core";
import { PeoplePicker } from "./people-picker";
import { OnlineDot, RoomAvatar, RoomTitle, chatListTime, isOnlineNow, readDraft, setChatPrefs, useChatPrefs, useNow, type ChatFontSize } from "./chat-ui";
import type { ChatAllow } from "@/lib/chat/privacy";
import { ContextMenu, DeleteChatModal, type MenuItem } from "./room-extras";
import { StoriesBar } from "./stories";
import { REFRESH_EVENT } from "@/lib/refresh-event";
import { RoomView, getJson } from "./room-view";
import { enablePush } from "@/lib/push-client";

// Chat: suhbatlar ro'yxati va tanlangan suhbat. To'liq sahifada — yonma-yon (telefonda navbat bilan),
// pastki "Xabarlar" panelida (compact) — doim navbat bilan. Ro'yxat ~10 s da yangilanadi.

const ROOMS_POLL_MS = 10_000;

type RoomsRes = { rooms: ChatRoomItem[]; me: string; role: "mentor" | "student" };

type ChatFilter = "all" | "dm" | "groups" | "watch";
const FILTERS: { id: ChatFilter; label: string }[] = [
  { id: "all", label: "Hammasi" },
  { id: "dm", label: "Shaxsiy" },
  { id: "groups", label: "Guruhlar" },
  { id: "watch", label: "Kuzatuv" },
];

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      {children}
    </button>
  );
}

/** Brauzer bildirishnomasi ruxsati: "default" bo'lsa — yoqish tugmasi ko'rinadi */
export function useNotifyPermission(): [NotificationPermission | "unsupported", () => void] {
  const [, bump] = useState(0);
  const value = useSyncExternalStore(
    () => () => {},
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => "unsupported" as const
  );
  return [value, () => void enablePush().then(() => bump((n) => n + 1))];
}

export function ChatApp({
  me,
  role,
  initialRoom,
  compact = false,
  onRoomChange,
}: {
  me: string;
  role: "mentor" | "student";
  initialRoom: string | null;
  /** Pastki panel: bitta ustun, balandligi konteynerga teng */
  compact?: boolean;
  onRoomChange?: (roomId: string | null) => void;
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<"mine" | "watch">("mine");
  const [filter, setFilter] = useState<ChatFilter>("all");
  const [rooms, setRooms] = useState<ChatRoomItem[] | null>(null);
  const [active, setActive] = useState<string | null>(initialRoom);
  const [dialog, setDialog] = useState<null | "dm" | "group" | "settings">(null);
  const [query, setQuery] = useState("");
  const [perm, askPerm] = useNotifyPermission();
  const now = useNow();
  /** O'ng tugma / uzoq bosish menyusi (bandlari ochilgan paytda tuziladi) */
  const [ctx, setCtx] = useState<{ room: ChatRoomItem; x: number; y: number; items: MenuItem[] } | null>(null);
  const closeCtx = useCallback(() => setCtx(null), []);
  const [removing, setRemoving] = useState<{ room: ChatRoomItem; mode: "clear" | "remove" } | null>(null);
  /** Ochilgan paytdagi o'qilmaganlar soni («Yangi xabarlar» chizig'i uchun; ro'yxatda darhol 0 bo'ladi) */
  const [opened, setOpened] = useState<{ id: string; unread: number } | null>(null);
  /** Tarix ro'yxatdan tozalanganda ochiq suhbat qayta yuklansin */
  const [roomEpoch, setRoomEpoch] = useState(0);
  const press = useRef<{ timer: ReturnType<typeof setTimeout> | undefined; fired: boolean }>({ timer: undefined, fired: false });

  // Tab almashganda oldingi (sekin) so'rov javobi yangi ro'yxatni bosib ketmasin — faqat oxirgisi qo'llanadi
  const roomsSeq = useRef(0);
  const loadRooms = useCallback(async () => {
    const seq = ++roomsSeq.current;
    const d = await getJson<RoomsRes>(`/api/chat/rooms${tab === "watch" ? "?watch=1" : ""}`);
    if (d && seq === roomsSeq.current) {
      setRooms(d.rooms);
      // Menyudagi "Chat" soni ham darhol yangilansin (ovozsiz suhbatlar sanalmaydi — server bilan bir xil)
      if (tab !== "watch") setChatUnread(d.rooms.reduce((n, r) => n + (r.muted ? 0 : r.unread), 0));
    }
  }, [tab]);

  useEffect(() => {
    const first = setTimeout(() => void loadRooms(), 0);
    const id = setInterval(() => document.visibilityState === "visible" && void loadRooms(), ROOMS_POLL_MS);
    // Ilovada tepadan tortib yangilanganda
    const pulled = () => void loadRooms();
    window.addEventListener(REFRESH_EVENT, pulled);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      window.removeEventListener(REFRESH_EVENT, pulled);
    };
  }, [loadRooms]);

  // Tashqaridan (bildirishnoma bosilganda) suhbat tanlanishi mumkin
  // O'qilmaganlar soni yangidan olinadi (ro'yxat 10 soniyagacha eskirgan bo'lishi mumkin) — suhbat birinchi o'qilmagan xabardan ochilsin
  useEffect(() => {
    if (!initialRoom) return;
    let alive = true;
    void getJson<RoomsRes>("/api/chat/rooms").then((d) => {
      if (!alive) return;
      const r = d?.rooms.find((x) => x.id === initialRoom);
      if (r) setOpened({ id: r.id, unread: r.unread });
      setActive(initialRoom);
    });
    return () => {
      alive = false;
    };
  }, [initialRoom]);

  // To'liq sahifada — manzil satrida (havola ulashish uchun); panelda — ota komponentga.
  // Telefonda ochilgan suhbat brauzer tarixiga yoziladi: tizimning «orqaga» harakati (Android'da ekran chetidan
  // chapdan o'ngga surish, iPhone Safari'da chetdan surish, orqaga tugmasi) sahifadan chiqib ketmay, ro'yxatga qaytaradi.
  // Next.js holati (history.state) saqlanadi — aks holda u sahifani qayta yuklaydi.
  const pushedRoom = useRef(false);
  useEffect(() => {
    onRoomChange?.(active);
    const url = new URL(window.location.href);
    if (!compact) {
      if (active) url.searchParams.set("room", active);
      else url.searchParams.delete("room");
    }
    const narrow = compact || window.matchMedia("(max-width: 767px)").matches;
    if (active && narrow && !pushedRoom.current) {
      pushedRoom.current = true;
      window.history.pushState({ ...(window.history.state ?? {}), itxChatRoom: true }, "", url);
      return;
    }
    if (!active && pushedRoom.current) {
      pushedRoom.current = false;
      // Ilova ichidagi «orqaga» (tugma yoki suhbatni surish) — tarixdagi yozuvimiz ham olib tashlanadi
      if (window.history.state?.itxChatRoom) {
        window.history.back();
        return;
      }
    }
    if (!compact) window.history.replaceState(window.history.state, "", url);
  }, [active, compact, onRoomChange]);
  useEffect(() => {
    const onPop = () => {
      if (!pushedRoom.current || window.history.state?.itxChatRoom) return;
      pushedRoom.current = false;
      setActive(null);
      void loadRooms();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [loadRooms]);

  const room = rooms?.find((r) => r.id === active) ?? null;
  const q = query.trim().toLowerCase();
  // Bo'sh shaxsiy suhbat (yozilmagan yoki hammasi o'chirilgan) ro'yxatda turmaydi — faqat hozir ochiq bo'lsa ko'rinadi
  const visible = (rooms ?? []).filter((r) => !(r.empty && r.id !== active) && (!q || r.title.toLowerCase().includes(q) || (r.lastText ?? "").toLowerCase().includes(q)));
  // Yagona ro'yxat: umumiy chat tepada, qolganlari — oxirgi xabar bo'yicha (Telegram kabi)
  const inFilter = (r: ChatRoomItem, f: ChatFilter) => f === "all" || f === "watch" || (f === "dm" ? r.kind === "dm" : r.kind !== "dm");
  const list = visible
    .filter((r) => inFilter(r, filter))
    .sort(
      (a, b) =>
        // Mahkamlanganlar eng tepada (birinchi mahkamlangani birinchi), keyin umumiy chat, keyin oxirgi xabar bo'yicha
        Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt)) ||
        (a.pinnedAt ?? "").localeCompare(b.pinnedAt ?? "") ||
        Number(b.kind === "general") - Number(a.kind === "general") ||
        (b.lastAt ?? "").localeCompare(a.lastAt ?? "")
    );
  const unreadIn = (f: ChatFilter) => (rooms ?? []).filter((r) => inFilter(r, f) && !r.muted).reduce((n, r) => n + r.unread, 0);
  const chooseFilter = (f: ChatFilter) => {
    const watchChange = (f === "watch") !== (filter === "watch");
    setFilter(f);
    if (watchChange) {
      setTab(f === "watch" ? "watch" : "mine");
      setRooms(null);
    }
  };

  const openDm = async (p: ChatPerson) => {
    const r = await openDirectChatAction(p.id);
    if (!r.success) return toast.error(r.error);
    setDialog(null);
    setTab("mine");
    setFilter("all");
    setActive(r.data.roomId);
    void loadRooms();
  };

  const openRoom = (r: ChatRoomItem) => {
    setActive(r.id);
    setOpened({ id: r.id, unread: r.unread });
    // Ochilgan suhbat o'qilgan bo'ladi — ro'yxatdagi va menyudagi son darhol kamayadi
    if (r.unread > 0 && filter !== "watch") {
      const next = (rooms ?? []).map((x) => (x.id === r.id ? { ...x, unread: 0 } : x));
      setRooms(next);
      setChatUnread(next.reduce((n, x) => n + (x.muted ? 0 : x.unread), 0));
    }
  };

  /** Ro'yxatdagi bitta suhbatni darhol o'zgartirib, server javobidan keyin ro'yxatni yangilaydi (xatoda — qaytaradi) */
  const patchRoom = async (id: string, patch: Partial<ChatRoomItem>, call: () => Promise<{ success: boolean; error?: string }>) => {
    const next = (rooms ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x));
    setRooms(next);
    if (tab !== "watch") setChatUnread(next.reduce((n, x) => n + (x.muted ? 0 : x.unread), 0));
    const r = await call();
    if (!r.success) toast.error(r.error ?? "Xato");
    void loadRooms();
  };

  const ctxItems = (r: ChatRoomItem): MenuItem[] => {
    const items: MenuItem[] = [{ id: "open", label: "Ochish", icon: <MessageSquare />, onClick: () => openRoom(r) }];
    if (r.watching) return items;
    if (r.unread > 0) items.push({ id: "read", label: "O'qilgan deb belgilash", icon: <CheckCheck />, onClick: () => void patchRoom(r.id, { unread: 0 }, () => markChatRoomReadAction(r.id)) });
    items.push(
      r.pinnedAt
        ? { id: "pin", label: "Mahkamlashni olib tashlash", icon: <PinOff />, onClick: () => void patchRoom(r.id, { pinnedAt: null }, () => setChatRoomPinAction(r.id, false)) }
        : { id: "pin", label: "Tepaga mahkamlash", icon: <Pin />, onClick: () => void patchRoom(r.id, { pinnedAt: new Date().toISOString() }, () => setChatRoomPinAction(r.id, true)) }
    );
    items.push(
      r.muted
        ? { id: "mute", label: "Ovozni yoqish", icon: <Bell />, onClick: () => void patchRoom(r.id, { muted: false }, () => setChatRoomMuteAction(r.id, false)) }
        : { id: "mute", label: "Ovozsiz qilish", icon: <BellOff />, onClick: () => void patchRoom(r.id, { muted: true }, () => setChatRoomMuteAction(r.id, true)) }
    );
    items.push({ id: "clear", label: "Tarixni tozalash (o'zimdan)", icon: <Eraser />, onClick: () => setRemoving({ room: r, mode: "clear" }) });
    if (r.kind === "dm") items.push({ id: "remove", label: "Chatni o'chirish", icon: <Trash2 />, danger: true, onClick: () => setRemoving({ room: r, mode: "remove" }) });
    if (r.kind === "custom") {
      const owner = r.ownerId === me || role === "mentor";
      items.push({ id: "remove", label: owner ? "Guruhni o'chirish" : "Guruhdan chiqish", icon: owner ? <Trash2 /> : <LogOut />, danger: true, onClick: () => setRemoving({ room: r, mode: "remove" }) });
    }
    return items;
  };

  /** Menyu bosilgan joyda; klaviaturadan (Shift+F10) ochilganda — qator ostida */
  const openCtx = (r: ChatRoomItem, x: number, y: number, el: HTMLElement) => {
    if (x === 0 && y === 0) {
      const b = el.getBoundingClientRect();
      x = b.left + 24;
      y = b.bottom - 8;
    }
    setCtx({ room: r, x, y, items: ctxItems(r) });
  };

  // Ochiq suhbatning qoralamasi ro'yxatda ko'rsatilmaydi (u hozir yozilmoqda)
  const draftOf = (r: ChatRoomItem) => (r.watching || r.id === active ? "" : readDraft(r.id));

  const showList = compact ? !active : true;
  // Telefonda: ro'yxat yoki suhbat — bittasi; kompyuterda (md+) ikkalasi yonma-yon
  const showRoom = Boolean(active);

  return (
    <div
      className={cn(
        "flex overflow-hidden bg-white dark:bg-slate-900",
        compact
          ? "h-full"
          : "h-[calc(100dvh-12.25rem)] min-h-[420px] rounded-3xl border border-slate-200 shadow-sm dark:border-slate-800 md:h-[calc(100dvh-7.375rem)]"
      )}
    >
      {/* Suhbatlar ro'yxati */}
      <aside
        className={cn(
          "w-full flex-col",
          showList ? "flex" : "hidden",
          !compact && "border-r border-slate-200 dark:border-slate-800 md:flex md:w-[340px] md:shrink-0",
          !compact && active && "hidden"
        )}
      >
        {/* Tepa: sarlavha va ikki belgi tugma, qidiruv, filtrlar — ixcham */}
        <div className="space-y-3 px-4 pb-2 pt-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">Chat</h2>
            <div className="flex items-center gap-1">
              <IconButton label="Yangi xabar" onClick={() => setDialog("dm")}>
                <SquarePen className="h-[18px] w-[18px]" />
              </IconButton>
              <IconButton label="Guruh yaratish" onClick={() => setDialog("group")}>
                <UsersRound className="h-[18px] w-[18px]" />
              </IconButton>
              <IconButton label="Chat sozlamalari" onClick={() => setDialog("settings")}>
                <Settings className="h-[18px] w-[18px]" />
              </IconButton>
            </div>
          </div>
          <StoriesBar watch={filter === "watch"} />
          <label className="flex h-10 items-center gap-2 rounded-full bg-slate-100 px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-teal-500/40 dark:bg-slate-800">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Qidirish"
              aria-label="Suhbatlarni qidirish"
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </label>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]" role="tablist" aria-label="Suhbatlar turi">
            {FILTERS.filter((f) => f.id !== "watch" || role === "mentor").map((f) => {
              const on = filter === f.id;
              const n = f.id === "watch" ? 0 : unreadIn(f.id);
              return (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => chooseFilter(f.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors",
                    on ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  )}
                >
                  {f.label}
                  {n > 0 && <span className={cn("rounded-full px-1.5 text-[10px] leading-4", on ? "bg-white/20" : "bg-teal-600 text-white")}>{n > 99 ? "99+" : n}</span>}
                </button>
              );
            })}
          </div>
        </div>
        {perm === "default" && (
          <button
            onClick={askPerm}
            className="mx-4 mb-2 flex cursor-pointer items-center gap-2 rounded-2xl bg-teal-50 px-3 py-2 text-left text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-500/10 dark:text-teal-200"
          >
            <Bell className="h-4 w-4 shrink-0" /> Yangi xabarlar telefoningizga ham kelsin — yoqish
          </button>
        )}
        <div className="relative min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {rooms === null &&
            [0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 px-2 py-2.5">
                <span className="h-12 w-12 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
                <span className="flex-1 space-y-1.5">
                  <span className="block h-3 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <span className="block h-3 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                </span>
              </div>
            ))}
          {rooms !== null && list.length === 0 && (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              {q ? "Hech narsa topilmadi" : filter === "watch" ? "Hozircha xabarlar yo'q" : filter === "dm" ? "Shaxsiy xabarlar yo'q — ✏️ tugmasi bilan yozing" : "Suhbatlar yo'q"}
            </p>
          )}
          {list.map((r) => (
            <button
              key={r.id}
              aria-haspopup="menu"
              onClick={() => {
                // Uzoq bosishdan keyingi "click" suhbatni ochmasin — menyu ochilgan
                if (press.current.fired) {
                  press.current.fired = false;
                  return;
                }
                openRoom(r);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                clearTimeout(press.current.timer);
                openCtx(r, e.clientX, e.clientY, e.currentTarget);
              }}
              // iOS Safari'da contextmenu hodisasi yo'q — uzoq bosish shu yerda
              onTouchStart={(e) => {
                const t = e.touches[0];
                const el = e.currentTarget;
                press.current.fired = false;
                clearTimeout(press.current.timer);
                press.current.timer = setTimeout(() => {
                  press.current.fired = true;
                  navigator.vibrate?.(10);
                  openCtx(r, t.clientX, t.clientY, el);
                }, 500);
              }}
              onTouchMove={() => clearTimeout(press.current.timer)}
              onTouchEnd={() => clearTimeout(press.current.timer)}
              className={cn(
                "flex w-full cursor-pointer select-none items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors [-webkit-touch-callout:none]",
                active === r.id ? "bg-teal-50 dark:bg-teal-500/10" : ctx?.room.id === r.id ? "bg-slate-100 dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
              )}
            >
              <span className="relative shrink-0">
                <RoomAvatar room={r} />
                {r.kind === "dm" && !r.watching && isOnlineNow(r.peer?.lastActiveAt, now) && <OnlineDot />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("flex min-w-0 items-center gap-1 text-[15px] text-slate-900 dark:text-slate-100", r.unread ? "font-bold" : "font-semibold")}>
                    <RoomTitle room={r} className="min-w-0" />
                    {r.kind === "dm" && r.peer?.role === "mentor" && !r.peer.system && <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>}
                    {r.muted && <BellOff className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-label="Ovozsiz" />}
                    {r.pinnedAt && <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 text-slate-400" aria-label="Mahkamlangan" />}
                  </span>
                  {r.lastAt && <span className={cn("shrink-0 text-[11px] tabular-nums", r.unread && !r.muted ? "font-bold text-teal-600" : "text-slate-400")}>{chatListTime(r.lastAt)}</span>}
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  {r.typing?.length ? (
                    <span className="truncate text-[13px] font-semibold text-teal-600">{r.kind === "dm" ? "yozmoqda…" : `${r.typing.join(", ")} yozmoqda…`}</span>
                  ) : draftOf(r) ? (
                    <span className="truncate text-[13px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-rose-500">Qoralama:</span> {draftOf(r)}
                    </span>
                  ) : (
                    <span className={cn("truncate text-[13px]", r.unread ? "text-slate-700 dark:text-slate-200" : "text-slate-500 dark:text-slate-400")}>{r.lastText ?? r.subtitle}</span>
                  )}
                  {r.unread > 0 && (
                    <span className={cn("flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white", r.muted ? "bg-slate-400" : "bg-teal-600")}>
                      {r.unread >= 99 ? "99+" : r.unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          ))}
        </div>
      </aside>

      {/* Suhbat */}
      <section className={cn("min-w-0 flex-1 flex-col", showRoom ? "flex" : "hidden", !compact && "md:flex")}>
        {room ? (
          <RoomView
            key={`${room.id}:${roomEpoch}`}
            room={room}
            unreadAtOpen={opened?.id === room.id ? opened.unread : undefined}
            me={me}
            role={role}
            compact={compact}
            onBack={() => {
              setActive(null);
              void loadRooms();
            }}
            onChanged={() => void loadRooms()}
            onLeft={() => {
              setActive(null);
              void loadRooms();
            }}
          />
        ) : active && rooms === null ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">Yuklanmoqda…</div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center dark:bg-slate-950/40">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-indigo-500 text-white shadow-lg">
              <MessagesSquare className="h-8 w-8" />
            </span>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100">Sizning xabarlaringiz</p>
            <p className="max-w-xs text-sm text-slate-500">Sinfdoshingizga shaxsiy xabar yozing yoki loyiha jamoangiz uchun guruh yarating.</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setDialog("dm")}>
                <MessageCirclePlus className="h-4 w-4" /> Yangi xabar
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setDialog("group")}>
                <UsersRound className="h-4 w-4" /> Guruh yaratish
              </Button>
            </div>
            <p className="mt-4 flex max-w-xs items-start gap-1.5 text-left text-[11px] leading-snug text-slate-400">
              <Shield className="mt-0.5 h-3 w-3 shrink-0" />
              Xabarlar 1 oy (30 kun) saqlanadi, keyin o&apos;chadi. Xavfsizlik uchun ustozlar barcha suhbatlarni ko&apos;ra oladi.
            </p>
          </div>
        )}
      </section>

      {ctx && <ContextMenu x={ctx.x} y={ctx.y} title={ctx.room.title} items={ctx.items} onClose={closeCtx} />}
      {removing && (
        <DeleteChatModal
          room={removing.room}
          me={me}
          role={role}
          mode={removing.mode}
          onClose={() => setRemoving(null)}
          onDone={(result) => {
            const id = removing.room.id;
            setRemoving(null);
            if (result === "left" && active === id) setActive(null);
            if (result === "cleared" && active === id) setRoomEpoch((n) => n + 1);
            void loadRooms();
          }}
        />
      )}
      <Modal isOpen={dialog === "dm"} onClose={() => setDialog(null)} title="Yangi xabar" maxWidth="md">
        <PeoplePicker onPick={(p) => void openDm(p)} />
      </Modal>
      <Modal isOpen={dialog === "settings"} onClose={() => setDialog(null)} title="Chat sozlamalari" maxWidth="md">
        {dialog === "settings" && <ChatSettingsPanel role={role} />}
      </Modal>
      <Modal isOpen={dialog === "group"} onClose={() => setDialog(null)} title="Guruh yaratish" maxWidth="md">
        <CreateGroup
          onDone={(id) => {
            setDialog(null);
            setTab("mine");
            setFilter("all");
            setActive(id);
            void loadRooms();
          }}
        />
      </Modal>
    </div>
  );
}

type SettingsPatch = Parameters<typeof setChatSettingsAction>[0];

function Switch({ on, disabled, label, onToggle }: { on: boolean; disabled?: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        on ? "bg-teal-500" : "bg-slate-300 dark:bg-slate-600"
      )}
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

function Segmented<T extends string>({ value, options, disabled, label, onChange }: { value: T; options: { id: T; label: string }[]; disabled?: boolean; label: string; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          disabled={disabled}
          onClick={() => value !== o.id && onChange(o.id)}
          className={cn(
            "min-h-[34px] flex-1 cursor-pointer rounded-[10px] px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed",
            value === o.id ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ title, hint, children }: { title: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

const Section = ({ title, extra, children }: { title: string; extra?: React.ReactNode; children: React.ReactNode }) => (
  <section>
    <h3 className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
      {title} {extra}
    </h3>
    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-3 dark:divide-slate-800 dark:border-slate-700">{children}</div>
  </section>
);

const ALLOW_OPTIONS: { id: ChatAllow; label: string }[] = [
  { id: "all", label: "Hamma" },
  { id: "group", label: "Guruhdoshlar" },
  { id: "none", label: "Hech kim" },
];

/** Chat sozlamalari: maxfiylik (Premium), kim yoza / qo'sha oladi, bloklanganlar va shu qurilma sozlamalari */
function ChatSettingsPanel({ role }: { role: "mentor" | "student" }) {
  const { toast } = useToast();
  const prefs = useChatPrefs();
  const [s, setS] = useState<ChatSettings | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void getChatSettingsAction().then((r) => (r.success ? setS(r.data) : toast.error(r.error)));
  }, [toast]);
  const save = async (patch: SettingsPatch) => {
    setBusy(true);
    const r = await setChatSettingsAction(patch);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setS(r.data);
  };
  const unblock = async (id: string) => {
    setBusy(true);
    const r = await setChatBlockAction(id, false);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    setS((x) => (x ? { ...x, blocked: x.blocked.filter((b) => b.id !== id) } : x));
    toast.success("Blokdan chiqarildi");
  };
  if (!s) return <p className="py-4 text-sm text-slate-500">Yuklanmoqda…</p>;
  const student = role === "student";
  const hide = (key: "hideReads" | "hideOnline" | "hideTyping", title: string, hint: string) => (
    <Row title={title} hint={hint}>
      <Switch on={s[key]} label={title} disabled={busy || (!s.premium && !s[key])} onToggle={() => void save({ [key]: !s[key] })} />
    </Row>
  );
  return (
    <div className="space-y-4">
      <Section
        title="Maxfiylik"
        extra={<span className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1.5 py-0.5 text-[9px] font-bold text-white">Premium</span>}
      >
        {hide("hideReads", "O'qiganimni yashirish", "Guruh chatlarida ✓✓ va «Kim o'qidi»da chiqmaysiz. Shaxsiy suhbatlarda ko'rinadi.")}
        {hide("hideOnline", "Onlayn ekanimni yashirish", "«Onlayn» va «oxirgi marta faol» boshqalarga ko'rinmaydi.")}
        {hide("hideTyping", "«Yozmoqda…»ni yashirish", "Yozayotganingiz boshqalarga ko'rinmaydi.")}
      </Section>
      {student && <p className="-mt-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">🛡️ Bu sozlamalar ustozlarga ta&apos;sir qilmaydi: ustozlar hammasini ko&apos;radi.</p>}
      {!s.premium && (
        <a href="/premium" className="-mt-1 flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-bold text-white">
          <span>Maxfiylik sozlamalari — IT Xiva Premium egalari uchun</span>
          <span>Premium →</span>
        </a>
      )}

      <Section title="Himoya">
        <Row
          title="🛡️ Skrinshotdan himoya"
          hint="Rasm, dumaloq video va storislaringizni boshqalar saqlay olmaydi; skrinshot olishga urinilsa yoki oyna fokusni yo'qotsa — qoraytiriladi. Telefon tizimi orqali olingan skrinshotni sayt to'liq to'sa olmaydi."
        >
          <Switch on={s.noScreenshot} label="Skrinshotdan himoya" disabled={busy} onToggle={() => void save({ noScreenshot: !s.noScreenshot })} />
        </Row>
      </Section>

      <Section title="Instantlar">
        <Row
          title="⚡ Instantlarni yashirish"
          hint="Boshqalarning instantlari va o'ng tomondagi kvadratcha ko'rinmaydi. O'zingiz instant yuborishingiz mumkin. Vaqtincha yashirish uchun kvadratchani o'ngga suring (24 soatga)."
        >
          <Switch
            on={s.hideInstants}
            label="Instantlarni yashirish"
            disabled={busy}
            onToggle={() =>
              void save({ hideInstants: !s.hideInstants }).then(() => window.dispatchEvent(new Event(REFRESH_EVENT)))
            }
          />
        </Row>
      </Section>

      {student && (
        <Section title="Kim bilan">
          <div className="space-y-1.5 py-2.5">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Kim menga shaxsiy yoza oladi</p>
            <Segmented label="Kim shaxsiy yoza oladi" value={s.dmFrom} options={ALLOW_OPTIONS} disabled={busy} onChange={(v) => void save({ dmFrom: v })} />
            <p className="text-xs text-slate-500 dark:text-slate-400">Yangi suhbatlar uchun. Boshlangan suhbatlar davom etadi, ustozlar har doim yoza oladi.</p>
          </div>
          <div className="space-y-1.5 py-2.5">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Kim meni guruhga qo&apos;sha oladi</p>
            <Segmented label="Kim guruhga qo'sha oladi" value={s.addFrom} options={ALLOW_OPTIONS} disabled={busy} onChange={(v) => void save({ addFrom: v })} />
            <p className="text-xs text-slate-500 dark:text-slate-400">Ustozlar har doim qo&apos;sha oladi.</p>
          </div>
        </Section>
      )}

      <Section title="Shu qurilmada">
        <Row title="Enter bilan yuborish" hint={prefs.enterSends ? "Shift+Enter — yangi qator" : "Enter — yangi qator, Ctrl/⌘+Enter — yuborish"}>
          <Switch on={prefs.enterSends} label="Enter bilan yuborish" onToggle={() => setChatPrefs({ enterSends: !prefs.enterSends })} />
        </Row>
        <Row title="Ikki marta bosib ❤️" hint="Xabarni ikki marta bossangiz ❤️ qo'yiladi">
          <Switch on={prefs.doubleTapHeart} label="Ikki marta bosib yurakcha" onToggle={() => setChatPrefs({ doubleTapHeart: !prefs.doubleTapHeart })} />
        </Row>
        <div className="space-y-1.5 py-2.5">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Xabar matni o&apos;lchami</p>
          <Segmented<ChatFontSize>
            label="Matn o'lchami"
            value={prefs.fontSize}
            options={[
              { id: "sm", label: "Kichik" },
              { id: "md", label: "O'rta" },
              { id: "lg", label: "Katta" },
            ]}
            onChange={(v) => setChatPrefs({ fontSize: v })}
          />
        </div>
      </Section>

      <Section title={`Bloklanganlar (${s.blocked.length})`}>
        {s.blocked.length === 0 ? (
          <p className="py-2.5 text-xs text-slate-500 dark:text-slate-400">Hech kim bloklanmagan. Bloklash — shaxsiy suhbat sozlamalarida.</p>
        ) : (
          s.blocked.map((b) => (
            <div key={b.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-sm">{b.name}</span>
              <button type="button" disabled={busy} onClick={() => void unblock(b.id)} className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 dark:text-teal-300 dark:hover:bg-teal-500/10">
                Blokdan chiqarish
              </button>
            </div>
          ))
        )}
      </Section>
    </div>
  );
}

function CreateGroup({ onDone }: { onDone: (roomId: string) => void }) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<ChatPerson[]>([]);
  const [busy, setBusy] = useState(false);
  const toggle = (p: ChatPerson) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p]));
  const submit = async () => {
    setBusy(true);
    const r = await createChatGroupAction(name, picked.map((p) => p.id));
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    onDone(r.data.roomId);
  };
  return (
    <div className="space-y-3">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={40}
        placeholder="Guruh nomi (masalan, Robototexnika jamoasi)"
        aria-label="Guruh nomi"
        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
      />
      <PeoplePicker selected={picked} onToggle={toggle} />
      <Button className="w-full" onClick={() => void submit()} isLoading={busy} disabled={name.trim().length < 3 || picked.length === 0}>
        Yaratish ({picked.length + 1} kishi)
      </Button>
    </div>
  );
}
