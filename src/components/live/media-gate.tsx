"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";

// Jonli o'yin: mikrofonga ruxsat so'raladi (ovozli suhbat uchun), lekin majburiy emas — rad etsa ham o'ynaydi.
// Ruxsat oldin berilgan bo'lsa — darhol o'tadi. Qurilmada mikrofon umuman bo'lmasa (NotFoundError) — faqat karnay
// tekshiriladi, chunki so'raydigan narsa yo'q.

type GateStatus = "checking" | "need" | "asking" | "dismissed" | "denied" | "unsupported" | "ok";

const OK_KEY = "itxiva:live-media-ok";

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    setTimeout(() => void ctx.close(), 800);
  } catch {
    /* ovoz chiqmasa ham davom etadi */
  }
}

export function useMediaGate() {
  const [status, setStatus] = useState<GateStatus>("checking");

  useEffect(() => {
    let alive = true;
    const pass = () => {
      if (alive) setStatus("ok");
    };
    const need = () => {
      if (alive) setStatus("need");
    };
    let remembered = false;
    try {
      remembered = sessionStorage.getItem(OK_KEY) === "1";
    } catch {
      /* e'tiborsiz */
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setTimeout(() => {
        if (alive) setStatus("unsupported");
      }, 0);
      return () => {
        alive = false;
      };
    }
    const perms = navigator.permissions?.query({ name: "microphone" as PermissionName });
    if (!perms) {
      setTimeout(remembered ? pass : need, 0);
    } else {
      perms
        .then((p) => {
          if (p.state === "granted") pass();
          else if (p.state === "denied") {
            if (alive) setStatus("denied");
          }
          else need();
        })
        .catch(() => (remembered ? pass() : need()));
    }
    return () => {
      alive = false;
    };
  }, []);

  const request = useCallback(async (auto = false) => {
    setStatus("asking");
    // Ovoz faqat bosilganda chiqadi (brauzer avtomatik ovozga ruxsat bermaydi)
    if (!auto) beep();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      if (name !== "NotFoundError") {
        // Oynani shunchaki yopgan bo'lsa ruxsat holati "prompt"ligicha qoladi — qayta so'rash mumkin
        let state: string | null = null;
        try {
          state = (await navigator.permissions?.query({ name: "microphone" as PermissionName }))?.state ?? null;
        } catch {
          state = null;
        }
        setStatus(state === "denied" || (state === null && name === "SecurityError") ? "denied" : "dismissed");
        return;
      }
    }
    try {
      sessionStorage.setItem(OK_KEY, "1");
    } catch {
      /* e'tiborsiz */
    }
    setStatus("ok");
  }, []);

  // Sahifa ochilishi bilan brauzerning o'zi "Mikrofonga ruxsat berasizmi?" deb so'raydi (bir marta)
  const autoAsked = useRef(false);
  useEffect(() => {
    if (status !== "need" || autoAsked.current) return;
    autoAsked.current = true;
    const t = setTimeout(() => void request(true), 400);
    return () => clearTimeout(t);
  }, [status, request]);

  return { status, request, ok: status === "ok" };
}

/** Brauzer so'raydigan oynaning soddalashtirilgan ko'rinishi: qaysi tugmani bosish kerakligi ko'rsatiladi */
function PromptMock() {
  return (
    <div className="w-full max-w-xs rounded-2xl bg-white p-3 text-left text-slate-800 shadow-2xl ring-4 ring-amber-300/60">
      <p className="flex items-center gap-2 text-sm font-bold">
        <Mic className="h-4 w-4 text-slate-500" /> itxiva.uz mikrofondan foydalanmoqchi
      </p>
      <div className="mt-3 flex justify-end gap-2 text-sm font-bold">
        <span className="rounded-lg px-3 py-1.5 text-slate-400 line-through decoration-2">Ruxsat bermaslik</span>
        <span className="relative rounded-lg bg-blue-600 px-3 py-1.5 text-white ring-4 ring-amber-300">
          Ruxsat berish
          <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 animate-bounce text-xl" aria-hidden>
            👆
          </span>
        </span>
      </div>
    </div>
  );
}

/**
 * Mikrofon so'rovi — o'yinni TO'SMAYDI: brauzer «Ruxsat berasizmi?» deb so'raydi, ekranda qaysi tugmani bosish
 * ko'rsatiladi. Ruxsat bersa — yo'qoladi; rad etsa yoki «Keyinroq» bossa — o'yin davom etadi (faqat ovozli suhbatsiz).
 */
export function MediaPrompt({ gate }: { gate: ReturnType<typeof useMediaGate> }) {
  const [closed, setClosed] = useState(false);
  if (closed || gate.status === "ok" || gate.status === "checking" || gate.status === "unsupported") return null;
  return (
    <div className="relative mb-3 rounded-2xl bg-white/10 p-3 text-left text-sm ring-1 ring-white/15">
      <button type="button" onClick={() => setClosed(true)} className="absolute right-2 top-2 cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-slate-300 hover:bg-white/10">
        Keyinroq
      </button>
      <p className="flex items-center gap-2 pr-16 font-black">
        <Mic className="h-4 w-4 shrink-0 text-emerald-300" /> Ovozli suhbat uchun mikrofonga ruxsat bering
      </p>
      {gate.status === "denied" ? (
        <p className="mt-1 text-xs text-slate-300">
          Mikrofon oldin taqiqlangan. Yoqish uchun: manzil satridagi <b>🔒</b> → «Ruxsatlar» → «Mikrofon» → «Ruxsat berish», keyin sahifani yangilang. O&apos;yinda bemalol qatnashaverasiz.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-slate-300">
            {gate.status === "asking" ? (
              <>
                Brauzer hozir so&apos;rayapti — <b className="text-amber-200">«Ruxsat berish»</b> (Allow) ni bosing:
              </>
            ) : (
              <>
                Tugmani bosing, brauzer so&apos;raganda <b className="text-amber-200">«Ruxsat berish»</b> ni tanlang. Ruxsatsiz ham o&apos;ynayverasiz.
              </>
            )}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {gate.status === "asking" ? (
              <div className="origin-left scale-90">
                <PromptMock />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void gate.request()}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 text-sm font-black text-slate-900"
              >
                <Mic className="h-4 w-4" /> Mikrofonga ruxsat berish
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
