"use client";

import { useState } from "react";
import { Crown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { updatePremiumPriceAction } from "@/actions/settings.actions";
import { PREMIUM_DAYS, PREMIUM_PRICE, PREMIUM_PRICE_MAX, PREMIUM_PRICE_MIN } from "@/lib/premium";

/** Ustoz: IT Xiva Premium narxini (1 oy uchun, coin) o'zgartirish — keyingi xaridlardan amal qiladi */
export function PremiumPriceCard({ price }: { price: number }) {
  const { toast } = useToast();
  const [saved, setSaved] = useState(price);
  const [value, setValue] = useState(String(price));
  const [busy, setBusy] = useState(false);
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= PREMIUM_PRICE_MIN && n <= PREMIUM_PRICE_MAX;
  const save = async () => {
    setBusy(true);
    const r = await updatePremiumPriceAction(n);
    setBusy(false);
    if (!r.success) return toast.error(r.message ?? "Saqlab bo'lmadi");
    setSaved(n);
    toast.success(r.message ?? "Saqlandi");
  };
  return (
    <Card className="flex flex-col gap-3 bg-gradient-to-r from-violet-50 to-fuchsia-50 p-4 sm:flex-row sm:items-center dark:from-violet-500/10 dark:to-fuchsia-500/10">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
          <Crown className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-bold">IT Xiva Premium narxi</p>
          <p className="text-xs text-slate-500">
            {PREMIUM_DAYS} kun uchun. Hozir: <b className="text-violet-700 dark:text-violet-300">{saved} coin</b>
            {saved !== PREMIUM_PRICE && <> · sukut bo&apos;yicha {PREMIUM_PRICE}</>}. Yangi narx keyingi xaridlardan amal qiladi.
          </p>
        </div>
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid && n !== saved) void save();
        }}
      >
        <label className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 focus-within:ring-2 focus-within:ring-violet-500/40 dark:border-slate-700 dark:bg-slate-900">
          <input
            type="number"
            inputMode="numeric"
            min={PREMIUM_PRICE_MIN}
            max={PREMIUM_PRICE_MAX}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Premium narxi, coin"
            className="w-24 bg-transparent text-right font-bold tabular-nums outline-none"
          />
          <span className="text-sm text-slate-500">coin</span>
        </label>
        <Button type="submit" variant="primary" isLoading={busy} disabled={!valid || n === saved}>
          Saqlash
        </Button>
      </form>
    </Card>
  );
}
