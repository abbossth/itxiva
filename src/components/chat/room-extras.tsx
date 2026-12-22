"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, Forward, LogOut, MoreVertical, Search, Settings, Trash2, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { clearChatForMeAction, deleteChatGroupAction, deleteDirectChatAction, forwardChatMessageAction, getRoomPeopleAction, leaveChatGroupAction, type ChatPresencePerson } from "@/actions/chat.actions";
import type { ChatMessageItem, ChatRoomItem } from "@/lib/chat/core";
import { Initials } from "./people-picker";
import { TitleTags, titleRing, titleRow } from "@/components/premium/title-tag";
import { RoomAvatar, RoomTitle, presenceText, useNow } from "./chat-ui";

// Suhbat sarlavhasidagi qo'shimchalar: «⋮» menyu, a'zolar va ularning onlayn holati, suhbatni o'chirish oynasi.

export type RoomPresenceInfo = { peerLastActive: string | null; online: number; total: number };

/** Sarlavha ostidagi yozuv: shaxsiy xabarda — «onlayn» / «… faol edi», guruhlarda — «24 a'zo · 5 onlayn» */
export function presenceLine(room: Pick<ChatRoomItem, "kind">, p: RoomPresenceInfo | null, now: number): { text: string; online: boolean } | null {
  if (!p) return null;
  if (room.kind === "dm") {
    const text = presenceText(p.peerLastActive, now);
    return { text, online: text === "onlayn" };
  }
  const people = room.kind === "general" ? `${p.total} kishi` : `${p.total} a'zo`;
  return { text: p.online > 0 ? `${people} · ${p.online} onlayn` : people, online: false };
}

export type MenuItem = { id: string; label: string; icon: React.ReactNode; danger?: boolean; onClick: () => void };

/**
 * Sichqonchaning o'ng tugmasi (telefonda — uzoq bosish) bilan ochiladigan menyu: bosilgan joyda chiqadi,
 * ekrandan chiqib ketmaydi; Esc, tashqariga bosish yoki aylantirish yopadi; ↑/↓ bilan yuriladi.
 */
export function ContextMenu({ x, y, items, title, onClose }: { x: number; y: number; items: MenuItem[]; title?: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);
  // Ekran chetidan chiqmasin: o'lchami ma'lum bo'lgach (chizishdan oldin) joyi tuzatiladi; birinchi band fokusda
  const place = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      el.style.left = `${Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8))}px`;
      el.style.top = `${Math.max(8, Math.min(y, window.innerHeight - el.offsetHeight - 8))}px`;
      el.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus({ preventScroll: true });
    },
    [x, y]
  );
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=menuitem]")];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length]?.focus();
  };
  if (items.length === 0) return null;
  return (
    <>
      <div
        className="fixed inset-0 z-[60]"
        onPointerDown={onClose}
        onWheel={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        ref={place}
        role="menu"
        aria-label={title ?? "Menyu"}
        onKeyDown={move}
        style={{ left: x, top: y }}
        className="fixed z-[61] w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 dark:border-slate-700 dark:bg-slate-900/95"
      >
        {title && <p className="truncate px-3 pb-1 pt-1.5 text-xs font-bold text-slate-400">{title}</p>}
        {items.map((it) => (
          <button
            key={it.id}
            role="menuitem"
            type="button"
            onClick={() => {
              onClose();
              it.onClick();
            }}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold outline-none transition-colors",
              it.danger
                ? "text-rose-600 hover:bg-rose-50 focus-visible:bg-rose-50 dark:hover:bg-rose-500/10 dark:focus-visible:bg-rose-500/10"
                : "text-slate-700 hover:bg-slate-100 focus-visible:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800"
            )}
          >
            <span className="shrink-0 [&>svg]:h-[18px] [&>svg]:w-[18px]">{it.icon}</span>
            {it.label}
          </button>
        ))}
      </div>
    </>
  );
}

export function RoomMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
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
  if (items.length === 0) return null;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Suhbat menyusi"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-40 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 dark:border-slate-700 dark:bg-slate-900/95"
        >
          {items.map((it) => (
            <button
              key={it.id}
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                it.onClick();
              }}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                it.danger ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              )}
            >
              <span className="shrink-0 [&>svg]:h-[18px] [&>svg]:w-[18px]">{it.icon}</span>
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Menyu bandlari suhbat turiga qarab */
export function roomMenuItems(
  room: ChatRoomItem,
  me: string,
  role: "mentor" | "student",
  open: { people: () => void; settings: () => void; clear: () => void; remove: () => void; profile?: (id: string) => void }
): MenuItem[] {
  if (room.watching) {
    // Kuzatuv (mentor a'zo emas): faqat ko'rish — a'zolar va sozlamalar (o'chirish yo'q, guruhni mentor sozlamalardan o'chiradi)
    const watch: MenuItem[] = [];
    if (room.kind !== "dm") watch.push({ id: "people", label: "A'zolar va onlayn", icon: <Users />, onClick: open.people });
    if (room.kind === "custom" || room.kind === "dm") watch.push({ id: "settings", label: room.kind === "dm" ? "Suhbat haqida" : "Guruh sozlamalari", icon: <Settings />, onClick: open.settings });
    return watch;
  }
  const items: MenuItem[] = [];
  // Shaxsiy suhbat: suhbatdoshning profili («ITXiva» tizim suhbatida — yo'q)
  if (room.kind === "dm" && room.peer && !room.peer.system && open.profile) {
    const id = room.peer.id;
    const go = open.profile;
    items.push({ id: "profile", label: "Profilni ko'rish", icon: <UserRound />, onClick: () => go(id) });
  }
  if (room.kind !== "dm") items.push({ id: "people", label: room.kind === "general" ? "Kim onlayn" : "A'zolar va onlayn", icon: <Users />, onClick: open.people });
  if (room.kind === "custom" || room.kind === "dm") items.push({ id: "settings", label: room.kind === "dm" ? "Suhbat haqida" : "Guruh sozlamalari", icon: <Settings />, onClick: open.settings });
  items.push({ id: "clear", label: "Tarixni tozalash (o'zimdan)", icon: <Eraser />, onClick: open.clear });
  if (room.kind === "dm") items.push({ id: "remove", label: "Chatni o'chirish", icon: <Trash2 />, danger: true, onClick: open.remove });
  if (room.kind === "custom") {
    const owner = room.ownerId === me || role === "mentor";
    items.push({ id: "remove", label: owner ? "Guruhni o'chirish" : "Guruhdan chiqish", icon: owner ? <Trash2 /> : <LogOut />, danger: true, onClick: open.remove });
  }
  return items;
}

/** A'zolar va onlayn holati: onlaynlar tepada, qolganlari — oxirgi faollik bo'yicha */
export function RoomPeopleModal({ room, me, onClose }: { room: ChatRoomItem; me: string; onClose: () => void }) {
  const [data, setData] = useState<{ people: ChatPresencePerson[]; total: number; online: number; onlyOnline: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const now = useNow();
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const r = await getRoomPeopleAction(room.id);
      if (!alive) return;
      if (r.success) setData(r.data);
      else setError(r.error);
    };
    void load();
    const id = setInterval(() => document.visibilityState === "visible" && void load(), 30_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [room.id]);
  const query = q.trim().toLowerCase();
  const list = (data?.people ?? []).filter((p) => !query || p.name.toLowerCase().includes(query));
  return (
    <Modal isOpen onClose={onClose} title={room.kind === "general" ? "Hozir onlayn" : "A'zolar"} maxWidth="md" className="flex flex-col overflow-hidden" bodyClassName="flex min-h-0 flex-1 flex-col">
      {error && <p className="py-6 text-center text-sm text-rose-600">{error}</p>}
      {!data && !error && (
        <div className="space-y-2 py-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="h-9 w-9 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
              <span className="h-3 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}
      {data && (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex shrink-0 items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> {data.online} onlayn
            </span>
            {!data.onlyOnline && <span className="text-slate-500">{data.total} a&apos;zodan</span>}
          </div>
          {data.people.length > 8 && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ism bo'yicha qidirish"
              aria-label="A'zolarni qidirish"
              className="h-10 w-full shrink-0 rounded-full bg-slate-100 px-4 text-sm outline-none focus:ring-2 focus:ring-teal-500/40 dark:bg-slate-800"
            />
          )}
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">{data.onlyOnline ? "Hozir hech kim onlayn emas" : "Hech kim topilmadi"}</p>
          ) : (
            <ul className="-mx-2 min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overflow-x-hidden overscroll-contain px-2 dark:divide-slate-800">
              {list.map((p) => {
                const text = presenceText(p.lastActiveAt, now);
                const online = text === "onlayn";
                return (
                  <li key={p.id} className={cn("flex items-center gap-3 rounded-xl px-2 py-2.5", titleRow(p.title))}>
                    <span className={cn("relative shrink-0", titleRing(p.title))}>
                      <Initials name={p.name} mentor={p.role === "mentor"} size="sm" />
                      {online && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        <a href={`/u/${p.id}`} className="truncate hover:underline">
                          {p.name}
                          {p.id === me && <span className="font-normal text-slate-400"> (siz)</span>}
                        </a>
                        {p.role === "mentor" && <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>}
                        <TitleTags title={p.title} />
                      </span>
                      <span className={cn("block truncate text-xs", online ? "font-semibold text-emerald-600 dark:text-emerald-400" : "text-slate-500")}>{text}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Suhbatni o'chirish yoki tarixni tozalash */
export function DeleteChatModal({
  room,
  me,
  role,
  mode,
  onClose,
  onDone,
}: {
  room: ChatRoomItem;
  me: string;
  role: "mentor" | "student";
  mode: "clear" | "remove";
  onClose: () => void;
  /** left — suhbat ro'yxatdan ketdi (yopish kerak), cleared — tarix tozalandi */
  onDone: (result: "left" | "cleared") => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const owner = room.kind === "custom" && (room.ownerId === me || role === "mentor");
  const run = async (id: string, p: () => Promise<{ success: boolean; error?: string }>, ok: string, result: "left" | "cleared") => {
    setBusy(id);
    const r = await p();
    setBusy(null);
    if (!r.success) return toast.error(r.error ?? "Xato");
    toast.success(ok);
    onDone(result);
  };
  const title = mode === "clear" ? "Tarixni tozalash" : room.kind === "dm" ? "Chatni o'chirish" : owner ? "Guruhni o'chirish" : "Guruhdan chiqish";
  return (
    <Modal isOpen onClose={onClose} title={title} maxWidth="sm">
      <div className="space-y-3">
        {mode === "clear" && (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-300">Hozirgacha bo&apos;lgan xabarlar faqat sizda ko&apos;rinmay qoladi. Boshqa a&apos;zolarda ular saqlanadi.</p>
            <Button className="w-full" variant="danger" isLoading={busy === "clear"} onClick={() => void run("clear", () => clearChatForMeAction(room.id), "Tarix tozalandi", "cleared")}>
              <Eraser className="h-4 w-4" /> Tozalash
            </Button>
          </>
        )}
        {mode === "remove" && room.kind === "dm" && (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <b>{room.title}</b> bilan suhbatni qanday o&apos;chiramiz?
            </p>
            <Button className="w-full" variant="secondary" isLoading={busy === "me"} disabled={Boolean(busy)} onClick={() => void run("me", () => clearChatForMeAction(room.id), "Suhbat sizdan o'chirildi", "left")}>
              <Trash2 className="h-4 w-4" /> Faqat o&apos;zimdan
            </Button>
            <Button className="w-full" variant="danger" isLoading={busy === "both"} disabled={Boolean(busy)} onClick={() => void run("both", () => deleteDirectChatAction(room.id), "Suhbat ikkala tomondan o'chirildi", "left")}>
              <Trash2 className="h-4 w-4" /> Ikkalamizdan ham
            </Button>
            <p className="text-xs text-slate-500">«Ikkalamizdan ham» — barcha xabarlar butunlay o&apos;chadi, qaytarib bo&apos;lmaydi.</p>
          </>
        )}
        {mode === "remove" && room.kind === "custom" && (
          <>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {owner
                ? "Guruhni faqat o'zingizdan (guruhdan chiqib) yoki barcha a'zolardan butunlay o'chirishingiz mumkin."
                : "Guruhdan chiqsangiz, u ro'yxatingizdan o'chadi. Boshqa a'zolar uchun guruh qoladi."}
            </p>
            {(
              <Button className="w-full" variant={owner ? "secondary" : "danger"} isLoading={busy === "leave"} disabled={Boolean(busy)} onClick={() => void run("leave", () => leaveChatGroupAction(room.id), "Guruhdan chiqdingiz", "left")}>
                <LogOut className="h-4 w-4" /> {owner ? "Faqat o'zimdan (guruhdan chiqish)" : "Guruhdan chiqish"}
              </Button>
            )}
            {owner && (
              <>
                <Button className="w-full" variant="danger" isLoading={busy === "all"} disabled={Boolean(busy)} onClick={() => void run("all", () => deleteChatGroupAction(room.id), "Guruh hammadan o'chirildi", "left")}>
                  <Trash2 className="h-4 w-4" /> Hammadan butunlay o&apos;chirish
                </Button>
                <p className="text-xs text-slate-500">Guruhdan chiqsangiz, egalik adminga (bo&apos;lmasa boshqa a&apos;zoga) o&apos;tadi. «Hammadan» — guruh va barcha xabarlar butunlay o&apos;chadi.</p>
              </>
            )}
          </>
        )}
        <Button className="w-full" variant="ghost" onClick={onClose} disabled={Boolean(busy)}>
          Bekor qilish
        </Button>
      </div>
    </Modal>
  );
}

/** Bir uzatishda ko'pi bilan nechta suhbat (server bilan bir xil — FORWARD_MAX_ROOMS) */
const FORWARD_MAX = 5;

/** Xabarni uzatish: suhbatlarni tanlash (5 tagacha) va yuborish */
export function ForwardModal({
  message,
  previewText,
  onClose,
  onSent,
}: {
  message: ChatMessageItem;
  previewText: string;
  onClose: () => void;
  /** Yuborilgan nusxalar (ochiq suhbatga tushgani darhol ko'rinsin) */
  onSent: (items: { roomId: string; item: ChatMessageItem }[]) => void;
}) {
  const { toast } = useToast();
  const [rooms, setRooms] = useState<ChatRoomItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void fetch("/api/chat/rooms", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { success?: boolean; data?: { rooms: ChatRoomItem[] } }) => alive && setRooms(d.data?.rooms ?? []))
      .catch(() => alive && setRooms([]));
    return () => {
      alive = false;
    };
  }, []);
  const q = query.trim().toLowerCase();
  const list = (rooms ?? [])
    .filter((r) => !r.watching && (!q || r.title.toLowerCase().includes(q)))
    .sort((a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt)) || Number(b.kind === "general") - Number(a.kind === "general") || (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
  const toggle = (id: string) =>
    setPicked((p) => {
      if (p.includes(id)) return p.filter((x) => x !== id);
      if (p.length >= FORWARD_MAX) {
        toast.info(`Ko'pi bilan ${FORWARD_MAX} ta suhbat`);
        return p;
      }
      return [...p, id];
    });
  const send = async () => {
    setBusy(true);
    const r = await forwardChatMessageAction(message.id, picked);
    setBusy(false);
    if (!r.success) return toast.error(r.error);
    const title = (id: string) => rooms?.find((x) => x.id === id)?.title ?? "suhbat";
    toast.success(r.data.sent === 1 ? `Xabar «${title(r.data.items[0].roomId)}»ga uzatildi` : `Xabar ${r.data.sent} ta suhbatga uzatildi`);
    for (const f of r.data.failed) toast.error(`«${title(f.roomId)}»: ${f.error}`);
    onSent(r.data.items);
    onClose();
  };
  return (
    <Modal isOpen onClose={onClose} title="Xabarni uzatish" maxWidth="sm">
      <div className="space-y-3">
        <div className="flex items-start gap-2 rounded-xl border-l-4 border-teal-500 bg-slate-50 px-3 py-2 dark:bg-slate-800">
          <Forward className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-teal-700 dark:text-teal-300">{message.forwardedFrom ?? message.senderName}</p>
            <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{previewText}</p>
          </div>
        </div>
        <label className="flex h-10 items-center gap-2 rounded-full bg-slate-100 px-3.5 focus-within:ring-2 focus-within:ring-teal-500/40 dark:bg-slate-800">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Suhbatni qidirish"
            aria-label="Suhbatni qidirish"
            autoFocus
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
        </label>
        <ul className="max-h-72 space-y-0.5 overflow-y-auto" aria-label="Suhbatlar">
          {rooms === null && <li className="py-6 text-center text-sm text-slate-500">Yuklanmoqda…</li>}
          {rooms !== null && list.length === 0 && <li className="py-6 text-center text-sm text-slate-500">Suhbat topilmadi</li>}
          {list.map((r) => {
            const on = picked.includes(r.id);
            return (
              <li key={r.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(r.id)}
                  className={cn("flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors", on ? "bg-teal-50 dark:bg-teal-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/60")}
                >
                  <RoomAvatar room={r} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <RoomTitle room={r} />
                  </span>
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-teal-600 bg-teal-600 text-white" : "border-slate-300 dark:border-slate-600")}>
                    {on && <Check className="h-3 w-3" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <Button className="w-full" isLoading={busy} disabled={picked.length === 0} onClick={() => void send()}>
          <Forward className="h-4 w-4" /> Uzatish{picked.length > 0 && ` (${picked.length})`}
        </Button>
      </div>
    </Modal>
  );
}
