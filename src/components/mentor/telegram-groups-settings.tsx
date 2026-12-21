"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Send, Trash2, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import {
  fixTelegramWebhookAction,
  getTelegramDiagnosticsAction,
  getTelegramGroupsAction,
  removeTelegramChatAction,
  setTelegramChatAction,
  testTelegramChatAction,
  type TelegramGroupsOverview,
} from "@/actions/telegram.actions";
import type { TelegramChatRow } from "@/lib/telegram/groups";
import type { TelegramDiagnostics } from "@/lib/telegram/diagnostics";
import { cn, formatDateTimeUz } from "@/lib/utils";

// Mentor: bot qo'shilgan Telegram guruhlari. Nomidan aniqlanadi ("8.2 | Dasturlash", "Teacher Abbos | O'quvchilar");
// ustoz qo'shgan bo'lsa — o'zi faollashadi, aks holda shu yerda tasdiqlanadi. Guruhni qo'lda ham tanlash mumkin.

const card = "p-4 sm:p-6 rounded-2xl bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4";

export function TelegramGroupsSettings() {
  const { toast } = useToast();
  const [data, setData] = useState<TelegramGroupsOverview | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => setData(await getTelegramGroupsAction()), []);
  useEffect(() => {
    void getTelegramGroupsAction().then(setData);
  }, []);

  const run = async (id: string, fn: () => Promise<{ success: boolean; message?: string }>) => {
    setBusy(id);
    const r = await fn();
    setBusy(null);
    if (r.success) toast.success(r.message ?? "Saqlandi");
    else toast.error(r.message ?? "Xato");
    await load();
  };

  if (!data) return <div className={card}>Yuklanmoqda…</div>;

  return (
    <div className="space-y-4">
      <section className={card}>
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
            <Send className="h-5 w-5" />
          </span>
          <div className="min-w-0 text-sm">
            <p className="font-bold text-slate-900 dark:text-slate-100">Telegram guruhlari</p>
            <p className="text-slate-600 dark:text-slate-400">
              Botni {data.botUsername ? <b>@{data.botUsername}</b> : "ITXiva botini"} Telegram guruhingizga qo&apos;shing. Guruh nomidan o&apos;zi aniqlaydi:
              «8.2 | Dasturlash» — 8.2 guruhi, «Teacher Abbos | O&apos;quvchilar» — umumiy guruh. Siz qo&apos;shsangiz (saytda Telegram&apos;ingiz ulangan bo&apos;lsa)
              — darhol ishlaydi; boshqa odam qo&apos;shsa — shu yerda tasdiqlaysiz.
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Guruhga keladi: yangi imtihon, imtihondan 1 kun va 1 soat oldin eslatma (o&apos;z kuni va vaqti bilan), natijalar e&apos;loni, e&apos;lonlaringiz
              («hammaga» — umumiy guruhga), uyga vazifa muddati. Guruhda <b>/imtihon</b> — yaqin imtihonlar.
            </p>
            {!data.available && <p className="mt-2 font-semibold text-rose-600">Serverda bot sozlanmagan (TELEGRAM_BOT_TOKEN).</p>}
          </div>
        </div>
      </section>

      <BotHealth />

      {data.chats.length === 0 ? (
        <section className={cn(card, "text-sm text-slate-600 dark:text-slate-400 space-y-1")}>
          <p className="font-semibold text-slate-800 dark:text-slate-200">Hali birorta guruh ro&apos;yxatda yo&apos;q.</p>
          <p>
            Bot guruhda bo&apos;lsa-yu, bu yerda ko&apos;rinmasa: yuqoridagi «Bot holati»ni tekshiring, keyin guruhda <b>/ulash</b> deb yozing. Bot guruhni
            darhol ro&apos;yxatga oladi va siz yozgan bo&apos;lsangiz, darhol faollashtiradi.
          </p>
        </section>
      ) : (
        <section className={cn(card, "space-y-3")}>
          {data.chats.map((c) => (
            <ChatRow key={c.id} chat={c} groups={data.groups} busy={busy === c.id} onSave={(target, active) => run(c.id, () => setTelegramChatAction({ id: c.id, target, active }))} onTest={() => run(c.id, () => testTelegramChatAction(c.id))} onRemove={() => run(c.id, () => removeTelegramChatAction(c.id))} />
          ))}
        </section>
      )}
    </div>
  );
}

function ChatRow({
  chat,
  groups,
  busy,
  onSave,
  onTest,
  onRemove,
}: {
  chat: TelegramChatRow;
  groups: { id: string; label: string }[];
  busy: boolean;
  onSave: (target: string, active: boolean) => void;
  onTest: () => void;
  onRemove: () => void;
}) {
  const initial = chat.kind === "general" ? "general" : chat.groupId ?? "";
  const [target, setTarget] = useState(initial);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const active = chat.status === "active";
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:flex-row sm:items-center">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800">
        <Users className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{chat.title || "Nomsiz guruh"}</p>
        <p className="text-xs text-slate-500">
          <span className={cn("font-semibold", active ? "text-emerald-600" : "text-amber-600")}>{active ? "● Faol" : "● Tasdiqlash kutilmoqda"}</span> · {chat.label}
          {chat.lastError ? <span className="text-rose-600"> · oxirgi xato: {chat.lastError}</span> : null}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={target} onChange={(e) => setTarget(e.target.value)} className="w-44" aria-label="Qaysi guruh">
          <option value="">— tanlang —</option>
          <option value="general">Umumiy (barcha o&apos;quvchilar)</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label} guruhi
            </option>
          ))}
        </Select>
        {active ? (
          <>
            {target !== initial && (
              <Button size="sm" onClick={() => onSave(target, true)} isLoading={busy} disabled={!target}>
                Saqlash
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={onTest} disabled={busy}>
              Sinov xabari
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => onSave(target, true)} isLoading={busy} disabled={!target}>
            Tasdiqlash
          </Button>
        )}
        {confirmRemove ? (
          <Button size="sm" variant="danger" onClick={onRemove} disabled={busy}>
            Ha, chiqarish
          </Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(true)} aria-label="Botni guruhdan chiqarish" title="Botni guruhdan chiqarish">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

/** Bot holati: webhook guruh hodisalarini oladimi, oxirgi xato; muammo bo'lsa — bir bosishda tuzatish */
function BotHealth() {
  const { toast } = useToast();
  const [d, setD] = useState<TelegramDiagnostics | null>(null);
  const [busy, setBusy] = useState(false);
  const check = useCallback(async () => {
    setBusy(true);
    try {
      setD(await getTelegramDiagnosticsAction());
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    void getTelegramDiagnosticsAction().then(setD);
  }, []);

  const fix = async () => {
    setBusy(true);
    const r = await fixTelegramWebhookAction();
    setBusy(false);
    if (r.success) toast.success(r.message ?? "Tuzatildi");
    else toast.error(r.message ?? "Xato");
    await check();
  };

  if (!d) return <section className={cn(card, "text-sm text-slate-500")}>Bot holati tekshirilmoqda…</section>;
  const ok = d.problems.length === 0;
  const canFix = d.configured && d.secretSet && Boolean(d.webhook) && (d.webhook?.missingUpdates.length || !d.webhook?.url || d.problems.some((p) => p.startsWith("Webhook")));
  return (
    <section className={cn(card, "space-y-3 text-sm")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
          {ok ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <AlertTriangle className="h-5 w-5 text-amber-500" />}
          Bot holati: {ok ? "hammasi joyida" : "muammo bor"}
        </p>
        <div className="flex gap-2">
          {canFix && (
            <Button size="sm" onClick={fix} disabled={busy} className="gap-1.5">
              <Wrench className="h-4 w-4" />
              Tuzatish
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={check} disabled={busy} className="gap-1.5">
            <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
            Tekshirish
          </Button>
        </div>
      </div>
      {!ok && (
        <ul className="list-disc space-y-1 pl-5 text-amber-700 dark:text-amber-300">
          {d.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <dl className="grid gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 sm:grid-cols-[auto_1fr]">
        {d.bot && (
          <>
            <dt className="font-semibold">Bot</dt>
            <dd>@{d.bot.username}{d.bot.readsAllGroupMessages ? " · guruhdagi hamma xabarlarni ko'radi" : " · guruhda faqat buyruqlarni ko'radi (admin bo'lsa — hammasini)"}</dd>
          </>
        )}
        {d.webhook && (
          <>
            <dt className="font-semibold">Webhook</dt>
            <dd className="break-all">{d.webhook.url ?? "o'rnatilmagan"}</dd>
            <dt className="font-semibold">Hodisalar</dt>
            <dd>{d.webhook.allowedUpdates.length ? d.webhook.allowedUpdates.join(", ") : "hammasi"}{d.webhook.pending > 0 ? ` · navbatda ${d.webhook.pending} ta` : ""}</dd>
            {d.webhook.lastError && (
              <>
                <dt className="font-semibold">Oxirgi xato</dt>
                <dd>
                  {d.webhook.lastError}
                  {d.webhook.lastErrorAt ? ` (${formatDateTimeUz(d.webhook.lastErrorAt)})` : ""}
                </dd>
              </>
            )}
          </>
        )}
        <dt className="font-semibold">Oxirgi guruh hodisasi</dt>
        <dd>{d.lastGroupEvent ? `${d.lastGroupEvent.text} (${formatDateTimeUz(d.lastGroupEvent.at)})` : "server ishga tushgandan beri yo'q"}</dd>
        {d.lastGroupError && (
          <>
            <dt className="font-semibold text-rose-600">Ishlov xatosi</dt>
            <dd className="text-rose-600">
              {d.lastGroupError.text} ({formatDateTimeUz(d.lastGroupError.at)})
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}
