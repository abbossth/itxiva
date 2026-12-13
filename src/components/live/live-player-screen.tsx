"use client";


import { AntiCheatGuard } from "@/components/anti-cheat/anti-cheat-guard";
import { ProtectedText } from "@/components/anti-cheat/protected-text";
import { CharacterSvg } from "@/components/character/character-svg";
import type { GameLook } from "@/lib/character/catalog";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Crown, Gem, Hourglass, Shield, ShoppingBag, Sparkles, Users, Backpack, X, Zap } from "lucide-react";
import Link from "@/components/ui/link";
import { useLivePoll, withRetry } from "./use-live-poll";
import {
  answerLiveQuestionAction,
  chooseLiveTacticAction,
  joinLiveGameAction,
  openLiveChestAction,
  type LivePlayerState,
} from "@/actions/live-game.actions";
import { LIVE_MODES, SURVIVAL_LIVES } from "@/lib/live-game/modes";
import { haptic } from "@/lib/haptics";
import { fireConfetti } from "@/lib/confetti";
import { requestRewardCheck } from "@/lib/rewards-client";
import { MODE_COLORS, MODE_ICONS } from "./live-games-manager";
import { MinigamePlayer } from "./live-minigame";
import { LivePrizes } from "./live-prizes";
import { GalaxyPlayer } from "./galaxy/galaxy-race";
import { ZonePlayer } from "./zone/zone-player";
import { ArenaPlayer } from "./arena/arena-screens";
import { AdventureMine } from "./adventure-boards";
import { LobbyGuide, TAB_HINTS } from "./lobby-guide";
import { EmotePad, EmoteShop, EmoteStrip } from "./emote-pad";
import { VoiceChat } from "./voice/voice-chat";
import { PlayerSound } from "./player-sound";
import { SfxToggle } from "@/components/game/sfx-toggle";
import { BoosterBar, BoosterShop } from "./boosters";
import { StudentFundPanel } from "./student-fund";
import { PODIUM_REVEAL_MS } from "@/lib/live-game/podium";
import { LobbyPush } from "./lobby-push";
import { ModeIntro } from "./live-intro";
import { TacticView } from "./live-tactics";
import { isAdventure } from "@/lib/live-game/adventures";
import { ImmersiveFrame, LETTERS, LiveShell, Lives, TEAM_STYLES, TILE_COLORS, TimerBadge, teamScoreLabel, useCountdown } from "./live-ui";
import { cn, formatNumberUz } from "@/lib/utils";

const POLL_MS = 1500;

export function LivePlayerScreen({ initial }: { initial: LivePlayerState }) {
  const [state, setState] = useState(initial);
  // Mikrofon va karnayga ruxsat — o'yinga kirish sharti
  // Mikrofon so'ralmaydi: o'quvchi ovozli suhbatdagi mikrofon tugmasini bosgandagina brauzer ruxsat so'raydi
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chest, setChest] = useState<{ kind: string; text: string; key: number } | null>(null);
  const seenReveal = useRef(-1);
  // Rejim introsi (mentor "Boshlash"ni bosganda telefonlarda ham chiqadi)
  // Taymerlar alohida: har yangilanishda bekor bo'lib qolmasin; savol boshlansa intro baribir yopiladi
  const [intro, setIntro] = useState<number | null>(null);
  const introShown = useRef(false);
  const introTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const timers = introTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (state.status !== "lobby" || state.introMs <= 0 || introShown.current) return;
    introShown.current = true;
    const ms = state.introMs;
    introTimers.current.push(
      setTimeout(() => setIntro(ms), 0),
      setTimeout(() => setIntro(null), ms)
    );
  }, [state.status, state.introMs]);
  const celebrated = useRef(false);

  // Shu savolga yuborilgan javob: server javobi kelguncha ham "qabul qilindi" holati saqlanadi
  const myAnswer = useRef<{ index: number; value: string | string[] } | null>(null);
  // Tanlangan taktika ham: server keshi (≤0,4 s) yangilanguncha eski tanlov qaytib chiqmasin
  const myTactic = useRef<{ index: number; tactic: string; target: string | null } | null>(null);
  const apply = useCallback((next: LivePlayerState) => {
    const a = myAnswer.current;
    if (a && next.me && next.index === a.index && next.status === "question" && !next.me.answered) {
      next = { ...next, me: { ...next.me, answered: true, value: a.value } };
    }
    const t = myTactic.current;
    if (t && next.tactics && next.index === t.index && next.status === "question") {
      next = { ...next, tactics: { ...next.tactics, picked: t.tactic, target: t.target } };
    }
    setState(next);
  }, []);
  const [tacticSaving, setTacticSaving] = useState(false);
  const { refresh, discardPending, weak } = useLivePoll<LivePlayerState>(
    `/api/live/state?gameId=${encodeURIComponent(initial.id)}`,
    POLL_MS,
    state.status !== "finished",
    apply
  );

  // Deploydan keyingi avtomatik yangilanish savol/jang/mini-o'yin o'rtasida bo'lmasin (VersionWatcher kutadi)
  useEffect(() => {
    const busy = state.status === "question" || state.status === "arena" || state.status === "minigame" || state.status === "galaxy" || state.status === "zone";
    document.documentElement.dataset.liveBusy = busy ? "1" : "0";
    return () => {
      delete document.documentElement.dataset.liveBusy;
    };
  }, [state.status]);

  // Natija ochilganda — titrash (sinfda ovoz chiqarmaymiz)
  useEffect(() => {
    if (state.status !== "reveal" || seenReveal.current === state.index || !state.me) return;
    seenReveal.current = state.index;
    if (state.me.lastCorrect) haptic([30, 40, 30]);
    else haptic([120]);
  }, [state.status, state.index, state.me]);

  // Avval monitorda g'oliblar e'loni — keyin telefonda tabrik (taymer holat yangilanishida bekor bo'lmaydi)
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
  }, []);
  useEffect(() => {
    if (state.status !== "finished" || celebrated.current || !state.me) return;
    celebrated.current = true;
    const coins = state.me.coins;
    celebrateTimer.current = setTimeout(() => {
      requestRewardCheck();
      if (coins > 0) void fireConfetti({ particleCount: 120, spread: 90, origin: { y: 0.4 }, zIndex: 80 });
    }, podiumWait(state));
  }, [state]);

  const NET_ERROR = "Internet aloqasi uzildi — qayta urinib ko'ring";

  const join = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Qo'shilish takrorlansa ham bitta yozuv bo'ladi (server tekshiradi)
      const res = await withRetry(() => joinLiveGameAction(state.id));
      if (!res.success) setError(res.error);
    } catch {
      setError(NET_ERROR);
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const answer = async (value: string | string[]) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    // Darhol "qabul qilindi" ko'rinsin; yo'ldagi eski holat so'rovlari buni bekor qilmasin
    myAnswer.current = { index: state.index, value };
    discardPending();
    setState((s) => (s.me ? { ...s, me: { ...s.me, answered: true, value } } : s));
    try {
      // Sekin internetda so'rov yo'qolsa — qayta yuboriladi. Server bitta savolga ikkinchi javobni yozmaydi,
      // shuning uchun "javob berdingiz" degani birinchisi yetib borganini bildiradi
      const res = await withRetry(() => answerLiveQuestionAction(state.id, state.index, value));
      if (!res.success && res.error !== "Bu savolga javob berdingiz") {
        setError(res.error);
        myAnswer.current = null;
      }
    } catch {
      setError(NET_ERROR);
      myAnswer.current = null;
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const pickTactic = async (tactic: string, target: string | null) => {
    const index = state.index;
    myTactic.current = { index, tactic, target };
    haptic([20]);
    setState((s) => (s.tactics && s.index === index ? { ...s, tactics: { ...s.tactics, picked: tactic, target } } : s));
    setTacticSaving(true);
    try {
      // Takrorlansa zarari yo'q: oxirgi tanlov saqlanadi
      const res = await withRetry(() => chooseLiveTacticAction(state.id, index, tactic, target));
      if (!res.success && myTactic.current?.index === index) {
        // Savol yopilgan bo'lsa — xabar ko'rsatilmaydi (natija o'zi chiqadi)
        if (res.error !== "Savol yopildi" && res.error !== "Vaqt tugadi") setError(res.error);
      }
    } catch {
      setError(NET_ERROR);
    } finally {
      setTacticSaving(false);
    }
  };

  const openChest = async () => {
    if (busy) return;
    setBusy(true);
    try {
      // Takrorlanmaydi: har chaqiruv yangi sandiq ochadi
      const res = await openLiveChestAction(state.id);
      if (res.success) {
        setChest({ kind: res.data.kind, text: res.data.text, key: Date.now() });
        haptic(res.data.kind === "empty" ? [60] : [30, 50, 30, 50]);
      } else setError(res.error);
    } catch {
      setError(NET_ERROR);
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const Icon = MODE_ICONS[state.mode];
  const me = state.me;

  return (
    <ImmersiveFrame mode={state.mode}>
      <PlayerSound state={state} />
      {intro !== null && state.status === "lobby" && <ModeIntro mode={state.mode} ms={intro} sound={!state.soundOff} compact />}
      <div className={cn("mx-auto flex min-h-0 w-full flex-1 flex-col [&>*]:flex-1", state.status === "arena" ? "max-w-none" : "max-w-xl md:max-w-3xl lg:max-w-5xl")}>
      <LiveShell className="min-h-[75vh]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {/* Boshqa o'yinga o'tish: o'quvchi o'ziga ochiq istalgan o'yinni tanlaydi */}
            <Link href="/live" aria-label="Boshqa o'yinlar" title="Boshqa o'yinlar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br", MODE_COLORS[state.mode])}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-black leading-tight">{LIVE_MODES[state.mode].title}</p>
              <p className="text-[11px] text-slate-400">{state.groupName}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
          {/* O'z ovozi (musiqa va effektlar). Ustoz o'chirgan bo'lsa — tugma o'rniga belgi */}
          {state.soundOff ? (
            <span title="Ustoz o'quvchilar ovozini o'chirgan — ovoz katta ekranda" className="flex h-10 items-center rounded-xl bg-white/10 px-2.5 text-xs font-bold text-white/60">
              🔇 Ustoz
            </span>
          ) : (
            <SfxToggle className="h-10 w-10" />
          )}
          {me && state.status === "lobby" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold ring-1 ring-white/10">
              <Users className="h-4 w-4 text-emerald-300" /> {me.players} o&apos;yinchi
            </span>
          ) : me && (
            <div className="text-right">
              <p className="font-mono text-xl font-black tabular-nums lg:text-3xl">{formatNumberUz(me.score)}</p>
              <p className="text-[11px] text-slate-400">
                {me.rank}/{me.players}-o&apos;rin
              </p>
            </div>
          )}
          </div>
        </div>

        {me && state.status !== "lobby" && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-bold">
            {state.mode === "survival" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Lives lives={me.lives} max={SURVIVAL_LIVES} />
              </span>
            )}
            {state.teamed && (
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 ring-1", TEAM_STYLES[me.team]?.soft)}>
                <span className={cn("h-2 w-2 rounded-full", TEAM_STYLES[me.team]?.dot)} /> {me.teamName}
              </span>
            )}
            {state.mode === "chest" && me.shield && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 px-3 py-1 text-sky-200">
                <Shield className="h-3.5 w-3.5" /> Qalqon
              </span>
            )}
            {state.mode === "chest" && me.double && (
              <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/20 px-3 py-1 text-fuchsia-200">
                <Zap className="h-3.5 w-3.5" /> ×2
              </span>
            )}
            {me.streak > 1 && <span className="rounded-full bg-orange-500/20 px-3 py-1 text-orange-200">🔥 {me.streak} ketma-ket</span>}
          </div>
        )}

        {/* Ovozli suhbat: o'yinga qo'shilganlar uchun (savol paytida — faqat javob berganlar bilan; g'oliblar e'lonida ham) */}
        {state.joined && !state.studentGame?.cancelled && <VoiceChat gameId={state.id} />}

        {weak && (
          <p role="status" className="mb-3 flex items-center justify-center gap-2 rounded-xl bg-amber-500/15 px-3 py-2 text-center text-xs font-semibold text-amber-200">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" /> Internet sust — ulanish tiklanmoqda…
          </p>
        )}
        {error && <p className="mb-3 rounded-xl bg-rose-500/20 px-3 py-2 text-center text-sm font-semibold text-rose-200">{error}</p>}

        {state.studentGame && state.status === "lobby" && !state.studentGame.started && <StudentFundPanel state={state} onChange={() => void refresh()} />}
        {!state.joined && state.status !== "finished" ? (
          <JoinView state={state} busy={busy} onJoin={join} />
        ) : state.status === "lobby" ? (
          <LobbyView state={state} onRefresh={() => void refresh()} />
        ) : state.status === "question" ? (
          me?.eliminated ? (
            <Waiting title="Siz o'yindan chiqdingiz" text="Jonlar tugadi — oxirigacha tomosha qiling." tone="out" look={me?.look} />
          ) : me?.answered && isAdventure(state.mode) && state.tactics ? (
            <TacticView state={state} onPick={pickTactic} saving={tacticSaving} />
          ) : me?.answered ? (
            <div>
              <Waiting title="Javob qabul qilindi" text="Boshqalar javob berishini kuting… Shu orada personajingiz bilan salomlashing:" tone="ok" look={me?.look} />
              <EmoteStrip gameId={state.id} />
            </div>
          ) : (
            <AntiCheatGuard context="live" refId={state.id} watermark={state.me?.name}>
              <AnswerView key={state.index} state={state} busy={busy} onAnswer={answer} />
            </AntiCheatGuard>
          )
        ) : state.status === "arena" && state.arena ? (
          <ArenaPlayer key={state.arena.round} gameId={state.id} arena={state.arena} myName={state.me?.name ?? "Siz"} />
        ) : state.status === "zone" && state.zone ? (
          <ZonePlayer gameId={state.id} z={state.zone} />
        ) : state.status === "galaxy" && state.galaxy ? (
          <GalaxyPlayer gameId={state.id} g={state.galaxy} look={me?.look ?? null} />
        ) : state.status === "minigame" && state.minigame ? (
          <MinigamePlayer key={state.minigame.round} gameId={state.id} m={state.minigame} />
        ) : state.status === "reveal" ? (
          <RevealView state={state} chest={chest} busy={busy} onOpenChest={openChest} />
        ) : (
          state.studentGame?.cancelled ? (
            <div className="quiz-pop flex flex-col items-center gap-3 py-10 text-center">
              <span className="text-6xl">🙅</span>
              <p className="text-2xl font-black lg:text-4xl">O&apos;yin bekor qilindi</p>
              <p className="max-w-xs text-sm text-slate-300">
                O&apos;yin boshlanmadi{state.studentGame.mine > 0 ? ` — qo'shgan ${state.studentGame.mine} coiningiz balansingizga qaytarildi` : ""}.
              </p>
              <Link href="/live" className="rounded-2xl bg-violet-600 px-5 py-3 font-black text-white hover:bg-violet-500">
                Boshqa o&apos;yinlar
              </Link>
            </div>
          ) : (
            <FinishedView state={state} />
          )
        )}
      </LiveShell>
      </div>
    </ImmersiveFrame>
  );
}

type LobbyTab = "friends" | "boost" | "emotes";
const LOBBY_TAB_KEY = "itxiva:lobby-tab";
let lobbyTabMemory: LobbyTab | null = null;
function readLobbyTab(): LobbyTab {
  if (lobbyTabMemory) return lobbyTabMemory;
  try {
    const saved = window.localStorage.getItem(LOBBY_TAB_KEY);
    lobbyTabMemory = saved === "boost" || saved === "emotes" ? saved : "friends";
  } catch {
    lobbyTabMemory = "friends";
  }
  return lobbyTabMemory;
}
function setLobbyTab(t: LobbyTab) {
  try {
    window.localStorage.setItem(LOBBY_TAB_KEY, t);
  } catch {
    // storage blocked — still switch for this page
  }
  lobbyTabMemory = t;
  window.dispatchEvent(new Event(LOBBY_TAB_KEY));
}
function subscribeLobbyTab(cb: () => void) {
  window.addEventListener(LOBBY_TAB_KEY, cb);
  return () => window.removeEventListener(LOBBY_TAB_KEY, cb);
}

/**
 * Waiting room ("Siz o'yindasiz!"): a clear status card (and the team, in team modes), the character with
 * its emote wheel as the main stage, and the extras grouped in tabs instead of one long column.
 */
export function LobbyView({ state, onRefresh }: { state: LivePlayerState; onRefresh: () => void }) {
  const me = state.me;
  const hasNeighbors = Boolean(state.lobby?.left || state.lobby?.right);
  // Remembered tab (per device); server and first client render use the default
  const tab = useSyncExternalStore(subscribeLobbyTab, readLobbyTab, () => "friends" as LobbyTab);
  const pick = setLobbyTab;
  const team = me && state.teamed ? TEAM_STYLES[me.team] : null;
  const tabs: { id: LobbyTab; label: string; icon: typeof Users }[] = [
    { id: "friends", label: "Qo'shnilar", icon: Users },
    { id: "boost", label: "Kuchaytirgich", icon: Backpack },
    { id: "emotes", label: "Harakatlar", icon: ShoppingBag },
  ];
  return (
    <div className="quiz-pop flex flex-col gap-4">
      {/* Holat */}
      <div className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-emerald-500/25 via-emerald-500/10 to-transparent p-4 text-left ring-1 ring-emerald-400/30">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
          <Check className="h-7 w-7" strokeWidth={3} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-black leading-tight sm:text-xl lg:text-3xl">Siz o&apos;yindasiz!</p>
          <p className="mt-0.5 text-sm text-slate-300">
            {state.studentGame
              ? `Kamida ${state.studentGame.needPlayers} kishi yig'ilgach (va coin to'langach) o'yin egasi yoki mentor boshlaydi.`
              : "Mentor o'yinni boshlashini kuting — savollar shu yerda chiqadi"}
            <span className="lobby-dots" aria-hidden />
          </p>
        </div>
      </div>

      {/* Jamoa (jamoaviy rejimlarda) */}
      {team && me && (
        <div className={cn("flex items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-lg font-black ring-2", team.soft)}>
          <span className={cn("h-4 w-4 rounded-full ring-2 ring-white/60", team.dot)} />
          Jamoangiz: {me.teamName}
        </div>
      )}

      {/* Qo'llanma: qaysi tugma nima qiladi — birma-bir */}
      <LobbyGuide onTab={pick} />

      {/* Sahna: personaj va harakatlar g'ildiragi */}
      <div className="flex flex-col items-center gap-1">
        <EmotePad gameId={state.id} look={me?.look ?? null} shop={false} />
        <p className="text-center text-xs text-white/55">👆 Doiradagi tugmani bosing: personajingiz harakat qiladi{state.hostOnline ? ", katta ekranda ham ko'rinadi" : ""}</p>
      </div>

      {/* Qo'shimchalar — tablar */}
      <div>
        <div role="tablist" aria-label="Kutish zali" className="grid grid-cols-3 gap-1 rounded-2xl bg-white/5 p-1 ring-1 ring-white/10">
          {tabs.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => pick(t.id)}
                className={cn(
                  "flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-bold leading-tight transition sm:flex-row sm:gap-1.5 sm:text-sm",
                  on ? "bg-white text-slate-900 shadow" : "text-white/70 hover:bg-white/10 hover:text-white"
                )}
              >
                <t.icon className="h-4 w-4 shrink-0" />
                <span className="max-w-full truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs text-white/55">{TAB_HINTS[tab]}</p>
        <div role="tabpanel" className="mt-2">
          {tab === "friends" &&
            (state.lobby && hasNeighbors ? (
              <LobbyPush gameId={state.id} lobby={state.lobby} look={me?.look ?? null} onDone={onRefresh} />
            ) : (
              <p className="rounded-3xl bg-white/5 px-4 py-6 text-center text-sm text-white/60 ring-1 ring-white/10">
                Yoningizga boshqalar qo&apos;shilsa — ularni hazil qilib ko&apos;tarib ekranga otishingiz mumkin 😄
              </p>
            ))}
          {tab === "boost" && (
            <div className="flex justify-center rounded-3xl bg-white/5 p-3 ring-1 ring-white/10">
              <BoosterShop compact />
            </div>
          )}
          {tab === "emotes" && (
            <div className="flex justify-center rounded-3xl bg-white/5 p-3 ring-1 ring-white/10">
              <EmoteShop />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function JoinView({ state, busy, onJoin }: { state: LivePlayerState; busy: boolean; onJoin: () => void }) {
  return (
    <div className="flex flex-col items-center gap-5 py-8 text-center">
      <p className="text-xs font-black uppercase tracking-[0.3em] text-fuchsia-300">Jonli o&apos;yin</p>
      <h2 className="text-3xl font-black">{LIVE_MODES[state.mode].tagline}</h2>
      <ul className="space-y-1.5 text-sm text-slate-300">
        {LIVE_MODES[state.mode].rules.map((r) => (
          <li key={r}>• {r}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onJoin}
        disabled={busy}
        className="quiz-pulse inline-flex min-h-[60px] w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white text-xl font-black text-slate-900 disabled:opacity-60"
      >
        <Sparkles className="h-6 w-6" /> Qo&apos;shilish
      </button>
    </div>
  );
}

function Waiting({ title, text, tone = "wait", look }: { title: string; text: string; tone?: "wait" | "ok" | "out"; look?: GameLook | null }) {
  const Icon = tone === "ok" ? Check : tone === "out" ? X : Hourglass;
  return (
    <div className="quiz-pop flex flex-col items-center gap-4 py-10 text-center">
      {look !== undefined && (
        <Link href="/profile?tab=character" className="group relative" title="Personajni o'zgartirish">
          <CharacterSvg look={look} size={130} mood={tone === "out" ? "sad" : tone === "ok" ? "happy" : "idle"} />
        </Link>
      )}
      <span
        className={cn(
          "flex h-20 w-20 items-center justify-center rounded-full",
          tone === "ok" ? "bg-emerald-500/20 text-emerald-300" : tone === "out" ? "bg-rose-500/20 text-rose-300" : "bg-white/10 text-white"
        )}
      >
        <Icon className={cn("h-10 w-10", tone === "wait" && "animate-pulse")} />
      </span>
      <p className="text-2xl font-black lg:text-4xl">{title}</p>
      <p className="max-w-xs text-sm text-slate-300">{text}</p>
    </div>
  );
}

function AnswerView({ state, busy, onAnswer }: { state: LivePlayerState; busy: boolean; onAnswer: (v: string | string[]) => void }) {
  const q = state.question!;
  const remaining = useCountdown(state.remainingMs, true);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  // 50/50: yashirilgan noto'g'ri variantlar
  const [gone, setGone] = useState<string[]>([]);
  const timeUp = remaining <= 0;

  // Kompyuterda klaviatura: 1–6 yoki A–F — variant, Enter — tasdiqlash (bir nechta javobda)
  const keyRef = useRef({ picked, busy, timeUp, onAnswer });
  useEffect(() => {
    keyRef.current = { picked, busy, timeUp, onAnswer };
  });
  useEffect(() => {
    if (q.type === "short_answer") return;
    const onKey = (e: KeyboardEvent) => {
      const { picked: cur, busy: b, timeUp: up, onAnswer: send } = keyRef.current;
      if (b || up || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const i = /^[1-6]$/.test(k) ? Number(k) - 1 : "abcdef".indexOf(k);
      if (e.key === "Enter" && q.type === "multiple_choice" && cur.length > 0) {
        send(cur);
        return;
      }
      if (i < 0 || i >= q.options.length) return;
      const opt = q.options[i];
      if (q.type === "single_choice") send(opt);
      else setPicked((p) => (p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q.type, q.options]);

  return (
    <div className="space-y-3 lg:space-y-5">
      {state.bonus && <p className="live-pop mx-auto w-fit rounded-xl bg-amber-400 px-4 py-1.5 text-sm font-black text-slate-950 lg:text-lg">⚡ BONUS: ochko ×2</p>}
      {/* Savol raqami va taymer tepada — savol matni telefonda butun kenglikni egallaydi */}
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-slate-200 lg:text-lg">
          {state.index + 1}-savol{state.total > 0 ? ` / ${state.total}` : ""}
        </span>
        <span className="lg:hidden">
          <TimerBadge ms={remaining} limit={q.timeLimit} />
        </span>
        <span className="hidden lg:block">
          <TimerBadge ms={remaining} limit={q.timeLimit} big />
        </span>
      </div>
      <div className="rounded-2xl bg-white px-4 py-3.5 text-[17px] font-bold leading-snug text-slate-900 sm:text-xl md:px-6 md:py-5 lg:text-4xl">
        <ProtectedText text={q.prompt} lines={7} minScale={0.6} minPx={14} lineHeight={1.35} />
      </div>
      {timeUp && <p className="text-center text-sm font-bold text-rose-300">Vaqt tugadi</p>}
      {!timeUp && state.me && (
        <BoosterBar gameId={state.id} index={state.index} mode={state.mode} question={q} active={state.me.boostersNow ?? []} onHide={(o) => setGone((g) => [...g, ...o])} />
      )}

      {q.type !== "short_answer" ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-4">
          {q.options.map((opt, i) => {
            const on = picked.includes(opt);
            const hidden = gone.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                disabled={busy || timeUp || hidden}
                onClick={() => {
                  if (q.type === "single_choice") onAnswer(opt);
                  else setPicked((p) => (p.includes(opt) ? p.filter((x) => x !== opt) : [...p, opt]));
                }}
                className={cn(
                  "quiz-tile flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl border-b-4 px-3.5 py-2.5 text-left text-[17px] font-extrabold leading-snug shadow-md transition-transform hover:scale-[1.02] active:translate-y-0.5 disabled:opacity-50 sm:min-h-[96px] sm:px-4 sm:text-xl lg:min-h-[130px] lg:gap-4 lg:px-6 lg:text-3xl",
                  TILE_COLORS[i % TILE_COLORS.length],
                  on && "ring-4 ring-white",
                  hidden && "option-gone"
                )}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/20 font-mono text-base font-black lg:h-14 lg:w-14 lg:text-2xl">
                  {on ? <Check className="h-5 w-5" strokeWidth={3} /> : LETTERS[i]}
                </span>
                <ProtectedText text={opt} lines={4} minScale={0.7} minPx={14} lineHeight={1.3} className="min-w-0 flex-1" />
              </button>
            );
          })}
          {q.type === "multiple_choice" && (
            <button
              type="button"
              disabled={busy || timeUp || picked.length === 0}
              onClick={() => onAnswer(picked)}
              className="min-h-[56px] cursor-pointer rounded-2xl bg-white text-lg font-black text-slate-900 disabled:opacity-50 sm:col-span-2 lg:min-h-[72px] lg:text-2xl"
            >
              Tasdiqlash ({picked.length})
            </button>
          )}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) onAnswer(text);
          }}
          className="space-y-2.5"
        >
          <input
            autoFocus
            value={text}
            disabled={busy || timeUp}
            onChange={(e) => setText(e.target.value.slice(0, 200))}
            placeholder="Javobingiz…"
            className="w-full min-h-[60px] rounded-2xl border-2 border-white/20 bg-white/10 px-4 text-xl font-bold text-white placeholder:text-slate-400 focus:border-white focus:outline-hidden lg:min-h-[84px] lg:text-3xl"
          />
          <button type="submit" disabled={busy || timeUp || !text.trim()} className="w-full min-h-[56px] cursor-pointer rounded-2xl bg-white text-lg font-black text-slate-900 disabled:opacity-50 lg:min-h-[72px] lg:text-2xl">
            Yuborish
          </button>
        </form>
      )}
    </div>
  );
}

function RevealView({
  state,
  chest,
  busy,
  onOpenChest,
}: {
  state: LivePlayerState;
  chest: { kind: string; text: string; key: number } | null;
  busy: boolean;
  onOpenChest: () => void;
}) {
  const me = state.me!;
  const ok = me.lastCorrect === true;
  return (
    <div className="space-y-4">
      <div
        className={cn(
          "quiz-pop flex flex-col items-center gap-2 rounded-3xl px-4 py-7 text-center",
          me.eliminated && me.lastCorrect !== true ? "bg-rose-700" : ok ? "bg-emerald-600" : "bg-rose-600"
        )}
      >
        <div className="flex items-end gap-2">
          <CharacterSvg look={me.look} size={96} mood={ok ? "cheer" : "sad"} pedestal={false} />
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
            {ok ? <Check className="h-8 w-8" strokeWidth={3} /> : <X className="h-8 w-8" strokeWidth={3} />}
          </span>
        </div>
        <p className="text-3xl font-black lg:text-5xl">{ok ? "To'g'ri!" : me.value === null || me.value === "" ? "Javob bermadingiz" : "Noto'g'ri"}</p>
        {ok && me.lastPoints > 0 && <p className="font-mono text-4xl font-black lg:text-6xl">+{formatNumberUz(me.lastPoints)}</p>}
        {me.lastRank > 0 && (
          <p className="live-pop mt-1 inline-flex items-center gap-2 rounded-full bg-black/20 px-4 py-1.5 text-base font-black lg:text-xl" style={{ animationDelay: "0.6s" }}>
            {me.lastRank === 1 ? "👑 1-o'rindasiz!" : `${me.lastRank}-o'rin`}
            {me.prevRank > me.lastRank && <span className="text-emerald-200">↑{me.prevRank - me.lastRank}</span>}
            {me.prevRank > 0 && me.prevRank < me.lastRank && <span className="text-rose-200">↓{me.lastRank - me.prevRank}</span>}
          </p>
        )}
        {!ok && state.mode === "survival" && (
          <p className="text-sm font-bold">{me.eliminated ? "Jonlar tugadi — o'yindan chiqdingiz" : `Bitta jon ketdi · qoldi: ${me.lives}`}</p>
        )}
        {!ok && state.correctAnswers.length > 0 && (
          <p className="rounded-xl bg-white/90 px-3 py-1.5 text-sm font-bold text-slate-900">To&apos;g&apos;ri javob: {state.correctAnswers.join(", ")}</p>
        )}
      </div>

      {isAdventure(state.mode) && <AdventureMine mode={state.mode} me={me} goal={state.goal} />}

      {state.mode === "chest" && (me.chests > 0 || chest) && (
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-amber-400/10 p-5 text-center ring-1 ring-amber-300/30">
          {chest && (
            <p key={chest.key} className="quiz-count text-xl font-black text-amber-100">
              {chest.text}
            </p>
          )}
          {me.chests > 0 && (
            <button
              type="button"
              onClick={onOpenChest}
              disabled={busy}
              className="quiz-pulse inline-flex min-h-[64px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 text-xl font-black text-amber-950 disabled:opacity-60"
            >
              <Gem className="h-6 w-6" /> Sandiqni ochish {me.chests > 1 ? `(${me.chests})` : ""}
            </button>
          )}
        </div>
      )}

      {state.teamed && state.standings.length > 0 && (
        <div className="space-y-1.5">
          {state.standings.map((s) => (
            <div key={s.team} className={cn("flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold ring-1", TEAM_STYLES[s.team]?.soft)}>
              <span>{s.name}</span>
              <span className="font-mono">{teamScoreLabel(state.mode, state.cells, s)}</span>
            </div>
          ))}
        </div>
      )}
      {/* Monitor yo'q (ustoz ekrani yopiq yoki o'quvchilar o'yini): reyting telefonning o'zida */}
      {!state.teamed && state.top.length > 0 && (
        <div className="space-y-1.5 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">Reyting</p>
          {state.top.map((t, i) => (
            <div key={`${i}-${t.name}`} className={cn("flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-bold", t.name === me.name ? "bg-amber-400/20 text-amber-100" : "bg-white/5")}>
              <span className="w-6 text-center">{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}</span>
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              <span className="font-mono">{formatNumberUz(t.score)}</span>
            </div>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-slate-400">Keyingi savolni kuting…</p>
    </div>
  );
}

/** Telefon monitordagi e'lon tugashini kutadi (o'quvchilar o'yinida monitor yo'q — kutmaydi) */
function podiumWait(state: LivePlayerState): number {
  // Monitor faqat ustoz o'yini ochiq ekranda bo'lsa; aks holda natija darhol telefonda
  if (state.studentGame || !state.hostOnline || state.finishedAgoMs === null) return 0;
  return Math.max(0, PODIUM_REVEAL_MS - state.finishedAgoMs);
}

function FinishedView({ state }: { state: LivePlayerState }) {
  // Sir oxirigacha: avval monitorga qarash, keyin o'z o'rni
  const [wait] = useState(() => podiumWait(state));
  const [left, setLeft] = useState(Math.ceil(wait / 1000));
  useEffect(() => {
    if (wait <= 0) return;
    const end = Date.now() + wait;
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(id);
  }, [wait]);
  if (left > 0) return <WatchMonitor left={left} look={state.me?.look ?? null} />;
  return <FinishedResult state={state} />;
}

function WatchMonitor({ left, look }: { left: number; look: GameLook | null }) {
  return (
    <div className="quiz-pop flex flex-col items-center gap-3 py-8 text-center">
      <div className="relative">
        <span className="monitor-glow absolute inset-0 -z-10 rounded-full bg-fuchsia-500/30 blur-2xl" />
        <div className="watch-tv flex h-24 w-36 items-center justify-center rounded-2xl border-4 border-slate-300 bg-gradient-to-b from-indigo-900 to-slate-950 shadow-[0_0_40px_rgba(232,121,249,0.5)]">
          <Crown className="h-10 w-10 text-amber-300" />
        </div>
        <div className="mx-auto h-3 w-10 bg-slate-400" />
        <div className="mx-auto h-1.5 w-20 rounded-full bg-slate-400" />
      </div>
      <p className="text-3xl font-black lg:text-5xl">Monitorga qarang!</p>
      <p className="max-w-xs text-sm text-slate-300">G&apos;oliblar katta ekranda e&apos;lon qilinmoqda. O&apos;rningiz bu yerda {left} soniyadan keyin chiqadi…</p>
      <CharacterSvg look={look} size={90} mood="idle" gaze={{ x: 0, y: -1 }} />
    </div>
  );
}

function FinishedResult({ state }: { state: LivePlayerState }) {
  const me = state.me;
  // Jamoaviy o'yinda (jamoaviy Kiber arena ham) — natija jamoa bo'yicha
  const teamPlace = state.teamed && me && state.standings.length > 0 ? state.standings.findIndex((s) => s.team === me.team) + 1 : 0;
  const myTeam = teamPlace > 0 ? state.standings[teamPlace - 1] : null;
  const won = teamPlace === 1;
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <Crown className="h-14 w-14 text-amber-300" />
      {me && <CharacterSvg look={me.look} size={140} mood={(myTeam ? won : me.rank > 0 && me.rank <= 3) ? "happy" : "idle"} />}
      <p className="text-xs font-black uppercase tracking-[0.3em] text-amber-200">O&apos;yin tugadi</p>
      {me ? (
        <>
          {myTeam ? (
            <p className="text-3xl font-black">{won ? `🏆 ${myTeam.name} g'olib!` : `🤝 ${myTeam.name}: ${teamPlace}-o'rin`}</p>
          ) : (
            <p className="text-4xl font-black">{me.rank}-o&apos;rin</p>
          )}
          <p className="font-mono text-lg text-slate-300">{formatNumberUz(me.score)} ochko</p>
          {me.coins > 0 && <p className="rounded-full bg-amber-400/20 px-4 py-1.5 text-lg font-black text-amber-200">+{me.coins} coin</p>}
          <LivePrizes gameId={state.id} prizes={me.prizes} look={me.look} />
        </>
      ) : (
        <p className="text-slate-300">Bu o&apos;yinda qatnashmadingiz.</p>
      )}
      {state.teamed && state.standings.length > 0 ? (
        <ol className="w-full space-y-1.5 text-left">
          {state.standings.map((s, i) => (
            <li key={s.team} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold", s.team === me?.team ? "bg-amber-400/20 ring-1 ring-amber-300/50" : "bg-white/10")}>
              <span className="w-5 font-mono text-slate-400">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">
                {i === 0 ? "🏆 " : ""}
                {s.name}
              </span>
              <span className="font-mono">{teamScoreLabel(state.mode, state.cells, s)}</span>
            </li>
          ))}
        </ol>
      ) : state.top.length > 0 && (
        <ol className="w-full space-y-1.5 text-left">
          {state.top.map((t, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2 text-sm font-bold">
              <span className="w-5 font-mono text-slate-400">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              <span className="font-mono">{formatNumberUz(t.score)}</span>
            </li>
          ))}
        </ol>
      )}
      <Link href="/" className="inline-flex min-h-[48px] items-center rounded-2xl bg-white/10 px-6 font-bold hover:bg-white/20">
        Bosh sahifaga
      </Link>
    </div>
  );
}
