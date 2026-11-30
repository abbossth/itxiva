"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Volume2 } from "lucide-react";

// Jonli o'yinga kirishdan oldin majburiy: mikrofonga ruxsat (ovozli suhbat) va karnay (o'yin ovozi) tekshiruvi.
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

export function MediaGateView({ gate }: { gate: ReturnType<typeof useMediaGate> }) {
  if (gate.status === "checking") {
    return <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-slate-300">Mikrofon tekshirilmoqda…</div>;
  }
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <div className="flex items-center gap-3" aria-hidden>
        <Mic className="h-10 w-10 text-emerald-300" />
        <Volume2 className="h-10 w-10 text-sky-300" />
      </div>
      <h2 className="text-2xl font-black">O&apos;yinga kirish uchun mikrofonga ruxsat bering</h2>
      {gate.status === "denied" ? (
        <div className="max-w-sm space-y-2 rounded-2xl bg-rose-500/15 p-4 text-left text-sm text-rose-100 ring-1 ring-rose-400/30">
          <p className="font-black">Mikrofon oldin taqiqlangan, shuning uchun brauzer endi so&apos;ramaydi. Uni qo&apos;lda yoqing:</p>
          <p>
            1. Yuqoridagi manzil satrida <b>🔒</b> (yoki <b>ⓘ</b>) belgisini bosing.
          </p>
          <p>
            2. <b>«Ruxsatlar»</b> → <b>«Mikrofon»</b> → <b>«Ruxsat berish»</b> ni tanlang.
          </p>
          <p>3. Sahifani yangilang (pastga torting yoki ⟳).</p>
          <p className="text-xs text-rose-200/80">
            iPhone (Safari): manzil satridagi <b>«aA»</b> → «Sayt sozlamalari» → «Mikrofon» → «Ruxsat berish». O&apos;rnatilgan ilova: telefon sozlamalari → Ilovalar → Chrome → Ruxsatlar → Mikrofon.
          </p>
        </div>
      ) : gate.status === "unsupported" ? (
        <p className="max-w-sm rounded-2xl bg-amber-500/15 p-4 text-sm font-semibold text-amber-100 ring-1 ring-amber-400/30">
          Bu brauzer mikrofonni qo&apos;llamaydi. Saytni Chrome yoki Safari&apos;da oching.
        </p>
      ) : (
        <>
          <p className="max-w-sm text-sm text-slate-200">
            {gate.status === "asking" ? (
              <>
                Hozir ekranda brauzer <b>«Mikrofonga ruxsat berasizmi?»</b> deb so&apos;raydi. U yerda <b className="text-amber-200">«Ruxsat berish»</b> (yoki <b className="text-amber-200">«Allow»</b>, «Разрешить») tugmasini bosing:
              </>
            ) : gate.status === "dismissed" ? (
              <>
                Oyna yopilib qoldi. Pastdagi tugmani bosing — brauzer yana so&apos;raydi, bu safar <b className="text-amber-200">«Ruxsat berish»</b> ni bosing:
              </>
            ) : (
              <>
                Pastdagi tugmani bosing. Brauzer <b>«Mikrofonga ruxsat berasizmi?»</b> deb so&apos;raydi — <b className="text-amber-200">«Ruxsat berish»</b> ni bosing:
              </>
            )}
          </p>
          <PromptMock />
          <p className="max-w-sm pt-4 text-xs text-slate-400">Oyna ekranning tepasida yoki pastida chiqadi. Bu faqat jonli o&apos;yindagi ovozli suhbat uchun.</p>
        </>
      )}
      {gate.status !== "unsupported" && (
        <button
          type="button"
          onClick={() => void gate.request()}
          disabled={gate.status === "asking"}
          className="quiz-pulse inline-flex min-h-[60px] w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white text-lg font-black text-slate-900 disabled:opacity-60"
        >
          <Mic className="h-6 w-6" /> {gate.status === "asking" ? "Brauzer oynasiga qarang…" : gate.status === "denied" ? "Yoqdim, qayta tekshirish" : "Mikrofonga ruxsat berish"}
        </button>
      )}
      <p className="text-[11px] text-slate-400">Bir marta ruxsat bersangiz, keyingi o&apos;yinlarda qayta so&apos;ralmaydi. Mikrofonni o&apos;yin ichida o&apos;zingiz yoqasiz yoki o&apos;chirasiz.</p>
    </div>
  );
}
