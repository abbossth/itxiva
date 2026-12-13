"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Clock, Coins, Flame, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { updateAttendanceSettingsAction } from "@/actions/settings.actions";
import {
  BOOST_MULTIPLIERS,
  DEFAULT_ATTENDANCE,
  MAX_TIERS,
  boostActive,
  type AttendanceSettings,
  type AttendanceTier,
} from "@/lib/attendance/settings";
import { dateFromKey, fromTashkentInputValue, toDateKey, toTashkentInputValue } from "@/lib/schedule";
import { cn } from "@/lib/utils";

const card = "p-4 sm:p-6 rounded-2xl bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4";
const hint = "text-xs text-slate-500 dark:text-slate-400";

/** Bo'sh maydon — NaN (saqlashda standart qiymat), aks holda butun son */
const num = (v: string) => (v === "" ? NaN : Math.round(Number(v)));
const show = (n: number) => (Number.isFinite(n) ? n : "");

function NumberBox({
  id,
  value,
  onChange,
  suffix,
  min = 0,
  className,
}: {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  suffix: string;
  min?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        value={show(value)}
        onChange={(e) => onChange(num(e.target.value))}
        className="w-20 text-right font-mono"
      />
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{suffix}</span>
    </span>
  );
}

export function AttendanceSettingsForm({ initial }: { initial: AttendanceSettings }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<AttendanceSettings>(initial);
  const [saving, setSaving] = useState(false);
  // Sahifa ochilgan vaqt (render ichida Date.now() chaqirilmasin)
  const [nowMs] = useState(() => Date.now());
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = <K extends keyof AttendanceSettings>(key: K, value: AttendanceSettings[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setTier = (i: number, patch: Partial<AttendanceTier>) =>
    setForm((f) => ({ ...f, tiers: f.tiers.map((t, j) => (j === i ? { ...t, ...patch } : t)) }));

  const addTier = () =>
    setForm((f) => {
      const last = f.tiers[f.tiers.length - 1];
      const untilMin = last ? (Number.isFinite(last.untilMin) ? last.untilMin : 0) + 5 : 5;
      const coins = last ? Math.max(0, (Number.isFinite(last.coins) ? last.coins : f.present) - 10) : f.present + 20;
      return { ...f, tiers: [...f.tiers, { untilMin, coins, xp: f.presentXp }] };
    });

  const save = async () => {
    try {
      setSaving(true);
      const res = await updateAttendanceSettingsAction(form);
      if (res.success) {
        toast.success(res.message || "Saqlandi");
        router.refresh();
      } else {
        toast.error(res.message || "Saqlab bo'lmadi");
      }
    } catch {
      toast.error("Saqlab bo'lmadi");
    } finally {
      setSaving(false);
    }
  };

  const boostNow = boostActive(form, new Date(nowMs));
  const boostPlanned = !boostNow && form.boostUntil && Date.parse(form.boostUntil) > nowMs;
  const tiersOverLate = form.lateAfterMin > 0 && form.tiers.some((t) => t.untilMin > form.lateAfterMin);

  return (
    <div className="space-y-4">
      <section className={card}>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Coins className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Davomat uchun coin va XP
          </h2>
          <p className={cn(hint, "mt-1")}>
            Har bir dars ochilganda shu qoida unga biriktiriladi. O&apos;zgartirsangiz, keyingi ochiladigan darslardan amal qiladi —
            o&apos;tgan darslarning coini qayta hisoblanmaydi. XP darajani oshiradi; davomat uchun uni kamroq qo&apos;yish tavsiya
            etiladi (daraja asosan vazifa va testlar bilan oshsin).
          </p>
        </div>

        <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
          {(
            [
              { label: "Kelgan", coin: "present", xp: "presentXp" },
              { label: "Kechikkan", coin: "late", xp: "lateXp" },
              { label: "Sababli", coin: "excused", xp: null },
            ] as const
          ).map((row) => (
            <div key={row.coin} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
              <span className="w-24 text-sm font-semibold text-slate-800 dark:text-slate-200">{row.label}</span>
              <NumberBox value={form[row.coin]} onChange={(n) => set(row.coin, n)} suffix="coin" />
              {row.xp && <NumberBox value={form[row.xp]} onChange={(n) => set(row.xp!, n)} suffix="XP" />}
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TriangleAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              Sababsiz kelmagan — jarima
            </h2>
            <p className={cn(hint, "mt-1 max-w-lg")}>
              Jarima dars tugagach olinadi; balans 0 dan pastga tushmaydi va XP olinmaydi.
            </p>
          </div>
          <Toggle
            checked={form.absentLadder}
            onChange={(v) => set("absentLadder", v)}
            label={form.absentLadder ? "Oy ichida oshib boradi" : "Har safar bir xil"}
          />
        </div>
        {form.absentLadder ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {form.ladder.map((amount, i) => (
              <label key={i} className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                {i === form.ladder.length - 1 ? `${i + 1}-martadan boshlab` : `${i + 1}-marta`}
                <NumberBox
                  value={amount}
                  onChange={(n) => set("ladder", form.ladder.map((x, j) => (j === i ? n : x)))}
                  suffix="coin"
                />
              </label>
            ))}
          </div>
        ) : (
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            Har bir qoldirilgan dars uchun
            <NumberBox value={form.absentFlat} onChange={(n) => set("absentFlat", n)} suffix="coin" />
          </label>
        )}
      </section>

      <section className={card}>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Kelish vaqtiga qarab coin
          </h2>
          <p className={cn(hint, "mt-1")}>
            QR yoki kod bilan davomatdan o&apos;tgan o&apos;quvchiga dars boshlanganidan (guruh jadvali bo&apos;yicha) necha daqiqa
            o&apos;tganiga qarab coin beriladi. Dars boshlanishidan oldin kelganlar — 0-daqiqa. Bosqichlardan keyin kelganlarga oddiy
            &quot;kelgan&quot; coini ({show(form.present)}).
          </p>
        </div>

        <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
          Dars boshlanganidan
          <NumberBox value={form.lateAfterMin} onChange={(n) => set("lateAfterMin", n)} suffix="daqiqa" />
          o&apos;tib kelgan — avtomatik &quot;kechikkan&quot;
          <span className={hint}>(0 — o&apos;chiq)</span>
        </label>

        {form.tiers.length > 0 && (
          <ol className="space-y-2">
            {form.tiers.map((t, i) => (
              <li
                key={i}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-slate-200/80 dark:border-slate-800/80 px-3 py-2 text-sm text-slate-700 dark:text-slate-300"
              >
                <span className="w-28 font-semibold">{i === 0 ? "Boshlanishidan" : `${show(form.tiers[i - 1].untilMin)} daqiqadan`}</span>
                <NumberBox value={t.untilMin} onChange={(n) => setTier(i, { untilMin: n })} suffix="daqiqagacha" />
                <span className="text-slate-400">→</span>
                <NumberBox value={t.coins} onChange={(n) => setTier(i, { coins: n })} suffix="coin" />
                <NumberBox value={t.xp} onChange={(n) => setTier(i, { xp: n })} suffix="XP" />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tiers: f.tiers.filter((_, j) => j !== i) }))}
                  className="ml-auto grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                  aria-label="Bosqichni o'chirish"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ol>
        )}
        {tiersOverLate && (
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            Bosqichlar kechikish chegarasidan ({form.lateAfterMin} daqiqa) oshmasligi kerak.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {form.tiers.length < MAX_TIERS && (
            <Button variant="secondary" size="sm" onClick={addTier}>
              <Plus className="mr-1 h-4 w-4" />
              Bosqich qo&apos;shish
            </Button>
          )}
          {form.tiers.length === 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  lateAfterMin: f.lateAfterMin || 15,
                  tiers: [
                    { untilMin: 1, coins: f.present + 20, xp: f.presentXp + 5 },
                    { untilMin: 5, coins: f.present, xp: f.presentXp },
                    { untilMin: 15, coins: Math.round(f.present * 0.6), xp: Math.max(0, f.presentXp - 5) },
                  ],
                }))
              }
            >
              Namuna: o&apos;z vaqtida +{show(form.present + 20)}, 5 daqiqagacha +{show(form.present)}, 15 daqiqadan — kechikkan
            </Button>
          )}
        </div>
      </section>

      <section className={card}>
        <div>
          <h2 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            Aksiya davri
            {boostNow ? (
              <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-black text-white">hozir faol</span>
            ) : boostPlanned ? (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-black text-slate-900">rejalashtirilgan</span>
            ) : null}
          </h2>
          <p className={cn(hint, "mt-1")}>
            Shu oraliqda ochilgan darslarda kelgan va kechikkanlarning coini ko&apos;paytiriladi (XP o&apos;zgarmaydi). Masalan,
            imtihon haftasida yoki bayramda davomat uchun ×2.
          </p>
        </div>
        <SegmentedControl
          ariaLabel="Aksiya ko'paytiruvchisi"
          value={form.boostMultiplier}
          onChange={(v) => set("boostMultiplier", v)}
          options={BOOST_MULTIPLIERS.map((m) => ({ value: m, label: `×${m}` }))}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Boshlanishi
            <Input
              type="datetime-local"
              value={form.boostFrom ? toTashkentInputValue(form.boostFrom) : ""}
              onChange={(e) => set("boostFrom", fromTashkentInputValue(e.target.value)?.toISOString() ?? null)}
              className="mt-1"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Tugashi
            <Input
              type="datetime-local"
              value={form.boostUntil ? toTashkentInputValue(form.boostUntil) : ""}
              onChange={(e) => set("boostUntil", fromTashkentInputValue(e.target.value)?.toISOString() ?? null)}
              className="mt-1"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "Bugun", days: 0 },
            { label: "3 kun", days: 3 },
            { label: "1 hafta", days: 7 },
            { label: "1 oy", days: 30 },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => {
                const today = toDateKey();
                const from = dateFromKey(today, "00:00");
                const until = dateFromKey(today, "23:59").getTime() + b.days * 86_400_000;
                setForm((f) => ({ ...f, boostFrom: from.toISOString(), boostUntil: new Date(until).toISOString() }));
              }}
              className="cursor-pointer rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-300 hover:bg-amber-50 dark:bg-slate-900 dark:text-amber-300"
            >
              <CalendarClock className="mr-1 inline h-3.5 w-3.5" />
              {b.label}
            </button>
          ))}
          {(form.boostFrom || form.boostUntil) && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, boostFrom: null, boostUntil: null }))}
              className="cursor-pointer rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-300 hover:bg-rose-50 dark:bg-slate-900"
            >
              Aksiyani to&apos;xtatish
            </button>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={save} isLoading={saving} disabled={!dirty || tiersOverLate}>
          Saqlash
        </Button>
        <Button variant="ghost" onClick={() => setForm(DEFAULT_ATTENDANCE)} disabled={JSON.stringify(form) === JSON.stringify(DEFAULT_ATTENDANCE)}>
          Standart qiymatlar
        </Button>
        {dirty && <span className="text-xs text-amber-700 dark:text-amber-400">Saqlanmagan o&apos;zgarishlar bor</span>}
      </div>
    </div>
  );
}
