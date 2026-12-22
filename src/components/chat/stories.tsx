"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AtSign, Camera, Eye, Heart, Images, Loader2, MessageCircle, Plus, RotateCcw, Send, SwitchCamera, Trash2, Volume2, VolumeX, X, Zap } from "lucide-react";
import {
  commentStoryAction,
  deleteStoryAction,
  deleteStoryCommentAction,
  getStoriesAction,
  markStorySeenAction,
  openInstantAction,
  reactStoryAction,
  replyStoryAction,
  storyDetailsAction,
  toggleStoryLikeAction,
  type StoriesFeed,
  type StoryDetails,
  type StoryItem,
  type StoryUser,
} from "@/actions/story.actions";
import type { ChatPerson } from "@/actions/chat.actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { Initials, PeoplePicker } from "./people-picker";
import { ShotGuard } from "./shot-guard";
import { REFRESH_EVENT } from "@/lib/refresh-event";
import { MIC_CONSTRAINTS, enhanceMic } from "@/lib/audio/speech-chain";
import { haptic } from "@/lib/haptics";
import { QUICK_REACTIONS, REACTION_GROUPS, isPremiumReaction, isReaction } from "@/lib/chat/reactions";

// Storislar va instantlar (Premium; rasm yoki video — storis 20 s, instant 10 s gacha).
// Storislar — chat ro'yxati tepasida doirachalar; instantlar — alohida, o'ng o'rtada yarmi ko'rinib turgan kichik kvadrat
// (video — ovozsiz bumerang), to'liq ochilganda boshqalarga bir marta ko'rinadi. Media to'g'ridan-to'g'ri ombordan.
// Ko'rish: rasm 5 s, video — oxirigacha; chap/o'ng tomonni bosib o'tish, bosib turish — pauza.
// Pastda: javob (egasining shaxsiy xabariga boradi), ❤️, izohlar; egasi va ustoz — kim ko'rdi/❤️ bosdi va o'chirish.

const IMAGE_MS = 5000;
const POLL_MS = 90_000;
const VIDEO_MAX_S = { story: 20, instant: 10 } as const;
type Kind = "story" | "instant";
type Audience = "all" | "followers" | "group" | "custom";

function ago(iso: string): string {
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "hozirgina";
  if (m < 60) return `${m} daqiqa oldin`;
  return `${Math.floor(m / 60)} soat oldin`;
}

function videoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    const url = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(v.duration) ? v.duration : 0);
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    v.src = url;
  });
}

type Draft = { kind: Kind; file: File; url: string; video: boolean; duration: number };
type AudienceForm = { audience: Audience; allow: ChatPerson[]; hide: ChatPerson[]; mentions: ChatPerson[]; caption: string };
const MENTIONS_MAX = 10;
const INSTANT_AUD_KEY = "itxiva_instant_aud";
const FACING_KEY = "itxiva_instant_facing";
function readInstantAud(hasGroup: boolean): Audience {
  try {
    const v = localStorage.getItem(INSTANT_AUD_KEY);
    if (v === "followers" || (v === "group" && hasGroup)) return v;
  } catch {}
  return "all";
}

/** Juda kichik oldindan ko'rinish (eni 20 px, ~1 KB): ko'ruvchida media yuklanguncha xira holda darhol chiqadi */
function tinyThumb(src: CanvasImageSource, w: number, h: number): string {
  try {
    const tw = 20;
    const th = Math.max(1, Math.min(40, Math.round((h / w) * tw)));
    const c = document.createElement("canvas");
    c.width = tw;
    c.height = th;
    c.getContext("2d")!.drawImage(src, 0, 0, tw, th);
    const webp = c.toDataURL("image/webp", 0.5);
    const url = webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.5);
    return url.length <= 4000 ? url : "";
  } catch {
    return "";
  }
}

/** Rasm fayli chegarasi: avvalgidek ~80–220 KB, lekin piksellar ko'proq (xira emas) */
const IMG_BUDGET = 220 * 1024;

/**
 * Sifatli kichraytirish: yuqori sifatli silliqlash, manba 2 barobardan katta bo'lsa — bosqichma-bosqich
 * (bir urinishda kichraytirish qirralarni «tishli» va xira qiladi). sx/sy/sw/sh — manbadan kesiladigan qism.
 */
function sharpCanvas(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, w: number, h: number, mirror = false): HTMLCanvasElement {
  let cur: CanvasImageSource = src;
  let [cx, cy, cw, ch] = [sx, sy, sw, sh];
  while (cw / 2 >= w * 1.05 && ch / 2 >= h * 1.05) {
    const t = document.createElement("canvas");
    t.width = Math.round(cw / 2);
    t.height = Math.round(ch / 2);
    const tc = t.getContext("2d")!;
    tc.imageSmoothingEnabled = true;
    tc.imageSmoothingQuality = "high";
    tc.drawImage(cur, cx, cy, cw, ch, 0, 0, t.width, t.height);
    [cur, cx, cy, cw, ch] = [t, 0, 0, t.width, t.height];
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(cur, cx, cy, cw, ch, 0, 0, w, h);
  return c;
}

/** Chegaraga sig'adigan eng yuqori sifat: WEBP (bo'lmasa JPEG) 0.86 dan boshlab pasaytiriladi */
async function encodeBudget(c: HTMLCanvasElement, budget = IMG_BUDGET): Promise<Blob | null> {
  const enc = (type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
  const probe = await enc("image/webp", 0.86);
  const type = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";
  let last = type === "image/webp" ? probe : await enc(type, 0.86);
  for (const q of [0.8, 0.74, 0.68, 0.62, 0.56]) {
    if (!last || last.size <= budget) break;
    last = (await enc(type, q)) ?? last;
  }
  return last;
}

/** Storis rasmi: kichik tomoni 1080 px gacha (uzun tomoni ≤ 1920) — telefon ekranida tiniq, fayl esa avvalgidek kichik */
async function squeeze(file: File): Promise<{ blob: Blob; thumb: string }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 1080 / Math.min(bmp.width, bmp.height), 1920 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k);
    const h = Math.round(bmp.height * k);
    const canvas = sharpCanvas(bmp, 0, 0, bmp.width, bmp.height, w, h);
    bmp.close();
    const thumb = tinyThumb(canvas, w, h);
    return { blob: (await encodeBudget(canvas)) ?? file, thumb };
  } catch {
    return { blob: file, thumb: "" };
  }
}

/** Videoning birinchi kadridan oldindan ko'rinish */
function videoThumb(file: File): Promise<string> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (t: string) => {
      URL.revokeObjectURL(url);
      resolve(t);
    };
    const timer = setTimeout(() => done(""), 4000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onloadeddata = () => (v.currentTime = Math.min(0.2, (v.duration || 1) / 2));
    v.onseeked = () => {
      clearTimeout(timer);
      done(v.videoWidth ? tinyThumb(v, v.videoWidth, v.videoHeight) : "");
    };
    v.onerror = () => {
      clearTimeout(timer);
      done("");
    };
    v.src = url;
  });
}

const MP4_TYPES = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a", "video/mp4"];
/**
 * Katta videoni brauzerning o'zida siqish (kichik tomoni 720 px, ~1,8 Mbit/s, MP4 — iPhone'da ham ochiladi).
 * Telefon videosi odatda 10–30 MB — natija 2–5 MB, hamma uchun bir necha barobar tez ochiladi.
 * Faqat ishonchli bo'lsa: MP4 yozish qo'llansa, ovoz yo'qolmasa, sahifa ochiq tursa va natija kichikroq chiqsa — aks holda asl fayl.
 */
async function shrinkVideo(file: File, maxS: number): Promise<Blob | null> {
  if (file.size < 3 * 1024 * 1024 || typeof MediaRecorder === "undefined" || typeof AudioContext === "undefined") return null;
  const type = MP4_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) return null;
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.playsInline = true;
  v.preload = "auto";
  let ac: AudioContext | null = null;
  let aborted = false;
  const onHide = () => {
    if (document.visibilityState === "hidden") aborted = true;
  };
  document.addEventListener("visibilitychange", onHide);
  try {
    v.src = url;
    await new Promise<void>((ok, bad) => {
      v.onloadedmetadata = () => ok();
      v.onerror = () => bad(new Error("video"));
    });
    const short = Math.min(v.videoWidth, v.videoHeight);
    if (!short) return null;
    const k = Math.min(1, 720 / short);
    const w = Math.round((v.videoWidth * k) / 2) * 2;
    const h = Math.round((v.videoHeight * k) / 2) * 2;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const stream = c.captureStream(30);
    // Ovoz: video karnayga emas, faqat yozuvga ulanadi (foydalanuvchi eshitmaydi)
    ac = new AudioContext();
    await ac.resume().catch(() => {});
    if (ac.state !== "running") return null;
    const dst = ac.createMediaStreamDestination();
    ac.createMediaElementSource(v).connect(dst);
    dst.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_800_000, audioBitsPerSecond: 96_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
    let raf = 0;
    const draw = () => {
      ctx.drawImage(v, 0, 0, w, h);
      raf = requestAnimationFrame(draw);
    };
    ctx.drawImage(v, 0, 0, w, h);
    rec.start(1000);
    await v.play();
    draw();
    await new Promise<void>((r) => {
      v.onended = () => r();
      const t = setInterval(() => (aborted || v.currentTime > maxS + 1) && (clearInterval(t), r()), 250);
      setTimeout(() => (clearInterval(t), r()), (maxS + 4) * 1000);
    });
    cancelAnimationFrame(raf);
    v.pause();
    if (rec.state !== "inactive") rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    if (aborted) return null;
    const out = new Blob(chunks, { type: "video/mp4" });
    if (!out.size || out.size > file.size * 0.8) return null;
    // Tekshiruv: natija ochiladimi
    const ok = await new Promise<boolean>((resolve) => {
      const t = document.createElement("video");
      const u = URL.createObjectURL(out);
      const end = (x: boolean) => (URL.revokeObjectURL(u), resolve(x));
      t.muted = true;
      t.onloadedmetadata = () => end(t.videoWidth > 0);
      t.onerror = () => end(false);
      setTimeout(() => end(false), 4000);
      t.src = u;
    });
    return ok ? out : null;
  } catch {
    return null;
  } finally {
    document.removeEventListener("visibilitychange", onHide);
    void ac?.close().catch(() => {});
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  }
}

/** Joylash: fayl serverdan o'tmaydi — imzolangan havola, omborga to'g'ridan-to'g'ri, keyin yozuv */
async function publish(d: Draft, f: AudienceForm): Promise<string | null> {
  const aud = { audience: f.audience, allow: f.allow.map((p) => p.id), hide: f.hide.map((p) => p.id), mentions: f.mentions.map((p) => p.id) };
  let body: Blob = d.file;
  let type = d.file.type || "video/mp4";
  let thumb = "";
  if (d.video) {
    const [small, t] = await Promise.all([shrinkVideo(d.file, VIDEO_MAX_S[d.kind]), videoThumb(d.file)]);
    thumb = t;
    if (small) {
      body = small;
      type = "video/mp4";
    }
  } else {
    const r = await squeeze(d.file);
    body = r.blob;
    type = body.type || "image/jpeg";
    thumb = r.thumb;
  }
  return (await upload(body, type, { kind: d.kind, contentType: type, duration: d.duration, caption: f.caption, thumb, ...aud })).error ?? null;
}

/** Instant kamerasidan olingan kadr yoki video */
type Shot = { blob: Blob; thumb: string; audience: Audience; duration: number };
/** Instant: kameradan — oynasiz, darhol (oxirgi tanlangan auditoriya bilan) */
function publishShot(x: Shot): Promise<{ id?: string; error?: string }> {
  const type = (x.blob.type || "image/jpeg").split(";")[0];
  return upload(x.blob, type, { kind: "instant", contentType: type, duration: x.duration, caption: "", thumb: x.thumb, audience: x.audience, allow: [], hide: [], mentions: [] });
}

async function upload(body: Blob, type: string, base: Record<string, unknown>): Promise<{ id?: string; error?: string }> {
  const call = async (extra: object) => {
    const r = await fetch("/api/stories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, ...extra }) });
    return (await r.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: { uploadUrl: string; key: string } };
  };
  const signed = await call({ action: "sign", size: body.size });
  if (!signed.success || !signed.data) return { error: signed.error || "Yuklab bo'lmadi" };
  const put = await fetch(signed.data.uploadUrl, { method: "PUT", headers: { "Content-Type": type }, body }).catch(() => null);
  if (!put?.ok) return { error: "Faylni yuklab bo'lmadi — internetni tekshiring" };
  const made = (await call({ action: "create", key: signed.data.key })) as { success?: boolean; error?: string; data?: { id?: string } };
  return made.success ? { id: made.data?.id } : { error: made.error || "Yuklab bo'lmadi" };
}

// Storislar tasmasi — butun sahifa uchun bitta (chat ro'yxati va o'ng o'rtadagi instant bir so'rovni bo'lishadi);
// ustozning «Kuzatuv» rejimi uchun alohida (unga tegishli bo'lmaganlari ham, nazorat uchun):
// sahifa ko'rinib turganda 90 s da bir, tepadan tortib yangilanganda va oynaga qaytilganda (20 s dan oldin emas).
type FeedStore = { feed: StoriesFeed | null; at: number; busy: boolean; subs: Set<() => void>; stop: null | (() => void) };
const newStore = (): FeedStore => ({ feed: null, at: 0, busy: false, subs: new Set(), stop: null });
/** Oddiy tasma va ustozning «Kuzatuv» tasmasi — alohida */
const stores = { main: newStore(), watch: newStore() };
function loadFeed(mode: keyof typeof stores, force = false) {
  const st = stores[mode];
  if (st.busy || (!force && Date.now() - st.at < 20_000)) return;
  st.busy = true;
  void getStoriesAction({ watch: mode === "watch" })
    .then((r) => {
      if (!r.success) return;
      st.feed = r.data;
      st.at = Date.now();
      st.subs.forEach((f) => f());
      prefetch(r.data);
    })
    .finally(() => (st.busy = false));
}

/** Tasma kelgach, bo'sh paytda: birinchi 4 odamning ko'rilmagan birinchi storis rasmi oldindan yuklanadi (bosilganda darhol ochiladi) */
const prefetched = new Set<string>();
function prefetch(feed: StoriesFeed) {
  const run = () => {
    for (const u of feed.users.filter((x) => !x.mine && x.unseen).slice(0, 4)) {
      const it = u.items.find((i) => !i.seen && i.kind === "story" && i.media === "image");
      if (!it || prefetched.has(it.id)) continue;
      prefetched.add(it.id);
      const img = new Image();
      img.decoding = "async";
      img.fetchPriority = "low";
      img.src = it.src;
    }
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}

function subscriber(mode: keyof typeof stores) {
  return (cb: () => void) => {
    const st = stores[mode];
    st.subs.add(cb);
    if (!st.stop) {
      const tick = () => document.visibilityState === "visible" && loadFeed(mode);
      const pulled = () => loadFeed(mode, true);
      const id = setInterval(tick, POLL_MS);
      document.addEventListener("visibilitychange", tick);
      window.addEventListener(REFRESH_EVENT, pulled);
      st.stop = () => {
        clearInterval(id);
        document.removeEventListener("visibilitychange", tick);
        window.removeEventListener(REFRESH_EVENT, pulled);
      };
      tick();
    }
    return () => {
      st.subs.delete(cb);
      if (st.subs.size === 0) {
        st.stop?.();
        st.stop = null;
      }
    };
  };
}
const subscribeMain = subscriber("main");
const subscribeWatch = subscriber("watch");
function useFeed(watch: boolean) {
  const mode = watch ? "watch" : "main";
  const feed = useSyncExternalStore(watch ? subscribeWatch : subscribeMain, () => stores[mode].feed, () => null);
  const reload = useCallback(() => loadFeed(mode, true), [mode]);
  return [feed, reload] as const;
}

/** Faqat shu turdagi elementlar bilan foydalanuvchilar */
const only = (users: StoryUser[], kind: Kind) =>
  users
    .map((u) => {
      const items = u.items.filter((i) => i.kind === kind);
      return { ...u, items, unseen: items.some((i) => !i.seen) };
    })
    .filter((u) => u.items.length > 0);

export function StoriesBar({ watch = false }: { watch?: boolean }) {
  const { toast } = useToast();
  const [feed, reload] = useFeed(watch);
  const [uploading, setUploading] = useState(0);
  /** Ko'rish: storislar, boshqalarning instantlari yoki o'zimning instantlarim (galereya); n — har ochilishda yangi */
  const [view, setView] = useState<{ users: StoryUser[]; start: number; item?: number; mode: "story" | "instant" | "mine"; n: number } | null>(null);
  /** O'zimning instantlarim (galereya) ochiq */
  const [galleryOpen, setGalleryOpen] = useState(false);
  const openView = (users: StoryUser[], start: number, mode: "story" | "instant" | "mine", item?: number) => setView((v) => ({ users, start, item, mode, n: (v?.n ?? 0) + 1 }));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [shooting, setShooting] = useState(false);
  // Vaqtincha yashirish (kvadratchani o'ngga surish) — shu qurilmada 24 soatga
  const [snoozeUntil, setSnoozeUntil] = useState(() => {
    try {
      return typeof window === "undefined" ? 0 : Number(localStorage.getItem(SNOOZE_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const [now] = useState(() => Date.now());
  const snoozed = snoozeUntil > now;
  const snooze = (until: number) => {
    setSnoozeUntil(until);
    try {
      if (until) localStorage.setItem(SNOOZE_KEY, String(until));
      else localStorage.removeItem(SNOOZE_KEY);
    } catch {}
  };
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  if (!feed) return null;
  const stories = only(feed.users, "story");
  const instants = only(feed.users, "instant");
  // Kvadratda — faqat boshqalarniki va hali ko'rilmaganlari (instant bir marta ko'riladi; kuzatuvda — hammasi)
  const toWatch = instants
    .filter((u) => !u.mine)
    .map((u) => (watch ? u : { ...u, items: u.items.filter((i) => !i.seen) }))
    .filter((u) => u.items.length > 0);
  const myInstants = instants.find((u) => u.mine) ?? null;
  const mine = stories.find((u) => u.mine) ?? null;
  const others = stories.filter((u) => !u.mine);
  if (!feed.canPost && others.length === 0 && instants.length === 0) return null;
  if (watch && others.length === 0 && instants.length === 0) return <p className="text-xs text-slate-400">👁 Kuzatuv: hozircha storis yo&apos;q</p>;

  const pick = async (file: File | undefined, kind: Kind) => {
    if (!file) return;
    const video = file.type.startsWith("video/");
    if (!video && !file.type.startsWith("image/")) return toast.error("Faqat rasm yoki video");
    let duration = 0;
    if (video) {
      duration = await videoDuration(file);
      if (!duration) return toast.error("Videoni o'qib bo'lmadi (MP4, WEBM yoki MOV)");
      if (duration > VIDEO_MAX_S[kind] + 0.5) return toast.error(`${kind === "instant" ? "Instant" : "Storis"} videosi ${VIDEO_MAX_S[kind]} soniyadan oshmasin`);
    }
    const d: Draft = { kind, file, url: URL.createObjectURL(file), video, duration };
    // Instant — oynasiz: darhol yuklanadi (Instagram'dagidek)
    if (kind === "instant") return send(d, { audience: readInstantAud(feed.hasGroup), allow: [], hide: [], mentions: [], caption: "" });
    setDraft(d);
  };
  /** Fonda yuklash: oyna darhol yopiladi, tugagach tasma yangilanadi */
  const track = (kind: Kind, job: Promise<string | null>, done?: () => void) => {
    setUploading((n) => n + 1);
    if (kind === "instant") toast.info("⚡ Instant yuborilmoqda…");
    void job.then((e) => {
      done?.();
      setUploading((n) => n - 1);
      if (e) return toast.error(e);
      toast.success(kind === "instant" ? "⚡ Instant joylandi" : "Storis joylandi");
      reload();
    });
  };
  const send = (d: Draft, f: AudienceForm) => track(d.kind, publish(d, f), () => URL.revokeObjectURL(d.url));
  const ring = (u: StoryUser) => (u.unseen ? "bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-violet-600" : "bg-slate-300 dark:bg-slate-600");
  const canPost = feed.canPost && !watch;
  const showBar = canPost || others.length > 0;

  return (
    <>
      {showBar && (
      <div className="-mx-1 flex gap-3 overflow-x-auto overflow-y-hidden px-1 py-0.5 [scrollbar-width:none]" aria-label="Storislar">
        {canPost && (
          <div className="relative flex w-14 shrink-0 flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (mine) openView(stories, 0, "story");
                else gallery.current?.click();
              }}
              aria-label={mine ? "Mening storisim" : "Storis qo'shish"}
              className={cn("relative grid h-14 w-14 cursor-pointer place-items-center rounded-full p-[2px]", mine ? ring(mine) : "bg-slate-200 dark:bg-slate-700", uploading > 0 && "animate-pulse")}
            >
              <span className="grid h-full w-full place-items-center rounded-full bg-white dark:bg-slate-900">
                <Initials name="Siz" size="sm" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => gallery.current?.click()}
              aria-label="Storis qo'shish"
              className="absolute right-0 top-9 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-teal-600 text-white ring-2 ring-white dark:ring-slate-900"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <span className="w-full truncate text-center text-[10px] leading-tight text-slate-500">{uploading > 0 ? "Yuklanmoqda…" : "Siz"}</span>
          </div>
        )}
        {others.map((u) => (
          <button key={u.userId} type="button" onClick={() => openView(stories, stories.indexOf(u), "story")} className="flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1" aria-label={`${u.name} storisi`}>
            <span className={cn("relative grid h-14 w-14 place-items-center rounded-full p-[2px]", ring(u))}>
              <span className="grid h-full w-full place-items-center rounded-full bg-white dark:bg-slate-900">
                <Initials name={u.name} mentor={u.role === "mentor"} size="sm" />
              </span>
              {u.items.every((i) => i.watch) && (
                <span title="Sizga qo'yilmagan — nazorat uchun ko'rinadi" className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-slate-800 text-[10px] ring-2 ring-white dark:ring-slate-900">👁</span>
              )}
            </span>
            <span className={cn("w-full truncate text-center text-[10px] leading-tight", u.unseen ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500")}>{u.name.split(" ")[0]}</span>
          </button>
        ))}
      </div>
      )}

      {/* Instant — storislardan alohida, faqat o'ng o'rtada: ko'rish va qo'yish shu yerda */}
      {!view && !shooting && !galleryOpen && !snoozed && (canPost || (toWatch.length > 0 && !feed.instantsHidden)) && (
        <InstantDock
          users={feed.instantsHidden ? [] : toWatch}
          canPost={canPost}
          busy={uploading > 0}
          onOpen={() => openView(toWatch, 0, "instant")}
          onShoot={() => setShooting(true)}
          onSnooze={() => {
            snooze(Date.now() + SNOOZE_MS);
            toast.info(
              <span className="flex items-center gap-2">
                Instantlar 24 soatga yashirildi
                <button type="button" onClick={() => snooze(0)} className="cursor-pointer font-bold underline">
                  Qaytarish
                </button>
              </span>
            );
          }}
        />
      )}

      <input
        ref={gallery}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          void pick(f, "story");
        }}
      />
      <input
        ref={camera}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          void pick(f, "instant");
        }}
      />

      {view && (
        <StoryViewer
          key={view.n}
          users={view.users}
          start={view.start}
          startItem={view.item}
          isMentor={feed.isMentor}
          onClose={() => {
            // Galereyadan ochilgan bo'lsa — galereyaga qaytadi
            if (view.mode === "mine") setGalleryOpen(true);
            setView(null);
            reload();
          }}
          // Boshqalarning instantlari tugadi (ko'rilmagani qolmadi) — darhol instant qo'yish joyi (kamera) ochiladi
          onEnd={
            view.mode === "instant" && canPost
              ? () => {
                  setView(null);
                  setShooting(true);
                  reload();
                }
              : undefined
          }
          onShoot={
            view.mode !== "story" && canPost
              ? () => {
                  setView(null);
                  setShooting(true);
                  reload();
                }
              : undefined
          }
          onMine={
            view.mode === "instant" && myInstants
              ? () => {
                  setView(null);
                  setGalleryOpen(true);
                }
              : undefined
          }
          mineCount={myInstants?.items.length ?? 0}
        />
      )}
      {galleryOpen && !view && (
        <MyInstants
          items={myInstants?.items ?? []}
          canPost={canPost}
          onOpen={(i) => {
            if (!myInstants) return;
            setGalleryOpen(false);
            openView([myInstants], 0, "mine", i);
          }}
          onShoot={() => {
            setGalleryOpen(false);
            setShooting(true);
          }}
          onClose={() => setGalleryOpen(false)}
        />
      )}
      {draft && (
        <Composer
          draft={draft}
          hasGroup={feed.hasGroup}
          onClose={() => {
            URL.revokeObjectURL(draft.url);
            setDraft(null);
          }}
          onSubmit={(f) => {
            const d = draft;
            setDraft(null);
            send(d, f);
          }}
        />
      )}
      {shooting && (
        <InstantCamera
          hasGroup={feed.hasGroup}
          mineCount={myInstants?.items.length ?? 0}
          onMine={() => {
            setShooting(false);
            setGalleryOpen(true);
          }}
          onClose={() => setShooting(false)}
          onPickFile={() => {
            setShooting(false);
            camera.current?.click();
          }}
          onSent={reload}
        />
      )}
    </>
  );
}

const DOCK_PX = 64;
const SNOOZE_KEY = "itxiva_instant_snooze";
const SNOOZE_MS = 24 * 3600_000;

// Tezkor reaksiyalar: 5 ta — sukut bo'yicha mashhurlari, keyin shu foydalanuvchi ko'p bosganlari birinchi (faqat brauzerda saqlanadi)
const QUICK_DEFAULT = ["❤️", "🔥", "😂", "😍", "👏", "😮"];
const USE_KEY = "itxiva_story_reacts";
function readUse(): Record<string, number> {
  try {
    return JSON.parse(window.localStorage.getItem(USE_KEY) || "{}") as Record<string, number>;
  } catch {
    return {};
  }
}
function quickPick(n: number): string[] {
  const use = readUse();
  const top = Object.entries(use)
    .sort((a, b) => b[1] - a[1])
    .map(([e]) => e)
    .filter((e) => isReaction(e) && !isPremiumReaction(e));
  return [...new Set([...top, ...QUICK_DEFAULT])].slice(0, n);
}
function countUse(e: string) {
  try {
    const use = readUse();
    use[e] = (use[e] ?? 0) + 1;
    window.localStorage.setItem(USE_KEY, JSON.stringify(use));
  } catch {}
}
const MORE_REACTIONS = [...new Set([...QUICK_REACTIONS, ...REACTION_GROUPS.flatMap((g) => g.emojis)])];

/** Instant kvadrati — kamerada ham, ko'rishda ham bir xil o'lcham va joy (tepadan 4.5rem) */
/** Ko'rishda yaqinlashtirish chegarasi */
const VIEW_ZOOM_MAX = 4;
/** Kamera yaqinlashtirishi: raqamli — 4× gacha (sifat saqlanadi), apparat — 8× gacha */
const CAM_ZOOM_MAX = 4;
const CAM_ZOOM_HW_MAX = 8;
const ZOOM_STEPS = [1, 2, 3];
/** «1× → 2× → 3× → 1×» (oraliq qiymatdan — keyingi pog'onaga) */
function nextZoomStep(z: number, max: number): number {
  const steps = ZOOM_STEPS.filter((s) => s <= max);
  return steps.find((s) => s > z + 0.05) ?? 1;
}
/** Raqamli zoom bilan video: kameradan markaziy kvadrat kanvasga chiziladi (yozish paytida zoom o'zgarsa ham) */
function zoomCanvasStream(v: HTMLVideoElement | null): { stream: MediaStream; zoom: () => number; stop: () => void } | null {
  if (!v || !v.videoWidth) return null;
  const c = document.createElement("canvas");
  if (typeof c.captureStream !== "function") return null;
  const out = Math.min(720, Math.min(v.videoWidth, v.videoHeight));
  c.width = out;
  c.height = out;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const res = { stream: c.captureStream(30), zoom: () => 1, stop: () => {} };
  let alive = true;
  const draw = () => {
    if (!alive) return;
    const side = Math.min(v.videoWidth, v.videoHeight) / Math.max(1, res.zoom());
    ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, out, out);
  };
  // rAF fon rejimida to'xtaydi — taymer bilan (30 kadr/s)
  const t = setInterval(draw, 33);
  draw();
  res.stop = () => {
    alive = false;
    clearInterval(t);
    res.stream.getTracks().forEach((x) => x.stop());
  };
  return res;
}

const INSTANT_BOX = "relative mx-auto mt-[4.5rem] aspect-square w-[min(calc(100%-2rem),21rem,46dvh)] flex-none overflow-hidden rounded-[28px] bg-slate-900 ring-1 ring-white/10";

/**
 * Instant — faqat shu yerda (o'ng o'rtada): ko'riladigan boshqalarning instanti bo'lsa — kichik kvadrat (yarmi ekran chetidan
 * tashqarida, bosilsa ochiladi, bir marta), bo'lmasa — xuddi shunday «+» (instant qo'yish). O'zimniki bu kvadratda chiqmaydi —
 * u ko'rish oynasi va kameraning tepasidagi 🖼 (galereya) orqali. O'ngga surish — 24 soatga yashirish.
 */
function InstantDock({
  users,
  canPost,
  busy,
  onOpen,
  onShoot,
  onSnooze,
}: {
  users: StoryUser[];
  canPost: boolean;
  busy: boolean;
  onOpen: () => void;
  onShoot: () => void;
  onSnooze: () => void;
}) {
  const drag = useRef<{ x: number; id: number } | null>(null);
  const swiped = useRef(false);
  const [dx, setDx] = useState(0);
  const first = users[0] ?? null;
  const item = first ? first.items.find((i) => !i.seen) ?? first.items[0] : null;
  const total = users.reduce((n, u) => n + u.items.length, 0);
  const fresh = users.some((u) => u.unseen);
  const tap = (fn: () => void) => () => {
    if (swiped.current) return void (swiped.current = false);
    fn();
  };
  return (
    <div
      className="fixed right-0 top-1/2 z-[44] flex -translate-y-1/2 touch-pan-y flex-col items-end gap-2"
      style={dx ? { transform: `translate(${dx}px, -50%)`, opacity: Math.max(0.2, 1 - dx / 120) } : undefined}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, id: e.pointerId };
        swiped.current = false;
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const v = Math.max(0, e.clientX - d.x);
        if (v > 8) swiped.current = true;
        setDx(v);
      }}
      onPointerUp={() => {
        const far = dx > 50;
        drag.current = null;
        setDx(0);
        if (far) onSnooze();
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDx(0);
      }}
    >
      {first && item ? (
        <button
          type="button"
          onClick={tap(onOpen)}
          aria-label={`Instant — ${first.name}${total > 1 ? `, jami ${total} ta` : ""}`}
          title={`${first.name} — instant`}
          className="relative translate-x-1/2 cursor-pointer transition-transform duration-300 ease-out hover:translate-x-[30%] focus-visible:translate-x-[30%]"
          style={{ width: DOCK_PX, height: DOCK_PX }}
        >
          {total > 1 && <span aria-hidden className="absolute inset-0 -rotate-[10deg] rounded-2xl bg-fuchsia-400/70 shadow-md" />}
          {total > 2 && <span aria-hidden className="absolute inset-0 rotate-[8deg] rounded-2xl bg-amber-300/80 shadow-md" />}
          <span className={cn("relative block h-full w-full rounded-2xl p-[2px] shadow-lg shadow-black/25", fresh ? "bg-gradient-to-br from-amber-400 via-fuchsia-500 to-violet-600" : "bg-white/90 dark:bg-slate-700")}>
            <span className="relative block h-full w-full overflow-hidden rounded-[14px] bg-gradient-to-br from-slate-700 to-slate-900">
              {item.thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.thumb} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover blur-md" />
              )}
              {!item.src ? (
                // Boshqaning instanti: ochilmaguncha faqat xira — bir marta ko'riladi
                <span className="absolute inset-0 grid place-items-center bg-black/20">
                  <Zap className="h-6 w-6 fill-white text-white drop-shadow" />
                </span>
              ) : item.media === "video" ? (
                <Boomerang key={item.id} src={item.src} size={DOCK_PX} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.src} alt="" draggable={false} decoding="async" className="relative h-full w-full object-cover" />
              )}
            </span>
          </span>
          {total > 1 && (
            <span className="absolute -left-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-fuchsia-600 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">{total}</span>
          )}
        </button>
      ) : canPost ? (
        // Ko'riladigan instant yo'q — xuddi shu kvadrat o'rnida «+» (instant qo'yish)
        <button
          type="button"
          onClick={tap(onShoot)}
          aria-label="Instant qo'shish"
          title="Instant qo'shish"
          className={cn("relative translate-x-1/2 cursor-pointer transition-transform duration-300 ease-out hover:translate-x-[30%] focus-visible:translate-x-[30%]", busy && "animate-pulse")}
          style={{ width: DOCK_PX, height: DOCK_PX }}
        >
          <span className="relative block h-full w-full rounded-2xl bg-gradient-to-br from-amber-400 via-fuchsia-500 to-violet-600 p-[2px] shadow-lg shadow-black/25">
            <span className="grid h-full w-full place-items-center rounded-[14px] bg-white/95 pr-8 dark:bg-slate-900/95">
              <Plus className="h-6 w-6 text-fuchsia-600 dark:text-fuchsia-400" strokeWidth={2.5} />
            </span>
          </span>
        </button>
      ) : null}
    </div>
  );
}

/**
 * Instant kamerasi (Instagram Instants kabi): sayt ichida ochiladi, faqat jonli kamera (galereyadan emas).
 * Bosish — rasm, bosib turish — video (10 s gacha, qo'yib yuborilganda yuboriladi). Darhol yuboriladi — tahrir, izoh yo'q;
 * shutter ostida bir necha soniya «Bekor qilish» chiqadi. Kamera yopilmaydi — ketma-ket yuborish mumkin.
 * «Kim ko'radi» shutterdan oldin tanlanadi va eslab qolinadi. Kamera ishlamasa — telefonning o'z kamerasi.
 */
const UNDO_S = 5;
const SHOT_VIDEO_TYPES = [...MP4_TYPES, "video/webm;codecs=vp8,opus", "video/webm"];
type Sent = { key: number; video: boolean; state: "busy" | "done" | "undone" | "error"; id?: string; error?: string };

function InstantCamera({
  hasGroup,
  mineCount,
  onClose,
  onMine,
  onPickFile,
  onSent,
}: {
  hasGroup: boolean;
  /** O'zimning instantlarim soni — tepada galereya tugmasi */
  mineCount: number;
  onClose: () => void;
  onMine: () => void;
  onPickFile: () => void;
  onSent: () => void;
}) {
  const { toast } = useToast();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">(() => {
    try {
      return localStorage.getItem(FACING_KEY) === "environment" ? "environment" : "user";
    } catch {
      return "user";
    }
  });
  const [aud, setAud] = useState<Audience>(() => readInstantAud(hasGroup));
  const [live, setLive] = useState<"wait" | "on" | "fail">(() => (typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function" ? "wait" : "fail"));
  const [recording, setRecording] = useState<number | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  /** «Bekor qilish» uchun qolgan soniyalar */
  const [undoLeft, setUndoLeft] = useState(0);
  const undoneKeys = useRef(new Set<number>());
  const rec = useRef<{ mr: MediaRecorder; chunks: Blob[]; start: number; thumb: string; close: () => void; timer: ReturnType<typeof setInterval> } | null>(null);
  const swipe = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const [dy, setDy] = useState(0);
  /** Yaqinlashtirish: kamera qo'llasa — haqiqiy (optik/apparat) zoom, aks holda markazdan kesib (raqamli) */
  const [zoom, setZoomState] = useState(1);
  const zoomRef = useRef(1);
  const [zoomMax, setZoomMax] = useState(CAM_ZOOM_MAX);
  const hwZoom = useRef<{ min: number; max: number } | null>(null);
  /** Render uchun: apparat zoom'i bormi (ref render paytida o'qilmaydi) */
  const [hwOn, setHwOn] = useState(false);
  const zoomRaf = useRef(0);
  const setZoom = (z: number) => {
    const v = Math.min(zoomMax, Math.max(1, Math.round(z * 20) / 20));
    zoomRef.current = v;
    setZoomState(v);
    const hw = hwZoom.current;
    const track = stream.current?.getVideoTracks()[0];
    if (!hw || !track) return;
    cancelAnimationFrame(zoomRaf.current);
    zoomRaf.current = requestAnimationFrame(() => {
      void track.applyConstraints({ advanced: [{ zoom: Math.min(hw.max, hw.min * v) } as MediaTrackConstraintSet] }).catch(() => {});
    });
  };
  /** Ikki barmoq: boshlang'ich masofa va zoom */
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);

  useEffect(() => {
    if (typeof navigator.mediaDevices?.getUserMedia !== "function") return;
    let off = false;
    const video0 = { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } };
    // Kamera va mikrofon birga (video uchun); mikrofonga ruxsat bo'lmasa — faqat kamera
    navigator.mediaDevices
      .getUserMedia({ video: video0, audio: MIC_CONSTRAINTS })
      .catch(() => navigator.mediaDevices.getUserMedia({ video: video0, audio: false }))
      .then((st) => {
        if (off) return st.getTracks().forEach((t) => t.stop());
        stream.current = st;
        const v = video.current;
        if (v) {
          v.srcObject = new MediaStream(st.getVideoTracks());
          void v.play().catch(() => {});
        }
        // Kamera apparat zoom'ini qo'llaydimi (Android Chrome — ha; iPhone Safari — odatda yo'q)
        const cap = (st.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as { zoom?: { min: number; max: number } };
        hwZoom.current = cap.zoom && cap.zoom.max > cap.zoom.min ? { min: Math.max(cap.zoom.min, 0.1), max: cap.zoom.max } : null;
        setZoomMax(hwZoom.current ? Math.min(CAM_ZOOM_HW_MAX, hwZoom.current.max / hwZoom.current.min) : CAM_ZOOM_MAX);
        setHwOn(Boolean(hwZoom.current));
        zoomRef.current = 1;
        setZoomState(1);
        setLive("on");
      })
      .catch(() => !off && setLive("fail"));
    return () => {
      off = true;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    };
  }, [facing]);

  // «Bekor qilish» sanog'i
  useEffect(() => {
    if (undoLeft <= 0) return;
    const t = setTimeout(() => setUndoLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [undoLeft]);

  /** Kadr — ekrandagi kvadrat qanday ko'rinsa, shunday (markazdan kvadrat kesiladi; old kamera — ko'zgu) */
  const frame = (maxSide: number) => {
    const v = video.current;
    if (!v || !v.videoWidth) return null;
    // Raqamli zoom: markazdan kichikroq kvadrat (apparat zoom'ida kadrning o'zi yaqinlashgan)
    const side = Math.min(v.videoWidth, v.videoHeight) / (hwZoom.current ? 1 : zoomRef.current);
    const out = Math.round(Math.min(side, maxSide));
    const c = sharpCanvas(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, out, out, facing === "user");
    return { c, w: out, h: out };
  };

  const deliver = (blob: Blob, thumb: string, duration: number) => {
    const key = Date.now();
    const video = duration > 0;
    setSent({ key, video, state: "busy" });
    setUndoLeft(UNDO_S);
    haptic([20]);
    void publishShot({ blob, thumb, audience: aud, duration }).then(async (r) => {
      const undone = undoneKeys.current.has(key);
      setSent((x) => (x?.key !== key ? x : r.error ? { ...x, state: "error", error: r.error } : { ...x, state: undone ? "undone" : "done", id: r.id }));
      // «Bekor qilish» yuklanish tugamasdan bosilgan bo'lsa — endi o'chiriladi
      if (undone && r.id) await deleteStoryAction(r.id);
      if (r.error) toast.error(r.error);
      else if (!undone) onSent();
    });
  };

  const undo = async () => {
    const x = sent;
    if (!x || x.state === "undone" || x.state === "error") return;
    undoneKeys.current.add(x.key);
    setUndoLeft(0);
    setSent({ ...x, state: "undone" });
    if (x.id) {
      const r = await deleteStoryAction(x.id);
      if (!r.success) toast.error(r.error);
      onSent();
    }
  };

  const shoot = () => {
    const f = frame(1080);
    if (!f) return;
    const thumb = tinyThumb(f.c, f.w, f.h);
    void encodeBudget(f.c).then((b) => b && deliver(b, thumb, 0));
  };

  const startVideo = async () => {
    const st = stream.current;
    const type = typeof MediaRecorder === "undefined" ? undefined : SHOT_VIDEO_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!st || !type) return toast.error("Brauzeringiz video yozishni qo'llamaydi — bosing, rasm olinadi");
    const first = frame(320);
    const thumb = first ? tinyThumb(first.c, first.w, first.h) : "";
    const clean = await enhanceMic(st);
    // Raqamli zoom (apparat zoom'i yo'q): video kvadrat kanvasdan yoziladi — yozish paytida ham yaqinlashtirsa bo'ladi
    const canvasVideo = !hwZoom.current ? zoomCanvasStream(video.current) : null;
    const mr = new MediaRecorder(new MediaStream([...(canvasVideo ? canvasVideo.stream.getVideoTracks() : st.getVideoTracks()), ...clean.stream.getAudioTracks()]), {
      mimeType: type,
      videoBitsPerSecond: 2_000_000,
      audioBitsPerSecond: 96_000,
    });
    if (canvasVideo) canvasVideo.zoom = () => zoomRef.current;
    const r: NonNullable<typeof rec.current> = {
      mr,
      chunks: [],
      start: Date.now(),
      thumb,
      close: () => {
        clean.close();
        canvasVideo?.stop();
      },
      timer: undefined as unknown as ReturnType<typeof setInterval>,
    };
    r.timer = setInterval(() => {
      const sec = (Date.now() - r.start) / 1000;
      setRecording(sec);
      if (sec >= VIDEO_MAX_S.instant && mr.state === "recording") mr.stop();
    }, 100);
    mr.ondataavailable = (e) => e.data.size && r.chunks.push(e.data);
    mr.onstop = () => {
      clearInterval(r.timer);
      r.close();
      rec.current = null;
      setRecording(null);
      const duration = Math.min(VIDEO_MAX_S.instant, Math.round(((Date.now() - r.start) / 1000) * 10) / 10);
      if (duration < 1) return toast.info("Juda qisqa — video uchun bosib turing");
      deliver(new Blob(r.chunks, { type: type.split(";")[0] }), r.thumb, duration);
    };
    rec.current = r;
    mr.start(500);
    setRecording(0);
    haptic([25]);
  };

  // Shutter: qisqa bosish — rasm; bosib turish — video, qo'yib yuborilganda yuboriladi
  const press = useRef<{ timer?: ReturnType<typeof setTimeout>; long: boolean; up: boolean; y: number; z: number }>({ long: false, up: false, y: 0, z: 1 });
  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (live !== "on" || rec.current) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    press.current = { long: false, up: false, y: e.clientY, z: zoomRef.current };
    press.current.timer = setTimeout(() => {
      press.current.long = true;
      void startVideo().then(() => {
        // Ruxsat/tayyorlanish paytida qo'yib yuborilgan bo'lsa
        if (press.current.up && rec.current?.mr.state === "recording") rec.current.mr.stop();
      });
    }, 300);
  };
  const onUp = () => {
    clearTimeout(press.current.timer);
    press.current.up = true;
    if (!press.current.long) return shoot();
    if (rec.current?.mr.state === "recording") rec.current.mr.stop();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // Yopilganda yozilayotgan video to'xtatiladi
  useEffect(
    () => () => {
      const r = rec.current;
      if (r) {
        r.mr.onstop = null;
        clearInterval(r.timer);
        if (r.mr.state === "recording") r.mr.stop();
        r.close();
      }
    },
    []
  );

  const opts: { id: Audience; label: string }[] = [
    { id: "all", label: "Hammaga" },
    { id: "followers", label: "Obunachilarga" },
    ...(hasGroup ? [{ id: "group" as const, label: "Guruhimga" }] : []),
  ];
  const pickAud = (n: Audience) => {
    setAud(n);
    try {
      localStorage.setItem(INSTANT_AUD_KEY, n);
    } catch {}
  };
  const flip = () => {
    if (rec.current) return;
    const n = facing === "user" ? "environment" : "user";
    setLive("wait");
    setFacing(n);
    try {
      localStorage.setItem(FACING_KEY, n);
    } catch {}
  };
  const R = 44;
  const C = 2 * Math.PI * R;
  // Pastga surish — kamerani yopish (tugmalar ustida emas; video yozilayotganda emas)
  const endSwipe = () => {
    swipe.current = null;
    setDy(0);
  };

  return (
    <div
      data-scroll-lock
      className="fixed inset-0 z-[85] flex items-center justify-center"
      style={{ backgroundColor: `rgba(0,0,0,${(1 - Math.min(dy, 320) / 420).toFixed(3)})` }}
      role="dialog"
      aria-label="Instant kamerasi"
    >
      <div
        className={cn("relative flex h-full max-h-[100dvh] w-full max-w-md touch-none select-none flex-col overflow-hidden", dy === 0 && "transition-transform duration-200")}
        style={dy ? { transform: `translateY(${dy}px) scale(${Math.max(0.85, 1 - dy / 1600)})`, borderRadius: 24 } : undefined}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button, [role='radiogroup'], a")) return;
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          // Ikkinchi barmoq — yaqinlashtirish (pastga surish bekor)
          if (fingers.current.size === 2 && live === "on") {
            const [a, b] = [...fingers.current.values()];
            pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoomRef.current };
            endSwipe();
            return;
          }
          if (rec.current || fingers.current.size > 1) return;
          swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        }}
        onPointerMove={(e) => {
          if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current && fingers.current.size >= 2) {
            const [a, b] = [...fingers.current.values()];
            setZoom((pinch.current.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.d);
            return;
          }
          const sw = swipe.current;
          if (!sw || sw.id !== e.pointerId) return;
          const ddy = e.clientY - sw.y;
          if (!sw.moved && ddy > 10 && ddy > Math.abs(e.clientX - sw.x)) sw.moved = true;
          if (sw.moved) setDy(Math.max(0, ddy));
        }}
        onPointerUp={(e) => {
          fingers.current.delete(e.pointerId);
          if (pinch.current) {
            if (fingers.current.size === 0) pinch.current = null;
            return;
          }
          const sw = swipe.current;
          const far = Boolean(sw?.moved) && e.clientY - (sw?.y ?? 0) > 110;
          endSwipe();
          if (far) onClose();
        }}
        onPointerCancel={(e) => {
          fingers.current.delete(e.pointerId);
          if (fingers.current.size === 0) pinch.current = null;
          endSwipe();
        }}
      >
        <div className={INSTANT_BOX}>
          <video
            ref={video}
            muted
            playsInline
            autoPlay
            className={cn("absolute inset-0 h-full w-full object-cover", facing === "user" && "-scale-x-100", live !== "on" && "opacity-0")}
            style={!hwOn && zoom > 1 ? { transform: `scale(${zoom})` } : undefined}
          />
          {live === "on" && (
            <button
              type="button"
              onClick={() => setZoom(nextZoomStep(zoom, zoomMax))}
              aria-label={`Yaqinlashtirish: ${zoom.toFixed(1)}× — bosing yoki ikki barmoq bilan o'zgartiring`}
              className="absolute bottom-2.5 left-1/2 z-10 grid h-9 min-w-9 -translate-x-1/2 cursor-pointer place-items-center rounded-full bg-black/45 px-2 text-xs font-bold tabular-nums text-white backdrop-blur hover:bg-black/60"
            >
              {zoom < 1.05 ? "1×" : `${zoom.toFixed(1).replace(/\.0$/, "")}×`}
            </button>
          )}
          {live === "wait" && <Loader2 className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 animate-spin text-white/70" aria-label="Kamera ochilmoqda" />}
          {live === "fail" && (
            <div className="absolute inset-x-5 top-1/2 -translate-y-1/2 space-y-3 text-center text-white">
              <p className="text-sm">Kamera ochilmadi — brauzerda kameraga ruxsat bering yoki telefon kamerasidan foydalaning.</p>
              <Button onClick={onPickFile}>Telefon kamerasini ochish</Button>
            </div>
          )}
        </div>

        <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button type="button" onClick={onClose} aria-label="Yopish" className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60">
            <X className="h-5 w-5" />
          </button>
          <span className="flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-black">
            <Zap className="h-3.5 w-3.5 fill-black" /> Instant
          </span>
          {recording !== null && (
            <span className="ml-auto flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold tabular-nums text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> {Math.floor(recording)} / {VIDEO_MAX_S.instant} s
            </span>
          )}
          {mineCount > 0 && recording === null && (
            <button type="button" onClick={onMine} aria-label={`Mening instantlarim (${mineCount} ta)`} title="Mening instantlarim" className="relative ml-auto grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60">
              <Images className="h-5 w-5" />
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-fuchsia-600 px-1 text-[9px] font-bold text-white">{mineCount}</span>
            </button>
          )}
        </div>

        <div className="relative z-10 mt-auto space-y-3 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          {/* Yuborilgandan keyin: holat va «Bekor qilish» (Instagram'dagidek shutter ustida) */}
          <div className="flex h-9 items-center justify-center">
            {sent?.state === "busy" && undoLeft > 0 && (
              <span className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-3 pr-1 text-xs text-white backdrop-blur">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Yuborilmoqda…
                <button type="button" onClick={() => void undo()} className="cursor-pointer rounded-full bg-white px-3 py-1 font-bold text-black">Bekor qilish</button>
              </span>
            )}
            {sent?.state === "done" && undoLeft > 0 && (
              <span className="flex items-center gap-2 rounded-full bg-black/55 py-1 pl-3 pr-1 text-xs text-white backdrop-blur">
                ✓ Yuborildi
                <button type="button" onClick={() => void undo()} className="cursor-pointer rounded-full bg-white px-3 py-1 font-bold text-black">Bekor qilish · {undoLeft}</button>
              </span>
            )}
            {sent?.state === "done" && undoLeft <= 0 && <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur">✓ Yuborildi — yana oling yoki yoping</span>}
            {sent?.state === "undone" && <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur">↩ Bekor qilindi</span>}
            {sent?.state === "busy" && undoLeft <= 0 && (
              <span className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Yuborilmoqda…
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <span className="w-12" />
            <button
              type="button"
              onPointerDown={onDown}
              onPointerMove={(e) => {
                // Video yozilayotganda barmoqni tepaga surish — yaqinlashtirish, pastga — uzoqlashtirish
                if (!press.current.long || press.current.up) return;
                setZoom(press.current.z + (press.current.y - e.clientY) / 70);
              }}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  shoot();
                }
              }}
              disabled={live !== "on"}
              aria-label="Bosing — rasm, bosib turing — video; darhol yuboriladi"
              className="relative grid h-[88px] w-[88px] cursor-pointer touch-none select-none place-items-center rounded-full [-webkit-touch-callout:none] disabled:opacity-40"
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                <circle cx="50" cy="50" r={R} fill="none" stroke="white" strokeWidth="5" />
                {recording !== null && <circle cx="50" cy="50" r={R} fill="none" stroke="#f43f5e" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, recording / VIDEO_MAX_S.instant))} />}
              </svg>
              <span className={cn("block rounded-full transition-all duration-200", recording !== null ? "h-9 w-9 rounded-xl bg-rose-500" : "h-[68px] w-[68px] bg-white active:scale-90")} />
            </button>
            <button type="button" onClick={flip} disabled={live === "fail" || recording !== null} aria-label="Kamerani almashtirish" className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 disabled:opacity-40">
              <SwitchCamera className="h-5 w-5" />
            </button>
          </div>

          {/* Kim ko'radi — shutter ostida, oldindan tanlanadi */}
          <div role="radiogroup" aria-label="Kim ko'radi" className="mx-auto flex w-fit rounded-full bg-black/45 p-0.5 backdrop-blur">
            {opts.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={aud === o.id}
                disabled={recording !== null}
                onClick={() => pickAud(o.id)}
                className={cn("cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold", aud === o.id ? "bg-white text-black" : "text-white/80")}
              >
                {o.label}
              </button>
            ))}
          </div>
          <p className="text-center text-[11px] text-white/70">Bosing — rasm · bosib turing — video. Darhol yuboriladi, har kim bir marta ko&apos;radi.</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Bumerang (ovozsiz): videoning boshidagi ~2,5 s bir marta o'ynaydi va shu vaqtda kichik kadrlar (15 kadr/s) yig'iladi,
 * keyin video yopiladi (dekoder bo'shaydi) va kadrlar oldinga-orqaga aylanadi. Tarmoq — faqat bir marta, keyin faqat xotiradan.
 */
function Boomerang({ src, size }: { src: string; size: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [looping, setLooping] = useState(false);
  useEffect(() => {
    const v = video.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!v || !c || !ctx) return;
    const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
    c.width = c.height = px;
    const frames: HTMLCanvasElement[] = [];
    const STEP_S = 1 / 15;
    const MAX_S = 2.5;
    let raf = 0;
    let stopped = false;
    let last = -1;
    const grab = () => {
      const s = Math.min(v.videoWidth, v.videoHeight);
      if (!s) return;
      const f = document.createElement("canvas");
      f.width = f.height = px;
      f.getContext("2d")?.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, px, px);
      frames.push(f);
    };
    const loop = () => {
      v.pause();
      v.removeAttribute("src");
      v.load();
      if (frames.length < 2) return;
      setLooping(true);
      let i = 0;
      let dir = 1;
      let t0 = 0;
      const tick = (t: number) => {
        if (stopped) return;
        if (t - t0 >= 1000 / 15) {
          t0 = t;
          ctx.drawImage(frames[i], 0, 0);
          if (i + dir >= frames.length || i + dir < 0) dir = -dir;
          i += dir;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const capture = () => {
      if (stopped) return;
      if (v.readyState >= 2 && v.currentTime - last >= STEP_S) {
        grab();
        last = v.currentTime;
      }
      if (v.ended || v.currentTime >= MAX_S || frames.length >= 40) return loop();
      raf = requestAnimationFrame(capture);
    };
    const onPlaying = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(capture);
    };
    v.addEventListener("playing", onPlaying);
    void v.play().catch(() => {});
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      v.removeEventListener("playing", onPlaying);
    };
  }, [src, size]);
  return (
    <span className="relative block h-full w-full">
      <video ref={video} src={src} muted playsInline autoPlay preload="auto" disablePictureInPicture className={cn("absolute inset-0 h-full w-full object-cover", looping && "invisible")} />
      <canvas ref={canvas} className={cn("absolute inset-0 h-full w-full", !looping && "invisible")} />
    </span>
  );
}

/** Joylashdan oldin: ko'rish, izoh va kimga ko'rinishi (sukut — hammaga) */
function Composer({ draft, hasGroup, onClose, onSubmit }: { draft: Draft; hasGroup: boolean; onClose: () => void; onSubmit: (f: AudienceForm) => void }) {
  const [f, setF] = useState<AudienceForm>({ audience: "all", allow: [], hide: [], mentions: [], caption: "" });
  const [hiding, setHiding] = useState(false);
  const [tagging, setTagging] = useState(false);
  const toggle = (key: "allow" | "hide" | "mentions") => (p: ChatPerson) =>
    setF((x) => ({
      ...x,
      [key]: x[key].some((y) => y.id === p.id) ? x[key].filter((y) => y.id !== p.id) : key === "mentions" && x.mentions.length >= MENTIONS_MAX ? x[key] : [...x[key], p],
    }));
  const opts: { id: Audience; label: string }[] = [
    { id: "all", label: "Hammaga" },
    { id: "followers", label: "Obunachilarga" },
    ...(hasGroup ? [{ id: "group" as const, label: "Guruhimga" }] : []),
    { id: "custom", label: "Tanlanganlarga" },
  ];
  return (
    <Modal isOpen onClose={onClose} title={draft.kind === "instant" ? "⚡ Yangi instant" : "Yangi storis"} maxWidth="md">
      <div className="space-y-3">
        {draft.video ? (
          <video src={draft.url} controls playsInline className="max-h-[40vh] w-full rounded-2xl bg-black object-contain" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={draft.url} alt="Tanlangan rasm" className="max-h-[40vh] w-full rounded-2xl bg-slate-900 object-contain" />
        )}
        {draft.kind === "story" && (
          <input
            value={f.caption}
            onChange={(e) => setF({ ...f, caption: e.target.value })}
            maxLength={150}
            placeholder="Izoh (ixtiyoriy)"
            aria-label="Storis izohi"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        )}
        <div className="space-y-1.5">
          <button type="button" onClick={() => setTagging((v) => !v)} className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-fuchsia-700 hover:underline dark:text-fuchsia-300">
            <AtSign className="h-4 w-4" /> Belgilash{f.mentions.length ? ` (${f.mentions.length})` : ""}
          </button>
          {f.mentions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {f.mentions.map((p) => (
                <button key={p.id} type="button" onClick={() => toggle("mentions")(p)} className="cursor-pointer rounded-full bg-fuchsia-50 px-2.5 py-1 text-xs font-semibold text-fuchsia-700 hover:bg-fuchsia-100 dark:bg-fuchsia-950 dark:text-fuchsia-200" aria-label={`${p.name} belgisini olib tashlash`}>
                  @{p.name} ✕
                </button>
              ))}
            </div>
          )}
          {tagging && (
            <>
              <p className="text-[11px] text-slate-500">Belgilanganlarga shaxsiy xabar boradi va ular albatta ko&apos;radi (ko&apos;pi bilan {MENTIONS_MAX} ta).</p>
              <PeoplePicker selected={f.mentions} onToggle={toggle("mentions")} />
            </>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">Kim ko&apos;radi</p>
          <div role="radiogroup" aria-label="Kim ko'radi" className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
            {opts.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={f.audience === o.id}
                onClick={() => setF({ ...f, audience: o.id })}
                className={cn(
                  "min-h-[34px] flex-1 cursor-pointer rounded-[10px] px-2 text-xs font-semibold",
                  f.audience === o.id ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500"
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        {f.audience === "custom" ? (
          <div className="space-y-1.5">
            <p className="text-xs text-slate-500">Faqat shu odamlar ko&apos;radi ({f.allow.length}):</p>
            <PeoplePicker selected={f.allow} onToggle={toggle("allow")} />
          </div>
        ) : (
          <div className="space-y-1.5">
            <button type="button" onClick={() => setHiding((v) => !v)} className="cursor-pointer text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">
              {hiding ? "▾" : "▸"} Kimdandir yashirish{f.hide.length ? ` (${f.hide.length})` : ""}
            </button>
            {hiding && <PeoplePicker selected={f.hide} onToggle={toggle("hide")} />}
          </div>
        )}
        <p className="text-[11px] text-slate-500">
          24 soat ko&apos;rinadi{draft.kind === "instant" ? ", har kim faqat bir marta ko'radi" : ""}.
        </p>
        <Button className="w-full" disabled={f.audience === "custom" && f.allow.length === 0} onClick={() => onSubmit(f)}>
          Joylash
        </Button>
      </div>
    </Modal>
  );
}

/** Oldindan yuklash: rasm — brauzer keshiga; video — yashirin element boshini yuklab qo'yadi (ko'pi bilan 3 ta) */
function warmUp(x: StoryItem, videos: Map<string, HTMLVideoElement>) {
  if (!x.src) return; // boshqaning instanti — faqat ochilganda (bir martalik)
  if (x.media === "image") {
    const img = new Image();
    img.decoding = "async";
    img.src = x.src;
    return;
  }
  if (videos.has(x.id) || videos.size >= 3) return;
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = x.src;
  videos.set(x.id, v);
}

/** O'zimning instantlarim: qatoriga 2 ta kvadratcha (yangisi birinchi); bosilsa — o'sha instant ochiladi */
function MyInstants({ items, canPost, onOpen, onShoot, onClose }: { items: StoryItem[]; canPost: boolean; onOpen: (index: number) => void; onShoot: () => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const list = items.map((it, i) => ({ it, i })).reverse();
  return (
    <div data-scroll-lock className="fixed inset-0 z-[80] flex justify-center bg-black/95" role="dialog" aria-label="Mening instantlarim">
      <div className="flex h-full max-h-[100dvh] w-full max-w-md flex-col">
        <div className="flex items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
          <button type="button" onClick={onClose} aria-label="Yopish" className="grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
          <p className="text-base font-bold">Mening instantlarim</p>
          <span className="text-sm text-white/50 tabular-nums">{items.length}</span>
          {canPost && (
            <button type="button" onClick={onShoot} aria-label="Instant qo'yish — kamerani ochish" title="Instant qo'yish" className="ml-auto grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-white/10">
              <Camera className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {list.length === 0 ? (
            <p className="pt-16 text-center text-sm text-white/60">Hozircha instant yo&apos;q</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2.5">
              {list.map(({ it, i }) => (
                <li key={it.id}>
                  <button type="button" onClick={() => onOpen(i)} aria-label={`Instant, ${ago(it.at)}`} className="relative block aspect-square w-full cursor-pointer overflow-hidden rounded-2xl bg-slate-800 ring-1 ring-white/10 transition-transform active:scale-95">
                    {it.thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.thumb} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-md" />
                    )}
                    {it.src &&
                      (it.media === "video" ? (
                        <video src={`${it.src}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.src} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
                      ))}
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-6 text-[11px] font-semibold text-white">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" /> {it.views ?? 0}
                      </span>
                      {it.likes > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5 fill-white" /> {it.likes}
                        </span>
                      )}
                      <span className="ml-auto font-normal text-white/80">{ago(it.at)}</span>
                    </span>
                    {it.media === "video" && <span className="absolute right-2 top-2 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white">▶ {Math.round(it.duration ?? 0)} s</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StoryViewer({
  users: given,
  start,
  startItem,
  isMentor,
  onClose,
  onEnd,
  onShoot,
  onMine,
  mineCount = 0,
}: {
  users: StoryUser[];
  start: number;
  /** Shu odamning nechanchi elementidan boshlash (bo'lmasa — birinchi ko'rilmagani) */
  startItem?: number;
  isMentor: boolean;
  onClose: () => void;
  /** Oxirgisi ham ko'rib bo'lindi (bo'lmasa — onClose) */
  onEnd?: () => void;
  /** Instant: tepada kamera (qo'yish) */
  onShoot?: () => void;
  /** Instant: tepada galereya (o'zimning instantlarim); galereyaning o'zida berilmaydi */
  onMine?: () => void;
  mineCount?: number;
}) {
  const { toast } = useToast();
  // Ochilgan paytdagi ro'yxat: tasma fonda yangilansa (ko'rilgan instant yo'qolsa) ko'rish sakramaydi
  const [users] = useState(given);
  const [ui, setUi] = useState(start);
  const [ii, setIi] = useState(() => {
    if (startItem !== undefined) return Math.max(0, Math.min(startItem, (users[start]?.items.length ?? 1) - 1));
    const first = users[start]?.items.findIndex((i) => !i.seen) ?? 0;
    return first < 0 ? 0 : first;
  });
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const [typing, setTyping] = useState(false);
  const [sheet, setSheet] = useState<null | "comments" | "viewers">(null);
  const [details, setDetails] = useState<StoryDetails | null>(null);
  const [reply, setReply] = useState("");
  const [comment, setComment] = useState("");
  const [local, setLocal] = useState<Record<string, Partial<StoryItem>>>({});
  const [gone, setGone] = useState<Set<string>>(new Set());
  /** Ochilmagan elementlar: sababi (instant allaqachon ko'rilgan, fayl ochilmadi) */
  const [failed, setFailed] = useState<Record<string, string>>({});
  /** Qayta urinish — media elementini yangidan yaratadi */
  const [attempt, setAttempt] = useState(0);
  /** Brauzer ovozli avto-ijroni to'xtatsa — ovozsiz boshlanadi, tugma bilan yoqiladi */
  const [muted, setMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  /** Media to'liq yuklangan element (shu paytgacha vaqt sanalmaydi, rasm yarim-yorti chizilmaydi) */
  const [readyId, setReadyId] = useState<string | null>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout> | undefined; long: boolean }>({ timer: undefined, long: false });
  /** Pastga surish — ko'rishdan chiqish */
  const swipe = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const [dy, setDy] = useState(0);
  /** Instant reaksiyasi: tanlanayotganda vaqt to'xtaydi; yuborilgani va ustida «sakraydigan» emoji */
  const [picking, setPicking] = useState(false);
  const [reacted, setReacted] = useState<Record<string, string>>({});
  const [burst, setBurst] = useState<{ e: string; k: number } | null>(null);
  const burstKey = useRef(0);
  const [quick] = useState(() => (typeof window === "undefined" ? QUICK_DEFAULT : quickPick(6)));
  const u = users[ui];
  const base = u?.items[ii];
  const item = base ? { ...base, ...local[base.id] } : null;
  const ready = Boolean(item && readyId === item.id);
  const broken = item ? failed[item.id] : undefined;
  /** Yaqinlashtirish (ikki barmoq): element bo'yicha — boshqasiga o'tilganda o'zi 1× bo'ladi */
  const [zv, setZv] = useState<{ id: string; s: number; x: number; y: number } | null>(null);
  const zs = zv && item && zv.id === item.id ? zv : { s: 1, x: 0, y: 0 };
  const vFingers = useRef(new Map<number, { x: number; y: number }>());
  const vPinch = useRef<{ d: number; s0: number; x0: number; y0: number; mx: number; my: number } | null>(null);
  const vPan = useRef<{ px: number; py: number; x0: number; y0: number; moved: boolean } | null>(null);
  const [pinching, setPinching] = useState(false);
  const paused = held || typing || picking || dy > 0 || sheet !== null || !ready || pinching || zs.s > 1;
  const owner = Boolean(u?.mine) || isMentor;
  // Oldindan yuklash: shu odamning qolganlari va keyingi odamning birinchisi — o'tish darhol bo'ladi (brauzer keshidan)
  const ahead = [...(u?.items.slice(ii + 1, ii + 3) ?? []), ...(users[ui + 1]?.items.slice(0, 1) ?? [])];
  const aheadKey = ahead.map((x) => x.id).join(",");
  const warm = useRef(new Map<string, HTMLVideoElement>());
  useEffect(() => {
    for (const x of ahead) warmUp(x, warm.current);
    // ahead — aheadKey bo'yicha
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aheadKey]);
  useEffect(() => {
    const w = warm.current;
    return () => {
      w.forEach((v) => (v.removeAttribute("src"), v.load()));
      w.clear();
    };
  }, []);

  const next = useCallback(() => {
    setProgress(0);
    setSheet(null);
    setPicking(false);
    if (ii + 1 < u.items.length) setIi(ii + 1);
    else if (ui + 1 < users.length) {
      setUi(ui + 1);
      setIi(0);
    } else (onEnd ?? onClose)();
  }, [ii, ui, u, users.length, onClose, onEnd]);
  const prev = () => {
    // Instant — Instagram'dagidek: o'tib ketgandan keyin orqaga qaytilmaydi (bir martalik)
    if (base?.kind === "instant" && !u.mine) return;
    setProgress(0);
    setSheet(null);
    setPicking(false);
    if (ii > 0) setIi(ii - 1);
    else if (ui > 0) {
      setUi(ui - 1);
      setIi(0);
    }
  };

  useEffect(() => {
    if (base && !u.mine && base.kind !== "instant") void markStorySeenAction(base.id);
  }, [base, u]);
  // Boshqaning instanti: havola faqat ochilganda, bir marta beriladi (shu payt «ko'rildi» deb yoziladi)
  const needOpen = Boolean(base && base.kind === "instant" && !base.src && !local[base.id]?.src && !failed[base.id]);
  useEffect(() => {
    if (!needOpen || !base) return;
    const id = base.id;
    void openInstantAction(id).then((r) => {
      if (r.success) setLocal((l) => ({ ...l, [id]: { ...l[id], src: r.data.src } }));
      else setFailed((f) => ({ ...f, [id]: r.error }));
    });
  }, [needOpen, base]);
  // Media ochilmasa (12 s) — cheksiz aylanib turmaydi: sababini va «Qayta urinish»ni ko'rsatadi
  const waitId = base && !failed[base.id] && readyId !== base.id ? `${base.id}:${attempt}` : null;
  useEffect(() => {
    if (!waitId) return;
    const id = waitId.split(":")[0];
    const t = setTimeout(() => setFailed((f) => (f[id] ? f : { ...f, [id]: "Ochilmadi — internet sekin yoki fayl buzilgan" })), 12_000);
    return () => clearTimeout(t);
  }, [waitId]);
  // Rasm: 5 soniyalik taymer (video — o'z vaqti bo'yicha, onTimeUpdate)
  useEffect(() => {
    if (!item || item.media !== "image" || paused) return;
    const t0 = Date.now() - progress * IMAGE_MS;
    const id = setInterval(() => {
      const p = (Date.now() - t0) / IMAGE_MS;
      if (p >= 1) {
        clearInterval(id);
        next();
      } else setProgress(p);
    }, 50);
    return () => clearInterval(id);
    // progress faqat pauzadan davom ettirishda o'qiladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, next, ui, ii, item?.media]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused && ready) v.pause();
    else if (!paused || !ready) {
      // Ovozli avto-ijro taqiqlansa (iPhone, ba'zi brauzerlar) — ovozsiz davom etadi (aks holda «ochilmay» qolardi)
      void v.play().catch(() => {
        v.muted = true;
        setMuted(true);
        void v.play().catch(() => {});
      });
    }
  }, [paused, ready, ui, ii, attempt]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!u || !item) return null;
  const retry = () => {
    setFailed((f) => {
      const n = { ...f };
      delete n[item.id];
      return n;
    });
    setReadyId(null);
    setAttempt((a) => a + 1);
  };
  const openSheet = async (which: "comments" | "viewers") => {
    setSheet(which);
    setDetails(null);
    const r = await storyDetailsAction(item.id);
    if (r.success) setDetails(r.data);
    else toast.error(r.error);
  };
  const react = async (e: string) => {
    const id = item.id;
    setReacted((x) => ({ ...x, [id]: e }));
    burstKey.current += 1;
    setBurst({ e, k: burstKey.current });
    setTimeout(() => setBurst((b) => (b && b.e === e ? null : b)), 900);
    setPicking(false);
    countUse(e);
    const r = await reactStoryAction(id, e);
    if (!r.success) {
      setReacted((x) => ({ ...x, [id]: "" }));
      return toast.error(r.error);
    }
  };
  const like = async () => {
    const r = await toggleStoryLikeAction(item.id);
    if (!r.success) return toast.error(r.error);
    setLocal((l) => ({ ...l, [item.id]: { ...l[item.id], liked: r.data.liked, likes: r.data.likes } }));
  };
  const sendReply = async () => {
    const text = reply.trim();
    if (!text) return;
    const r = await replyStoryAction(item.id, text);
    if (!r.success) return toast.error(r.error);
    setReply("");
    toast.success("Javob shaxsiy xabarga yuborildi");
  };
  const sendComment = async () => {
    const text = comment.trim();
    if (!text) return;
    const r = await commentStoryAction(item.id, text);
    if (!r.success) return toast.error(r.error);
    setComment("");
    setDetails(r.data);
    setLocal((l) => ({ ...l, [item.id]: { ...l[item.id], comments: r.data.comments.length } }));
  };
  const dropComment = async (cid: string) => {
    const r = await deleteStoryCommentAction(item.id, cid);
    if (!r.success) return toast.error(r.error);
    setDetails(r.data);
    setLocal((l) => ({ ...l, [item.id]: { ...l[item.id], comments: r.data.comments.length } }));
  };
  const remove = async () => {
    const r = await deleteStoryAction(item.id);
    if (!r.success) return toast.error(r.error);
    setGone((g) => new Set(g).add(item.id));
    toast.success("O'chirildi");
    next();
  };
  const src = item.src;
  const instant = item.kind === "instant";
  /** Boshqaning instanti: tepada kvadrat, pastki yarmida reaksiyalar */
  const reactPanel = instant && !u.mine && !item.watch;
  const endSwipe = () => {
    swipe.current = null;
    setDy(0);
  };
  return (
    <div
      data-scroll-lock
      className="fixed inset-0 z-[80] flex items-center justify-center"
      style={{ backgroundColor: `rgba(0,0,0,${(0.95 * (1 - Math.min(dy, 320) / 420)).toFixed(3)})` }}
      role="dialog"
      aria-label={`${u.name} ${instant ? "instanti" : "storisi"}`}
    >
      <div
        className={cn("relative flex h-full max-h-[100dvh] w-full max-w-md flex-col", dy === 0 && "transition-transform duration-200")}
        style={dy ? { transform: `translateY(${dy}px) scale(${Math.max(0.85, 1 - dy / 1600)})`, borderRadius: 24, overflow: "hidden" } : undefined}
      >
        <div className={cn("absolute inset-x-0 top-0 z-10 space-y-2 bg-gradient-to-b from-black/60 to-transparent p-3 transition-opacity", held && "opacity-0")}>
          <div className="flex gap-1">
            {u.items.map((it, i) => (
              <span key={it.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <span className="block h-full bg-white" style={{ width: `${i < ii ? 100 : i === ii ? progress * 100 : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 text-white">
            <a href={`/u/${u.userId}`} className="text-sm font-bold hover:underline">{u.mine ? "Siz" : u.name}</a>
            {item.kind === "instant" && <span className="rounded-full bg-amber-400/90 px-1.5 text-[10px] font-bold text-black">⚡ Instant</span>}
            {item.watch && <span title="Sizga qo'yilmagan — ko'rganingiz yozilmaydi" className="rounded-full bg-white/20 px-1.5 text-[10px] font-bold">👁 Nazorat</span>}
            <span className="text-xs text-white/60">{ago(item.at)}</span>
            {owner && item.audience && item.audience !== "all" && (
              <span className="rounded-full bg-white/15 px-1.5 text-[10px]">{item.audience === "group" ? "Guruhga" : item.audience === "followers" ? "Obunachilarga" : "Tanlanganlarga"}</span>
            )}
            {item.media === "video" && (
              <button
                type="button"
                onClick={() => {
                  const v = videoRef.current;
                  if (v) v.muted = !muted;
                  setMuted(!muted);
                }}
                aria-label={muted ? "Ovozni yoqish" : "Ovozni o'chirish"}
                className="ml-auto cursor-pointer rounded-full p-1.5 hover:bg-white/10"
              >
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
            )}
            {onMine && mineCount > 0 && (
              <button
                type="button"
                onClick={onMine}
                aria-label={`Mening instantlarim (${mineCount} ta)`}
                title="Mening instantlarim"
                className={cn("relative cursor-pointer rounded-full p-1.5 hover:bg-white/10", item.media !== "video" && "ml-auto")}
              >
                <Images className="h-5 w-5" />
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-fuchsia-600 px-1 text-[9px] font-bold">{mineCount}</span>
              </button>
            )}
            {onShoot && (
              <button
                type="button"
                onClick={onShoot}
                aria-label="Instant qo'yish — kamerani ochish"
                title="Instant qo'yish"
                className={cn("cursor-pointer rounded-full p-1.5 hover:bg-white/10", item.media !== "video" && !(onMine && mineCount > 0) && "ml-auto")}
              >
                <Camera className="h-5 w-5" />
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Yopish" className={cn("cursor-pointer rounded-full p-1.5 hover:bg-white/10", item.media !== "video" && !(onMine && mineCount > 0) && !onShoot && "ml-auto")}>
              <X className="h-5 w-5" />
            </button>
          </div>
          {item.mentions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.mentions.map((m) => (
                <a key={m.id} href={`/u/${m.id}`} className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
                  @{m.name}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Bosib turish — pauza (qo'yib yuborilsa davom etadi); qisqa bosish: chap chet — oldingi, o'ng tomon — keyingi;
            pastga surish — ko'rishdan chiqish */}
        <div
          className={cn(
            "relative flex touch-none select-none items-center justify-center overflow-hidden [-webkit-touch-callout:none]",
            instant ? INSTANT_BOX : "min-h-0 flex-1"
          )}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            setPicking(false);
            vFingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            // Ikkinchi barmoq — yaqinlashtirish (bosib turish va pastga surish bekor)
            if (vFingers.current.size === 2 && item) {
              const [a, b] = [...vFingers.current.values()];
              vPinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: zs.s, x0: zs.x, y0: zs.y, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
              vPan.current = null;
              setPinching(true);
              clearTimeout(press.current.timer);
              setHeld(false);
              endSwipe();
              return;
            }
            if (vFingers.current.size > 1) return;
            // Yaqinlashtirilgan: bir barmoq — suratni siljitish (o'tish va yopish yo'q)
            if (zs.s > 1) {
              vPan.current = { px: e.clientX, py: e.clientY, x0: zs.x, y0: zs.y, moved: false };
              return;
            }
            swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
            clearTimeout(press.current.timer);
            press.current.long = false;
            press.current.timer = setTimeout(() => {
              press.current.long = true;
              setHeld(true);
            }, 220);
          }}
          onPointerMove={(e) => {
            if (vFingers.current.has(e.pointerId)) vFingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const r = e.currentTarget.getBoundingClientRect();
            const clampPan = (sc: number, x: number, y: number) => {
              const mx = ((sc - 1) * r.width) / 2;
              const my = ((sc - 1) * r.height) / 2;
              return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
            };
            const pz = vPinch.current;
            if (pz && vFingers.current.size >= 2 && item) {
              const [a, b] = [...vFingers.current.values()];
              const sc = Math.min(VIEW_ZOOM_MAX, Math.max(1, (pz.s0 * Math.hypot(a.x - b.x, a.y - b.y)) / pz.d));
              const p = clampPan(sc, pz.x0 + (a.x + b.x) / 2 - pz.mx, pz.y0 + (a.y + b.y) / 2 - pz.my);
              setZv({ id: item.id, s: sc, ...p });
              return;
            }
            const pn = vPan.current;
            if (pn && item) {
              const ddx = e.clientX - pn.px;
              const ddy = e.clientY - pn.py;
              if (Math.abs(ddx) + Math.abs(ddy) > 6) pn.moved = true;
              setZv({ id: item.id, s: zs.s, ...clampPan(zs.s, pn.x0 + ddx, pn.y0 + ddy) });
              return;
            }
            const sw = swipe.current;
            if (!sw || sw.id !== e.pointerId) return;
            const ddx = e.clientX - sw.x;
            const ddy = e.clientY - sw.y;
            if (!sw.moved && ddy > 10 && ddy > Math.abs(ddx)) {
              sw.moved = true;
              clearTimeout(press.current.timer);
              setHeld(false);
            }
            if (sw.moved) setDy(Math.max(0, ddy));
          }}
          onPointerUp={(e) => {
            vFingers.current.delete(e.pointerId);
            if (vPinch.current) {
              // Barmoqlar qo'yib yuborilganda: deyarli 1× bo'lsa — asl holat
              if (vFingers.current.size === 0) {
                vPinch.current = null;
                setPinching(false);
                if (zs.s < 1.08) setZv(null);
              }
              return;
            }
            if (vPan.current) {
              const tap = !vPan.current.moved;
              vPan.current = null;
              // Yaqinlashtirilganda bir bosish — asl holatga
              if (tap) setZv(null);
              return;
            }
            clearTimeout(press.current.timer);
            setHeld(false);
            const sw = swipe.current;
            if (sw?.moved) {
              const far = e.clientY - sw.y > 110;
              endSwipe();
              if (far) onClose();
              return;
            }
            endSwipe();
            if (press.current.long) return;
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX - r.left < r.width * 0.3) prev();
            else next();
          }}
          onPointerCancel={(e) => {
            vFingers.current.delete(e.pointerId);
            if (vFingers.current.size === 0) {
              vPinch.current = null;
              vPan.current = null;
              setPinching(false);
            }
            clearTimeout(press.current.timer);
            setHeld(false);
            endSwipe();
          }}
        >
          {/* Yuklanguncha: xira kichik nusxa va aylanuvchi belgi (o'rniga yarim chizilgan rasm emas) */}
          {item.thumb && !gone.has(item.id) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.thumb} alt="" aria-hidden className={cn("pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl transition-opacity duration-300", ready ? "opacity-0" : "opacity-90")} />
          )}
          {!ready && !broken && !gone.has(item.id) && <Loader2 className="absolute h-9 w-9 animate-spin text-white/80" aria-label="Yuklanmoqda" />}
          {gone.has(item.id) ? (
            <p className="text-sm text-white/60">O&apos;chirildi</p>
          ) : broken ? (
            <div className="relative z-10 space-y-3 px-6 text-center text-white" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
              <p className="text-sm">{broken}</p>
              {!/bir marta/.test(broken) && (
                <button type="button" onClick={retry} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">
                  <RotateCcw className="h-4 w-4" /> Qayta urinish
                </button>
              )}
              <button type="button" onClick={next} className="block w-full cursor-pointer text-xs text-white/70 hover:underline">
                Keyingisi →
              </button>
            </div>
          ) : !src ? null : (
            <div
              className={cn("flex h-full w-full items-center justify-center", zs.s === 1 && "transition-transform duration-200")}
              style={zs.s > 1 ? { transform: `translate(${zs.x}px, ${zs.y}px) scale(${zs.s})` } : undefined}
            >
            <ShotGuard on={u.guard || (instant && !u.mine)} className={instant ? "relative h-full w-full" : "relative max-h-full max-w-full"}>
            {item.media === "video" ? (
            <video
              key={`${item.id}:${attempt}`}
              ref={videoRef}
              src={src}
              autoPlay
              playsInline
              muted={muted}
              preload="auto"
              className={cn(instant ? "h-full w-full object-cover" : "max-h-full max-w-full object-contain", "transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}
              onPlaying={() => setReadyId(item.id)}
              onLoadedData={() => setReadyId(item.id)}
              onError={() => setFailed((f) => ({ ...f, [item.id]: "Video ochilmadi — bu qurilma formatni o'qiy olmasligi mumkin" }))}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                const total = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : item.duration || 0;
                if (total) setProgress(Math.min(1, v.currentTime / total));
              }}
              onEnded={next}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${item.id}:${attempt}`}
              onError={() => setFailed((f) => ({ ...f, [item.id]: "Rasm ochilmadi" }))}
              ref={(el) => {
                if (el?.complete && el.naturalWidth && readyId !== item.id) setReadyId(item.id);
              }}
              src={src}
              alt={item.caption || "Storis"}
              draggable={false}
              decoding="async"
              fetchPriority="high"
              onLoad={() => setReadyId(item.id)}
              className={cn(instant ? "h-full w-full object-cover" : "max-h-full max-w-full object-contain", "transition-opacity duration-200", ready ? "opacity-100" : "opacity-0")}
            />
            )}
            </ShotGuard>
            </div>
          )}
          {burst && reactPanel && (
            <span key={burst.k} aria-hidden className="pointer-events-none absolute inset-0 z-20 grid place-items-center text-8xl drop-shadow-2xl animate-in zoom-in-50 fade-in duration-300">
              {burst.e}
            </span>
          )}
        </div>

        {/* Instant egasi: login — bosilsa profiliga */}
        {instant && (
          <a
            href={`/u/${u.userId}`}
            className={cn("z-10 mx-auto mt-2.5 inline-flex max-w-[80%] items-center gap-1.5 truncate rounded-full px-3 py-1 text-sm font-semibold text-white/90 transition-opacity hover:bg-white/10 hover:text-white", held && "opacity-0")}
            title={`${u.name} — profilni ko'rish`}
          >
            <span className="truncate">@{u.login || u.name}</span>
          </a>
        )}

        {reactPanel && (
          <div className={cn("z-10 flex min-h-0 flex-1 flex-col px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 transition-opacity", held && "opacity-0")}>
            {item.caption && <p className="text-center text-sm text-white/90">{item.caption}</p>}
            <div className="relative mx-auto my-auto w-full max-w-sm">
              {picking && (
                <>
                  <div className="fixed inset-0 z-[1]" onClick={() => setPicking(false)} />
                  <div role="menu" aria-label="Barcha reaksiyalar" className="absolute inset-x-0 bottom-full z-[2] mb-3 grid max-h-[36dvh] grid-cols-8 gap-0.5 overflow-y-auto overscroll-contain rounded-3xl bg-neutral-900/95 p-2 shadow-2xl ring-1 ring-white/10 backdrop-blur [scrollbar-width:none]">
                    {MORE_REACTIONS.filter((e) => !quick.includes(e) && !isPremiumReaction(e)).map((e) => (
                      <button
                        key={e}
                        type="button"
                        role="menuitem"
                        onClick={() => void react(e)}
                        aria-label={`Reaksiya ${e}`}
                        className="grid aspect-square cursor-pointer place-items-center rounded-xl text-2xl transition-transform hover:bg-white/10 active:scale-90"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div role="group" aria-label="Tezkor reaksiya" className="flex items-center justify-between">
                {quick.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => void react(e)}
                    aria-label={`Reaksiya ${e}`}
                    aria-pressed={reacted[item.id] === e}
                    className={cn(
                      "grid h-11 w-11 cursor-pointer place-items-center rounded-full text-[28px] leading-none transition-transform hover:bg-white/10 active:scale-90",
                      reacted[item.id] === e && "scale-110 bg-white/15 ring-1 ring-white/40"
                    )}
                  >
                    {e}
                  </button>
                ))}
                {(() => {
                  const other = reacted[item.id] && !quick.includes(reacted[item.id]) ? reacted[item.id] : null;
                  return (
                    <button
                      type="button"
                      onClick={() => setPicking((v) => !v)}
                      aria-label="Boshqa reaksiyalar"
                      aria-expanded={picking}
                      className={cn("grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/10 text-white transition-transform hover:bg-white/15 active:scale-90", (picking || other) && "bg-white/20 ring-1 ring-white/40")}
                    >
                      {other ? <span className="text-[26px] leading-none">{other}</span> : <Plus className={cn("h-5 w-5 transition-transform", picking && "rotate-45")} />}
                    </button>
                  );
                })()}
              </div>
            </div>
            <form
              className="flex items-center rounded-full border border-white/30 pl-4 text-white"
              onSubmit={(e) => {
                e.preventDefault();
                void sendReply();
              }}
            >
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                maxLength={1000}
                placeholder={`${u.name.split(" ")[0]}ga javob yozish…`}
                aria-label="Javob yozish"
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/50"
              />
              {reply.trim() ? (
                <button type="submit" aria-label="Yuborish" className="cursor-pointer rounded-full p-2.5 hover:bg-white/10">
                  <Send className="h-4 w-4" />
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => void like()} aria-pressed={item.liked} aria-label="Yoqdi" className="flex cursor-pointer items-center gap-1 rounded-full p-2.5 text-xs hover:bg-white/10">
                    <Heart className={cn("h-5 w-5", item.liked && "fill-rose-500 text-rose-500")} />
                  </button>
                  <button type="button" onClick={() => void openSheet("comments")} aria-label="Izohlar" className="flex cursor-pointer items-center gap-1 rounded-full p-2.5 text-xs hover:bg-white/10">
                    <MessageCircle className="h-5 w-5" />
                    {item.comments > 0 && <span className="tabular-nums">{item.comments}</span>}
                  </button>
                  {isMentor && (
                    <>
                      <button type="button" onClick={() => void openSheet("viewers")} aria-label="Kim ko'rdi" className="flex cursor-pointer items-center gap-1 rounded-full p-2.5 text-xs hover:bg-white/10">
                        <Eye className="h-4 w-4" /> {item.views ?? 0}
                      </button>
                      <button type="button" onClick={() => void remove()} aria-label="O'chirish" className="cursor-pointer rounded-full p-2.5 text-rose-300 hover:bg-white/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </>
              )}
            </form>
          </div>
        )}

        <div className={cn("z-10 space-y-2 bg-gradient-to-t from-black/80 to-transparent p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-opacity", held && "opacity-0", reactPanel && "hidden", instant && "mt-auto")}>
          {item.caption && <p className="text-center text-sm text-white">{item.caption}</p>}
          <div className="flex items-center gap-2 text-white">
            {!u.mine && (
              <form
                className="flex min-w-0 flex-1 items-center rounded-full border border-white/40 pl-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendReply();
                }}
              >
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onFocus={() => setTyping(true)}
                  onBlur={() => setTyping(false)}
                  maxLength={1000}
                  placeholder={`${u.name.split(" ")[0]}ga javob yozish…`}
                  aria-label="Javob yozish"
                  className="min-h-[40px] min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
                />
                {reply.trim() && (
                  <button type="submit" aria-label="Yuborish" className="cursor-pointer rounded-full p-2 hover:bg-white/10">
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </form>
            )}
            {u.mine && (
              <button type="button" onClick={() => void openSheet("viewers")} className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-2 text-xs hover:bg-white/10">
                <Eye className="h-4 w-4" /> {item.views ?? 0}
              </button>
            )}
            <button type="button" onClick={() => void like()} aria-pressed={item.liked} aria-label="Yoqdi" className="flex cursor-pointer items-center gap-1 rounded-full p-2 text-xs hover:bg-white/10">
              <Heart className={cn("h-6 w-6", item.liked && "fill-rose-500 text-rose-500")} />
              {item.likes > 0 && <span className="tabular-nums">{item.likes}</span>}
            </button>
            <button type="button" onClick={() => void openSheet("comments")} aria-label="Izohlar" className="flex cursor-pointer items-center gap-1 rounded-full p-2 text-xs hover:bg-white/10">
              <MessageCircle className="h-6 w-6" />
              {item.comments > 0 && <span className="tabular-nums">{item.comments}</span>}
            </button>
            {u.mine && <span className="flex-1" />}
            {owner && (
              <button type="button" onClick={() => void remove()} aria-label="O'chirish" className="cursor-pointer rounded-full p-2 text-rose-300 hover:bg-white/10">
                <Trash2 className="h-5 w-5" />
              </button>
            )}
            {isMentor && !u.mine && (
              <button type="button" onClick={() => void openSheet("viewers")} aria-label="Kim ko'rdi" className="flex cursor-pointer items-center gap-1 rounded-full p-2 text-xs hover:bg-white/10">
                <Eye className="h-4 w-4" /> {item.views ?? 0}
              </button>
            )}
          </div>
        </div>

        {sheet && (
          <div className="absolute inset-x-0 bottom-0 z-20 flex max-h-[65%] flex-col rounded-t-3xl bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="flex gap-1.5">
                {(["comments", ...(owner ? ["viewers" as const] : [])] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSheet(k)}
                    className={cn("cursor-pointer rounded-full px-3 py-1 text-xs font-semibold", sheet === k ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-500")}
                  >
                    {k === "comments" ? `Izohlar (${item.comments})` : `Ko'rganlar (${item.views ?? 0}) · ❤️ ${item.likes}`}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setSheet(null)} aria-label="Yopish" className="cursor-pointer rounded-full p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
              {!details ? (
                <p className="py-3 text-sm text-slate-500">Yuklanmoqda…</p>
              ) : sheet === "comments" ? (
                details.comments.length === 0 ? (
                  <p className="py-3 text-sm text-slate-500">Hali izoh yo&apos;q — birinchi bo&apos;ling</p>
                ) : (
                  <ul className="space-y-2.5 py-1">
                    {details.comments.map((c) => (
                      <li key={c.id} className="flex items-start gap-2.5">
                        <Initials name={c.name} size="sm" />
                        <div className="min-w-0 flex-1 text-sm">
                          <a href={`/u/${c.userId}`} className="font-semibold hover:underline">{c.name}</a> <span className="text-[11px] text-slate-400">{ago(c.at)}</span>
                          <p className="break-words text-slate-700 dark:text-slate-200">{c.text}</p>
                        </div>
                        {c.canDelete && (
                          <button type="button" onClick={() => void dropComment(c.id)} aria-label="Izohni o'chirish" className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-rose-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )
              ) : (details.viewers ?? []).length === 0 ? (
                <p className="py-3 text-sm text-slate-500">Hali hech kim ko&apos;rmagan</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(details.viewers ?? []).map((v, i) => (
                    <li key={i} className="flex items-center gap-3 py-2">
                      <Initials name={v.name} size="sm" />
                      <span className="flex-1 truncate text-sm">{v.name}</span>
                      {v.reaction && <span className="text-lg" aria-label={`Reaksiya ${v.reaction}`}>{v.reaction}</span>}
                      {v.liked && <Heart className="h-4 w-4 fill-rose-500 text-rose-500" aria-label="Yoqtirgan" />}
                      <span className="text-xs text-slate-400">{ago(v.at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {sheet === "comments" && (
              <form
                className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendComment();
                }}
              >
                <input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={300}
                  placeholder="Izoh yozish…"
                  aria-label="Izoh yozish"
                  className="min-h-[40px] min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <Button type="submit" size="sm" disabled={!comment.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
