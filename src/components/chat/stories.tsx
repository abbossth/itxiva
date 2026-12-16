"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, ImagePlus, Plus, Trash2, X, Zap } from "lucide-react";
import { deleteStoryAction, getStoriesAction, markStorySeenAction, storyViewersAction, type StoriesFeed, type StoryUser } from "@/actions/story.actions";
import { compressImageToWebP } from "@/lib/upload-client";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { Initials } from "./people-picker";

// Storislar (Premium, faqat rasm): chat ro'yxati tepasida doirachalar. Storis — galereyadan, 24 soat; instant — kameradan,
// har kim bir marta ko'radi. Ko'rish: 5 soniyadan, chap/o'ng tomonni bosib o'tish, bosib turish — pauza.

const SLIDE_MS = 5000;
function ago(iso: string): string {
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "hozirgina";
  if (m < 60) return `${m} daqiqa oldin`;
  return `${Math.floor(m / 60)} soat oldin`;
}

async function upload(file: File, kind: "story" | "instant", caption = ""): Promise<string | null> {
  const blob = file.type === "image/gif" ? file : await compressImageToWebP(file);
  const fd = new FormData();
  fd.set("kind", kind);
  fd.set("caption", caption);
  fd.set("file", new File([blob], "story.webp", { type: blob.type || "image/webp" }));
  const r = await fetch("/api/stories", { method: "POST", body: fd });
  const d = (await r.json().catch(() => ({}))) as { success?: boolean; error?: string };
  return d.success ? null : d.error || "Yuklab bo'lmadi";
}

export function StoriesBar() {
  const { toast } = useToast();
  const [feed, setFeed] = useState<StoriesFeed | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [draft, setDraft] = useState<{ file: File; url: string } | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const r = await getStoriesAction();
    if (r.success) setFeed(r.data);
  }, []);
  useEffect(() => {
    let alive = true;
    const tick = () => void getStoriesAction().then((r) => alive && r.success && setFeed(r.data));
    tick();
    const id = setInterval(tick, 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const mine = feed?.users.find((u) => u.mine) ?? null;
  const others = feed?.users.filter((u) => !u.mine) ?? [];
  if (!feed || (!feed.canPost && others.length === 0)) return null;

  const postInstant = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    const e = await upload(file, "instant");
    setBusy(false);
    if (e) return toast.error(e);
    toast.success("⚡ Instant joylandi");
    void load();
  };
  const postStory = async () => {
    if (!draft) return;
    setBusy(true);
    const e = await upload(draft.file, "story", caption);
    setBusy(false);
    if (e) return toast.error(e);
    URL.revokeObjectURL(draft.url);
    setDraft(null);
    setCaption("");
    toast.success("Storis joylandi");
    void load();
  };

  const ring = (u: StoryUser) => (u.unseen ? "bg-gradient-to-tr from-amber-400 via-fuchsia-500 to-violet-600" : "bg-slate-300 dark:bg-slate-600");
  const users = feed.users;
  return (
    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" aria-label="Storislar">
      {feed.canPost && (
        <div className="relative flex w-14 shrink-0 flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => (mine && !menu ? setView(users.indexOf(mine)) : setMenu((v) => !v))}
            aria-label={mine ? "Mening storisim" : "Storis qo'shish"}
            className={cn("relative grid h-14 w-14 cursor-pointer place-items-center rounded-full p-[2px]", mine ? ring(mine) : "bg-slate-200 dark:bg-slate-700")}
          >
            <span className="grid h-full w-full place-items-center rounded-full bg-white dark:bg-slate-900">
              <Initials name="Siz" size="sm" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-label="Storis qo'shish"
            disabled={busy}
            className="absolute right-0 top-9 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-teal-600 text-white ring-2 ring-white dark:ring-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <span className="w-full truncate text-center text-[10px] text-slate-500">{busy ? "Yuklanmoqda…" : "Siz"}</span>
          {menu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
              <div role="menu" className="absolute left-0 top-16 z-50 w-48 overflow-hidden rounded-2xl bg-white p-1 text-sm shadow-2xl ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                <button role="menuitem" type="button" onClick={() => (setMenu(false), gallery.current?.click())} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <ImagePlus className="h-4 w-4 text-fuchsia-600" /> Storis (rasm)
                </button>
                <button role="menuitem" type="button" onClick={() => (setMenu(false), camera.current?.click())} className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700">
                  <Zap className="h-4 w-4 text-amber-500" /> Instant (kamera)
                </button>
              </div>
            </>
          )}
          <input
            ref={gallery}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) setDraft({ file: f, url: URL.createObjectURL(f) });
            }}
          />
          <input
            ref={camera}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void postInstant(f);
            }}
          />
        </div>
      )}
      {others.map((u) => (
        <button key={u.userId} type="button" onClick={() => setView(users.indexOf(u))} className="flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1" aria-label={`${u.name} storisi`}>
          <span className={cn("grid h-14 w-14 place-items-center rounded-full p-[2px]", ring(u))}>
            <span className="grid h-full w-full place-items-center rounded-full bg-white dark:bg-slate-900">
              <Initials name={u.name} mentor={u.role === "mentor"} size="sm" />
            </span>
          </span>
          <span className={cn("w-full truncate text-center text-[10px]", u.unseen ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500")}>
            {u.items.some((i) => i.kind === "instant") ? "⚡ " : ""}
            {u.name.split(" ")[0]}
          </span>
        </button>
      ))}

      {view !== null && users[view] && (
        <StoryViewer
          users={users}
          start={view}
          isMentor={feed.isMentor}
          onClose={() => {
            setView(null);
            void load();
          }}
        />
      )}

      <Modal isOpen={draft !== null} onClose={() => !busy && setDraft(null)} title="Yangi storis" maxWidth="sm">
        {draft && (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={draft.url} alt="Storis" className="max-h-[50vh] w-full rounded-2xl bg-slate-900 object-contain" />
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={150}
              placeholder="Izoh (ixtiyoriy)"
              aria-label="Storis izohi"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <p className="text-xs text-slate-500">24 soat ko&apos;rinadi. Ustozlar ham ko&apos;radi va kerak bo&apos;lsa o&apos;chiradi.</p>
            <Button className="w-full" isLoading={busy} onClick={() => void postStory()}>
              Joylash
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function StoryViewer({ users, start, isMentor, onClose }: { users: StoryUser[]; start: number; isMentor: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const [ui, setUi] = useState(start);
  const [ii, setIi] = useState(() => {
    const first = users[start].items.findIndex((i) => !i.seen);
    return first < 0 ? 0 : first;
  });
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewers, setViewers] = useState<{ name: string; at: string }[] | null>(null);
  const [gone, setGone] = useState<Set<string>>(new Set());
  const u = users[ui];
  const item = u?.items[ii];

  const next = useCallback(() => {
    setProgress(0);
    if (ii + 1 < u.items.length) setIi(ii + 1);
    else if (ui + 1 < users.length) {
      setUi(ui + 1);
      setIi(0);
    } else onClose();
  }, [ii, ui, u, users.length, onClose]);
  const prev = () => {
    setProgress(0);
    if (ii > 0) setIi(ii - 1);
    else if (ui > 0) {
      setUi(ui - 1);
      setIi(0);
    }
  };

  useEffect(() => {
    if (item && !u.mine) void markStorySeenAction(item.id);
  }, [item, u]);
  useEffect(() => {
    if (paused || viewers) return;
    const t0 = Date.now() - progress * SLIDE_MS;
    const id = setInterval(() => {
      const p = (Date.now() - t0) / SLIDE_MS;
      if (p >= 1) {
        clearInterval(id);
        next();
      } else setProgress(p);
    }, 50);
    return () => clearInterval(id);
    // progress faqat pauzadan davom ettirishda o'qiladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, viewers, next, ui, ii]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!u || !item) return null;
  const remove = async () => {
    const r = await deleteStoryAction(item.id);
    if (!r.success) return toast.error(r.error);
    setGone((g) => new Set(g).add(item.id));
    toast.success("O'chirildi");
    next();
  };
  const showViewers = async () => {
    setPaused(true);
    const r = await storyViewersAction(item.id);
    if (r.success) setViewers(r.data);
    else toast.error(r.error);
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95" role="dialog" aria-label={`${u.name} storisi`}>
      <div className="relative flex h-full max-h-[100dvh] w-full max-w-md flex-col">
        <div className="absolute inset-x-0 top-0 z-10 space-y-2 bg-gradient-to-b from-black/60 to-transparent p-3">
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
            <span className="text-xs text-white/60">{ago(item.at)}</span>
            <button type="button" onClick={onClose} aria-label="Yopish" className="ml-auto cursor-pointer rounded-full p-1.5 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div
          className="relative flex flex-1 select-none items-center justify-center"
          onPointerDown={() => setPaused(true)}
          onPointerUp={(e) => {
            setPaused(false);
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX - r.left < r.width / 3) prev();
            else next();
          }}
          onPointerLeave={() => setPaused(false)}
        >
          {gone.has(item.id) ? (
            <p className="text-sm text-white/60">O&apos;chirildi</p>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={item.id} src={`/api/stories?s=${item.id}`} alt={item.caption || "Storis"} draggable={false} className="max-h-full max-w-full object-contain" />
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 bg-gradient-to-t from-black/70 to-transparent p-4">
          {item.caption && <p className="text-center text-sm text-white">{item.caption}</p>}
          {(u.mine || isMentor) && (
            <div className="flex items-center justify-between text-white">
              {item.views !== null ? (
                <button type="button" onClick={() => void showViewers()} className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs hover:bg-white/10">
                  <Eye className="h-4 w-4" /> {item.views} kishi ko&apos;rdi
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={() => void remove()} className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs text-rose-300 hover:bg-white/10">
                <Trash2 className="h-4 w-4" /> O&apos;chirish
              </button>
            </div>
          )}
        </div>
        {viewers && (
          <div className="absolute inset-x-0 bottom-0 z-20 max-h-[60%] overflow-y-auto rounded-t-3xl bg-white p-4 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold">Ko&apos;rganlar ({viewers.length})</p>
              <button type="button" onClick={() => (setViewers(null), setPaused(false))} aria-label="Yopish" className="cursor-pointer rounded-full p-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            {viewers.length === 0 ? (
              <p className="text-sm text-slate-500">Hali hech kim ko&apos;rmagan</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {viewers.map((v, i) => (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <Initials name={v.name} size="sm" />
                    <span className="flex-1 truncate text-sm">{v.name}</span>
                    <span className="text-xs text-slate-400">{ago(v.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
