"use client";

import { useEffect, useState } from "react";
import { Download, Mic, Smartphone, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const HIDE_KEY = "itxiva:install-card-hidden";

/**
 * O'quvchi bosh sahifasi: saytni telefonga ilova (PWA) qilib o'rnatish va jonli o'yin ovozli suhbati uchun mikrofon
 * va karnayga oldindan ruxsat berish. O'rnatilgan ilovada (standalone) faqat mikrofon tekshiruvi qoladi.
 */
export function InstallAppCard() {
  const [ready, setReady] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const [mic, setMic] = useState<"unknown" | "granted" | "denied" | "testing">("unknown");

  useEffect(() => {
    const t = setTimeout(() => {
      setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
      try {
        setHidden(localStorage.getItem(HIDE_KEY) === "1");
      } catch {
        /* e'tiborsiz */
      }
      setReady(true);
    }, 0);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    const onInstalled = () => setStandalone(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Ruxsat holati (brauzer qo'llasa)
    void navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((p) => {
        if (p.state === "granted") setMic("granted");
        else if (p.state === "denied") setMic("denied");
      })
      .catch(() => {});
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const r = await prompt.userChoice.catch(() => null);
    if (r?.outcome === "accepted") setStandalone(true);
    setPrompt(null);
  };

  // Mikrofonga ruxsat so'raladi va karnaydan qisqa ovoz chiqariladi (ovozli suhbat o'yin paytida darhol ishlasin)
  const testAudio = async () => {
    setMic("testing");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMic("granted");
    } catch {
      setMic("denied");
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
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
      /* ovoz chiqmasa ham mikrofon natijasi ko'rsatiladi */
    }
  };

  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem(HIDE_KEY, "1");
    } catch {
      /* e'tiborsiz */
    }
  };

  // Yopilgan yoki hammasi tayyor (o'rnatilgan va mikrofon ruxsati bor) — ko'rsatilmaydi
  if (!ready || hidden || (standalone && mic === "granted")) return null;

  return (
    <section aria-label="Ilovani o'rnatish" className="stagger-item relative space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <button type="button" onClick={hide} aria-label="Yopish" className="absolute right-2 top-2 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
        <X className="h-4 w-4" />
      </button>
      {!standalone && (
        <div className="flex items-start gap-3 pr-6">
          <Smartphone className="mt-0.5 h-6 w-6 shrink-0 text-violet-600" />
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">ITXiva&apos;ni telefoningizga ilova qilib o&apos;rnating</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bosh ekranda belgi paydo bo&apos;ladi, sayt to&apos;liq ekranda ilovadek ochiladi va bildirishnomalar keladi.
            </p>
            {prompt ? (
              <Button type="button" size="sm" onClick={() => void install()} className="mt-1 gap-1.5">
                <Download className="h-4 w-4" /> Ilovani o&apos;rnatish
              </Button>
            ) : ios ? (
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                iPhone/iPad: Safari&apos;da pastdagi <b>«Ulashish»</b> (⬆️) tugmasini bosing → <b>«Bosh ekranga qo&apos;shish»</b> → <b>«Qo&apos;shish»</b>.
              </p>
            ) : (
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Android: Chrome&apos;da yuqoridagi <b>⋮</b> menyu → <b>«Ilovani o&apos;rnatish»</b> (yoki «Bosh ekranga qo&apos;shish»).
              </p>
            )}
          </div>
        </div>
      )}
      <div className="flex items-start gap-3 pr-6">
        <Mic className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">Mikrofon va ovozni sozlang</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Jonli o&apos;yindagi ovozli suhbat uchun bir marta ruxsat bering — o&apos;yin paytida qayta so&apos;ralmaydi.
          </p>
          {mic === "granted" ? (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ Mikrofonga ruxsat berilgan. Qisqa ovoz eshitildimi? Eshitilmasa — telefon ovozini oshiring.</p>
          ) : mic === "denied" ? (
            <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
              Mikrofon taqiqlangan. Manzil satridagi 🔒 belgisini bosing → «Mikrofon» → «Ruxsat berish» (ilovada: telefon sozlamalari → Ilovalar → Chrome → Ruxsatlar → Mikrofon).
            </p>
          ) : null}
          {mic !== "granted" && (
            <Button type="button" size="sm" variant="secondary" onClick={() => void testAudio()} disabled={mic === "testing"} className="mt-1 gap-1.5">
              <Volume2 className="h-4 w-4" /> {mic === "testing" ? "Tekshirilmoqda…" : "Mikrofon va ovozni tekshirish"}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
