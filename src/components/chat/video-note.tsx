"use client";

import { useEffect, useRef, useState } from "react";
import { Send, SwitchCamera, X } from "lucide-react";
import type { ChatMessageItem } from "@/lib/chat/core";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { MIC_CONSTRAINTS, enhanceMic, preloadNoiseSuppressor } from "@/lib/audio/speech-chain";
import { applyRate, cycleRate, rateLabel, usePlaybackRate } from "./playback-rate";

// Dumaloq video xabar (Telegramdagidek): oldingi kamera, 60 s gacha, kichik o'lcham (~1 Mbit/s).
// Fayl serverdan o'tmaydi: imzolangan havola orqali to'g'ridan-to'g'ri omborga yuklanadi.

export const NOTE_MAX_S = 60;
const SIZE = 384;

function pickVideoMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4;codecs=avc1,mp4a", "video/mp4"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

async function sendNote(roomId: string, blob: Blob, mime: string, duration: number, replyTo: string | null): Promise<{ item?: ChatMessageItem; error?: string }> {
  const type = mime.split(";")[0];
  const base = { room: roomId, mime: type, duration, size: blob.size, replyTo };
  const post = async (body: object) => {
    const r = await fetch("/api/chat/media", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json().catch(() => ({}))) as { success?: boolean; error?: string; data?: unknown };
  };
  const signed = await post({ ...base, action: "note-sign" });
  if (!signed.success) return { error: signed.error || "Yuborib bo'lmadi" };
  const { uploadUrl, key } = signed.data as { uploadUrl: string; key: string };
  const put = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": type }, body: blob });
  if (!put.ok) return { error: "Videoni yuklab bo'lmadi" };
  const made = await post({ ...base, action: "note", key });
  return made.success ? { item: made.data as ChatMessageItem } : { error: made.error || "Yuborib bo'lmadi" };
}

/** Yozish oynasi: ochilishi bilan kamera yoqiladi, «●» — boshlash, «➤» — to'xtatib yuborish */
/** Bosib turib yozish: barmoq qo'yib yuborilganda `control(send)` chaqiriladi; `anchor` — tugma joyi (qo'yib yuborish nishoni) */
export interface VideoNoteHold {
  /** Recorder qo'yib yuborish funksiyasini shu orqali beradi (yopilganda — null) */
  register: (fn: ((send: boolean) => void) | null) => void;
  anchor: DOMRect | null;
  over: boolean;
}

export function VideoNoteRecorder({
  roomId,
  replyTo,
  onSent,
  onClose,
  hold,
}: {
  roomId: string;
  replyTo: string | null;
  onSent: (m: ChatMessageItem) => void;
  onClose: () => void;
  hold?: VideoNoteHold;
}) {
  const { toast } = useToast();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const cleanMic = useRef<{ stream: MediaStream; close: () => void } | null>(null);
  const rec = useRef<{ mr: MediaRecorder; chunks: Blob[]; start: number; send: boolean } | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [ready, setReady] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    preloadNoiseSuppressor();
    const mime = pickVideoMime();
    if (!mime || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Brauzeringiz video yozishni qo'llamaydi");
      onClose();
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: SIZE }, height: { ideal: SIZE }, frameRate: { ideal: 24, max: 30 } }, audio: MIC_CONSTRAINTS })
      .then(async (s) => {
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) video.current.srcObject = new MediaStream(s.getVideoTracks());
        // Yoziladigan oqim: kamera + tozalangan, balandroq ovoz
        const clean = await enhanceMic(s);
        if (!alive) return clean.close();
        cleanMic.current = clean;
        setReady(true);
      })
      .catch(() => {
        toast.error("Kamera yoki mikrofonga ruxsat berilmadi");
        onClose();
      });
    return () => {
      alive = false;
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
      cleanMic.current?.close();
      cleanMic.current = null;
    };
    // toast va onClose — barqaror
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  const stop = (send: boolean) => {
    const r = rec.current;
    if (!r || r.mr.state !== "recording") return;
    r.send = send;
    r.mr.stop();
  };

  useEffect(() => {
    if (seconds === null) return;
    const id = setInterval(() => {
      const r = rec.current;
      if (!r) return;
      const s = (Date.now() - r.start) / 1000;
      setSeconds(s);
      if (s >= NOTE_MAX_S && r.mr.state === "recording") stop(true);
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds === null]);

  const start = () => {
    const s = stream.current;
    const mime = pickVideoMime();
    if (!s || !mime) return;
    const audio = cleanMic.current?.stream.getAudioTracks() ?? s.getAudioTracks();
    const mr = new MediaRecorder(new MediaStream([...s.getVideoTracks(), ...audio]), { mimeType: mime, videoBitsPerSecond: 900_000, audioBitsPerSecond: 96_000 });
    const state = { mr, chunks: [] as Blob[], start: Date.now(), send: false };
    mr.ondataavailable = (e) => e.data.size && state.chunks.push(e.data);
    mr.onstop = () => {
      const duration = Math.round((Date.now() - state.start) / 1000);
      rec.current = null;
      setSeconds(null);
      if (!state.send) return void (hold && onClose());
      if (duration < 1) {
        toast.info("Juda qisqa — tugmani bosib turing, gapiring, keyin qo'yib yuboring");
        if (hold) onClose();
        return;
      }
      setBusy(true);
      void sendNote(roomId, new Blob(state.chunks, { type: mime.split(";")[0] }), mime, Math.min(duration, NOTE_MAX_S), replyTo).then((r) => {
        setBusy(false);
        if (r.error || !r.item) return toast.error(r.error ?? "Yuborib bo'lmadi");
        onSent(r.item);
        onClose();
      });
    };
    rec.current = state;
    mr.start(500);
    setSeconds(0);
  };

  // Bosib turish rejimi: kamera tayyor bo'lishi bilan yozish boshlanadi; qo'yib yuborilganda — yuborish yoki bekor
  const holding = Boolean(hold);
  useEffect(() => {
    if (holding && ready && !rec.current) start();
    // start — har renderda yangi, lekin faqat tayyor bo'lganda bir marta kerak
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holding, ready]);
  const register = hold?.register;
  useEffect(() => {
    if (!register) return;
    register((send: boolean) => {
      if (rec.current?.mr.state === "recording") stop(send);
      else onClose();
    });
    return () => register(null);
    // stop va onClose — har renderda yangi, lekin bir xil ish qiladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register]);

  const left = seconds === null ? 0 : seconds / NOTE_MAX_S;
  const R = 47;
  const C = 2 * Math.PI * R;
  return (
    <div
      data-scroll-lock
      className={cn("fixed inset-0 z-[90] flex flex-col items-center justify-center gap-6 bg-black/80 backdrop-blur-sm", hold && "pointer-events-none select-none bg-black/60")}
      role="dialog"
      aria-label="Video xabar yozish"
    >
      <div className="relative h-[min(72vw,320px)] w-[min(72vw,320px)]">
        <video ref={video} autoPlay muted playsInline className={cn("h-full w-full rounded-full bg-slate-900 object-cover", facing === "user" && "-scale-x-100")} />
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-[-8px] h-[calc(100%+16px)] w-[calc(100%+16px)] -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="2" />
          {seconds !== null && <circle cx="50" cy="50" r={R} fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left)} />}
        </svg>
        {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-white/70">Kamera yoqilmoqda…</p>}
      </div>
      <p className="h-5 text-sm font-semibold tabular-nums text-white">
        {busy ? "Yuborilmoqda…" : seconds !== null ? `● ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")} / 1:00` : hold ? "Kamera yoqilmoqda…" : "Bosing — yozish boshlanadi (1 daqiqagacha)"}
      </p>
      {hold && (
        <p className={cn("-mt-3 text-center text-xs font-semibold", hold.over ? "text-white/80" : "text-rose-300")}>
          {hold.over ? "Tugmada qo'yib yuboring — yuboriladi · chetga surib qo'yib yuborsangiz — bekor" : "Qo'yib yuborsangiz — bekor qilinadi"}
        </p>
      )}
      {/* Qo'yib yuborish nishoni — tugmaning o'z joyida */}
      {hold?.anchor && (
        <span
          className={cn("fixed grid place-items-center rounded-full text-white shadow-lg transition-transform", hold.over ? "scale-125 bg-rose-500" : "scale-100 bg-slate-500")}
          style={{ left: hold.anchor.left, top: hold.anchor.top, width: hold.anchor.width, height: hold.anchor.height }}
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/40" />
          <Send className="relative h-4 w-4" />
        </span>
      )}
      <div className={cn("flex items-center gap-6", hold && "hidden")}>
        <button
          type="button"
          onClick={() => (seconds !== null ? stop(false) : onClose())}
          aria-label={seconds !== null ? "Bekor qilish" : "Yopish"}
          className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="h-5 w-5" />
        </button>
        {seconds === null ? (
          <button type="button" disabled={!ready || busy} onClick={start} aria-label="Yozishni boshlash" className="grid h-16 w-16 cursor-pointer place-items-center rounded-full bg-white disabled:opacity-50">
            <span className="h-12 w-12 rounded-full bg-rose-500" />
          </button>
        ) : (
          <button type="button" onClick={() => stop(true)} aria-label="Yuborish" className="grid h-16 w-16 cursor-pointer place-items-center rounded-full bg-teal-500 text-white hover:bg-teal-600">
            <Send className="h-6 w-6" />
          </button>
        )}
        <button
          type="button"
          disabled={seconds !== null}
          onClick={() => {
            setReady(false);
            setFacing((f) => (f === "user" ? "environment" : "user"));
          }}
          aria-label="Kamerani almashtirish"
          className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40"
        >
          <SwitchCamera className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/** Xabardagi dumaloq video: bosganda ovoz bilan ijro/pauza; fayl faqat bosilganda yuklanadi */
export function VideoNotePlayer({ id, duration }: { id: string; duration: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const rate = usePlaybackRate();
  useEffect(() => applyRate(ref.current, rate), [rate]);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (!loaded) setLoaded(true);
    if (v.paused) {
      document.querySelectorAll<HTMLMediaElement>("audio[data-chat-voice], video[data-chat-note]").forEach((x) => x !== v && x.pause());
      void v.play().catch(() => {});
    } else v.pause();
  };
  const R = 48;
  const C = 2 * Math.PI * R;
  const total = Math.max(1, duration);
  return (
    <div className="relative h-48 w-48 sm:h-56 sm:w-56">
    <button type="button" onClick={toggle} aria-label={playing ? "Pauza" : "Video xabarni ko'rish"} className="relative block h-full w-full cursor-pointer">
      <video
        ref={ref}
        data-chat-note
        src={loaded ? `/api/chat/media?m=${id}` : undefined}
        preload="none"
        playsInline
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
        onLoadedData={(e) => {
          if (!playing && e.currentTarget.paused) void e.currentTarget.play().catch(() => {});
        }}
        className="h-full w-full rounded-full bg-gradient-to-br from-slate-700 to-slate-900 object-cover"
      />
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
        {playing && <circle cx="50" cy="50" r={R} fill="none" stroke="white" strokeOpacity=".9" strokeWidth="1.6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pos / total)} />}
      </svg>
      {!playing && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/45 text-xl text-white">▶</span>
        </span>
      )}
      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
        {Math.floor((playing ? total - pos : total) / 60)}:{String(Math.floor((playing ? total - pos : total) % 60)).padStart(2, "0")}
      </span>
    </button>
    <button
      type="button"
      onClick={cycleRate}
      aria-label={`Eshitish tezligi ${rateLabel(rate)} — almashtirish`}
      className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur hover:bg-black/70"
    >
      {rateLabel(rate)}
    </button>
    </div>
  );
}
