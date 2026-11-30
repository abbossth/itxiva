"use client";

import { useCallback, useEffect, useState } from "react";
import { Mic, Volume2 } from "lucide-react";

// Jonli o'yinga kirishdan oldin majburiy: mikrofonga ruxsat (ovozli suhbat) va karnay (o'yin ovozi) tekshiruvi.
// Ruxsat oldin berilgan bo'lsa — darhol o'tadi. Qurilmada mikrofon umuman bo'lmasa (NotFoundError) — faqat karnay
// tekshiriladi, chunki so'raydigan narsa yo'q.

type GateStatus = "checking" | "need" | "asking" | "denied" | "unsupported" | "ok";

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

  const request = useCallback(async () => {
    setStatus("asking");
    beep();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      if (name !== "NotFoundError") {
        setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "need");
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

  return { status, request, ok: status === "ok" };
}

export function MediaGateView({ gate }: { gate: ReturnType<typeof useMediaGate> }) {
  if (gate.status === "checking") {
    return <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-slate-300">Mikrofon tekshirilmoqda…</div>;
  }
  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <div className="flex items-center gap-3 text-5xl" aria-hidden>
        <Mic className="h-12 w-12 text-emerald-300" />
        <Volume2 className="h-12 w-12 text-sky-300" />
      </div>
      <h2 className="text-2xl font-black">Mikrofon va ovozga ruxsat bering</h2>
      <p className="max-w-sm text-sm text-slate-300">
        Jonli o&apos;yinda jamoadoshlar bilan ovozli suhbat va o&apos;yin ovozlari bor. O&apos;yinga kirish uchun ruxsat berish majburiy.
      </p>
      {gate.status === "denied" ? (
        <div className="max-w-sm space-y-2 rounded-2xl bg-rose-500/15 p-4 text-left text-sm text-rose-100 ring-1 ring-rose-400/30">
          <p className="font-black">Mikrofon taqiqlangan. Qanday yoqiladi:</p>
          <p>
            • <b>Chrome (Android/kompyuter):</b> manzil satridagi 🔒 belgisi → «Ruxsatlar» → «Mikrofon» → «Ruxsat berish», keyin sahifani yangilang.
          </p>
          <p>
            • <b>iPhone (Safari):</b> manzil satridagi «aA» → «Sayt sozlamalari» → «Mikrofon» → «Ruxsat berish».
          </p>
          <p>
            • <b>O&apos;rnatilgan ilova:</b> telefon sozlamalari → Ilovalar → Chrome → Ruxsatlar → Mikrofon.
          </p>
        </div>
      ) : gate.status === "unsupported" ? (
        <p className="max-w-sm rounded-2xl bg-amber-500/15 p-4 text-sm font-semibold text-amber-100 ring-1 ring-amber-400/30">
          Bu brauzer mikrofonni qo&apos;llamaydi. Saytni Chrome yoki Safari&apos;da oching.
        </p>
      ) : null}
      {gate.status !== "unsupported" && (
        <button
          type="button"
          onClick={() => void gate.request()}
          disabled={gate.status === "asking"}
          className="quiz-pulse inline-flex min-h-[60px] w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white text-lg font-black text-slate-900 disabled:opacity-60"
        >
          <Mic className="h-6 w-6" /> {gate.status === "asking" ? "Ruxsat kutilmoqda…" : gate.status === "denied" ? "Qayta tekshirish" : "Ruxsat berish"}
        </button>
      )}
      <p className="text-[11px] text-slate-400">Bir marta ruxsat bersangiz, keyingi o&apos;yinlarda qayta so&apos;ralmaydi. Ovozli suhbatda mikrofonni o&apos;zingiz yoqasiz.</p>
    </div>
  );
}
