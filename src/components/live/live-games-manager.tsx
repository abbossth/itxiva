"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Cable, Castle, Crosshair, Crown, Flag, Flame, Footprints, Gamepad2, Gem, Goal, Heart, Orbit, Palmtree, Pickaxe, Plus, Rocket, Swords, Target, Users } from "lucide-react";
import Link from "@/components/ui/link";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pager } from "@/components/ui/pager";
import { useToast } from "@/components/ui/toast";
import { createLiveGameAction, getLiveGameSetupAction, type LiveGameListItem, type LiveGroupOption } from "@/actions/live-game.actions";
import { DEFAULT_PRIZES, LIVE_MODES } from "@/lib/live-game/modes";
import type { LiveGameSource } from "@/lib/db/models/live-game.model";
import { LIVE_GAME_MODES, type LiveGameMode } from "@/lib/live-game/mode-list";
import { isTeamMode } from "@/lib/live-game/modes";
import { cn, formatDateTimeUz } from "@/lib/utils";

export const MODE_ICONS: Record<LiveGameMode, typeof Flame> = {
  classic: Flame,
  survival: Heart,
  chest: Gem,
  team: Swords,
  arena: Crosshair,
  race: Bot,
  territory: Flag,
  rocket: Rocket,
  bridge: Footprints,
  gold: Pickaxe,
  galaxy: Orbit,
  zone: Target,
  tug: Cable,
  siege: Castle,
  football: Goal,
  island: Palmtree,
};
export const MODE_COLORS: Record<LiveGameMode, string> = {
  classic: "from-orange-500 to-rose-600",
  survival: "from-rose-500 to-red-700",
  chest: "from-amber-400 to-yellow-600",
  team: "from-sky-500 to-indigo-600",
  arena: "from-fuchsia-500 to-purple-700",
  race: "from-cyan-400 to-sky-700",
  territory: "from-green-500 to-emerald-800",
  rocket: "from-indigo-400 to-violet-700",
  bridge: "from-sky-400 to-cyan-700",
  gold: "from-yellow-400 to-amber-700",
  galaxy: "from-violet-500 via-fuchsia-500 to-cyan-500",
  zone: "from-green-400 via-emerald-500 to-sky-600",
  tug: "from-orange-500 via-rose-500 to-sky-600",
  siege: "from-stone-500 to-amber-800",
  football: "from-lime-500 to-emerald-700",
  island: "from-teal-400 via-cyan-500 to-amber-500",
};

const STATUS_LABEL = { lobby: "Kutish zali", question: "Savol", reveal: "Natija", minigame: "Qisqa o'yin", arena: "Arena", galaxy: "3D poyga", zone: "Yashil zona", finished: "Yakunlangan" } as const;

const PAGE_SIZE = 5;

export function LiveGamesManager({ games }: { games: LiveGameListItem[] }) {
  const [open, setOpen] = useState(false);
  const active = games.filter((g) => g.status !== "finished");
  const past = games.filter((g) => g.status === "finished");
  // Oxirgi o'yinlar — 5 tadan sahifalab
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(past.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = past.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            <Gamepad2 className="h-6 w-6 text-teal-600 dark:text-teal-400" /> Jonli o&apos;yin
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Sinfda proyektorda o&apos;yin oching — o&apos;quvchilar telefondan qo&apos;shiladi va bir vaqtda javob beradi.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} className="min-h-[48px] gap-2 text-base font-bold">
          <Plus className="h-5 w-5" /> Yangi o&apos;yin
        </Button>
      </div>

      {active.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Hozir ochiq</h2>
          {active.map((g) => (
            <GameRow key={g.id} game={g} />
          ))}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <span>Oxirgi o&apos;yinlar</span>
          {past.length > PAGE_SIZE && (
            <span className="normal-case tracking-normal">
              {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, past.length)} / {past.length}
            </span>
          )}
        </h2>
        {past.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Hali o&apos;yin o&apos;tkazilmagan. &quot;Yangi o&apos;yin&quot; ni bosing.
          </p>
        ) : (
          <>
            {shown.map((g) => (
              <GameRow key={g.id} game={g} />
            ))}
            <Pager page={current} total={pages} onPage={setPage} />
          </>
        )}
      </section>

      {open && <CreateLiveGameDialog onClose={() => setOpen(false)} />}
    </div>
  );
}

function GameRow({ game }: { game: LiveGameListItem }) {
  const Icon = MODE_ICONS[game.mode];
  const live = game.status !== "finished";
  return (
    <Link
      href={`/mentor/live/${game.id}`}
      className={cn(
        "flex items-center gap-3 rounded-2xl border bg-white p-3 transition-colors hover:border-teal-500/50 dark:bg-surface sm:p-4",
        live ? "border-teal-500/50 ring-1 ring-teal-500/20" : "border-slate-200/80 dark:border-slate-800/80"
      )}
    >
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white", MODE_COLORS[game.mode])}>
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">
          {LIVE_MODES[game.mode].title} · {game.groupName}
        </span>
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500 dark:text-slate-400">
          <span>{formatDateTimeUz(game.createdAt)}</span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {game.players}
          </span>
          <span>{game.questions} savol</span>
          {game.winner && (
            <span className="inline-flex items-center gap-1">
              <Crown className="h-3.5 w-3.5 text-amber-500" /> {game.winner}
            </span>
          )}
        </span>
      </span>
      <Badge variant={live ? "teal" : "secondary"}>{STATUS_LABEL[game.status]}</Badge>
    </Link>
  );
}

function CreateLiveGameDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [groups, setGroups] = useState<LiveGroupOption[] | null>(null);
  const [groupId, setGroupId] = useState("");
  const [mode, setMode] = useState<LiveGameMode>("classic");
  // Sukutda — barcha (nashr qilingan) dars testlaridan aralash; bugungi dars testi ixtiyoriy
  const [source, setSource] = useState<LiveGameSource>("all");
  const [count, setCount] = useState(10);
  const [teams, setTeams] = useState(2);
  const [prizes, setPrizes] = useState(DEFAULT_PRIZES);
  const [minigames, setMinigames] = useState(true);
  const [zoneMini, setZoneMini] = useState(true);
  const [arena, setArena] = useState(true);
  const [teamArena, setTeamArena] = useState(true);
  /** "Kiber arena" rejimining o'zi: hamma alohida yoki jamoa jamoaga qarshi */
  const [arenaTeams, setArenaTeams] = useState(false);
  const [saving, setSaving] = useState(false);

  // Guruhlar va ulardagi savollar soni oyna ochilganda bir marta olinadi
  useEffect(() => {
    let alive = true;
    void getLiveGameSetupAction().then((res) => {
      if (!alive) return;
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      setGroups(res.data.groups);
      const first =
        res.data.groups.find((g) => g.suggested) ?? res.data.groups.find((g) => g.all > 0) ?? res.data.groups[0];
      if (first) {
        setGroupId(first.id);
        setSource(first.all > 0 ? "all" : "today");
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const group = groups?.find((g) => g.id === groupId);
  const available = group ? (source === "today" ? group.today : group.all) : 0;

  const submit = async () => {
    setSaving(true);
    try {
      const res = await createLiveGameAction({ groupId, mode, source, count, teams, prizes, minigames, zoneMini, arena, teamArena: mode === "arena" ? arenaTeams : isTeamMode(mode) && teamArena });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      if (res.data.existing) toast.info("Bu guruhda o'yin allaqachon ochiq — o'sha ochildi");
      router.push(`/mentor/live/${res.data.gameId}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={() => !saving && onClose()} title="Yangi jonli o'yin" maxWidth="xl">
      {!groups ? (
        <p className="py-10 text-center text-sm text-slate-500">Yuklanmoqda…</p>
      ) : (
        <div className="space-y-5">
          <Field label="Kimlar uchun">
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <optgroup label="Guruh">
                {groups
                  .filter((g) => !g.id.startsWith("grade:") && g.id !== "all")
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.activeGameId ? "· o'yin ochiq" : ""}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Butun sinf / hamma">
                {groups
                  .filter((g) => g.id.startsWith("grade:") || g.id === "all")
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.activeGameId ? "· o'yin ochiq" : ""}
                    </option>
                  ))}
              </optgroup>
            </select>
            {groupId === "all" && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Hamma bitta o&apos;yinda, har o&apos;quvchiga o&apos;z sinfi darslaridan savol tushadi.</p>
            )}
          </Field>

          <Field label="O'yin turi">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {LIVE_GAME_MODES.map((m) => {
                const Icon = MODE_ICONS[m];
                const on = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    aria-pressed={on}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border-2 p-3 text-left transition-colors",
                      on ? "border-teal-500 bg-teal-500/10" : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
                    )}
                  >
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white", MODE_COLORS[m])}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-black text-slate-900 dark:text-slate-100">{LIVE_MODES[m].title}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">{LIVE_MODES[m].tagline}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-slate-600 dark:text-slate-400">
              {LIVE_MODES[mode].rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Field>

          {mode === "arena" && (
            <Field label="Jang turi">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { v: false, icon: "⚔️", title: "Hamma alohida", text: "Har kim o'zi uchun — hamma hammaga qarshi otishma" },
                  { v: true, icon: "🤝", title: "Jamoaviy", text: "O'quvchilar jamoalarga bo'linadi, jamoadoshga o'q tegmaydi, yiqilganni qutqarish mumkin. Oxirgi qolgan jamoa yutadi (+400 har a'zoga)" },
                ].map((o) => (
                  <button
                    key={o.title}
                    type="button"
                    onClick={() => setArenaTeams(o.v)}
                    aria-pressed={arenaTeams === o.v}
                    className={cn(
                      "cursor-pointer rounded-2xl border-2 p-3 text-left transition-colors",
                      arenaTeams === o.v ? "border-teal-500 bg-teal-500/10" : "border-slate-200 dark:border-slate-700"
                    )}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                      {o.icon} {o.title}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{o.text}</span>
                  </button>
                ))}
              </div>
            </Field>
          )}
          {(mode === "team" || mode === "siege" || mode === "island" || (mode === "arena" && arenaTeams)) && (
            <Field label="Jamoalar soni">
              <Segmented value={teams} options={[2, 3, 4]} onChange={setTeams} />
            </Field>
          )}
          {(mode === "tug" || mode === "football") && <p className="text-xs text-slate-500">Bu o&apos;yin doim 2 jamoa: Qizillar va Ko&apos;klar.</p>}

          <Field label="Savollar">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(["today", "all"] as LiveGameSource[]).map((s) => {
                const n = s === "today" ? group?.today ?? 0 : group?.all ?? 0;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={n === 0}
                    onClick={() => setSource(s)}
                    aria-pressed={source === s}
                    className={cn(
                      "cursor-pointer rounded-2xl border-2 p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      source === s ? "border-teal-500 bg-teal-500/10" : "border-slate-200 dark:border-slate-700"
                    )}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                      {s === "today" ? "Bugungi dars testi" : "Barcha testlardan aralash"}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {n > 0 ? `${n} ta savol bor` : s === "today" ? "Bugungi darsda test yo'q" : "Testlar yo'q"}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Nechta savol:</span>
              <Segmented value={count} options={[5, 10, 15, 20]} onChange={setCount} />
            </div>
            {available > 0 && available < count && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Faqat {available} ta savol bor — hammasi tasodifiy tartibda tushadi.</p>
            )}
          </Field>

          {mode !== "arena" && mode !== "galaxy" && mode !== "zone" && (
          <>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
            <input type="checkbox" checked={minigames} onChange={(e) => setMinigames(e.target.checked)} className="mt-1 h-4 w-4 accent-teal-600" />
            <span>
              <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">Savollar orasida qisqa o&apos;yinlar</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Har 3 savoldan keyin: omad g&apos;ildiragi (🎁 Super priz, 🎡 Super baraban), xotira, tez hisob, rang tuzog&apos;i, reaksiya, mo&apos;ljal yoki bonus (×2)
              </span>
            </span>
          </label>

          {minigames && (
            <label className="ml-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
              <input type="checkbox" checked={zoneMini} onChange={(e) => setZoneMini(e.target.checked)} className="mt-1 h-4 w-4 accent-teal-600" />
              <span>
                <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">🟢 Qisqa o&apos;yinlarda &quot;Yashil zona&quot; ham chiqsin</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Ba&apos;zan qisqa o&apos;yin o&apos;rniga hamma robot bilan zonaga yuguradi (2–3 guruh, tuzoqlar)</span>
              </span>
            </label>
          )}

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
            <input type="checkbox" checked={arena} onChange={(e) => setArena(e.target.checked)} className="mt-1 h-4 w-4 accent-teal-600" />
            <span>
              <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                Oxirida &quot;Kiber jang&quot; ({isTeamMode(mode) && teamArena ? "jamoa jamoaga qarshi" : "hamma hammaga qarshi"} otishma)
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                2 daqiqalik jang: har kimda 3 jon, 3 o&apos;q yegan chiqadi. 3+ to&apos;g&apos;ri javob — qo&apos;shimcha jon va tezroq qurol. Yiqitganlar va oxirgi qolganga bonus ochko
              </span>
            </span>
          </label>

          {isTeamMode(mode) && arena && (
            <Field label="Kiber jang qanday o'tadi">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { v: true, title: "Jamoaviy", text: "Jamoadoshlar birga jang qiladi, bir-biriga o'q tegmaydi. Oxirgi qolgan jamoa yutadi (+400 har a'zoga)" },
                  { v: false, title: "Individual", text: "Hamma hammaga qarshi — jamoadoshni ham yiqitish mumkin" },
                ].map((o) => (
                  <button
                    key={o.title}
                    type="button"
                    onClick={() => setTeamArena(o.v)}
                    aria-pressed={teamArena === o.v}
                    className={cn(
                      "cursor-pointer rounded-2xl border-2 p-3 text-left transition-colors",
                      teamArena === o.v ? "border-teal-500 bg-teal-500/10" : "border-slate-200 dark:border-slate-700"
                    )}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">{o.v ? "🤝 " : "⚔️ "}{o.title}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{o.text}</span>
                  </button>
                ))}
              </div>
            </Field>
          )}
          </>
          )}

          <Field label={isTeamMode(mode) || (mode === "arena" && arenaTeams) ? "Mukofot (g'olib jamoaning har a'zosiga)" : "Mukofot: 1 / 2 / 3-o'rin (coin)"}>
            <div className="flex gap-2">
              {(isTeamMode(mode) || (mode === "arena" && arenaTeams) ? [0] : [0, 1, 2]).map((i) => (
                <input
                  key={i}
                  type="number"
                  min={0}
                  max={500}
                  value={prizes[i]}
                  onChange={(e) => setPrizes((p) => p.map((v, j) => (j === i ? Number(e.target.value) || 0 : v)))}
                  className="w-24 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-center font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                  aria-label={`${i + 1}-o'rin coin`}
                />
              ))}
            </div>
          </Field>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Bekor qilish
            </Button>
            <Button onClick={submit} isLoading={saving} disabled={!groupId || available === 0} className="gap-2">
              <Gamepad2 className="h-4 w-4" />
              {group?.activeGameId ? "Ochiq o'yinga o'tish" : "O'yinni ochish"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </div>
  );
}

function Segmented({ value, options, onChange }: { value: number; options: number[]; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={cn(
            "min-h-[36px] min-w-[44px] cursor-pointer rounded-lg px-3 text-sm font-bold",
            value === o ? "bg-white text-teal-700 shadow-xs dark:bg-surface dark:text-teal-300" : "text-slate-600 dark:text-slate-400"
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
