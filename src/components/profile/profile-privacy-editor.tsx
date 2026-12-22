"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { saveProfilePrivacyAction } from "@/actions/profile-privacy.actions";
import { ABOUT_MAX, PROFILE_FIELDS, fieldsFor, type ProfilePrivacy } from "@/lib/profile-privacy";
import { cn } from "@/lib/utils";

/** O'quvchi: ommaviy profilda nima ko'rinadi va «O'zim haqimda». Profil sahifasida ham, Sozlamalarda ham */
export function ProfilePrivacyEditor({
  initial,
  initialAbout,
  collapsible = false,
  profileHref,
  role = "student",
}: {
  /** Ustozda — faqat ma'noli bandlar (o'zim haqimda, personaj, sovg'a, obuna, sana) */
  role?: "mentor" | "student";
  initial: ProfilePrivacy;
  initialAbout: string;
  collapsible?: boolean;
  /** «Boshqalar qanday ko'radi» havolasi (Sozlamalarda) */
  profileHref?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [saved, setSaved] = useState({ privacy: initial, about: initialAbout });
  const [privacy, setPrivacy] = useState(initial);
  const [about, setAbout] = useState(initialAbout);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(!collapsible);
  const FIELDS = PROFILE_FIELDS.filter((f) => fieldsFor(role).includes(f.key));
  const dirty = about !== saved.about || FIELDS.some((f) => privacy[f.key] !== saved.privacy[f.key]);
  const shown = FIELDS.filter((f) => privacy[f.key]).length;

  const save = async () => {
    setBusy(true);
    const r = await saveProfilePrivacyAction({ privacy, about });
    setBusy(false);
    if (!r.success || !r.data) return toast.error(r.message ?? "Saqlab bo'lmadi");
    setSaved(r.data);
    setPrivacy(r.data.privacy);
    setAbout(r.data.about);
    toast.success("Profilingiz ko'rinishi saqlandi");
    router.refresh();
  };

  return (
    <section id="privacy" className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-surface sm:p-5">
      <button
        type="button"
        onClick={() => collapsible && setOpen((v) => !v)}
        aria-expanded={open}
        className={cn("flex w-full items-center gap-3 text-left", collapsible ? "cursor-pointer" : "cursor-default")}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-300">
          <Eye className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-slate-900 dark:text-slate-100">Profilim ko&apos;rinishi</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {role === "mentor" ? "O'quvchilar" : "Boshqa o'quvchilar"} nimani ko&apos;radi — o&apos;zingiz tanlang · {shown}/{FIELDS.length} ko&apos;rinadi
          </span>
        </span>
        {collapsible && <ChevronDown className={cn("h-5 w-5 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />}
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">O&apos;zim haqimda</span>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value.slice(0, ABOUT_MAX))}
              rows={2}
              maxLength={ABOUT_MAX}
              placeholder="Masalan: Python va o'yinlar yasashni yaxshi ko'raman 🎮"
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <span className="block text-right text-[10px] tabular-nums text-slate-400">
              {about.length}/{ABOUT_MAX}
            </span>
          </label>

          <ul className="grid gap-2 sm:grid-cols-2">
            {FIELDS.map((f) => {
              const on = privacy[f.key];
              return (
                <li key={f.key}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => setPrivacy((p) => ({ ...p, [f.key]: !p[f.key] }))}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500",
                      on ? "border-teal-500/30 bg-teal-500/5" : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
                    )}
                  >
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-xl", on ? "bg-teal-500/15 text-teal-600 dark:text-teal-300" : "bg-slate-200 text-slate-500 dark:bg-slate-800")}>
                      {on ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm font-semibold", on ? "text-slate-900 dark:text-slate-100" : "text-slate-500")}>{f.label}</span>
                      <span className="block text-[11px] leading-snug text-slate-500 dark:text-slate-400">{f.hint}</span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "relative h-6 w-11 shrink-0 rounded-full transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform",
                        on ? "bg-teal-600 after:translate-x-5" : "bg-slate-300 dark:bg-slate-700"
                      )}
                    />
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Ismingiz doim ko&apos;rinadi. Login, coin balansi, baholar, davomat va shaxsiy ma&apos;lumotlaringiz hech kimga ko&apos;rinmaydi. Ustoz hammasini ko&apos;radi.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={() => void save()} isLoading={busy} disabled={!dirty}>
              Saqlash
            </Button>
            {dirty && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setPrivacy(saved.privacy);
                  setAbout(saved.about);
                }}
              >
                Bekor qilish
              </Button>
            )}
            {profileHref && (
              <a href={profileHref} className="ml-auto text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
                Boshqalar qanday ko&apos;radi →
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
