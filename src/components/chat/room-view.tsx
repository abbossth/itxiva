"use client";

import { useRouter } from "next/navigation";
import { isSystemId } from "@/lib/chat/system";
import { REFRESH_EVENT } from "@/lib/refresh-event";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Ban,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Crown,
  Eye,
  Flag,
  Forward,
  Paperclip,
  FileText,
  Download,
  LogOut,
  Megaphone,
  Mic,
  MoreVertical,
  Pause,
  Play,
  Plus,
  Reply,
  Send,
  Shield,
  ShieldCheck,
  Smile,
  SmilePlus,
  Trash2,
  UserMinus,
  UserPlus,
  X,
  PencilLine,
  Camera,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import {
  addChatMembersAction,
  chatMentionCandidatesAction,
  deleteChatGroupAction,
  deleteChatMessageAction,
  editChatMessageAction,
  getChatBlockedAction,
  getChatMembersAction,
  leaveChatGroupAction,
  muteChatUserAction,
  removeChatMemberAction,
  renameChatGroupAction,
  reportChatMessageAction,
  sendChatMessageAction,
  sendChatStickerAction,
  sendChatGifAction,
  getChatMediaInfoAction,
  setChatAdminAction,
  setChatBlockAction,
  setChatOnlyAdminsAction,
  setChatRoomMuteAction,
  toggleChatReactionAction,
  getChatReactionUsersAction,
  type ChatGroupInfo,
  type ChatReactionPerson,
  type ChatPerson,
} from "@/actions/chat.actions";
import type { ChatMessageItem, ChatReader, ChatRoomItem } from "@/lib/chat/core";
import { STICKER_PACKS } from "@/lib/chat/stickers";
import { PASTE_MAX } from "@/components/anti-cheat/paste-limit";
import { PREMIUM_REACTIONS, PREMIUM_REACTION_LIMIT, QUICK_REACTIONS, REACTION_GROUPS, isPremiumReaction, nextReactions } from "@/lib/chat/reactions";
import { GIFS, PREMIUM_STICKERS, isGif, isPremiumSticker, premiumSticker, searchEmoji } from "@/lib/chat/media-catalog";
import { bubbleOf } from "@/lib/premium";
import { CHAT_FILE_MAX, chatFileLimit, formatFileSize, isBlockedFile } from "@/lib/chat/files";
import { AnimatedEmoji, AnimatedSticker } from "./animated-sticker";
import { ChatGif } from "./chat-gif";
import { NewsPost } from "./news-post";
import { PremiumName } from "@/components/premium/premium-name";
import { TitleTags, titleRing, titleRow } from "@/components/premium/title-tag";
import { CHAT_FONT_CLASS, OnlineDot, RoomAvatar, RoomTitle, chatDayLabel, readDraft, sameChatDay, saveDraft, uploadRoomAvatar, useChatPrefs, useNow } from "./chat-ui";
import { DeleteChatModal, ForwardModal, RoomMenu, RoomPeopleModal, presenceLine, roomMenuItems, type RoomPresenceInfo } from "./room-extras";
import { Initials, PeoplePicker } from "./people-picker";
import { VideoNotePlayer, VideoNoteRecorder } from "./video-note";
import { haptic } from "@/lib/haptics";
import { MIC_CONSTRAINTS, enhanceMic, preloadNoiseSuppressor } from "@/lib/audio/speech-chain";
import { applyRate, cycleRate, rateLabel, usePlaybackRate } from "./playback-rate";
import { ShotGuard } from "./shot-guard";

// Bitta suhbat. Tezlik uchun: birinchi ochilishda faqat oxirgi 30 ta xabar, yuqoriga aylantirganda yana 30 tadan;
// keyin har ~2 s da faqat YANGI va O'ZGARGAN (reaksiya/o'chirish) xabarlar so'raladi; oldingi so'rov tugamaguncha
// keyingisi yuborilmaydi; tab yashirin bo'lsa — 10 s da bir.

const POLL_MS = 2000;
/** Ochilgandan keyin ko'rinish shuncha vaqt «Yangi xabarlar» chizig'ida (yoki pastda) qotirilib turadi */
const PIN_MS = 4000;
const NOTE_MODE_KEY = "itxiva_chat_note_mode";
/** Shuncha ushlab turilsa — yozish boshlanadi; undan qisqa bosish — ovoz/video rejimini almashtiradi */
const HOLD_MS = 250;
/** Qo'yib yuborish nishoni: tugma atrofida shuncha px chetga chiqsa ham yuboriladi (barmoq tabiiy siljiydi) */
const HOLD_PAD = 30;
const POLL_HIDDEN_MS = 10_000;
const TYPING_PING_MS = 3000;
const VOICE_MAX_S = 120;
const PAGE = 30;
/** Paketdagi xabarlarning paydo bo'lish navbati: eng yangisi (pastdagisi) birinchi; 16 tadan keyingilari bir vaqtda */
function staggerOf(list: ChatMessageItem[]): Record<string, number> {
  const out: Record<string, number> = {};
  list.forEach((m, i) => (out[m.id] = Math.min(list.length - 1 - i, 16)));
  return out;
}
const IMAGE_MAX_SIDE = 1600;

type MsgRes = {
  messages: ChatMessageItem[];
  changed: ChatMessageItem[];
  now: number;
  /** Birinchi yuklashda: ochilishdan oldin qaysi xabargacha o'qilgan edi (null — hali o'qilmagan) */
  readUpTo?: string | null;
  readers: ChatReader[];
  typing: string[];
  canWrite: boolean;
  mutedUntil: string | null;
  kind: ChatRoomItem["kind"];
  ownerId: string | null;
  presence: RoomPresenceInfo | null;
};

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: "no-store", signal });
    if (r.status === 401) {
      window.location.reload();
      return null;
    }
    if (!r.ok) return null;
    const j = (await r.json()) as { success: boolean; data?: T };
    return j.success ? (j.data as T) : null;
  } catch {
    return null;
  }
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" });

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Xabarni o'qiganlar: o'qilgan joyi shu xabardan keyin yoki teng (id'lar vaqt bo'yicha tartiblangan) */
const readersOf = (m: ChatMessageItem, readers: ChatReader[]) => readers.filter((r) => r.userId !== m.senderId && r.lastReadId >= m.id);

function pickMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

// ---- Havolalar: matndagi http(s) va www. manzillar bosiladigan bo'ladi (faqat http/https) ----
const URL_RE = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const trail = part.match(/[.,!?;:)\]]+$/)?.[0] ?? "";
        const raw = trail ? part.slice(0, -trail.length) : part;
        const href = raw.startsWith("www.") ? `https://${raw}` : raw;
        let ok = false;
        let internal: string | null = null;
        try {
          const u = new URL(href);
          ok = ["http:", "https:"].includes(u.protocol);
          // Saytning o'z havolasi (masalan, ITXiva xabaridagi natija sahifasi) — shu oynada, ilova ichida ochiladi
          if (ok && typeof window !== "undefined" && (u.host === window.location.host || /(^|\.)itxiva\.uz$/.test(u.host))) internal = `${u.pathname}${u.search}${u.hash}`;
        } catch {}
        if (!ok) return part;
        return (
          <span key={i}>
            <a
              href={internal ?? href}
              {...(internal ? {} : { target: "_blank", rel: "noopener noreferrer nofollow ugc" })}
              className="break-all font-medium underline underline-offset-2"
              onClick={(e) => e.stopPropagation()}
            >
              {raw}
            </a>
            {trail}
          </span>
        );
      })}
    </>
  );
}

/** Matn: @belgilashlar ajratib ko'rsatiladi (o'zingiz belgilangan bo'lsangiz — yorqinroq), qolgani havolalar bilan */
function MessageText({ text, mentions, me, mine }: { text: string; mentions: { id: string; name: string }[]; me: string; mine: boolean }) {
  if (!mentions.length) return <Linkified text={text} />;
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const byName = new Map(mentions.map((m) => [`@${m.name}`, m]));
  const parts = text.split(new RegExp(`(${[...byName.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})`, "g"));
  return (
    <>
      {parts.map((part, i) => {
        const m = byName.get(part);
        if (!m) return <Linkified key={i} text={part} />;
        return (
          <span
            key={i}
            className={cn(
              "rounded px-0.5 font-semibold",
              m.id === me ? "bg-amber-300/40 text-amber-900 dark:text-amber-200" : mine ? "text-white underline decoration-white/50" : "text-teal-700 dark:text-teal-300"
            )}
          >
            {part}
          </span>
        );
      })}
    </>
  );
}

// ---- Rasm: brauzerda kichraytiriladi (eng uzun tomoni 1600 px, WEBP/JPEG) — tez yuklanadi, trafik kam ----
type PendingImage = { blob: Blob; url: string; width: number; height: number };
async function prepareImage(file: File): Promise<PendingImage> {
  const bmp = await createImageBitmap(file);
  const { width: w0, height: h0 } = bmp;
  if (file.type === "image/gif" && file.size <= 4 * 1024 * 1024) {
    bmp.close();
    return { blob: file, url: URL.createObjectURL(file), width: w0, height: h0 };
  }
  const k = Math.min(1, IMAGE_MAX_SIDE / Math.max(w0, h0));
  const width = Math.max(1, Math.round(w0 * k));
  const height = Math.max(1, Math.round(h0 * k));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const toBlob = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.82));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
  if (!blob) throw new Error("Rasmni o'qib bo'lmadi");
  return { blob, url: URL.createObjectURL(blob), width, height };
}

type MenuState = { m: ChatMessageItem; x: number; y: number } | null;
type Action =
  | { t: "menu"; m: ChatMessageItem; x: number; y: number }
  | { t: "pick"; m: ChatMessageItem; x: number; y: number }
  | { t: "react"; m: ChatMessageItem; emoji: string }
  | { t: "who-reacted"; m: ChatMessageItem; emoji?: string }
  | { t: "jump"; id: string }
  | { t: "reply"; m: ChatMessageItem }
  | { t: "image"; id: string; guard?: boolean };

export function RoomView({
  room,
  me,
  role,
  compact = false,
  onBack,
  onChanged,
  onLeft,
  unreadAtOpen,
}: {
  room: ChatRoomItem;
  me: string;
  role: "mentor" | "student";
  compact?: boolean;
  onBack: () => void;
  onChanged: () => void;
  onLeft: () => void;
  /** Ochilgan paytdagi o'qilmaganlar (ro'yxatda 0 ga tushirilgan bo'lsa ham) — «Yangi xabarlar» chizig'i uchun */
  unreadAtOpen?: number;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessageItem[] | null>(null);
  const [meta, setMeta] = useState<Pick<MsgRes, "canWrite" | "mutedUntil" | "kind" | "ownerId"> | null>(null);
  /** Chapdan o'ngga surish — suhbatlar ro'yxatiga qaytish (telefonda, «Orqaga» tugmasi ko'rinadigan holatda) */
  const rootRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; t: number; dx: number; on: boolean; dead: boolean } | null>(null);
  const [readers, setReaders] = useState<ChatReader[]>([]);
  const [typing, setTypingList] = useState<string[]>([]);
  // Yozilgan, lekin yuborilmagan matn (qoralama) suhbatga qaytganda tiklanadi
  const [text, setText] = useState(() => (room.watching ? "" : readDraft(room.id)));
  const prefs = useChatPrefs();
  const [sending, setSending] = useState(false);
  /** Tahrirlash boshlanganda qoralama shu yerda kutadi, tugagach qaytadi */
  const [draftBeforeEdit, setDraftBeforeEdit] = useState("");
  /** Ochilganda o'qilmagan xabarlar soni va ulardan birinchisi («Yangi xabarlar» chizig'i) */
  const [unreadStart] = useState(() => (room.watching ? 0 : (unreadAtOpen ?? room.unread)));
  const [firstUnread, setFirstUnread] = useState<string | null>(null);
  /** Pastdan uzoqlashganda: «pastga» tugmasi va shu orada kelgan yangi xabarlar soni */
  const [away, setAway] = useState(false);
  const [below, setBelow] = useState(0);
  // Ro'yxat menyusidan ovozsiz qilinsa, ochiq suhbat sarlavhasidagi qo'ng'iroqcha ham mos bo'lsin
  const [mutedProp, setMutedProp] = useState(room.muted);
  const [reply, setReply] = useState<ChatMessageItem | null>(null);
  /** Tahrirlanayotgan o'z xabari (matn maydonida uning matni) */
  const [editing, setEditing] = useState<ChatMessageItem | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [menu, setMenu] = useState<MenuState>(null);
  const [whoRead, setWhoRead] = useState<ChatMessageItem | null>(null);
  const [whoReacted, setWhoReacted] = useState<{ m: ChatMessageItem; emoji?: string } | null>(null);
  const [report, setReport] = useState<ChatMessageItem | null>(null);
  const [forwarding, setForwarding] = useState<ChatMessageItem | null>(null);
  /** Hover «😊» tugmasidan ochilgan reaksiya tanlagich */
  const [picker, setPicker] = useState<{ m: ChatMessageItem; x: number; y: number } | null>(null);
  /** Reaksiya qo'yilganda xabar ustidan uchib chiqadigan emojilar */
  const [burst, setBurst] = useState<{ id: string; emoji: string; n: number } | null>(null);
  const [info, setInfo] = useState(false);
  const [people, setPeople] = useState(false);
  const [removing, setRemoving] = useState<null | "clear" | "remove">(null);
  const [presence, setPresence] = useState<RoomPresenceInfo | null>(null);
  const now = useNow(20_000);
  const [stickers, setStickers] = useState(false);
  /** ":" suggestions: q === "" — popular stickers; q — emoji matching the word */
  const [colon, setColon] = useState<{ start: number; q: string } | null>(null);
  const [media, setMedia] = useState<{ popular: string[]; premium: boolean } | null>(null);
  const loadMedia = useCallback(async () => {
    if (media) return media;
    const r = await getChatMediaInfoAction().catch(() => null);
    const next = { popular: r?.success ? r.data.popular.map((p) => p.key) : [], premium: r?.success ? r.data.premium : false };
    setMedia(next);
    return next;
  }, [media]);
  const [pending, setPending] = useState<PendingImage | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [lightbox, setLightbox] = useState<{ id: string; guard: boolean } | null>(null);
  const [rec, setRec] = useState<{ seconds: number } | null>(null);
  const [noting, setNoting] = useState(false);
  /** Ovozli / dumaloq video xabar tugmasi: bosganda rejim almashadi, bosib turganda yoziladi */
  const [noteMode, setNoteMode] = useState<"voice" | "video">(() =>
    typeof window !== "undefined" && window.localStorage.getItem(NOTE_MODE_KEY) === "video" ? "video" : "voice"
  );
  /** Bosib turib yozilmoqda: barmoq tugma ustidami (qo'yib yuborilsa — yuboriladi) */
  const [hold, setHold] = useState<{ mode: "voice" | "video"; over: boolean; anchor: DOMRect | null } | null>(null);
  const holdBtn = useRef<HTMLButtonElement>(null);
  /** Ovoz yozish hali boshlanmay turib qo'yib yuborilsa: true — yuborish, false — bekor */
  const holdRelease = useRef<boolean | null>(null);
  const videoHold = useRef<((send: boolean) => void) | null>(null);
  const registerVideoHold = useCallback((fn: ((send: boolean) => void) | null) => {
    videoHold.current = fn;
  }, []);
  const [dragOver, setDragOver] = useState(false);
  const [muted, setMuted] = useState(room.muted);
  if (room.muted !== mutedProp) {
    setMutedProp(room.muted);
    setMuted(room.muted);
  }
  // Guruh rasmi (yuklangandan keyin ro'yxat yangilanguncha ham darhol ko'rinsin)
  const [avatar, setAvatar] = useState<string | null>(room.avatar);
  // @belgilash: tanlanganlar va hozir yozilayotgan "@..." bo'lagi
  const [mentions, setMentions] = useState<{ id: string; name: string }[]>([]);
  const [mq, setMq] = useState<{ start: number; q: string } | null>(null);
  const [cands, setCands] = useState<ChatPerson[]>([]);
  const [candIdx, setCandIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastId = useRef<string | null>(null);
  /** Ko'rsatilgan xabarlar: server so'nggi 2 soniyani qayta beradi (bir soniyada boshqa serverda yozilgan xabar tushib qolmasin) — takrorlar shu bilan ajratiladi */
  const known = useRef<Set<string>>(new Set());
  const since = useRef<number>(0);
  const stick = useRef(true);
  const olderBusy = useRef(false);
  /** Ro'yxat ichi (rasm, stiker, video yuklanib balandligi o'zgarishini kuzatish uchun) */
  const contentRef = useRef<HTMLDivElement>(null);
  /** Ochilgandan keyin bir necha soniya «Yangi xabarlar» chizig'i (yoki pastki qism) joyida turadi — o'quvchi o'zi aylantirmaguncha */
  const pin = useRef<{ to: "unread" | "bottom"; until: number } | null>(null);
  /** Paketda kelgan xabarlar birin-ketin paydo bo'ladi: id → navbatdagi o'rni (pastdagisi birinchi) */
  const [stagger, setStagger] = useState<Record<string, number>>({});
  const [olderLoading, setOlderLoading] = useState(false);
  const lastPing = useRef(0);
  const kick = useRef<() => void>(() => {});
  const recorder = useRef<{ mr: MediaRecorder; chunks: Blob[]; start: number; timer: ReturnType<typeof setInterval> | undefined; cancel: boolean } | null>(null);

  const scrollDown = () => requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }));

  // ---- So'rov sikli: bitta so'rov tugagach keyingisi rejalashtiriladi (bir-birining ustiga chiqmaydi) ----
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ctrl: AbortController | null = null;
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      ctrl = new AbortController();
      const q = new URLSearchParams({ room: room.id });
      if (lastId.current) q.set("after", lastId.current);
      if (since.current) q.set("since", String(since.current));
      if (document.visibilityState === "visible") q.set("a", "1");
      const d = await getJson<MsgRes>(`/api/chat/messages?${q}`, ctrl.signal);
      busy = false;
      if (!alive) return;
      if (d) {
        since.current = d.now;
        setMeta({ canWrite: d.canWrite, mutedUntil: d.mutedUntil, kind: d.kind, ownerId: d.ownerId });
        if (d.presence) setPresence(d.presence);
        setReaders(d.readers);
        setTypingList((prev) => {
          // Pastda turgan bo'lsa — paydo bo'lgan "yozmoqda" pufakchasi ko'rinsin
          if (d.typing.length > 0 && prev.length === 0 && stick.current) scrollDown();
          return prev.length === d.typing.length && prev.every((x, i) => x === d.typing[i]) ? prev : d.typing;
        });
        const first = lastId.current === null;
        if (first && d.messages.length < PAGE) setHasMore(false);
        // Birinchi o'qilmagan xabar: oxiridan boshqalarning xabarlari sanaladi (yuklanganidan ko'p bo'lsa — eng birinchisi)
        let unreadAnchor: string | null = null;
        if (first && !room.watching && d.readUpTo) {
          // Aniq joy: o'qilgan xabardan keyingi birinchi boshqa odamning xabari (son eskirgan bo'lsa ham to'g'ri)
          const upTo = d.readUpTo;
          unreadAnchor = d.messages.find((m) => m.id > upTo && m.senderId !== me && !m.deleted)?.id ?? null;
          if (unreadAnchor) setFirstUnread(unreadAnchor);
        } else if (first && unreadStart > 0) {
          let left = unreadStart;
          for (let i = d.messages.length - 1; i >= 0 && left > 0; i--) {
            const m = d.messages[i];
            if (m.senderId === me || m.deleted) continue;
            unreadAnchor = m.id;
            left--;
          }
          if (unreadAnchor) setFirstUnread(unreadAnchor);
        }
        // Ochilganda: faqat o'qilmaganlar silliq paydo bo'ladi (o'qilganlari darhol turadi — «qaytadan kelayotgandek» ko'rinmasin)
        if (first && unreadAnchor) {
          const from = unreadAnchor;
          setStagger((prev) => ({ ...prev, ...staggerOf(d.messages.filter((m) => m.id >= from)) }));
        }
        // Yangi kelganlar (takrorlarsiz)
        const incoming = d.messages.filter((m) => !known.current.has(m.id));
        for (const m of d.messages) known.current.add(m.id);
        if (!first) {
          // Yangi kelgan xabarlar ham silliq paydo bo'ladi
          const fresh = incoming.filter((m) => !m.deleted);
          if (fresh.length) setStagger((prev) => ({ ...prev, ...Object.fromEntries(fresh.map((m) => [m.id, 0])) }));
        }
        if (!first && !stick.current) {
          const fresh = incoming.filter((m) => m.senderId !== me && !m.deleted).length;
          if (fresh) setBelow((n) => n + fresh);
        }
        if (incoming.length || d.changed.length) {
          const top = d.messages.reduce<string | null>((a, m) => (!a || m.id > a ? m.id : a), lastId.current);
          if (top) lastId.current = top;
          const changed = new Map(d.changed.map((m) => [m.id, m]));
          // Deleted messages vanish completely (no "deleted" placeholder)
          setMessages((prev) => {
            const base = (prev ?? []).map((m) => changed.get(m.id) ?? m).filter((m) => !m.deleted);
            const seen = new Set(base.map((m) => m.id));
            const add = incoming.filter((m) => !seen.has(m.id) && !m.deleted);
            const next = [...base, ...add];
            // Kechikib kelgan (id'si kichikroq) xabar o'z joyiga tushadi
            return add.length && base.length && add.some((m) => m.id < base[base.length - 1].id) ? next.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) : next;
          });
          if (unreadAnchor) {
            // O'qilmaganlar ko'p bo'lsa — «Yangi xabarlar» chizig'i ekran tepasida; oz bo'lsa — baribir pastga yetib boradi
            requestAnimationFrame(() => {
              const el = listRef.current;
              const line = document.getElementById(`unread-${room.id}`);
              if (el && line) {
                el.scrollTop = Math.max(0, line.offsetTop - 12);
                pin.current = { to: "unread", until: Date.now() + PIN_MS };
                // Joy o'zgarmasa scroll hodisasi kelmaydi — «pastga» tugmasi shu yerda ko'rsatiladi
                stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
                setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 320);
              } else scrollDown();
            });
          } else if (incoming.length && (stick.current || first)) {
            if (first) pin.current = { to: "bottom", until: Date.now() + PIN_MS };
            scrollDown();
          }
        } else setMessages((prev) => prev ?? []);
      }
      timer = setTimeout(() => void tick(), document.visibilityState === "visible" ? POLL_MS : POLL_HIDDEN_MS);
    };
    kick.current = () => void tick();
    const onVisible = () => document.visibilityState === "visible" && void tick();
    const pulled = () => void tick();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(REFRESH_EVENT, pulled);
    void tick();
    return () => {
      alive = false;
      clearTimeout(timer);
      ctrl?.abort();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(REFRESH_EVENT, pulled);
    };
  }, [room.id, room.watching, me, unreadStart]);

  // Rasm, stiker, video yoki havola kartasi keyin yuklanib, balandlik o'zgarsa, ko'rinish o'qilgan xabarlarga siljimasin:
  // ochilish paytida — «Yangi xabarlar» chizig'i (yoki pastki qism) joyida qoladi, keyin — pastda turgan bo'lsa pastda qoladi.
  useEffect(() => {
    const el = listRef.current;
    const content = contentRef.current;
    if (!el || !content) return;
    const keep = () => {
      if (olderBusy.current) return;
      const p = pin.current && pin.current.until > Date.now() ? pin.current : null;
      if (p?.to === "unread") {
        const line = document.getElementById(`unread-${room.id}`);
        if (line) el.scrollTop = Math.max(0, line.offsetTop - 12);
      } else if (p?.to === "bottom" || stick.current) el.scrollTop = el.scrollHeight;
    };
    const ro = new ResizeObserver(keep);
    ro.observe(content);
    // O'quvchi o'zi aylantirsa — endi qotirilmaydi
    const release = () => (pin.current = null);
    const opts = { passive: true } as const;
    el.addEventListener("wheel", release, opts);
    el.addEventListener("touchstart", release, opts);
    el.addEventListener("pointerdown", release, opts);
    el.addEventListener("keydown", release);
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", release);
      el.removeEventListener("touchstart", release);
      el.removeEventListener("pointerdown", release);
      el.removeEventListener("keydown", release);
    };
  }, [room.id]);

  // Qoralama saqlanadi (tahrirlash paytida emas — u boshqa xabarning matni)
  useEffect(() => {
    if (!editing && !room.watching) saveDraft(room.id, text);
  }, [text, editing, room.id, room.watching]);

  // Qoralama bilan ochilganda maydon balandligi matnga mos bo'lsin
  useEffect(() => {
    const el = inputRef.current;
    if (!el || !el.value) return;
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, []);

  // Chiqib ketganda: "yozmoqda" o'chadi, yozilayotgan ovoz bekor qilinadi
  useEffect(
    () => () => {
      const r = recorder.current;
      if (r && r.mr.state === "recording") {
        r.cancel = true;
        r.mr.stop();
      }
      void fetch("/api/chat/typing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ room: room.id, on: false }), keepalive: true }).catch(() => {});
    },
    [room.id]
  );

  // @ dan keyin yozilganiga mos odamlar (suhbatni ko'ra oladiganlar)
  useEffect(() => {
    if (!mq) return;
    let alive = true;
    const t = setTimeout(() => {
      void chatMentionCandidatesAction(room.id, mq.q).then((r) => {
        if (!alive) return;
        setCands(r.success ? r.data : []);
        setCandIdx(0);
      });
    }, 150);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [mq, room.id]);

  // Suhbat ochilganda kursor yozish maydonida turadi — darhol yozib ketsa bo'ladi (yoza oladigan bo'lsa, bir marta)
  const autoFocused = useRef(false);
  const canType = Boolean(meta?.canWrite) && !room.watching;
  useEffect(() => {
    if (!canType || autoFocused.current) return;
    const id = requestAnimationFrame(() => {
      autoFocused.current = true;
      const el = inputRef.current;
      if (!el || document.activeElement === el) return;
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
    });
    return () => cancelAnimationFrame(id);
  }, [canType]);

  // Javob tanlanganda yozish maydoniga o'tiladi
  useEffect(() => {
    if (reply) inputRef.current?.focus();
  }, [reply]);

  // Tanlangan rasm ko'rinishining xotirasi bo'shatiladi
  useEffect(() => () => void (pending && URL.revokeObjectURL(pending.url)), [pending]);

  const ping = (on: boolean) => {
    const now = Date.now();
    if (on && now - lastPing.current < TYPING_PING_MS) return;
    if (!on && lastPing.current === 0) return;
    lastPing.current = on ? now : 0;
    void fetch("/api/chat/typing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ room: room.id, on }) }).catch(() => {});
  };

  const append = (m: ChatMessageItem) => {
    stick.current = true;
    // lastId bu yerda surilmaydi: yuborish paytida kelgan boshqalarning xabarlari keyingi so'rovda olinadi (aks holda tushib qolardi)
    if (!lastId.current) lastId.current = m.id;
    known.current.add(m.id);
    setStagger((prev) => ({ ...prev, [m.id]: 0 }));
    setMessages((prev) => ((prev ?? []).some((x) => x.id === m.id) ? prev : [...(prev ?? []), m]));
    setReply(null);
    scrollDown();
    onChanged();
  };

  const loadOlder = async () => {
    const first = messages?.[0]?.id;
    if (!first || olderBusy.current || !hasMore) return;
    olderBusy.current = true;
    setOlderLoading(true);
    const el = listRef.current;
    const prevH = el?.scrollHeight ?? 0;
    const d = await getJson<MsgRes>(`/api/chat/messages?room=${room.id}&before=${first}`);
    olderBusy.current = false;
    setOlderLoading(false);
    if (!d) return;
    if (d.messages.length < PAGE) setHasMore(false);
    for (const m of d.messages) known.current.add(m.id);
    setMessages((prev) => {
      const seen = new Set((prev ?? []).map((m) => m.id));
      return [...d.messages.filter((m) => !m.deleted && !seen.has(m.id)), ...(prev ?? [])];
    });
    // Ko'rib turgan joy siljimasin
    requestAnimationFrame(() => {
      if (el) el.scrollTop += el.scrollHeight - prevH;
    });
  };

  const fitInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const startEdit = (m: ChatMessageItem) => {
    setReply(null);
    if (!editing) setDraftBeforeEdit(text);
    setEditing(m);
    setText(m.text);
    setMq(null);
    setColon(null);
  };
  // Tahrirlash boshlanganda: kursor matn oxirida, maydon balandligi matnga mos
  const editingId = editing?.id ?? null;
  useEffect(() => {
    if (!editingId) return;
    const id = requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = "";
      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    });
    return () => cancelAnimationFrame(id);
  }, [editingId]);

  const cancelEdit = () => {
    setEditing(null);
    setText(draftBeforeEdit);
    requestAnimationFrame(fitInput);
  };

  const saveEdit = async (m: ChatMessageItem, body: string) => {
    setSending(true);
    const r = await editChatMessageAction(m.id, body);
    setSending(false);
    if (!r.success) return toast.error(r.error);
    setMessages((prev) => (prev ?? []).map((x) => (x.id === r.data.id ? r.data : x.replyTo?.id === r.data.id ? { ...x, replyTo: { ...x.replyTo, text: r.data.text.slice(0, 120) } } : x)));
    setEditing(null);
    setText(draftBeforeEdit);
    lastPing.current = 0;
    requestAnimationFrame(fitInput);
    onChanged();
  };

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    if (editing) return saveEdit(editing, body);
    setSending(true);
    const r = await sendChatMessageAction(
      room.id,
      body,
      reply?.id ?? null,
      mentions.filter((m) => body.includes(`@${m.name}`)).map((m) => m.id)
    );
    setSending(false);
    if (!r.success) return toast.error(r.error);
    setText("");
    setMentions([]);
    setMq(null);
    if (inputRef.current) inputRef.current.style.height = "";
    lastPing.current = 0;
    append(r.data);
    inputRef.current?.focus();
  };

  /** Kursor oldidagi ":" yoki ":so'z" — stiker / emoji takliflari */
  const detectColon = (value: string, caret: number) => {
    const m = /(^|\s):([^\s:]{0,20})$/.exec(value.slice(0, caret));
    if (!m) return setColon(null);
    setColon({ start: caret - m[2].length - 1, q: m[2] });
    void loadMedia();
  };
  const colonEmoji = colon && colon.q ? searchEmoji(colon.q) : [];
  const colonStickers = colon && !colon.q ? (media?.popular.filter((k) => !isGif(k) && (!isPremiumSticker(k) || media.premium)) ?? []).concat(STICKER_PACKS[0].items).filter((v, i, a) => a.indexOf(v) === i).slice(0, 12) : [];
  const pickColonEmoji = (e: string) => {
    if (!colon) return;
    const el = inputRef.current;
    const caret = el?.selectionStart ?? text.length;
    const next = text.slice(0, colon.start) + e + text.slice(caret);
    setText(next);
    setColon(null);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = colon.start + e.length;
      el?.setSelectionRange(pos, pos);
    });
  };
  const pickColonSticker = async (st: string) => {
    if (!colon) return;
    const rest = (text.slice(0, colon.start) + text.slice(colon.start + 1 + colon.q.length)).trim();
    setColon(null);
    if (rest) return pickColonEmoji(isPremiumSticker(st) ? PREMIUM_STICKERS.find((x) => x.id === st)!.emoji : st);
    setText("");
    const r = await sendChatStickerAction(room.id, st, reply?.id ?? null);
    if (!r.success) return toast.error(r.error);
    append(r.data);
  };

  /** Kursor oldidagi "@so'z" — belgilash ro'yxatini ochadi */
  const detectMention = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const at = before.lastIndexOf("@");
    if (at < 0 || (at > 0 && !/\s/.test(before[at - 1]))) return setMq(null);
    const q = before.slice(at + 1);
    if (q.length > 30 || /[\n@]/.test(q) || /\s{2}/.test(q)) return setMq(null);
    setMq({ start: at, q });
  };

  const pickMention = (p: ChatPerson) => {
    if (!mq) return;
    const el = inputRef.current;
    const caret = el?.selectionStart ?? text.length;
    const insert = `@${p.name} `;
    const next = text.slice(0, mq.start) + insert + text.slice(caret);
    setText(next);
    setMentions((l) => (l.some((x) => x.id === p.id) ? l : [...l, { id: p.id, name: p.name }]));
    setMq(null);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = mq.start + insert.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  const sendSticker = async (s: string) => {
    // Matn yozilayotgan bo'lsa — stiker matnga qo'shiladi (xabar bilan birga ketadi)
    if (text.trim() && !isPremiumSticker(s)) {
      const el = inputRef.current;
      const a = el?.selectionStart ?? text.length;
      const b = el?.selectionEnd ?? text.length;
      setText(text.slice(0, a) + s + text.slice(b));
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(a + s.length, a + s.length);
      });
      return;
    }
    setStickers(false);
    const r = await sendChatStickerAction(room.id, s, reply?.id ?? null);
    if (!r.success) return toast.error(r.error);
    append(r.data);
  };

  const sendGif = async (g: string) => {
    setStickers(false);
    const r = await sendChatGifAction(room.id, g, reply?.id ?? null);
    if (!r.success) return toast.error(r.error);
    append(r.data);
  };

  const upload = async (fd: FormData) => {
    setSending(true);
    try {
      fd.set("room", room.id);
      if (reply) fd.set("replyTo", reply.id);
      const r = await fetch("/api/chat/media", { method: "POST", body: fd });
      const j = (await r.json()) as { success: boolean; data?: ChatMessageItem; error?: string };
      if (!j.success || !j.data) {
        toast.error(j.error ?? "Yuborib bo'lmadi");
        return false;
      }
      append(j.data);
      return true;
    } catch {
      toast.error("Internet aloqasi uzildi — qayta urinib ko'ring");
      return false;
    } finally {
      setSending(false);
    }
  };

  // ---- Rasm ----
  const pickImage = async (file: File | null | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return toast.error("Faqat JPG, PNG, WEBP yoki GIF rasm");
    if (file.size > 20 * 1024 * 1024) return toast.error("Rasm juda katta");
    try {
      setPending(await prepareImage(file));
    } catch {
      toast.error("Rasmni o'qib bo'lmadi");
    }
  };

  const sendImage = async () => {
    if (!pending || sending) return;
    if (pending.blob.size > 4 * 1024 * 1024) return toast.error("Rasm juda katta (4 MB gacha)");
    const fd = new FormData();
    fd.set("kind", "image");
    fd.set("file", pending.blob, "image");
    fd.set("width", String(pending.width));
    fd.set("height", String(pending.height));
    fd.set("caption", text.trim());
    if (await upload(fd)) {
      setPending(null);
      setText("");
    }
  };

  // ---- Fayl (hujjat, arxiv, kod): o'quvchi 2 MB, Premium 5 MB, ustoz 10 MB; 30 kundan keyin o'chadi ----
  const pickAttachment = (file: File | null | undefined) => {
    if (!file) return;
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return void pickImage(file);
    void pickFile(file);
  };
  const pickFile = async (file: File) => {
    if (isBlockedFile(file.name)) return toast.error("Bu turdagi faylni (dastur, o'rnatuvchi) yuborib bo'lmaydi");
    const premium = role === "student" ? (await loadMedia()).premium : false;
    const limit = chatFileLimit(role, premium);
    if (file.size > limit) {
      return toast.error(
        role === "student" && !premium
          ? `Fayl juda katta: ${formatFileSize(limit)} gacha (Premium bilan ${formatFileSize(CHAT_FILE_MAX.premium)} gacha)`
          : `Fayl juda katta: ${formatFileSize(limit)} gacha`
      );
    }
    if (file.size === 0) return toast.error("Fayl bo'sh");
    setPendingFile(file);
  };
  const sendFile = async () => {
    if (!pendingFile || sending) return;
    const fd = new FormData();
    fd.set("kind", "file");
    fd.set("file", pendingFile, pendingFile.name);
    fd.set("caption", text.trim());
    if (await upload(fd)) {
      setPendingFile(null);
      setText("");
    }
  };

  // ---- Ovozli xabar ----
  const startRec = async () => {
    const mime = pickMime();
    if (!mime || !navigator.mediaDevices?.getUserMedia) return toast.error("Brauzeringiz ovoz yozishni qo'llamaydi");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: MIC_CONSTRAINTS });
    } catch {
      return toast.error("Mikrofonga ruxsat berilmadi — brauzer sozlamalarida ruxsat bering");
    }
    // Tozalangan va balandroq ovoz, yuqori sifat (64 kbit/s — oldin 32)
    const clean = await enhanceMic(stream);
    const mr = new MediaRecorder(clean.stream, { mimeType: mime, audioBitsPerSecond: 64_000 });
    const state: { mr: MediaRecorder; chunks: Blob[]; start: number; cancel: boolean; timer: ReturnType<typeof setInterval> | undefined } = {
      mr,
      chunks: [],
      start: 0,
      cancel: false,
      timer: undefined,
    };
    mr.onstart = () => {
      state.start = Date.now();
      state.timer = setInterval(() => {
        const s = (Date.now() - state.start) / 1000;
        setRec({ seconds: s });
        if (s >= VOICE_MAX_S && mr.state === "recording") mr.stop();
      }, 250);
    };
    mr.ondataavailable = (e) => {
      if (e.data.size) state.chunks.push(e.data);
    };
    mr.onstop = () => {
      clearInterval(state.timer);
      stream.getTracks().forEach((t) => t.stop());
      clean.close();
      recorder.current = null;
      setRec(null);
      const duration = Math.round((Date.now() - state.start) / 1000);
      if (state.cancel) return;
      if (duration < 1) return toast.info("Juda qisqa — tugmani bosib, gapirib, keyin yuboring");
      const fd = new FormData();
      fd.set("kind", "voice");
      fd.set("duration", String(Math.min(duration, VOICE_MAX_S)));
      fd.set("file", new Blob(state.chunks, { type: mime.split(";")[0] }), "voice");
      void upload(fd);
    };
    recorder.current = state;
    mr.start(250);
    setRec({ seconds: 0 });
    // Ruxsat so'ralayotganda barmoq allaqachon qo'yib yuborilgan bo'lsa
    if (holdRelease.current !== null) {
      state.cancel = !holdRelease.current;
      mr.stop();
    }
  };

  const stopRec = (cancel: boolean) => {
    const r = recorder.current;
    if (!r || r.mr.state !== "recording") return;
    r.cancel = cancel;
    r.mr.stop();
  };

  const switchNoteMode = () =>
    setNoteMode((m) => {
      const next = m === "voice" ? "video" : "voice";
      window.localStorage.setItem(NOTE_MODE_KEY, next);
      return next;
    });

  /** Ovoz/video tugmasi: qisqa bosish — rejim almashadi; bosib turish — yoziladi; tugma ustida qo'yib yuborilsa — yuboriladi,
   *  boshqa joyda — bekor. Harakat oynaga bog'langan: yozish paytida tugma qayta chizilsa ham kuzatuv uzilmaydi. */
  const onNotePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || sending) return;
    e.preventDefault();
    preloadNoiseSuppressor();
    // Barmoq tugmadan chiqsa ham hodisalar shu yerga kelaveradi
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    const mode = noteMode;
    let started = false;
    let over = true;
    holdRelease.current = null;
    // Tugma joyi bosilgan paytda olinadi: yozish paytida tugma qayta chizilsa ham nishon siljimaydi
    const start = e.currentTarget.getBoundingClientRect();
    const isOver = (x: number, y: number) => {
      const near = (r: DOMRect | undefined) => Boolean(r && r.width && x >= r.left - HOLD_PAD && x <= r.right + HOLD_PAD && y >= r.top - HOLD_PAD && y <= r.bottom + HOLD_PAD);
      return near(start) || near(holdBtn.current?.getBoundingClientRect());
    };
    const timer = setTimeout(() => {
      started = true;
      haptic([25]);
      setHold({ mode, over: true, anchor: start });
      if (mode === "voice") void startRec();
      else setNoting(true);
    }, HOLD_MS);
    const move = (ev: PointerEvent) => {
      if (!started || ev.pointerId !== e.pointerId) return;
      const now = isOver(ev.clientX, ev.clientY);
      if (now !== over) {
        over = now;
        setHold((h) => (h ? { ...h, over: now } : h));
      }
    };
    const off = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      off();
      if (!started) return ev.type === "pointerup" ? switchNoteMode() : undefined;
      setHold(null);
      // Brauzer kuzatuvni uzsa (pointercancel) — yozuv yo'qolmaydi: yozish davom etadi, «Yuborish»/«Bekor» tugmalari chiqadi
      if (ev.type === "pointercancel") {
        holdRelease.current = null;
        return;
      }
      const send = isOver(ev.clientX, ev.clientY);
      if (mode === "voice") {
        holdRelease.current = send;
        stopRec(!send);
      } else if (videoHold.current) videoHold.current(send);
      else setNoting(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  // ---- Xabar amallari ----
  const remove = async (m: ChatMessageItem) => {
    const r = await deleteChatMessageAction(m.id);
    if (!r.success) return toast.error(r.error);
    setMessages((prev) =>
      (prev ?? [])
        .filter((x) => x.id !== m.id)
        .map((x) => (x.replyTo?.id === m.id ? { ...x, replyTo: { ...x.replyTo, text: "", deleted: true } } : x))
    );
    if (reply?.id === m.id) setReply(null);
  };

  const mute = async (m: ChatMessageItem, hours: number) => {
    const r = await muteChatUserAction(m.senderId, hours);
    if (!r.success) return toast.error(r.error);
    toast.success(hours ? `${m.senderName} ${hours === 1 ? "1 soat" : "1 kun"} yoza olmaydi` : `${m.senderName} uchun taqiq olib tashlandi`);
  };

  const react = async (m: ChatMessageItem, emoji: string) => {
    // Darhol ko'rsatiladi, server javobini kutmaydi; keyin server qaytargan ro'yxat bilan tekislanadi
    const setMine = (list: ChatMessageItem["reactions"], mine: string[]) => {
      const without = list.map((r) => ({ ...r, users: r.users.filter((u) => u !== me) })).filter((r) => r.users.length);
      for (const e of mine) {
        const hit = without.find((r) => r.emoji === e);
        if (hit) hit.users = [...hit.users, me];
        else without.push({ emoji: e, users: [me] });
      }
      return without;
    };
    const update = (mine: string[]) => setMessages((prev) => (prev ?? []).map((x) => (x.id === m.id ? { ...x, reactions: setMine(x.reactions, mine) } : x)));
    const mineNow = m.reactions.filter((r) => r.users.includes(me)).map((r) => r.emoji);
    const premium = (await loadMedia()).premium;
    if (isPremiumReaction(emoji) && !premium && !mineNow.includes(emoji)) {
      toast.info("Animatsiyali reaksiyalar — IT Xiva Premium uchun ✨");
      return;
    }
    if (!mineNow.includes(emoji)) {
      const n = ++burstSeq;
      setBurst({ id: m.id, emoji, n });
      setTimeout(() => setBurst((b) => (b?.n === n ? null : b)), 1000);
    }
    update(nextReactions(mineNow, emoji, premium));
    const r = await toggleChatReactionAction(m.id, emoji);
    if (!r.success) {
      toast.error(r.error);
      update(mineNow);
    } else update(r.data.mine);
  };


  const jump = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (!el) return toast.info("Bu xabar yuqoriroqda — tepaga aylantiring");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("ring-2", "ring-teal-400");
    setTimeout(() => el.classList.remove("ring-2", "ring-teal-400"), 1200);
  };

  const canEdit = Boolean(meta?.canWrite && !meta.mutedUntil);

  // Bubble'lar memo: "yozmoqda" yoki matn kiritish ularni qayta chizmaydi
  const actRef = useRef<(a: Action) => void>(() => {});
  useEffect(() => {
    actRef.current = (a) => {
      if (a.t === "menu") {
        if (a.m.deleted) return;
        setMenu({ m: a.m, x: Math.max(8, Math.min(a.x, window.innerWidth - 368)), y: Math.max(8, Math.min(a.y, window.innerHeight - 460)) });
      } else if (a.t === "pick") {
        if (a.m.deleted) return;
        void loadMedia();
        setPicker({ m: a.m, x: a.x, y: a.y });
      } else if (a.t === "react") void react(a.m, a.emoji);
      else if (a.t === "who-reacted") setWhoReacted({ m: a.m, emoji: a.emoji });
      else if (a.t === "jump") jump(a.id);
      else if (a.t === "reply") {
        if (!canEdit) return;
        if (editing) cancelEdit();
        setReply(a.m);
      }
      else setLightbox({ id: a.id, guard: Boolean(a.guard) });
    };
  });
  const onAction = useCallback((a: Action) => actRef.current(a), []);

  const menuItems = (m: ChatMessageItem) => {
    const mine = m.senderId === me;
    const items: { label: string; icon: typeof Copy; danger?: boolean; run: () => void }[] = [];
    if (meta?.canWrite && !meta.mutedUntil)
      items.push({
        label: "Javob berish",
        icon: Reply,
        run: () => setReply(m),
      });
    if (mine && canEdit && m.text && !m.voice && !m.videoNote && !m.image && !m.sticker && !m.gif && !m.system && !m.news)
      items.push({ label: "Tahrirlash", icon: PencilLine, run: () => startEdit(m) });
    // O'quvchi 100 belgidan uzun matnni nusxalay olmaydi (saytdagi umumiy qoida)
    if (m.text && (role !== "student" || m.text.length <= PASTE_MAX))
      items.push({ label: "Nusxa olish", icon: Copy, run: () => void navigator.clipboard?.writeText(m.text).then(() => toast.success("Nusxa olindi")) });
    // Uzatish: o'quvchi uzun matnni uzata olmaydi (nusxalash qoidasi bilan bir xil)
    if (!m.system && !m.news && (role !== "student" || m.text.length <= PASTE_MAX)) items.push({ label: "Uzatish", icon: Forward, run: () => setForwarding(m) });
    const reacted = m.reactions.reduce((n, r) => n + r.users.length, 0);
    if (reacted > 0) items.push({ label: `Kim reaksiya qildi (${reacted})`, icon: SmilePlus, run: () => setWhoReacted({ m }) });
    items.push({ label: `Kim o'qidi (${readersOf(m, readers).length})`, icon: Eye, run: () => setWhoRead(m) });
    if (mine || role === "mentor") items.push({ label: "O'chirish", icon: Trash2, danger: true, run: () => void remove(m) });
    if (!mine && role === "student") items.push({ label: "Ustozga shikoyat", icon: Flag, danger: true, run: () => setReport(m) });
    if (role === "mentor" && !mine && m.senderRole === "student") {
      items.push({ label: "1 soat yozmasin", icon: Shield, run: () => void mute(m, 1) });
      items.push({ label: "1 kun yozmasin", icon: Shield, run: () => void mute(m, 24) });
      items.push({ label: "Taqiqni olib tashlash", icon: Shield, run: () => void mute(m, 0) });
    }
    return items;
  };

  const resetSwipe = (animate: boolean) => {
    const el = rootRef.current;
    if (!el) return;
    el.style.transition = animate ? "transform 180ms ease-out, opacity 180ms ease-out" : "";
    el.style.transform = "";
    el.style.opacity = "";
  };
  const swipeBack = {
    onTouchStart: (e: React.TouchEvent) => {
      swipe.current = null;
      if (e.touches.length !== 1) return;
      if (!compact && window.matchMedia("(min-width: 768px)").matches) return;
      const target = e.target as HTMLElement;
      // Yozish maydoni, menyu/oynalar va gorizontal aylanadigan qatorlar (stikerlar, reaksiyalar) ichida — surish yo'q
      if (target.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu'], [data-noswipe]")) return;
      for (let n: HTMLElement | null = target; n && n !== e.currentTarget; n = n.parentElement) {
        const ox = getComputedStyle(n).overflowX;
        if ((ox === "auto" || ox === "scroll") && n.scrollWidth > n.clientWidth + 2) return;
      }
      const t = e.touches[0];
      swipe.current = { x: t.clientX, y: t.clientY, t: Date.now(), dx: 0, on: false, dead: false };
    },
    onTouchMove: (e: React.TouchEvent) => {
      const sw = swipe.current;
      if (!sw || sw.dead) return;
      const t = e.touches[0];
      const dx = t.clientX - sw.x;
      const dy = t.clientY - sw.y;
      if (!sw.on) {
        if ((Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) || dx < -10) {
          sw.dead = true;
          return;
        }
        if (dx > 14 && dx > Math.abs(dy) * 1.5) sw.on = true;
        else return;
      }
      sw.dx = Math.max(0, dx - 14);
      const el = rootRef.current;
      if (!el) return;
      el.style.transition = "none";
      el.style.transform = `translateX(${sw.dx}px)`;
      el.style.opacity = String(1 - Math.min(0.3, sw.dx / 1000));
    },
    onTouchEnd: () => {
      const sw = swipe.current;
      swipe.current = null;
      const el = rootRef.current;
      if (!sw?.on || !el) return;
      const fast = sw.dx > 40 && sw.dx / Math.max(1, Date.now() - sw.t) > 0.6;
      if (sw.dx > Math.min(110, el.offsetWidth * 0.3) || fast) {
        el.style.transition = "transform 170ms ease-out, opacity 170ms ease-out";
        el.style.transform = `translateX(${el.offsetWidth}px)`;
        el.style.opacity = "0.5";
        navigator.vibrate?.(8);
        setTimeout(() => {
          onBack();
          resetSwipe(false);
        }, 160);
      } else resetSwipe(true);
    },
    onTouchCancel: () => {
      if (swipe.current?.on) resetSwipe(true);
      swipe.current = null;
    },
  };
  return (
    <div
      ref={rootRef}
      className="relative flex min-h-0 flex-1 flex-col"
      {...swipeBack}
      onDragOver={(e) => {
        if (!canEdit || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragOver(false)}
      onDrop={(e) => {
        if (!canEdit) return;
        e.preventDefault();
        setDragOver(false);
        void pickImage(e.dataTransfer.files?.[0]);
      }}
    >
      <header className="flex items-center gap-2 border-b border-slate-200 px-2.5 py-2 dark:border-slate-800">
        <button
          onClick={onBack}
          aria-label="Orqaga"
          className={cn("flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800", !compact && "md:hidden")}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        {room.canEditAvatar ? (
          <label className="group/av relative shrink-0 cursor-pointer" title="Guruh rasmini o'zgartirish">
            <RoomAvatar room={{ ...room, avatar: avatar ?? null }} size="sm" />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover/av:opacity-100">
              <Camera className="h-4 w-4" />
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Guruh rasmini yuklash"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const r = await uploadRoomAvatar(room.id, f);
                if (!r.ok) return toast.error(r.error);
                setAvatar(r.avatar);
                toast.success("Guruh rasmi yangilandi");
                onChanged();
              }}
            />
          </label>
        ) : (
          <PeerLink room={room} className="relative shrink-0 rounded-full">
            <RoomAvatar room={room} size="sm" />
            {room.kind === "dm" && presenceLine(room, presence, now)?.online && <OnlineDot size="sm" />}
          </PeerLink>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">
            <PeerLink room={room} className="min-w-0 hover:underline">
              <RoomTitle room={room} className="min-w-0" />
            </PeerLink>
            {room.kind === "dm" && room.peer?.role === "mentor" && !room.peer.system && <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">Ustoz</span>}
          </p>
          {(() => {
            const line = presenceLine(room, presence, now);
            const body = typing.length ? (room.kind === "dm" ? <TypingText /> : <>{typing.join(", ")} <TypingText /></>) : room.watching ? (room.hiddenByMembers ? "🗑 A'zolar o'chirgan — faqat sizga ko'rinadi" : "Kuzatuv rejimi — siz a'zo emassiz") : line?.text ?? room.subtitle;
            const cls = cn("block max-w-full truncate text-left text-xs", typing.length || line?.online ? "font-semibold text-teal-600 dark:text-teal-400" : "text-slate-500");
            return room.kind !== "dm" && !typing.length ? (
              <button type="button" onClick={() => setPeople(true)} className={cn(cls, "cursor-pointer hover:underline")} title="A'zolar va kim onlayn">
                {body}
              </button>
            ) : (
              <p className={cls}>{body}</p>
            );
          })()}
        </div>
        {!room.watching && (
          <button
            onClick={async () => {
              const next = !muted;
              setMuted(next);
              const r = await setChatRoomMuteAction(room.id, next);
              if (!r.success) {
                setMuted(!next);
                return toast.error(r.error);
              }
              toast.success(next ? "Ovozsiz: bu suhbatdan bildirishnoma kelmaydi" : "Bildirishnomalar yoqildi");
              onChanged();
            }}
            aria-label={muted ? "Bildirishnomalarni yoqish" : "Ovozsiz qilish"}
            aria-pressed={muted}
            title={muted ? "Bildirishnomalarni yoqish" : "Ovozsiz qilish"}
            className={cn("flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800", muted && "text-slate-400")}
          >
            {muted ? <BellOff className="h-[18px] w-[18px]" /> : <Bell className="h-[18px] w-[18px]" />}
          </button>
        )}
        <RoomMenu
          items={roomMenuItems(room, me, role, {
            people: () => setPeople(true),
            settings: () => setInfo(true),
            profile: (id) => router.push(`/u/${id}`),
            clear: () => setRemoving("clear"),
            remove: () => setRemoving("remove"),
          })}
        />
      </header>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
          setAway(el.scrollHeight - el.scrollTop - el.clientHeight > 320);
          if (stick.current) setBelow(0);
          if (el.scrollTop < 80) void loadOlder();
          if (menu) setMenu(null);
        }}
        className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain chat-wallpaper px-3 py-3"
      >
        <div ref={contentRef}>
        {messages && hasMore && messages.length >= PAGE && (
          <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            {olderLoading ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-transparent dark:border-slate-600 dark:border-t-transparent" />
                Oldingi xabarlar yuklanmoqda…
              </>
            ) : (
              "Oldingi xabarlar uchun tepaga aylantiring"
            )}
          </p>
        )}
        {messages === null && (
          <div className="space-y-3 py-2">
            {[40, 64, 52, 30].map((w, i) => (
              <div key={i} className={cn("flex", i % 2 ? "justify-end" : "justify-start")}>
                <span className="h-9 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        )}
        {messages?.length === 0 && (
          <div className="mt-12 flex flex-col items-center gap-2 text-center">
            <span className="text-5xl">👋</span>
            <p className="text-sm text-slate-500">Hali xabar yo&apos;q — birinchi bo&apos;lib yozing</p>
          </div>
        )}
        {messages?.map((m, i) => {
          // Kuzatuvdagi shaxsiy suhbat: ikkinchi a'zo o'ngda, birinchisi chapda, har guruh xabarda ism — kim yozgani aniq
          const watchRight = room.watching && room.kind === "dm" ? room.watchPair?.[1] ?? null : null;
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || !sameChatDay(prev.at, m.at);
          const mine = watchRight ? m.senderId === watchRight : m.senderId === me;
          const firstOfRun = newDay || !prev || prev.senderId !== m.senderId;
          const lastOfRun = !next || next.senderId !== m.senderId || !sameChatDay(next.at, m.at);
          const order = stagger[m.id];
          return (
            <div key={m.id} className={order === undefined ? undefined : "chat-msg-in"} style={order === undefined ? undefined : { animationDelay: `${order * 35}ms` }}>
              {m.id === firstUnread && (
                <div id={`unread-${room.id}`} role="separator" className="my-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                  <span className="h-px flex-1 bg-teal-300/70 dark:bg-teal-500/40" />
                  Yangi xabarlar
                  <span className="h-px flex-1 bg-teal-300/70 dark:bg-teal-500/40" />
                </div>
              )}
              {newDay && (
                <p className="my-3 text-center">
                  <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 shadow-sm dark:bg-slate-800/80">{chatDayLabel(m.at)}</span>
                </p>
              )}
              <Bubble
                m={m}
                mine={mine}
                me={me}
                showName={room.watching ? firstOfRun : !mine && firstOfRun && room.kind !== "dm"}
                tail={lastOfRun}
                gapTop={firstOfRun && !newDay}
                read={!room.watching && mine && readersOf(m, readers).length > 0}
                burst={burst?.id === m.id ? burst : null}
                onAction={onAction}
              />
            </div>
          );
        })}
        {typing.length > 0 && (
          <div className="live-pop flex items-center gap-2 pl-1 pt-2 text-xs text-slate-500" aria-live="polite">
            <span className="flex items-center gap-1 rounded-[20px] rounded-bl-md bg-white px-3.5 py-2.5 shadow-sm dark:bg-slate-800" aria-label="yozmoqda">
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 0.15}s` }} />
              ))}
            </span>
            {room.kind !== "dm" && <span>{typing.join(", ")} yozmoqda</span>}
          </div>
        )}
        </div>
        </div>
        {/* Tepaga aylantirilganda: pastga tushish va shu orada kelgan yangi xabarlar soni */}
        {away && (
          <button
            type="button"
            onClick={() => {
              const el = listRef.current;
              el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
              setBelow(0);
            }}
            aria-label={below ? `Pastga: ${below} ta yangi xabar` : "Pastga tushish"}
            className="live-pop absolute bottom-3 right-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-lg transition-transform hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ChevronDown className="h-5 w-5" />
            {below > 0 && (
              <span className="absolute -top-1.5 left-1/2 min-w-5 -translate-x-1/2 rounded-full bg-teal-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
                {below > 99 ? "99+" : below}
              </span>
            )}
          </button>
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
        {meta && !meta.canWrite ? (
          <p className="py-2 text-center text-xs text-slate-500">
            {room.watching ? "Kuzatuv rejimi: xabarlarni o'qish va o'chirish mumkin" : room.kind === "custom" ? "Bu guruhda faqat adminlar yozadi" : "Bu suhbatga yoza olmaysiz"}
          </p>
        ) : meta?.mutedUntil ? (
          <p className="py-2 text-center text-xs font-semibold text-rose-600">
            Ustoz {new Date(meta.mutedUntil).toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" })} gacha yozishni taqiqlagan
          </p>
        ) : (
          <>
            {editing && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border-l-4 border-teal-500 bg-slate-50 px-3 py-1.5 dark:bg-slate-800">
                <PencilLine className="h-4 w-4 shrink-0 text-teal-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-teal-700 dark:text-teal-300">Tahrirlash</p>
                  <p className="truncate text-xs text-slate-500">{editing.text}</p>
                </div>
                <button onClick={cancelEdit} aria-label="Tahrirlashni bekor qilish" className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {reply && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border-l-4 border-teal-500 bg-slate-50 px-3 py-1.5 dark:bg-slate-800">
                <Reply className="h-4 w-4 shrink-0 text-teal-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-teal-700 dark:text-teal-300">{reply.senderName}</p>
                  <p className="truncate text-xs text-slate-500">{preview(reply)}</p>
                </div>
                <button onClick={() => setReply(null)} aria-label="Javobni bekor qilish" className="cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {mq && cands.length > 0 && (
              <ul role="listbox" aria-label="Kimni belgilash" className="mb-2 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {cands.map((p, i) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={i === candIdx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pickMention(p);
                      }}
                      className={cn("flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm", i === candIdx ? "bg-teal-50 dark:bg-teal-500/15" : "hover:bg-slate-100 dark:hover:bg-slate-800")}
                    >
                      <Initials name={p.name} mentor={p.role === "mentor"} size="xs" />
                      <span className="flex-1 truncate font-semibold">{p.name}</span>
                      {p.role === "mentor" && <span className="text-xs text-amber-600">Ustoz</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {colon && (colonEmoji.length > 0 || colonStickers.length > 0) && (
              <div role="listbox" aria-label={colon.q ? "Emoji takliflari" : "Stikerlar"} className="mb-2 flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                <span className="shrink-0 px-1.5 text-[11px] font-bold text-slate-400">{colon.q ? `:${colon.q}` : "Stiker"}</span>
                {(colon.q ? colonEmoji : colonStickers).map((e) => (
                  <button
                    key={e}
                    type="button"
                    onMouseDown={(ev) => ev.preventDefault()}
                    onClick={() => (colon.q ? pickColonEmoji(e) : void pickColonSticker(e))}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-2xl transition hover:scale-110 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label={e}
                  >
                    {isPremiumSticker(e) ? <AnimatedSticker id={e} size={40} /> : e}
                  </button>
                ))}
              </div>
            )}
            {stickers && (
              <StickerPanel
                load={loadMedia}
                onPick={(s) => void sendSticker(s)}
                onGif={(g) => void sendGif(g)}
                onClose={() => setStickers(false)}
              />
            )}
            {rec && hold?.mode === "voice" ? (
              // Bosib turib yozish: tugma o'z joyida — shu yerda qo'yib yuborilsa yuboriladi
              <div className="flex select-none items-center gap-2">
                <div
                  className={cn(
                    "flex flex-1 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold",
                    hold.over ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  )}
                >
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                  <span className="tabular-nums">{mmss(rec.seconds)}</span>
                  <span className="truncate text-xs font-normal">
                    {hold.over ? "Qo'yib yuboring — yuboriladi · bekor qilish uchun chetga suring" : "Qo'yib yuborsangiz — bekor qilinadi"}
                  </span>
                </div>
                <span
                  ref={(el) => {
                    holdBtn.current = el as unknown as HTMLButtonElement | null;
                  }}
                  className={cn("relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-transform", hold.over ? "scale-125 bg-rose-500" : "bg-slate-400")}
                >
                  <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/30" />
                  <Mic className="relative h-4 w-4" />
                </span>
              </div>
            ) : rec ? (
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="icon" onClick={() => stopRec(true)} aria-label="Bekor qilish">
                  <Trash2 className="h-5 w-5 text-rose-600" />
                </Button>
                <div className="flex flex-1 items-center gap-2 rounded-full bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                  <span className="tabular-nums">{mmss(rec.seconds)}</span>
                  <span className="truncate text-xs font-normal opacity-70">/ {mmss(VOICE_MAX_S)} · yozilmoqda</span>
                </div>
                <Button type="button" size="icon" onClick={() => stopRec(false)} aria-label="Ovozli xabarni yuborish" className="rounded-full">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
                className="flex items-end gap-1"
              >
                <ComposerIcon label="Rasm yoki fayl yuborish" onClick={() => fileRef.current?.click()}>
                  <Paperclip className="h-5 w-5" />
                </ComposerIcon>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    pickAttachment(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <textarea
                  ref={inputRef}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length);
                    detectColon(e.target.value, e.target.selectionStart ?? e.target.value.length);
                    ping(e.target.value.trim().length > 0);
                    const el = e.target;
                    el.style.height = "";
                    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
                  }}
                  onPaste={(e) => {
                    const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
                    if (f) {
                      e.preventDefault();
                      void pickImage(f);
                    }
                  }}
                  onBlur={() => ping(false)}
                  onKeyDown={(e) => {
                    if (mq && cands.length > 0) {
                      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                        e.preventDefault();
                        setCandIdx((i) => (i + (e.key === "ArrowDown" ? 1 : cands.length - 1)) % cands.length);
                        return;
                      }
                      if (e.key === "Enter" || e.key === "Tab") {
                        e.preventDefault();
                        pickMention(cands[candIdx] ?? cands[0]);
                        return;
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setMq(null);
                        return;
                      }
                    }
                    // Sozlamada: Enter — yuborish (Shift+Enter — yangi qator) yoki Enter — yangi qator (Ctrl/⌘+Enter — yuborish)
                    if (e.key === "Enter" && !e.nativeEvent.isComposing && (prefs.enterSends ? !e.shiftKey : e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void send();
                    }
                    if (e.key === "Escape" && reply) setReply(null);
                    if (e.key === "Escape" && editing) cancelEdit();
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder={room.kind === "dm" ? "Xabar yozing…" : "Xabar… (@ — belgilash)"}
                  aria-label="Xabar"
                  className="max-h-32 min-h-[40px] min-w-0 flex-1 resize-none placeholder:truncate rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-2 text-sm leading-6 outline-none transition-colors focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900"
                />
                {/* Stiker — matn maydonidan keyin, o'ngda */}
                <ComposerIcon label="Stiker" active={stickers} onClick={() => setStickers((s) => !s)}>
                  <Smile className="h-5 w-5" />
                </ComposerIcon>
                {text.trim() ? (
                  <Button type="submit" size="icon" isLoading={sending} aria-label="Yuborish" className="rounded-full">
                    <Send className="h-4 w-4" />
                  </Button>
                ) : (
                  <button
                    ref={holdBtn}
                    type="button"
                    disabled={sending}
                    onPointerDown={onNotePointerDown}
                    onContextMenu={(e) => e.preventDefault()}
                    onKeyDown={(e) => {
                      // Klaviatura: Enter/Probel — yozishni boshlash (bekor/yuborish tugmalari bilan), «M» — rejimni almashtirish
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        holdRelease.current = null;
                        if (noteMode === "voice") void startRec();
                        else setNoting(true);
                      } else if (e.key.toLowerCase() === "m") switchNoteMode();
                    }}
                    aria-label={noteMode === "voice" ? "Ovozli xabar: bosib turing — yoziladi, bosing — video rejimi" : "Video xabar: bosib turing — yoziladi, bosing — ovoz rejimi"}
                    title={noteMode === "voice" ? "Bosib turing — ovozli xabar · bosing — videoga almashtirish" : "Bosib turing — dumaloq video · bosing — ovozga almashtirish"}
                    className="grid h-11 w-11 shrink-0 cursor-pointer touch-none select-none place-items-center rounded-full bg-teal-600 text-white transition-colors hover:bg-teal-700 disabled:opacity-50 [-webkit-touch-callout:none]"
                  >
                    <span key={noteMode} className="chat-note-swap grid place-items-center">
                      {noteMode === "voice" ? <Mic className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                    </span>
                  </button>
                )}
              </form>
            )}
          </>
        )}
      </footer>

      {noting && (
        <VideoNoteRecorder
          roomId={room.id}
          replyTo={reply?.id ?? null}
          onSent={(m) => {
            append(m);
            setReply(null);
          }}
          onClose={() => {
            setNoting(false);
            setHold(null);
          }}
          hold={hold?.mode === "video" ? { register: registerVideoHold, anchor: hold.anchor, over: hold.over } : undefined}
        />
      )}

      {dragOver && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-teal-500/10 backdrop-blur-[1px]">
          <p className="rounded-2xl border-2 border-dashed border-teal-500 bg-white px-6 py-4 text-sm font-semibold text-teal-700 dark:bg-slate-900">Rasmni shu yerga tashlang</p>
        </div>
      )}

      {/* O'ng tugma / uzoq bosish menyusi */}
      {picker && (
        <>
          <div
            className="fixed inset-0 z-[60]"
            onClick={() => setPicker(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setPicker(null);
            }}
          />
          <div
            ref={keepInView}
            role="dialog"
            aria-label="Reaksiya tanlash"
            className="fixed z-[61] w-[22rem] max-w-[calc(100vw-16px)] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 dark:bg-slate-800 dark:ring-slate-700"
            style={{ left: Math.max(8, picker.x - 160), top: Math.max(8, picker.y - 64) }}
            onKeyDown={(e) => e.key === "Escape" && setPicker(null)}
          >
            <ReactionPicker
              current={picker.m.reactions.filter((r) => r.users.includes(me)).map((r) => r.emoji)}
              premium={media?.premium ?? null}
              onPick={(e) => {
                setPicker(null);
                void react(picker.m, e);
              }}
            />
          </div>
        </>
      )}
      {menu && (
        <>
          <div
            className="fixed inset-0 z-[60]"
            onClick={() => setMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu(null);
            }}
          />
          <div
            role="menu"
            ref={keepInView}
            className="fixed z-[61] w-[22rem] max-w-[calc(100vw-16px)] overflow-hidden rounded-2xl bg-white text-sm shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 dark:bg-slate-800 dark:ring-slate-700"
            style={{ left: Math.max(8, menu.x), top: Math.max(8, menu.y) }}
          >
            <div className="border-b border-slate-100 dark:border-slate-700">
              <ReactionPicker
                current={menu.m.reactions.filter((r) => r.users.includes(me)).map((r) => r.emoji)}
                premium={media?.premium ?? null}
                onPick={(e) => {
                  setMenu(null);
                  void react(menu.m, e);
                }}
              />
            </div>
            <div className="p-1">
              {menuItems(menu.m).map((it) => (
                <button
                  key={it.label}
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    it.run();
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700",
                    it.danger && "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  )}
                >
                  <it.icon className="h-4 w-4 shrink-0" /> {it.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Rasm yuborishdan oldin ko'rish */}
      <Modal isOpen={pending !== null} onClose={() => setPending(null)} title="Rasm yuborish" maxWidth="md">
        {pending && (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pending.url} alt="Tanlangan rasm" className="max-h-[50vh] w-full rounded-xl bg-slate-100 object-contain dark:bg-slate-800" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void sendImage()}
              maxLength={1000}
              placeholder="Izoh (ixtiyoriy)"
              aria-label="Rasm izohi"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <Button className="w-full" isLoading={sending} onClick={() => void sendImage()}>
              <Send className="h-4 w-4" /> Yuborish
            </Button>
          </div>
        )}
      </Modal>

      {/* Fayl yuborishdan oldin */}
      <Modal isOpen={pendingFile !== null} onClose={() => setPendingFile(null)} title="Fayl yuborish" maxWidth="md">
        {pendingFile && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                <FileText className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{pendingFile.name}</span>
                <span className="block text-xs text-slate-500">{formatFileSize(pendingFile.size)} · 30 kundan keyin o&apos;chadi</span>
              </span>
            </div>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void sendFile()}
              maxLength={1000}
              placeholder="Izoh (ixtiyoriy)"
              aria-label="Fayl izohi"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <Button className="w-full" isLoading={sending} onClick={() => void sendFile()}>
              <Send className="h-4 w-4" /> Yuborish
            </Button>
          </div>
        )}
      </Modal>

      {/* Rasmni katta ko'rish */}
      {lightbox && (
        <div data-scroll-lock className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)} role="dialog" aria-label="Rasm">
          <button onClick={() => setLightbox(null)} aria-label="Yopish" className="absolute right-4 top-4 cursor-pointer rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
            <X className="h-6 w-6" />
          </button>
          <ShotGuard on={lightbox.guard} className="max-h-full max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/chat/media?m=${lightbox.id}`} alt="Rasm" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          </ShotGuard>
        </div>
      )}

      {forwarding && (
        <ForwardModal
          message={forwarding}
          previewText={preview(forwarding) || (forwarding.gif ? "GIF" : "")}
          onClose={() => setForwarding(null)}
          onSent={(items) => {
            // Shu suhbatning o'ziga uzatilgani darhol ko'rinadi
            const here = items.find((x) => x.roomId === room.id);
            if (here) append(here.item);
            else onChanged();
          }}
        />
      )}
      <Modal isOpen={whoRead !== null} onClose={() => setWhoRead(null)} title="Kim o'qidi" maxWidth="sm">
        {whoRead && (
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {readersOf(whoRead, readers).length === 0 && <li className="py-3 text-sm text-slate-500">Hali hech kim o&apos;qimagan</li>}
            {readersOf(whoRead, readers).map((r) => (
              <li key={r.userId} className="flex items-center gap-3 py-2">
                <Initials name={r.name} size="sm" />
                <span className="flex-1 truncate text-sm">{r.name}</span>
                <CheckCheck className="h-4 w-4 text-sky-500" />
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {whoReacted && <ReactionUsersModal m={whoReacted.m} emoji={whoReacted.emoji} onClose={() => setWhoReacted(null)} />}

      <ReportModal m={report} onClose={() => setReport(null)} />

      {people && <RoomPeopleModal room={room} me={me} onClose={() => setPeople(false)} />}
      {removing && (
        <DeleteChatModal
          room={room}
          me={me}
          role={role}
          mode={removing}
          onClose={() => setRemoving(null)}
          onDone={(r) => {
            setRemoving(null);
            if (r === "cleared") {
              // Ko'rinib turgan xabarlar ham darhol yo'qoladi; keyingilari odatdagidek keladi
              setMessages([]);
              setHasMore(false);
              onChanged();
              return;
            }
            onChanged();
            onLeft();
          }}
        />
      )}
      {info && (
        <RoomInfo
          room={room}
          me={me}
          role={role}
          onClose={() => setInfo(false)}
          onChanged={() => {
            onChanged();
            kick.current();
          }}
          onLeft={() => {
            setInfo(false);
            onChanged();
            onLeft();
          }}
        />
      )}
    </div>
  );
}

/** Faqat 1–3 ta emoji (probellar bilan) — katta ko'rsatiladi */
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u;
const onlyEmoji = (t: string) => t.length <= 24 && EMOJI_ONLY.test(t.trim());

function preview(m: ChatMessageItem): string {
  if (m.sticker) return `${m.sticker} Stiker`;
  if (m.voice) return "🎤 Ovozli xabar";
  if (m.videoNote) return "📹 Video xabar";
  if (m.image) return m.text ? `🖼 ${m.text}` : "🖼 Rasm";
  if (m.file) return m.text ? `📎 ${m.file.name} · ${m.text}` : `📎 ${m.file.name}`;
  return m.text;
}

function ComposerIcon({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800",
        active && "bg-teal-50 text-teal-600 dark:bg-teal-500/10"
      )}
    >
      {children}
    </button>
  );
}

// ---- Bitta xabar ----
/** "yozmoqda" + to'lqinlanuvchi uch nuqta */
function TypingText() {
  return (
    <span className="inline-flex items-baseline">
      yozmoqda
      {[0, 1, 2].map((d) => (
        <span key={d} className="animate-pulse" style={{ animationDelay: `${d * 0.2}s` }}>
          .
        </span>
      ))}
    </span>
  );
}

const Bubble = memo(function Bubble({
  m,
  mine,
  me,
  showName,
  tail,
  gapTop,
  read,
  burst,
  onAction,
}: {
  m: ChatMessageItem;
  mine: boolean;
  me: string;
  showName: boolean;
  tail: boolean;
  gapTop: boolean;
  read: boolean;
  /** Hozirgina qo'yilgan reaksiya — xabar ustidan uchib chiqadi */
  burst?: { emoji: string; n: number } | null;
  onAction: (a: Action) => void;
}) {
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Bosib turish menyuni ochdi: qo'yib yuborilgandagi «bosish» video/ovozni ishga tushirmasin */
  const pressFired = useRef(false);
  const prefs = useChatPrefs();
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current);
  };
  // Boshqaning himoyalangan rasmi/videosi (o'zimniki — himoyasiz)
  const guard = Boolean(m.senderGuard) && !mine;
  const bare = (Boolean(m.sticker) || Boolean(m.gif) || Boolean(m.videoNote)) && !m.deleted;
  const pstyle = m.senderStyle;
  const bubble = pstyle && !bare && !m.image ? bubbleOf(pstyle.bubble) : null;
  const handlers = {
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      onAction({ t: "menu", m, x: e.clientX, y: e.clientY });
    },
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      pressFired.current = false;
      press.current = setTimeout(() => {
        pressFired.current = true;
        navigator.vibrate?.(10);
        onAction({ t: "menu", m, x: t.clientX, y: t.clientY });
      }, 450);
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!pressFired.current) return;
      pressFired.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
    onTouchEnd: cancelPress,
    onTouchMove: cancelPress,
    // Ikki marta bosish — ❤️ (Instagram kabi)
    onDoubleClick: (e: React.MouseEvent) => {
      if (m.deleted || !prefs.doubleTapHeart) return;
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      onAction({ t: "react", m, emoji: "❤️" });
    },
  };
  const stamp = (
    <span className={cn("ml-2 inline-flex translate-y-0.5 items-center gap-0.5 whitespace-nowrap text-[10px]", bare ? "text-slate-400" : mine ? "text-teal-100" : "text-slate-400")}>
      {m.removed && <span className={cn("mr-1 font-semibold not-italic", mine ? "text-rose-200" : "text-rose-500")} title="A'zo o'chirgan — faqat kuzatuvda ko'rinadi">🗑 o&apos;chirilgan</span>}
      {m.edited && <span className="mr-0.5 italic">tahrirlandi</span>}
      {timeOf(m.at)}
      {mine &&
        !m.deleted &&
        (read ? <CheckCheck className={cn("h-3.5 w-3.5", bare ? "text-sky-500" : "text-sky-200")} aria-label="O'qildi" /> : <Check className="h-3.5 w-3.5" aria-label="Yuborildi" />)}
    </span>
  );

  // Xizmat yozuvi (guruhdan chiqdi, qo'shildi, nomi o'zgardi…): markazda kichik yozuv, oddiy xabar emas
  if (m.system && !m.deleted) {
    const note = systemNoteView(m.text, m.senderName);
    return (
      <div id={`msg-${m.id}`} className="my-2 flex justify-center px-4">
        <p className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-200/80 px-3 py-1 text-center text-xs text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
          <span aria-hidden>{note.icon}</span>
          <span className="min-w-0">
            {note.actor && <b className="font-semibold text-slate-800 dark:text-slate-100">{note.actor} </b>}
            {note.text}
          </span>
          <span className="shrink-0 text-[10px] text-slate-400">· {timeOf(m.at)}</span>
        </p>
      </div>
    );
  }

  // Platforma yangiligi: markazda rasm + matnli karta (IT Xiva nomidan)
  if (m.news && !m.deleted)
    return (
      <div id={`msg-${m.id}`} className="relative my-3 flex flex-col items-center gap-1">
        <div {...handlers} className="w-full max-w-[22rem]">
          <NewsPost card={m.news} stamp={<span className="text-[10px] text-slate-400">{timeOf(m.at)}</span>} />
        </div>
        {burst && <ReactionBurst burst={burst} />}
        {m.reactions.length > 0 && <ReactionChips m={m} me={me} onAction={onAction} className="-mt-2 justify-center" />}
      </div>
    );

  return (
    <div id={`msg-${m.id}`} className={cn("group flex min-w-0 items-end gap-1 rounded-2xl transition-shadow", mine ? "justify-end" : "justify-start", gapTop ? "mt-2.5" : "mt-0.5")}>
      {mine && !m.deleted && (
        <>
          <MenuButton onOpen={(x, y) => onAction({ t: "menu", m, x, y })} />
          <ReactButton onOpen={(x, y) => onAction({ t: "pick", m, x, y })} />
          <ReplyButton onReply={() => onAction({ t: "reply", m })} />
        </>
      )}
      <div className={cn("relative flex min-w-0 max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
        <div
          {...handlers}
          className={cn(
            // Telefonda bosib turish — menyu (matnni belgilash va brauzer menyusi emas; nusxa — menyudagi «Nusxa olish»)
            "relative min-w-0 max-w-full select-text [overflow-wrap:anywhere] [@media(hover:none)]:select-none [-webkit-touch-callout:none]",
            CHAT_FONT_CLASS[prefs.fontSize],
            bare
              ? "px-1"
              : cn(
                  "rounded-[20px] shadow-sm",
                  m.image ? "overflow-hidden p-1" : "px-3 py-1.5",
                  bubble ? "text-white" : mine ? "bg-teal-600 text-white" : "bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100",
                  tail && (mine ? "rounded-br-md" : "rounded-bl-md")
                )
          )}
          style={bubble ? { backgroundImage: `linear-gradient(135deg, ${bubble.from}, ${bubble.to})` } : undefined}
        >
          {showName && (
            <p className={cn("mb-0.5 text-xs font-bold", m.image && "px-2 pt-1", mine && !bubble && !bare ? "text-white/90" : m.senderRole === "mentor" ? "text-amber-600" : "text-teal-700 dark:text-teal-300")}>
              {isSystemId(m.senderId) ? (
                <PremiumName name={m.senderName} style={pstyle} />
              ) : (
                <a href={`/u/${m.senderId}`} onClick={(e) => e.stopPropagation()} className="hover:underline" title="Profilni ko'rish">
                  <PremiumName name={m.senderName} style={pstyle} className={bubble ? "[&_.premium-name]:!text-white [&_.premium-name]:![background-image:none]" : undefined} />
                </a>
              )}
              {m.senderRole === "mentor" && !isSystemId(m.senderId) && " · Ustoz"}
              <TitleTags title={m.senderTitle} className="ml-1.5 -translate-y-px" />
            </p>
          )}
          {m.forwardedFrom && !m.deleted && (
            <p className={cn("mb-0.5 flex items-center gap-1 text-[11px] font-semibold italic", m.image && "px-2 pt-1", (mine && !bare) || bubble ? "text-white/80" : "text-teal-700 dark:text-teal-300")}>
              <Forward className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">Uzatildi: {m.forwardedFrom}</span>
            </p>
          )}
          {m.replyTo && !m.deleted && !m.replyTo.deleted && (
            <button
              type="button"
              onClick={() => !m.replyTo!.deleted && onAction({ t: "jump", id: m.replyTo!.id })}
              className={cn(
                "mb-1 block w-full cursor-pointer rounded-lg border-l-[3px] px-2 py-1 text-left text-xs",
                mine && !bare ? "border-white/70 bg-white/15" : "border-teal-500 bg-slate-100 dark:bg-slate-700/60"
              )}
            >
              <span className="block font-bold">{m.replyTo.senderName}</span>
              <span className={cn("line-clamp-1 opacity-80", m.replyTo.deleted && "italic")}>{m.replyTo.deleted ? "Xabar o'chirildi" : m.replyTo.text}</span>
            </button>
          )}
          {m.deleted ? (
            <p className="italic opacity-70">
              Xabar o&apos;chirildi {stamp}
            </p>
          ) : m.gif ? (
            <div className="flex flex-col items-end gap-0.5">
              <ChatGif id={m.gif} look={m.senderLook} />
              {stamp}
            </div>
          ) : m.sticker ? (
            <div className="flex flex-col items-end">
              {isPremiumSticker(m.sticker) ? (
                <AnimatedSticker id={m.sticker} size={110} />
              ) : (
                <span className="chat-sticker block select-none text-[72px] leading-none" role="img" aria-label="Stiker">
                  {m.sticker}
                </span>
              )}
              {stamp}
            </div>
          ) : m.image ? (
            <div>
              <button type="button" onClick={() => onAction({ t: "image", id: m.id, guard: guard })} className="block cursor-zoom-in" aria-label="Rasmni kattalashtirish">
                <ShotGuard on={guard} className="rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/chat/media?m=${m.id}`}
                  alt={m.text || "Rasm"}
                  loading="lazy"
                  decoding="async"
                  width={m.image.width}
                  height={m.image.height}
                  className="max-h-80 max-w-full rounded-2xl bg-slate-200 object-cover dark:bg-slate-700"
                  style={{ aspectRatio: `${m.image.width} / ${m.image.height}`, width: Math.min(280, m.image.width), height: "auto" }}
                />
                </ShotGuard>
              </button>
              <p className="whitespace-pre-wrap break-words px-2 pb-1 pt-1 text-right">
                {m.text && (
                  <span className="block text-left">
                    <Linkified text={m.text} />
                  </span>
                )}
                {stamp}
              </p>
            </div>
          ) : m.file ? (
            <div className="min-w-[200px] max-w-[280px]">
              <a
                href={`/api/chat/media?m=${m.id}`}
                download={m.file.name}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-black/5 dark:hover:bg-white/5"
                aria-label={`Yuklab olish: ${m.file.name}`}
              >
                <span className={cn("relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full", mine ? "bg-white/25 text-white" : "bg-teal-600 text-white")}>
                  <FileText className="h-5 w-5" />
                  <Download className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-white p-0.5 text-teal-700" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{m.file.name}</span>
                  <span className={cn("block text-xs", mine ? "text-white/75" : "text-slate-500")}>{formatFileSize(m.file.size)}</span>
                </span>
              </a>
              <p className="whitespace-pre-wrap break-words px-2 pb-1 text-right">
                {m.text && (
                  <span className="block text-left">
                    <Linkified text={m.text} />
                  </span>
                )}
                {stamp}
              </p>
            </div>
          ) : m.videoNote ? (
            <div className="flex flex-col items-end gap-0.5">
              <ShotGuard on={guard} className="rounded-full">
                <VideoNotePlayer id={m.id} duration={m.videoNote.duration} />
              </ShotGuard>
              {stamp}
            </div>
          ) : m.voice ? (
            <div className="flex items-center gap-2">
              <VoicePlayer id={m.id} duration={m.voice.duration} mine={mine} />
              {stamp}
            </div>
          ) : onlyEmoji(m.text) ? (
            <div className="flex items-end gap-1">
              {pstyle ? <AnimatedEmoji text={m.text} className="text-6xl" /> : <span className="chat-sticker text-5xl leading-tight">{m.text}</span>}
              {stamp}
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words">
              <MessageText text={m.text} mentions={m.mentions} me={me} mine={mine} />
              {stamp}
            </p>
          )}
        </div>
        {m.reactions.length > 0 && <ReactionChips m={m} me={me} onAction={onAction} className={cn("-mt-1.5 px-1", mine ? "justify-end" : "justify-start")} />}
        {burst && <ReactionBurst burst={burst} />}
      </div>
      {!mine && !m.deleted && (
        <>
          <ReplyButton onReply={() => onAction({ t: "reply", m })} />
          <ReactButton onOpen={(x, y) => onAction({ t: "pick", m, x, y })} />
          <MenuButton onOpen={(x, y) => onAction({ t: "menu", m, x, y })} />
        </>
      )}
    </div>
  );
});

/** Ovozli xabar: ijro/pauza, o'tish chizig'i; fayl faqat bosilganda yuklanadi */
function VoicePlayer({ id, duration, mine }: { id: string; duration: number; mine: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const rate = usePlaybackRate();
  useEffect(() => applyRate(ref.current, rate), [rate]);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      // Bir vaqtda faqat bitta ovozli xabar
      document.querySelectorAll<HTMLAudioElement>("audio[data-chat-voice]").forEach((x) => x !== a && x.pause());
      void a.play().catch(() => {});
    } else a.pause();
  };
  const total = Math.max(1, duration);
  return (
    <div className="flex w-[min(220px,60vw)] items-center gap-2 py-0.5">
      <audio
        ref={ref}
        data-chat-voice
        preload="none"
        src={`/api/chat/media?m=${id}`}
        onPlay={(e) => {
          applyRate(e.currentTarget, rate);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setPos(0);
        }}
        onTimeUpdate={(e) => setPos(e.currentTarget.currentTime)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "To'xtatish" : "Eshitish"}
        className={cn("flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full", mine ? "bg-white text-teal-700" : "bg-teal-600 text-white")}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="flex flex-1 flex-col gap-1">
        <div
          className={cn("relative h-1.5 cursor-pointer rounded-full", mine ? "bg-white/30" : "bg-slate-200 dark:bg-slate-700")}
          onClick={(e) => {
            const a = ref.current;
            if (!a) return;
            const r = e.currentTarget.getBoundingClientRect();
            const t = ((e.clientX - r.left) / r.width) * total;
            a.currentTime = t;
            setPos(t);
            if (a.paused) void a.play().catch(() => {});
          }}
        >
          <span className={cn("absolute inset-y-0 left-0 rounded-full", mine ? "bg-white" : "bg-teal-600")} style={{ width: `${Math.min(100, (pos / total) * 100)}%` }} />
        </div>
        <span className="flex items-center justify-between gap-2 text-[11px] tabular-nums opacity-80">
          {mmss(playing || pos ? pos : duration)}
          <button
            type="button"
            onClick={cycleRate}
            aria-label={`Eshitish tezligi ${rateLabel(rate)} — almashtirish`}
            className={cn("cursor-pointer rounded-full px-1.5 py-px text-[10px] font-bold", mine ? "bg-white/25 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200")}
          >
            {rateLabel(rate)}
          </button>
        </span>
      </div>
    </div>
  );
}

/** Menyu/popover ekrandan chiqib ketmasin: o'lchami o'zgarganda ham (masalan, «+» bilan kengaysa) joyi tuzatiladi */
function keepInView(el: HTMLElement | null) {
  if (!el) return;
  const fit = () => {
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - r.width - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(r.top, window.innerHeight - r.height - 8))}px`;
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  return () => ro.disconnect();
}

/** Reaksiya tanlash: 8 ta tezkor emoji (kattaroq, birin-ketin chiqadi), «+» bilan to'liq ro'yxat va ✨ Premium animatsiyali reaksiyalar */
function ReactionPicker({ current, premium, onPick }: { current: string[]; premium: boolean | null; onPick: (emoji: string) => void }) {
  const [all, setAll] = useState(false);
  const opt = (e: string, i: number, big: boolean) => {
    const anim = isPremiumReaction(e);
    const locked = anim && premium === false;
    return (
      <button
        key={e}
        type="button"
        onClick={() => onPick(e)}
        aria-label={`Reaksiya ${anim ? (premiumSticker(e)?.name ?? e) : e}${locked ? " (Premium)" : ""}`}
        aria-pressed={current.includes(e)}
        style={{ animationDelay: `${Math.min(i, 10) * 22}ms` }}
        className={cn(
          "reaction-opt relative flex shrink-0 cursor-pointer items-center justify-center rounded-full leading-none transition-transform duration-150 hover:-translate-y-0.5 hover:scale-[1.3] focus-visible:scale-[1.2] focus-visible:outline-none active:scale-95",
          big ? "h-9 w-9 text-[25px]" : "h-9 w-full text-[22px]",
          current.includes(e) ? "bg-teal-100 ring-2 ring-teal-400/70 dark:bg-teal-500/25" : "hover:bg-slate-100 dark:hover:bg-slate-700/70",
          locked && "opacity-60"
        )}
      >
        {anim ? <AnimatedSticker id={e} size={30} /> : e}
        {locked && <span className="absolute -right-0.5 -top-0.5 text-[10px]">🔒</span>}
      </button>
    );
  };
  return (
    <div>
      <div className="flex items-center justify-between gap-0.5 overflow-x-auto px-1.5 py-1.5 [scrollbar-width:none]">
        {QUICK_REACTIONS.map((e, i) => opt(e, i, true))}
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-label={all ? "Kamroq reaksiya" : "Barcha reaksiyalar"}
          aria-expanded={all}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-700 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
        >
          <Plus className={cn("h-5 w-5 transition-transform duration-200", all && "rotate-45")} />
        </button>
      </div>
      {all && (
        <div className="max-h-64 overflow-y-auto border-t border-slate-100 px-2 pb-2 dark:border-slate-700">
          <p className="flex items-center gap-1.5 px-1 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-violet-600 dark:text-violet-300">
            ✨ Premium
            <span className="font-semibold normal-case tracking-normal text-slate-400">· {PREMIUM_REACTION_LIMIT} tagacha reaksiya</span>
          </p>
          {premium === false && (
            <a href="/premium" className="mb-1.5 flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1.5 text-[11px] font-bold text-white">
              <span>Animatsiyali reaksiyalar va bir xabarga {PREMIUM_REACTION_LIMIT} tagacha reaksiya</span>
              <span className="shrink-0">Olish →</span>
            </a>
          )}
          <div className="grid grid-cols-8 gap-0.5 rounded-xl bg-gradient-to-br from-violet-50 to-fuchsia-50 p-1 dark:from-violet-500/10 dark:to-fuchsia-500/10">
            {PREMIUM_REACTIONS.map((e, i) => opt(e, i, false))}
          </div>
          {REACTION_GROUPS.map((g) => (
            <div key={g.title}>
              <p className="px-1 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">{g.title}</p>
              <div className="grid grid-cols-9 gap-0.5">{g.emojis.map((e, i) => opt(e, i, false))}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Xabar ostidagi reaksiyalar: kattaroq, paydo bo'lganda «sakraydi», soni o'zgarganda ham */
function ReactionChips({ m, me, onAction, className }: { m: ChatMessageItem; me: string; onAction: (a: Action) => void; className?: string }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);
  const total = m.reactions.reduce((n, r) => n + r.users.length, 0);
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {m.reactions.map((r) => {
        const on = r.users.includes(me);
        return (
          <button
            key={r.emoji}
            type="button"
            onClick={() => {
              if (held.current) {
                held.current = false;
                return;
              }
              onAction({ t: "react", m, emoji: r.emoji });
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onAction({ t: "who-reacted", m, emoji: r.emoji });
            }}
            onPointerDown={(e) => {
              held.current = false;
              if (e.pointerType === "mouse") return;
              clearTimeout(timer.current);
              timer.current = setTimeout(() => {
                held.current = true;
                onAction({ t: "who-reacted", m, emoji: r.emoji });
              }, 450);
            }}
            onPointerUp={() => clearTimeout(timer.current)}
            onPointerLeave={() => clearTimeout(timer.current)}
            onPointerCancel={() => clearTimeout(timer.current)}
            aria-pressed={on}
            aria-label={`${r.emoji} — ${r.users.length}`}
            title={`${on ? "Reaksiyani olib tashlash" : "Shu reaksiyani qo'yish"} · kimlar qo'ygani — o'ng tugma yoki uzoq bosish`}
            className={cn(
              "reaction-pop relative z-[1] flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2 text-[15px] leading-none shadow-sm transition-transform hover:scale-110 active:scale-95 select-none [-webkit-touch-callout:none]",
              on ? "border-teal-400 bg-teal-50 dark:border-teal-500 dark:bg-teal-500/20" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800",
              isPremiumReaction(r.emoji) && "reaction-premium"
            )}
          >
            {isPremiumReaction(r.emoji) ? <AnimatedSticker id={r.emoji} size={22} className="-my-1" /> : <span>{r.emoji}</span>}
            {r.users.length > 1 && (
              <span key={r.users.length} className="reaction-pop text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {r.users.length}
              </span>
            )}
          </button>
        );
      })}
      {total > 1 && (
        <button
          type="button"
          onClick={() => onAction({ t: "who-reacted", m })}
          aria-label="Kim reaksiya qildi"
          title="Kim reaksiya qildi"
          className="relative z-[1] flex h-7 cursor-pointer items-center rounded-full px-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
        >
          <Eye className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Kim qanday reaksiya qo'ygani: emoji bo'yicha yorliqlar va ismlar ro'yxati */
function ReactionUsersModal({ m, emoji, onClose }: { m: ChatMessageItem; emoji?: string; onClose: () => void }) {
  const [people, setPeople] = useState<ChatReactionPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<string | null>(emoji ?? null);
  const key = m.reactions.map((r) => `${r.emoji}:${r.users.join(",")}`).join("|");
  useEffect(() => {
    let alive = true;
    void getChatReactionUsersAction(m.id).then((r) => {
      if (!alive) return;
      if (r.success) setPeople(r.data);
      else setError(r.error);
    });
    return () => {
      alive = false;
    };
  }, [m.id, key]);
  const emojis = [...new Set((people ?? []).map((p) => p.emoji))];
  const shown = (people ?? []).filter((p) => !tab || p.emoji === tab);
  const face = (e: string, size: number) => (isPremiumReaction(e) ? <AnimatedSticker id={e} size={size} className="-my-1" /> : <span>{e}</span>);
  const tabCls = (on: boolean) =>
    cn(
      "flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-sm font-semibold leading-none",
      on ? "border-teal-400 bg-teal-50 text-teal-700 dark:border-teal-500 dark:bg-teal-500/20 dark:text-teal-200" : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
    );
  return (
    <Modal isOpen onClose={onClose} title="Kim reaksiya qildi" maxWidth="sm">
      {people && emojis.length > 1 && (
        <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
          <button type="button" onClick={() => setTab(null)} className={tabCls(tab === null)}>
            Hammasi <span className="tabular-nums">{people.length}</span>
          </button>
          {emojis.map((e) => (
            <button key={e} type="button" onClick={() => setTab(e)} className={tabCls(tab === e)}>
              {face(e, 18)} <span className="tabular-nums">{people.filter((p) => p.emoji === e).length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
        {!people && !error && <li className="py-3 text-sm text-slate-500">Yuklanmoqda…</li>}
        {error && <li className="py-3 text-sm text-rose-600">{error}</li>}
        {people && shown.length === 0 && <li className="py-3 text-sm text-slate-500">Hali hech kim reaksiya qo&apos;ymagan</li>}
        {shown.map((p) => (
          <li key={`${p.id}:${p.emoji}`} className="flex items-center gap-3 py-2">
            <Initials name={p.name} mentor={p.role === "mentor"} size="sm" />
            <a href={`/u/${p.id}`} className="flex-1 truncate text-sm hover:underline">
              {p.name}
              {p.role === "mentor" && <span className="ml-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400">ustoz</span>}
            </a>
            <span className="text-xl leading-none">{face(p.emoji, 24)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/** Reaksiya qo'yilganda xabar ustidan 5 ta emoji yelpig'ich bo'lib uchib chiqadi */
/** Har bir uchish animatsiyasining raqami (bir xil emoji qayta qo'yilsa ham qaytadan boshlansin) */
let burstSeq = 0;
const BURST = [
  { dx: -34, rot: -24 },
  { dx: -16, rot: -10 },
  { dx: 0, rot: 0 },
  { dx: 16, rot: 10 },
  { dx: 34, rot: 24 },
];
function ReactionBurst({ burst }: { burst: { emoji: string; n: number } }) {
  return (
    <span key={burst.n} aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex justify-center">
      {BURST.map((p, i) => (
        <span
          key={i}
          className="reaction-burst absolute text-2xl"
          style={{ "--dx": `${p.dx}px`, "--rot": `${p.rot}deg`, animationDelay: `${i * 45}ms` } as React.CSSProperties}
        >
          {isPremiumReaction(burst.emoji) ? (i % 2 ? "✨" : (premiumSticker(burst.emoji)?.emoji ?? "✨")) : burst.emoji}
        </span>
      ))}
    </span>
  );
}

function ReactButton({ onOpen }: { onOpen: (x: number, y: number) => void }) {
  return (
    <button
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onOpen(r.left + r.width / 2, r.top);
      }}
      aria-label="Reaksiya qo'yish"
      title="Reaksiya"
      className="mb-1 hidden cursor-pointer rounded-full p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-200 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800 md:block"
    >
      <Smile className="h-4 w-4" />
    </button>
  );
}

function ReplyButton({ onReply }: { onReply: () => void }) {
  return (
    <button
      onClick={onReply}
      aria-label="Javob berish"
      title="Javob berish"
      className="mb-1 hidden cursor-pointer rounded-full p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-200 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800 md:block"
    >
      <Reply className="h-4 w-4" />
    </button>
  );
}

/** Sichqonchasiz/klaviaturadan ham menyu: xabar yonidagi "⋮" (hover/fokusda ko'rinadi) */
function MenuButton({ onOpen }: { onOpen: (x: number, y: number) => void }) {
  return (
    <button
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onOpen(r.left, r.bottom);
      }}
      aria-label="Xabar amallari"
      className="mb-1 cursor-pointer rounded-full p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-200 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800"
    >
      <MoreVertical className="h-4 w-4" />
    </button>
  );
}

/** Xizmat yozuvi: ikonka va kim qilgani (faol fe'llarda — "Ali guruhdan chiqdi"; majhul — "Vali guruhga qo'shildi") */
function systemNoteView(text: string, sender: string): { icon: string; actor: string | null; text: string } {
  if (/^guruhdan chiqdi$/.test(text)) return { icon: "🚪", actor: sender, text };
  if (/guruhga qo'shildi$/.test(text)) return { icon: "👋", actor: null, text };
  if (/guruhdan chiqarildi$/.test(text)) return { icon: "🚫", actor: null, text };
  if (/^guruh nomini/.test(text)) return { icon: "✏️", actor: sender, text };
  if (/admin qilindi$|adminlikdan olindi$/.test(text)) return { icon: "⭐", actor: null, text };
  if (/yoza oladi$/.test(text)) return { icon: /faqat adminlar/.test(text) ? "🔒" : "🔓", actor: null, text: text.replace(/^endi /, "Endi ") };
  return { icon: "ℹ️", actor: sender, text };
}

type PanelTab = "popular" | "premium" | "gif" | string;

function StickerPanel({ load, onPick, onGif, onClose }: { load: () => Promise<{ popular: string[]; premium: boolean }>; onPick: (s: string) => void; onGif: (g: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<PanelTab>("popular");
  const [info, setInfo] = useState<{ popular: string[]; premium: boolean } | null>(null);
  const { toast } = useToast();
  useEffect(() => {
    let alive = true;
    void load().then((d) => alive && setInfo(d));
    return () => {
      alive = false;
    };
  }, [load]);
  const premium = info?.premium ?? false;
  const locked = () => toast.info("Bu IT Xiva Premium uchun — Premium sahifasida oling ✨");
  const tabs: { id: PanelTab; label: string }[] = [
    { id: "popular", label: "🔥 Mashhur" },
    { id: "gif", label: "🎞️ GIF" },
    { id: "premium", label: "✨ Premium" },
    ...STICKER_PACKS.map((p) => ({ id: p.id, label: `${p.items[0]} ${p.title}` })),
  ];
  const popular = (info?.popular ?? []).filter((k) => !isGif(k));
  const popularGifs = (info?.popular ?? []).filter((k) => isGif(k));
  const tile = "flex cursor-pointer items-center justify-center rounded-xl p-1 transition-transform hover:scale-110 hover:bg-slate-100 dark:hover:bg-slate-800";
  const sticker = (s: string) =>
    isPremiumSticker(s) ? (
      <button key={s} type="button" onClick={() => (premium ? onPick(s) : locked())} aria-label="Animatsiyali stiker" className={cn(tile, "relative")}>
        <AnimatedSticker id={s} size={48} />
        {!premium && <span className="absolute right-0 top-0 text-xs">🔒</span>}
      </button>
    ) : (
      <button key={s} type="button" onClick={() => onPick(s)} aria-label={`Stiker ${s}`} className={cn(tile, "text-4xl")}>
        {s}
      </button>
    );
  return (
    <div className="mb-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-1.5 flex items-center gap-1 overflow-x-auto">
        {tabs.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setTab(p.id)}
            className={cn(
              "shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-semibold",
              tab === p.id ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            {p.label}
          </button>
        ))}
        <button type="button" onClick={onClose} aria-label="Yopish" className="ml-auto shrink-0 cursor-pointer rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-56 overflow-y-auto">
        {tab === "popular" && (
          <>
            {popular.length === 0 && popularGifs.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Hali mashhurlar yo&apos;q — birinchi bo&apos;lib yuboring!</p>}
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-8">{popular.map(sticker)}</div>
            {popularGifs.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {popularGifs.map((g) => (
                  <GifTile key={g} id={g} premium={premium} onPick={onGif} locked={locked} />
                ))}
              </div>
            )}
          </>
        )}
        {tab === "premium" && (
          <>
            {!premium && (
              <a href="/premium" className="mb-2 flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-bold text-white">
                <span>✨ Animatsiyali stikerlar — IT Xiva Premium bilan</span>
                <span>Olish →</span>
              </a>
            )}
            <div className="grid grid-cols-5 gap-1 sm:grid-cols-8">{PREMIUM_STICKERS.map((p) => sticker(p.id))}</div>
          </>
        )}
        {tab === "gif" && (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {GIFS.map((g) => (
              <GifTile key={g.id} id={g.id} premium={premium} onPick={onGif} locked={locked} />
            ))}
          </div>
        )}
        {STICKER_PACKS.some((p) => p.id === tab) && <div className="grid grid-cols-6 gap-1 sm:grid-cols-8">{STICKER_PACKS.find((p) => p.id === tab)!.items.map(sticker)}</div>}
      </div>
    </div>
  );
}

function GifTile({ id, premium, onPick, locked }: { id: string; premium: boolean; onPick: (g: string) => void; locked: () => void }) {
  const g = GIFS.find((x) => x.id === id);
  if (!g) return null;
  const lock = g.premium && !premium;
  return (
    <button type="button" onClick={() => (lock ? locked() : onPick(id))} className="relative cursor-pointer overflow-hidden rounded-xl transition-transform hover:scale-[1.03]" aria-label={`GIF ${g.caption}`}>
      <ChatGif id={id} size={96} className="pointer-events-none" />
      {lock && <span className="absolute right-1 top-1 rounded-md bg-black/50 px-1 text-[10px]">🔒</span>}
    </button>
  );
}

function ReportModal({ m, onClose }: { m: ChatMessageItem | null; onClose: () => void }) {
  const { toast } = useToast();
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal isOpen={m !== null} onClose={onClose} title="Ustozga shikoyat" maxWidth="sm">
      {m && (
        <div className="space-y-3">
          <p className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
            <span className="font-bold">{m.senderName}:</span> {preview(m) || "—"}
          </p>
          <textarea
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Nima bo'ldi? (ixtiyoriy)"
            aria-label="Sabab"
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <Button
            variant="danger"
            className="w-full"
            isLoading={busy}
            onClick={async () => {
              setBusy(true);
              const r = await reportChatMessageAction(m.id, why);
              setBusy(false);
              if (!r.success) return toast.error(r.error);
              toast.success("Shikoyat ustozga yuborildi");
              setWhy("");
              onClose();
            }}
          >
            <Flag className="h-4 w-4" /> Yuborish
          </Button>
        </div>
      )}
    </Modal>
  );
}

// ---- Guruh / shaxsiy suhbat sozlamalari ----
function RoomInfo({
  room,
  me,
  role,
  onClose,
  onChanged,
  onLeft,
}: {
  room: ChatRoomItem;
  me: string;
  role: "mentor" | "student";
  onClose: () => void;
  onChanged: () => void;
  onLeft: () => void;
}) {
  const { toast } = useToast();
  const [data, setData] = useState<ChatGroupInfo | null>(null);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    const [r, b] = await Promise.all([getChatMembersAction(room.id), room.kind === "dm" ? getChatBlockedAction() : Promise.resolve(null)]);
    if (!r.success) return toast.error(r.error);
    setData(r.data);
    setName(r.data.name);
    if (b?.success) setBlocked(b.data);
  }, [room.id, room.kind, toast]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const run = async (p: Promise<{ success: boolean; error?: string }>, ok?: string) => {
    const r = await p;
    if (!r.success) return toast.error(r.error ?? "Xato");
    if (ok) toast.success(ok);
    await load();
    onChanged();
  };

  const other = data?.members.find((u) => u.id !== me);
  const isBlocked = other ? blocked.includes(other.id) : false;

  return (
    <Modal isOpen onClose={onClose} title={adding ? "A'zo qo'shish" : room.kind === "dm" ? "Suhbat" : "Guruh sozlamalari"} maxWidth="md">
      {!data && <p className="py-6 text-center text-sm text-slate-500">Yuklanmoqda…</p>}
      {data && adding && (
        <AddMembers
          roomId={room.id}
          exclude={data.members.map((m) => m.id)}
          onDone={async () => {
            setAdding(false);
            await load();
            onChanged();
          }}
        />
      )}
      {data && !adding && room.kind === "dm" && (
        <div className="space-y-3">
          {data.members.map((u) => (
            <div key={u.id} className="flex items-center gap-3">
              <Initials name={u.name} mentor={u.role === "mentor"} size="sm" />
              <span className="flex-1 truncate text-sm font-semibold">{u.name}</span>
              {u.role === "mentor" && <span className="text-xs font-semibold text-amber-600">Ustoz</span>}
            </div>
          ))}
          {other && other.role !== "mentor" && !room.watching && (
            <>
              <Button
                variant={isBlocked ? "secondary" : "outline"}
                className={cn("w-full", !isBlocked && "text-rose-600")}
                onClick={() => void run(setChatBlockAction(other.id, !isBlocked), isBlocked ? "Blokdan chiqarildi" : `${other.name} bloklandi — u sizga yoza olmaydi`)}
              >
                <Ban className="h-4 w-4" /> {isBlocked ? "Blokdan chiqarish" : "Bloklash"}
              </Button>
              <p className="text-xs text-slate-500">Bloklangan odam sizga shaxsiy xabar yoza olmaydi va sizni guruhlarga qo&apos;sha olmaydi.</p>
            </>
          )}
        </div>
      )}
      {data && !adding && room.kind === "custom" && (
        <div className="space-y-4">
          {room.canEditAvatar && (
            <div className="flex items-center gap-3">
              <RoomAvatar room={room} />
              <label className="cursor-pointer rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200">
                {room.avatar ? "Rasmni almashtirish" : "Rasm qo'yish"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    const r = await uploadRoomAvatar(room.id, f);
                    if (!r.ok) return toast.error(r.error);
                    toast.success("Guruh rasmi yangilandi");
                    onChanged();
                  }}
                />
              </label>
              {room.avatar && (
                <button
                  type="button"
                  className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline"
                  onClick={async () => {
                    const r = await uploadRoomAvatar(room.id, null);
                    if (!r.ok) return toast.error(r.error);
                    toast.success("Rasm olib tashlandi");
                    onChanged();
                  }}
                >
                  Olib tashlash
                </button>
              )}
            </div>
          )}
          {data.canManage ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() !== data.name) void run(renameChatGroupAction(room.id, name), "Nom o'zgartirildi");
              }}
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                aria-label="Guruh nomi"
                className="min-h-[40px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
              <Button type="submit" size="sm" variant="secondary" disabled={name.trim().length < 3 || name.trim() === data.name}>
                Saqlash
              </Button>
            </form>
          ) : (
            <p className="text-base font-bold">{data.name}</p>
          )}

          {data.canManage && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <Megaphone className="h-5 w-5 shrink-0 text-teal-600" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">Faqat adminlar yozadi</span>
                <span className="block text-xs text-slate-500">E&apos;lonlar uchun: boshqalar faqat o&apos;qiydi va reaksiya qo&apos;yadi</span>
              </span>
              <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={data.onlyAdmins} onChange={(e) => void run(setChatOnlyAdminsAction(room.id, e.target.checked))} />
            </label>
          )}

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">{data.members.length} a&apos;zo</p>
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
              {data.members.map((u) => (
                <li key={u.id} className={cn("-mx-2 flex items-center gap-3 rounded-xl px-2 py-2", titleRow(u.title))}>
                  <span className={cn("shrink-0", titleRing(u.title))}>
                    <Initials name={u.name} mentor={u.role === "mentor"} size="sm" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm">
                      <a href={`/u/${u.id}`} className="truncate hover:underline">
                        {u.name}
                        {u.id === me && " (siz)"}
                      </a>
                      <TitleTags title={u.title} />
                    </span>
                    {(u.owner || u.admin) && (
                      <span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold", u.owner ? "text-amber-600" : "text-teal-600")}>
                        {u.owner ? <Crown className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                        {u.owner ? "Egasi" : "Admin"}
                      </span>
                    )}
                  </span>
                  {data.isOwner && !u.owner && u.id !== me && (
                    <button
                      onClick={() => void run(setChatAdminAction(room.id, u.id, !u.admin))}
                      title={u.admin ? "Adminlikdan olish" : "Admin qilish"}
                      aria-label={u.admin ? `${u.name}ni adminlikdan olish` : `${u.name}ni admin qilish`}
                      className={cn("cursor-pointer rounded-lg p-2 hover:bg-teal-50 dark:hover:bg-teal-500/10", u.admin ? "text-teal-600" : "text-slate-400")}
                    >
                      <ShieldCheck className="h-4 w-4" />
                    </button>
                  )}
                  {data.canManage && !u.owner && u.id !== me && (!u.admin || data.isOwner) && (
                    <button
                      onClick={() => void run(removeChatMemberAction(room.id, u.id), `${u.name} guruhdan chiqarildi`)}
                      aria-label={`${u.name}ni chiqarish`}
                      title="Guruhdan chiqarish"
                      className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.canManage && (
              <Button variant="secondary" onClick={() => setAdding(true)}>
                <UserPlus className="h-4 w-4" /> A&apos;zo qo&apos;shish
              </Button>
            )}
            {!room.watching && (
              <Button
                variant="outline"
                className="text-rose-600"
                onClick={async () => {
                  const r = await leaveChatGroupAction(room.id);
                  if (!r.success) return toast.error(r.error);
                  onLeft();
                }}
              >
                <LogOut className="h-4 w-4" /> Guruhdan chiqish
              </Button>
            )}
            {(data.isOwner || role === "mentor") && (
              <Button
                variant={confirmDelete ? "danger" : "ghost"}
                className={cn("sm:col-span-2", !confirmDelete && "text-rose-600")}
                onClick={async () => {
                  if (!confirmDelete) return setConfirmDelete(true);
                  const r = await deleteChatGroupAction(room.id);
                  if (!r.success) return toast.error(r.error);
                  toast.success("Guruh o'chirildi");
                  onLeft();
                }}
              >
                <Trash2 className="h-4 w-4" /> {confirmDelete ? "Tasdiqlang: guruh va xabarlar butunlay o'chadi" : "Guruhni o'chirish"}
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function AddMembers({ roomId, exclude, onDone }: { roomId: string; exclude: string[]; onDone: () => void }) {
  const { toast } = useToast();
  const [picked, setPicked] = useState<ChatPerson[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      <PeoplePicker selected={picked} exclude={exclude} onToggle={(p) => setPicked((l) => (l.some((x) => x.id === p.id) ? l.filter((x) => x.id !== p.id) : [...l, p]))} />
      <Button
        className="w-full"
        isLoading={busy}
        disabled={picked.length === 0}
        onClick={async () => {
          setBusy(true);
          const r = await addChatMembersAction(roomId, picked.map((p) => p.id));
          setBusy(false);
          if (!r.success) return toast.error(r.error);
          onDone();
        }}
      >
        Qo&apos;shish ({picked.length})
      </Button>
    </div>
  );
}

/** Shaxsiy suhbatda: suhbatdosh rasmi va ismi uning profiliga olib boradi («ITXiva» tizim suhbatida — oddiy matn) */
function PeerLink({ room, className, children }: { room: ChatRoomItem; className?: string; children: React.ReactNode }) {
  const peer = room.kind === "dm" && !room.watching ? room.peer : null;
  if (!peer || peer.system) return <span className={className}>{children}</span>;
  return (
    <a href={`/u/${peer.id}`} title="Profilni ko'rish" className={cn(className, "cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500")}>
      {children}
    </a>
  );
}
