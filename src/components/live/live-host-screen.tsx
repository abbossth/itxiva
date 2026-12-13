"use client";

import { promptScale } from "@/lib/quiz-quality";
import { CharacterSvg } from "@/components/character/character-svg";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Bot, Check, Crown, Music, Pause, Rocket, Settings2, Smartphone, Sparkles, Swords, Play, Repeat, SkipForward, Square, Users } from "lucide-react";
import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  cancelLiveGameAction,
  endMinigameAction,
  endArenaAction,
  endGalaxyAction,
  endZoneAction,
  finishLiveGameAction,
  resolveArenaVoteAction,
  revealLiveQuestionAction,
  startLiveIntroAction,
  setLiveAutoplayAction,
  setStudentSoundAction,
  startLiveQuestionAction,
  type LiveHostState,
} from "@/actions/live-game.actions";
import { TACTICS, isAdventure } from "@/lib/live-game/adventures";
import { MODE_THEMES } from "@/lib/live-game/themes";
import { AdventureBoard } from "./adventure-boards";
import { useLivePoll } from "./use-live-poll";
import { ModeIntro } from "./live-intro";
import { LIVE_MODES, SURVIVAL_LIVES, isTeamMode } from "@/lib/live-game/modes";
import { playCheckInSound, playGameStart, playTickSound, unlockSound } from "@/lib/sound";
import { liveMusic } from "@/lib/live-game/music";
import { LiveLeaderboard } from "./live-leaderboard";
import { LivePodium } from "./live-podium";
import { PushCrack } from "./push-crack";
import { PremiumAura, PremiumName } from "@/components/premium/premium-name";
import { playThrow } from "./push-throw";
import { BackgroundTrack, MUSIC_TRACKS, setMusicChoice, setMusicVolume, useMusicChoice, useMusicVolume, type MusicChoice } from "./live-track";
import { MinigameHost } from "./live-minigame";
import { ArenaHost } from "./arena/arena-screens";
import { GalaxyHost } from "./galaxy/galaxy-host";
import { ZoneHost } from "./zone/zone-host";
import { MODE_COLORS, MODE_ICONS } from "./live-games-manager";
import { ImmersiveFrame, LETTERS, LiveShell, Lives, TEAM_STYLES, TILE_COLORS, TimerBadge, useCountdown, useViewportHeight } from "./live-ui";
import { cn, formatNumberUz } from "@/lib/utils";
import { RangeRow, VoiceButtons, VoiceFloatingTalkers, VoiceSliders, useOutside, useVoice, type Voice } from "./voice/voice-chat";

const POLL_MS = 1000;
/** Kutish zali kuyi (o'quvchilar qo'shilayotganda) */
const LOBBY_TRACK = "/audio/lobby.mp3";

/** Avto rejimda natija shuncha soniya ko'rsatiladi (xazinada — sandiq ochishga ulgurish uchun ko'proq) */
/** Avto rejimda natijadan keyingi kutish: to'g'ri javob (~3,5 s) + reyting sahnasi; xazinada sandiq ochishga ko'proq */
const autoDelayFor = (mode: LiveHostState["mode"]) => (mode === "chest" ? 14 : 10);
/** Natijada to'g'ri javob shuncha ko'rsatilgach reyting sahnasiga o'tiladi */
const ANSWER_STEP_MS = 3500;
/** Sarguzasht rejimlari: hamma javob bergach taktika tanlashga ko'pi bilan shuncha vaqt */
const TACTIC_WAIT_MS = 6000;

// "Avto" tanlovi brauzerda eslab qolinadi (keyingi o'yinda ham yoqilgan bo'ladi)
const AUTO_KEY = "itxiva:live-autoplay";
const AUTO_EVENT = "itxiva:live-autoplay";
function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === "1";
  } catch {
    return false;
  }
}
function writeAuto(on: boolean) {
  try {
    localStorage.setItem(AUTO_KEY, on ? "1" : "0");
  } catch {
    // Saqlab bo'lmasa ham shu sahifada ishlaydi
  }
  window.dispatchEvent(new Event(AUTO_EVENT));
}
function subscribeAuto(cb: () => void) {
  window.addEventListener(AUTO_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(AUTO_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function LiveHostScreen({ initial }: { initial: LiveHostState }) {
  const { toast } = useToast();
  const [state, setState] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(true);
  const [music, setMusic] = useState(true);
  const [musicMenu, setMusicMenu] = useState(false);
  // Tayyor kuy tanlangan bo'lsa — o'sha chalinadi (original sintez kuylari o'chadi)
  const choice = useMusicChoice(initial.mode);
  const track = choice === "synth" ? null : MUSIC_TRACKS[choice];
  const synthOn = music && !track;
  const musicVolume = useMusicVolume();
  // Ovozli suhbat: tugmalar asboblar panelida, "kim gapiryapti" ekran tepasida suzib turadi
  const voice = useVoice(initial.id, true);
  // Natijaning ikkinchi qadami (reyting) qaysi savol uchun ochilgan
  const [boardFor, setBoardFor] = useState<number | null>(null);
  const autoplay = useSyncExternalStore(subscribeAuto, readAuto, () => false);
  // Server ham bilsin: ustoz ekrani yopilsa ham kutish zali o'zi boshlanadi (yoki boshlanmaydi).
  // Ochilganda brauzerdagi tanlov bir marta yuboriladi (hook qiymati gidratsiyada vaqtincha false bo'ladi)
  useEffect(() => {
    const local = readAuto();
    if (initial.status !== "finished" && local !== initial.autoplay) void setLiveAutoplayAction(initial.id, local).catch(() => {});
  }, [initial.id, initial.status, initial.autoplay]);
  // Avto rejim sanog'i: qaysi savol natijasi uchun va necha soniya qoldi
  const [auto, setAuto] = useState<{ key: string; left: number } | null>(null);
  const autoFired = useRef<string | null>(null);
  const minigameEnding = useRef<number | null>(null);
  const minigameEndsAt = useRef<{ round: number; at: number } | null>(null);
  const galaxyEnding = useRef<number | null>(null);
  const zoneEnding = useRef<number | null>(null);
  const zoneEndsAt = useRef<{ round: number; at: number } | null>(null);
  const galaxyEndsAt = useRef<{ round: number; at: number } | null>(null);
  const revealing = useRef<number | null>(null);
  const allDoneAt = useRef<{ index: number; at: number } | null>(null);
  const known = useRef(new Set(initial.players.map((p) => p.id)));

  // Holat har soniyada yangilanadi (tab yashirin bo'lsa — to'xtaydi). Oddiy GET: ustoz tugmalari
  // (server action) holat so'rovlari ortida navbatda kutib qolmaydi, sekin internetda so'rovlar to'planmaydi.
  const { refresh } = useLivePoll<LiveHostState>(
    `/api/live/host?gameId=${encodeURIComponent(initial.id)}`,
    POLL_MS,
    state.status !== "finished",
    setState
  );

  // Deploydan keyingi avtomatik yangilanish savol/jang/mini-o'yin o'rtasida bo'lmasin (VersionWatcher kutadi)
  useEffect(() => {
    const busy = state.status === "question" || state.status === "arena" || state.status === "minigame" || state.status === "galaxy" || state.status === "zone";
    document.documentElement.dataset.liveBusy = busy ? "1" : "0";
    return () => {
      delete document.documentElement.dataset.liveBusy;
    };
  }, [state.status]);

  // Yangi qo'shilgan o'quvchi — "ding"
  useEffect(() => {
    const fresh = state.players.filter((p) => !known.current.has(p.id));
    fresh.forEach((p) => known.current.add(p.id));
    if (fresh.length > 0 && sound && state.status === "lobby") playCheckInSound(fresh.length);
  }, [state.players, state.status, sound]);

  const remaining = useCountdown(state.remainingMs, state.status === "question");
  const lastTick = useRef(99);
  useEffect(() => {
    const secs = Math.ceil(remaining / 1000);
    if (sound && state.status === "question" && secs <= 5 && secs > 0 && secs < lastTick.current) playTickSound();
    lastTick.current = secs;
  }, [remaining, sound, state.status]);

  // Vaqt tugasa yoki hamma javob bersa — natija avtomatik ochiladi
  useEffect(() => {
    if (state.status !== "question" || revealing.current === state.index) return;
    const allDone = state.activeCount > 0 && state.players.filter((p) => !p.eliminated || p.answered).every((p) => p.answered);
    // Vaqt — server qiymati bo'yicha (mahalliy taymer faqat ko'rsatish uchun)
    const timeUp = state.remainingMs <= 0 || (remaining <= 0 && state.remainingMs < 1500);
    if (!timeUp && !allDone) return;
    // Sarguzasht rejimlarida hamma javob bergan bo'lsa ham — taktika tanlashga bir necha soniya
    if (!timeUp && isAdventure(state.mode) && !state.players.filter((p) => p.answered).every((p) => p.tactic)) {
      if (allDoneAt.current?.index !== state.index) allDoneAt.current = { index: state.index, at: Date.now() };
      if (Date.now() - allDoneAt.current.at < TACTIC_WAIT_MS) return;
    }
    const index = state.index;
    revealing.current = index;
    // Tarmoq xatosida belgi qaytariladi — keyingi yangilanishda yana urinadi (aks holda savol ochilmay qolardi)
    void revealLiveQuestionAction(state.id).then(
      () => refresh(),
      () => {
        if (revealing.current === index) revealing.current = null;
      }
    );
  }, [remaining, state, refresh]);

  // Jang vaqti tugasa (yoki bitta o'yinchi qolsa) — bonus hisoblanadi
  // Har jang (raund) uchun alohida: muddatlar bir marta eslab qolinadi
  const arenaEnding = useRef<number | null>(null);
  const arenaEndsAt = useRef<{ round: number; at: number } | null>(null);
  const arenaDecidedAt = useRef<{ round: number; at: number } | null>(null);
  // Xarita uchun ovoz: vaqt tugaganda yoki hamma ovoz berganda (1,5 s dan keyin) — xarita tanlanadi, jang boshlanadi
  // Ikki bosqich (to'plam, keyin xarita) — har biri alohida, faqat o'z bosqichini yopadi
  const voteResolving = useRef<string | null>(null);
  useEffect(() => {
    const v = state.arena?.vote;
    const round = state.arena?.round;
    if (state.status !== "arena" || !v || typeof round !== "number") return;
    const key = `${round}:${v.stage}`;
    if (voteResolving.current === key) return;
    const everyone = v.total > 0 && v.voted >= v.total;
    const wait = everyone ? 1500 : v.endsInMs + 300;
    const t = setTimeout(() => {
      voteResolving.current = key;
      void resolveArenaVoteAction(state.id, v.stage).then(
        () => refresh(),
        () => {
          // Tarmoq xatosi: keyingi yangilanishda qayta urinadi
          if (voteResolving.current === key) voteResolving.current = null;
        }
      );
    }, wait);
    return () => clearTimeout(t);
  }, [state.status, state.arena, state.id, refresh]);

  useEffect(() => {
    const a = state.arena;
    // Ovoz davomida jang hali boshlanmagan — tugash vaqti hisoblanmaydi
    if (state.status !== "arena" || !a || a.vote || a.ended || arenaEnding.current === a.round) return;
    if (arenaEndsAt.current?.round !== a.round) arenaEndsAt.current = { round: a.round, at: Date.now() + a.startsInMs + a.remainingMs };
    // Bittadan boshqa hamma chiqib ketsa — g'olib aniq, jang tugaydi
    // Jamoaviy arenada — bitta jamoa qolganda
    const aliveTeams = a.teams ? new Set(a.rows.filter((r) => !r.out).map((r) => r.team)).size : 0;
    const decided = a.startsInMs === 0 && (a.teams ? a.teams.length >= 2 && aliveTeams <= 1 : a.rows.length >= 2 && a.alive <= 1);
    // Mutlaq muddat: har soniyalik so'rov taymerni qaytadan boshlamasin
    if (decided && arenaDecidedAt.current?.round !== a.round) arenaDecidedAt.current = { round: a.round, at: Date.now() + 3000 };
    const deadline = decided ? arenaDecidedAt.current!.at : arenaEndsAt.current.at + 2000;
    const wait = Math.max(0, deadline - Date.now());
    const t = setTimeout(() => {
      arenaEnding.current = a.round;
      void endArenaAction(state.id).then(
        () => refresh(),
        () => {
          if (arenaEnding.current === a.round) arenaEnding.current = null;
          void refresh();
        }
      );
    }, wait);
    return () => clearTimeout(t);
  }, [state.status, state.arena, state.id, refresh]);

  // Natija: avval to'g'ri javob, bir necha soniyadan keyin reyting sahnasi
  useEffect(() => {
    if (state.status !== "reveal") return;
    const index = state.index;
    const t = setTimeout(() => setBoardFor(index), ANSWER_STEP_MS);
    return () => clearTimeout(t);
  }, [state.status, state.index]);
  const revealStep: "answer" | "board" = boardFor === state.index ? "board" : "answer";

  // Har rejimning o'z kuyi (tonallik, tezlik, tembr)
  useEffect(() => {
    liveMusic.setTheme(MODE_THEMES[state.mode]?.music ?? null);
  }, [state.mode]);
  useEffect(() => {
    liveMusic.setVolume(musicVolume);
  }, [musicVolume]);

  // Fon musiqasi: holatga qarab kuy (g'oliblar musiqasini shohsupa o'zi boshqaradi)
  useEffect(() => {
    liveMusic.setEnabled(synthOn);
    if (!synthOn || state.status === "finished") return;
    // Kutish zalida — umumiy kutish kuyi (MP3), o'yin boshlangach — rejimning o'z kuyi
    if (state.status === "lobby") {
      liveMusic.play(null);
      return;
    }
    liveMusic.play(
      state.status === "question" ||
        state.status === "arena" ||
        (state.status === "galaxy" && !state.galaxy?.ended) ||
        (state.status === "zone" && !state.zone?.ended) ||
        (state.status === "minigame" && !state.minigame?.ended)
        ? "question"
        : "board"
    );
  }, [synthOn, state.status, state.minigame?.ended, state.galaxy?.ended, state.zone?.ended]);
  useEffect(() => {
    liveMusic.setBoost(state.status === "question" && remaining > 0 && remaining <= 5000);
  }, [remaining, state.status]);
  useEffect(() => () => liveMusic.stop(), []);

  const act = async (fn: () => Promise<{ success: boolean; error?: string }>) => {
    unlockSound();
    setBusy(true);
    try {
      const res = await fn();
      if (!res.success) toast.error(res.error ?? "Xatolik");
    } catch {
      toast.error("Internet aloqasi uzildi — qayta bosing");
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  // Avto rejim: natija ko'rsatilgach sanoq, keyin keyingi savol (oxirgisida — g'oliblar)
  const actRef = useRef(act);
  useEffect(() => {
    actRef.current = act;
  });
  // Rejim introsi: proyektor va telefonlarda bir vaqtda; tugagach birinchi savol o'zi boshlanadi.
  // Taymerlar alohida saqlanadi: har soniyalik yangilanish ularni bekor qilmasin
  const introUntil = useRef<number | null>(null);
  const introTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [intro, setIntro] = useState<number | null>(null);
  const introOn = intro !== null;
  useEffect(() => {
    const timers = introTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (state.status !== "lobby" || state.introMs <= 0 || introUntil.current !== null) return;
    introUntil.current = Date.now() + state.introMs;
    const ms = state.introMs;
    introTimers.current.push(
      setTimeout(() => setIntro(ms), 0),
      setTimeout(() => {
        setIntro(null);
        void actRef.current(() => startLiveQuestionAction(state.id));
      }, ms)
    );
  }, [state.status, state.introMs, state.id]);

  // Avto rejim kaliti: natija ("r3") yoki tugagan qisqa o'yin ("m3")
  const autoKey =
    state.status === "reveal"
      ? `r${state.index}`
      : state.status === "minigame" && state.minigame?.ended
      ? `m${state.index}`
      : state.status === "arena" && state.arena?.ended
      ? `a${state.arena.round}`
      : state.status === "galaxy" && state.galaxy?.ended
      ? `g${state.galaxy.round}`
      : state.status === "zone" && state.zone?.ended
      ? `z${state.zone.round}`
      : null;
  useEffect(() => {
    if (!autoplay || !autoKey || autoFired.current === autoKey) return;
    const key = autoKey;
    // Oxirgi savoldan keyin: arena bo'lsa — arenaga, aks holda g'oliblar
    const last = key.startsWith("r") && state.index + 1 >= state.total && !state.arenaNext && !state.galaxyNext && !state.zoneNext;
    const deadline = Date.now() + (key.startsWith("m") ? 6 : autoDelayFor(state.mode)) * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setAuto({ key, left });
      if (left > 0) return;
      clearInterval(id);
      autoFired.current = key;
      void actRef.current(() => (last ? finishLiveGameAction(state.id) : startLiveQuestionAction(state.id)));
    }, 250);
    return () => clearInterval(id);
  }, [autoplay, autoKey, state.index, state.total, state.mode, state.id, state.arenaNext, state.galaxyNext, state.zoneNext]);
  const autoLeft = autoplay && autoKey && auto?.key === autoKey ? auto.left : null;

  // Qisqa o'yin vaqti tugasa — natija hisoblanadi (oxirgi natijalar yetib kelishi uchun biroz kutiladi)
  useEffect(() => {
    const m = state.minigame;
    if (state.status !== "minigame" || !m || m.ended || minigameEnding.current === m.round) return;
    // Tugash vaqti bir marta eslab qolinadi — har yangilanishda taymer qaytadan cho'zilmasin
    if (minigameEndsAt.current?.round !== m.round) minigameEndsAt.current = { round: m.round, at: Date.now() + m.startsInMs + m.remainingMs };
    const wait = Math.max(0, minigameEndsAt.current.at + 1500 - Date.now());
    const t = setTimeout(() => {
      minigameEnding.current = m.round;
      void endMinigameAction(state.id).then(
        (res) => {
          if (!res.success && minigameEnding.current === m.round) minigameEnding.current = null;
          void refresh();
        },
        () => {
          if (minigameEnding.current === m.round) minigameEnding.current = null;
          void refresh();
        }
      );
    }, wait);
    return () => clearTimeout(t);
  }, [state.status, state.minigame, state.id, refresh]);

  // Kosmik poyga vaqti tugasa — ochkolar hisoblanadi (oxirgi masofalar yetib kelishi uchun biroz kutiladi)
  useEffect(() => {
    const g = state.galaxy;
    if (state.status !== "galaxy" || !g || g.ended || galaxyEnding.current === g.round) return;
    if (galaxyEndsAt.current?.round !== g.round) galaxyEndsAt.current = { round: g.round, at: Date.now() + g.remainingMs };
    const wait = Math.max(0, galaxyEndsAt.current.at + 1800 - Date.now());
    const t = setTimeout(() => {
      galaxyEnding.current = g.round;
      void endGalaxyAction(state.id).then(
        (res) => {
          // Xato bo'lsa keyingi yangilanishda qayta uriniladi
          if (!res.success && galaxyEnding.current === g.round) galaxyEnding.current = null;
          void refresh();
        },
        () => {
          if (galaxyEnding.current === g.round) galaxyEnding.current = null;
          void refresh();
        }
      );
    }, wait);
    return () => clearTimeout(t);
  }, [state.status, state.galaxy, state.id, refresh]);

  // "Yashil zona" raundi vaqti tugasa — ochkolar hisoblanadi
  useEffect(() => {
    const z = state.zone;
    if (state.status !== "zone" || !z || z.ended || zoneEnding.current === z.round) return;
    if (zoneEndsAt.current?.round !== z.round) zoneEndsAt.current = { round: z.round, at: Date.now() + z.remainingMs };
    const wait = Math.max(0, zoneEndsAt.current.at + 1500 - Date.now());
    const t = setTimeout(() => {
      zoneEnding.current = z.round;
      void endZoneAction(state.id).then(
        (res) => {
          if (!res.success && zoneEnding.current === z.round) zoneEnding.current = null;
          void refresh();
        },
        () => {
          if (zoneEnding.current === z.round) zoneEnding.current = null;
          void refresh();
        }
      );
    }, wait);
    return () => clearTimeout(t);
  }, [state.status, state.zone, state.id, refresh]);

  const Icon = MODE_ICONS[state.mode];
  const isLast = state.index + 1 >= state.total;

  return (
    <ImmersiveFrame
      mode={state.mode}
      leading={
        <Link href="/mentor/live" className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Jonli o&apos;yinlar
        </Link>
      }
      toolbar={
        <>
          <button
            type="button"
            onClick={() => {
              writeAuto(!autoplay);
              void setLiveAutoplayAction(state.id, !autoplay).catch(() => {});
            }}
            aria-pressed={autoplay}
            title="Natijadan keyin keyingi savol o'zi boshlanadi"
            className={cn(
              "inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors",
              autoplay ? "bg-emerald-500 text-white hover:bg-emerald-400" : "bg-white/10 text-slate-200 hover:bg-white/20"
            )}
          >
            <Repeat className="h-4 w-4" /> Avto {autoplay ? "yoqilgan" : "o'chiq"}
          </button>
          <button
            type="button"
            onClick={() => {
              unlockSound();
              setMusic((v) => !v);
            }}
            aria-pressed={music}
            title="Fon musiqasi"
            className={cn(
              "inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors",
              music ? "bg-fuchsia-500/80 text-white hover:bg-fuchsia-500" : "bg-white/10 text-slate-200 hover:bg-white/20"
            )}
          >
            <Music className="h-4 w-4" /> <span className="hidden sm:inline">Musiqa</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const on = !state.studentSound;
              // Darhol ko'rinsin; serverdan keyingi holat bilan tasdiqlanadi
              setState((st) => ({ ...st, studentSound: on }));
              void setStudentSoundAction(state.id, on).catch(() => setState((st) => ({ ...st, studentSound: !on })));
            }}
            aria-pressed={state.studentSound}
            title={
              state.studentSound
                ? "O'quvchilar telefonida musiqa va ovoz effektlari yoqiq — bosib o'chiring"
                : "O'quvchilar telefonida ovoz o'chiq — bosib yoqing"
            }
            className={cn(
              "inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors",
              state.studentSound ? "bg-sky-500/80 text-white hover:bg-sky-500" : "bg-white/10 text-slate-300 line-through hover:bg-white/20"
            )}
          >
            <Smartphone className="h-4 w-4" /> <span className="hidden sm:inline">O&apos;quvchilarda ovoz</span>
          </button>
          {voice.visible && <VoiceButtons v={voice} />}
          <SoundMenu
            open={musicMenu}
            onToggle={() => setMusicMenu((v) => !v)}
            onClose={() => setMusicMenu(false)}
            mode={state.mode}
            choice={choice}
            musicVolume={musicVolume}
            sound={sound}
            onSound={() => setSound((v) => !v)}
            voice={voice.visible ? voice : null}
          />
        </>
      }
    >
      <VoiceFloatingTalkers v={voice} />
      <LiveShell className="min-h-[70vh]">
        {/* Jangda sarlavha yashiriladi — xaritaga ko'proq joy */}
        {state.status !== "arena" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br", MODE_COLORS[state.mode])}>
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-black leading-tight">{LIVE_MODES[state.mode].title}</p>
              <p className="text-xs text-slate-400">{state.groupName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
            {state.index >= 0 && (
              <span>
                {Math.min(state.index + 1, state.total)} / {state.total}-savol
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
              <Users className="h-4 w-4" /> {state.players.length}
            </span>
          </div>
        </div>
        )}

        {state.status === "lobby" && (
          <Lobby state={state} busy={busy || introOn} onStart={() => {
              if (sound) playGameStart();
              void act(() => startLiveIntroAction(state.id));
            }} onCancel={() => act(() => cancelLiveGameAction(state.id))} />
        )}
        {state.status === "question" && state.question && (
          <QuestionView state={state} remaining={remaining} busy={busy} onReveal={() => act(() => revealLiveQuestionAction(state.id))} />
        )}
        {state.status === "reveal" && state.question && (
          <RevealView
            state={state}
            busy={busy}
            isLast={isLast}
            step={revealStep}
            sound={sound}
            onShowBoard={() => setBoardFor(state.index)}
            autoLeft={autoLeft}
            onStopAuto={() => writeAuto(false)}
            onNext={() => act(() => startLiveQuestionAction(state.id))}
            onFinish={() => act(() => finishLiveGameAction(state.id))}
          />
        )}
        {state.status === "minigame" && state.minigame && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1">
              <MinigameHost key={state.minigame.round} m={state.minigame} sound={sound} />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3">
              {autoLeft !== null && (
                <Button variant="ghost" onClick={() => writeAuto(false)} className="gap-1.5 text-slate-300 hover:text-white">
                  <Pause className="h-4 w-4" /> Avtoni to&apos;xtatish
                </Button>
              )}
              <button
                type="button"
                onClick={() => act(() => startLiveQuestionAction(state.id))}
                disabled={busy}
                className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-white px-8 text-lg font-black text-slate-900 disabled:opacity-60"
              >
                {state.minigame.ended ? "Keyingi savol" : "O'tkazib yuborish"}
                {autoLeft !== null ? ` (${autoLeft})` : ""} <SkipForward className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
        {state.status === "arena" && state.arena && (
          <div className="flex min-h-0 flex-1 flex-col">
            <ArenaHost
              key={state.arena.round}
              gameId={state.id}
              arena={state.arena}
              sound={sound}
              actions={
                <>
                  {autoLeft !== null && (
                    <Button variant="ghost" onClick={() => writeAuto(false)} className="gap-1.5 text-slate-300 hover:text-white">
                      <Pause className="h-4 w-4" /> Avtoni to&apos;xtatish
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => act(() => startLiveQuestionAction(state.id))}
                    disabled={busy}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 text-base font-black text-slate-900 disabled:opacity-60"
                  >
                    {state.arena.final ? (
                      <>
                        <Crown className="h-5 w-5" /> G&apos;oliblar
                      </>
                    ) : (
                      <>
                        Keyingi savol <SkipForward className="h-5 w-5" />
                      </>
                    )}
                    {autoLeft !== null ? ` (${autoLeft})` : ""}
                  </button>
                </>
              }
            />
          </div>
        )}
        {state.status === "zone" && state.zone && (
          <ZoneHost
            key={state.zone.round}
            gameId={state.id}
            z={state.zone}
            sound={sound}
            actions={
              <>
                {autoLeft !== null && (
                  <Button variant="ghost" onClick={() => writeAuto(false)} className="gap-1.5 text-slate-300 hover:text-white">
                    <Pause className="h-4 w-4" /> Avtoni to&apos;xtatish
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => act(() => startLiveQuestionAction(state.id))}
                  disabled={busy}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-6 text-base font-black text-slate-900 disabled:opacity-60"
                >
                  {state.zone.final ? (
                    <>
                      <Crown className="h-5 w-5" /> G&apos;oliblar
                    </>
                  ) : state.zone.ended ? (
                    <>
                      Keyingi savol <SkipForward className="h-5 w-5" />
                    </>
                  ) : (
                    <>
                      Raundni tugatish <SkipForward className="h-5 w-5" />
                    </>
                  )}
                  {autoLeft !== null ? ` (${autoLeft})` : ""}
                </button>
              </>
            }
          />
        )}
        {state.status === "galaxy" && state.galaxy && (
          <GalaxyHost
            key={state.galaxy.round}
            g={state.galaxy}
            sound={sound}
            actions={
              <>
                {autoLeft !== null && (
                  <Button variant="ghost" onClick={() => writeAuto(false)} className="gap-1.5 text-slate-300 hover:text-white">
                    <Pause className="h-4 w-4" /> Avtoni to&apos;xtatish
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => act(() => startLiveQuestionAction(state.id))}
                  disabled={busy}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-6 text-base font-black text-slate-900 disabled:opacity-60"
                >
                  {state.galaxy.final ? (
                    <>
                      <Crown className="h-5 w-5" /> G&apos;oliblar
                    </>
                  ) : state.galaxy.ended ? (
                    <>
                      Keyingi savol <SkipForward className="h-5 w-5" />
                    </>
                  ) : (
                    <>
                      Poygani tugatish <SkipForward className="h-5 w-5" />
                    </>
                  )}
                  {autoLeft !== null ? ` (${autoLeft})` : ""}
                </button>
              </>
            }
          />
        )}
        {intro !== null && <ModeIntro mode={state.mode} ms={intro} sound={sound} />}
        {state.status === "finished" && <LivePodium state={state} sound={sound} music={synthOn} />}
      </LiveShell>
      {/* Kutish zali kuyi: o'quvchilar qo'shilayotganda; "Boshlash" bosilganda to'xtaydi */}
      <BackgroundTrack src={LOBBY_TRACK} playing={music && state.status === "lobby" && !introOn} volume={0.5 * musicVolume} />
      {track && <BackgroundTrack src={track.src} playing={music && state.status !== "lobby"} volume={(state.status === "finished" ? 0.35 : 0.55) * musicVolume} />}
    </ImmersiveFrame>
  );
}

/** Kutish zalidagi personajlar. Jamoaviyda — har jamoa o'z rangli qatorida (qatorga sig'ganicha ko'p) */
function LobbyCrowd({ state }: { state: LiveHostState }) {
  const n = state.players.length;
  // Kutish zali skrollsiz sig'sin: personaj o'lchami ekran balandligidan
  const vh = useViewportHeight();
  const one = (p: LiveHostState["players"][number], i: number, size: number) => (
    <div
      key={p.id}
      className="live-drop relative flex flex-col items-center"
      // Ekranga otilgan o'yinchi boshqalar ustida ko'rinsin
      // Proyektorda ekranga urilgan personaj juda kattalashib ketmasin (--hit-s)
      style={{ width: size * 1.15, animationDelay: `${Math.min(i, 10) * 40}ms`, zIndex: p.pushedBy ? 60 : p.push ? 40 : undefined, ["--hit-s" as string]: 1.35 }}
    >
      {/* Itarish hazili: itaruvchi tashlanadi, itarilgan uchib gandiraklaydi */}
      <PushActor
        key={`p${p.push?.at ?? 0}-${p.pushedBy?.at ?? 0}`}
        p={p}
        className={cn(
          "relative z-[1]",
          p.pushedBy ? (p.pushedBy.dir === "left" ? "pushed-l" : "pushed-r") : p.push ? (p.push.dir === "left" ? "push-l" : "push-r") : undefined
        )}
      >
        {!p.push && !p.pushedBy && <PremiumAura aura={p.style?.aura} size={size} />}
        <span className="relative z-[1] block">
          <CharacterSvg key={`c${p.emote?.at ?? "idle"}`} look={p.look} size={size} mood="idle" still={n > 40 && !p.emote && !p.push && !p.pushedBy} emote={p.push || p.pushedBy ? null : p.emote?.id} />
        </span>
        {p.pushedBy && (
          <>
            <PushCrack />
            <span className="push-dust" />
          </>
        )}
      </PushActor>
      <span className="-mt-1 max-w-full truncate rounded-xl bg-white px-2 py-0.5 text-xs font-black text-slate-900 shadow-lg sm:text-sm">
        <PremiumName name={p.name.split(" ")[0]} style={p.style} />
      </span>
    </div>
  );
  if (!state.teamed) {
    const size = Math.round(Math.min(n > 24 ? 62 : 80, Math.max(44, (vh - 430) / (n > 16 ? 2.6 : 1.6))));
    return <>{state.players.map((p, i) => one(p, i, size))}</>;
  }
  const teams = [...new Set([...state.standings.map((t) => t.team), ...state.players.map((p) => p.team)])].sort((a, b) => a - b);
  const biggest = Math.max(1, ...teams.map((t) => state.players.filter((p) => p.team === t).length));
  const rowH = Math.max(64, (vh - 400) / Math.max(1, teams.length));
  const size = Math.round(Math.min(biggest > 14 ? 50 : biggest > 8 ? 62 : 76, rowH * 0.62));
  return (
    <div className="flex w-full flex-col gap-2">
      {teams.map((t) => {
        const members = state.players.filter((p) => p.team === t);
        const name = state.standings.find((x) => x.team === t)?.name ?? `${t + 1}-jamoa`;
        return (
          <div key={t} className={cn("flex items-center gap-3 rounded-3xl px-3 py-1.5 ring-1", TEAM_STYLES[t]?.soft)}>
            <div className="flex w-28 shrink-0 flex-col items-start text-left sm:w-36">
              <span className={cn("mb-1 h-2 w-10 rounded-full", TEAM_STYLES[t]?.bar)} />
              <span className="text-base font-black text-white sm:text-xl">{name}</span>
              <span className="text-xs font-bold text-white/60">{members.length} ta o&apos;yinchi</span>
            </div>
            <div className="flex min-h-[48px] flex-1 flex-wrap items-end gap-x-1 gap-y-1">
              {members.length === 0 ? <span className="self-center text-sm text-white/50">Hali hech kim…</span> : members.map((p, i) => one(p, i, size))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Lobby({ state, busy, onStart, onCancel }: { state: LiveHostState; busy: boolean; onStart: () => void; onCancel: () => void }) {
  const vh = useViewportHeight();
  return (
    <div className={cn("flex flex-col items-center text-center", vh < 820 ? "gap-3 py-2" : "gap-6 py-6")}>
      <div>
        <p className="text-xs font-black uppercase tracking-[0.35em] text-fuchsia-300">Kutish zali</p>
        <h2 className="mt-2 text-3xl font-black sm:text-5xl">Qo&apos;shiling!</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
          Telefonda saytga kiring — ekran o&apos;rtasida yoki tepadagi <strong className="text-white">&quot;Jonli o&apos;yinga qo&apos;shilish&quot;</strong> tugmasini bosing.
        </p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2 text-xs text-slate-300">
        {LIVE_MODES[state.mode].rules.map((r) => (
          <li key={r} className="rounded-full bg-white/10 px-3 py-1.5">
            {r}
          </li>
        ))}
      </ul>
      <div className="flex min-h-[120px] w-full shrink-0 flex-wrap content-start justify-center gap-2">
        {state.players.length === 0 ? (
          <p className="self-center text-sm text-slate-400">Hali hech kim qo&apos;shilmadi…</p>
        ) : (
          <LobbyCrowd state={state} />
        )}
      </div>
      {state.waiting.length > 0 && (
        <div className="w-full max-w-3xl rounded-2xl bg-black/25 px-4 py-3 text-left">
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">
            Hali qo&apos;shilmagan ({state.waiting.length}) · {state.groupName}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {state.waiting.map((n, i) => (
              <span key={`${i}-${n}`} className="rounded-xl bg-white/5 px-2.5 py-1 text-sm font-semibold text-slate-300 ring-1 ring-white/10">
                {n}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            {state.groupName.startsWith("Butun ")
              ? "Shu sinfdagi barcha guruhlar o'quvchilari. Ro'yxatda yo'q o'quvchi boshqa sinf guruhida turibdi — unga o'yin ko'rinmaydi."
              : "Bu ro'yxatda yo'q o'quvchi boshqa guruhda turibdi — unga o'yin ko'rinmaydi. Guruh sahifasidan bu guruhga ko'chiring."}
          </p>
        </div>
      )}
      {state.autoplay && (
        <p className="text-sm font-semibold text-emerald-300">
          {state.autoStartMs !== null
            ? `Avto: ${Math.ceil(state.autoStartMs / 1000)} soniyada o'zi boshlanadi — yangi o'yinchi qo'shilsa, yana 1 daqiqa kutiladi`
            : "Avto: kamida 3 o'yinchi qo'shilib, 1 daqiqa hech kim qo'shilmasa — o'yin o'zi boshlanadi"}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onStart}
          disabled={busy}
          className="quiz-pulse inline-flex min-h-[60px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white px-10 text-xl font-black text-slate-900 shadow-lg transition-transform hover:scale-[1.03] disabled:opacity-60"
        >
          <Play className="h-6 w-6 fill-current" /> Boshlash ({state.players.length})
        </button>
        <Button variant="ghost" onClick={onCancel} disabled={busy} className="text-slate-300 hover:text-white">
          Bekor qilish
        </Button>
      </div>
    </div>
  );
}

function QuestionView({ state, remaining, busy, onReveal }: { state: LiveHostState; remaining: number; busy: boolean; onReveal: () => void }) {
  const q = state.question!;
  // Savol va variantlar ekranning asosiy qismini egallaydi, personajlar qatori — pastda
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col gap-4 sm:gap-5">
      {state.bonus && (
        <p className="live-banner mx-auto w-fit rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-2 text-xl font-black text-slate-950">⚡ BONUS RAUND — ochko ×2</p>
      )}
      <div className="flex items-stretch gap-4">
        <div className="quiz-pop flex min-h-[22vh] min-w-0 flex-1 flex-col items-center justify-center rounded-3xl bg-white px-5 py-8 text-center text-slate-900 shadow-xl sm:px-10 sm:py-12">
          <p className="whitespace-pre-wrap text-3xl font-black leading-snug sm:text-5xl lg:text-6xl">
            {/* Uzun savol ekranni buzmasin: uzunligiga qarab shrift kichrayadi */}
            <span style={{ fontSize: `${promptScale(q.prompt)}em` }}>{q.prompt}</span>
          </p>
          {q.type === "multiple_choice" && <p className="mt-2 text-sm font-semibold text-slate-500">Bir nechta to&apos;g&apos;ri javob</p>}
          {q.type === "short_answer" && <p className="mt-2 text-sm font-semibold text-slate-500">Javobni telefonda yozing</p>}
        </div>
        <TimerBadge ms={remaining} limit={q.timeLimit} big />
      </div>
      {q.options.length > 0 && (
        <div className="grid grid-cols-1 flex-1 auto-rows-fr gap-3 sm:grid-cols-2 sm:gap-4">
          {q.options.map((opt, i) => (
            <div
              key={opt}
              className={cn("quiz-tile flex min-h-[96px] items-center gap-5 rounded-3xl border-b-[6px] px-6 text-2xl font-black shadow-lg sm:text-4xl", TILE_COLORS[i % TILE_COLORS.length])}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black/20 font-mono sm:h-16 sm:w-16">{LETTERS[i]}</span>
              <span className="min-w-0 break-words">{opt}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-black">
          Javob berdi: <span className="font-mono text-emerald-300">{state.players.filter((p) => p.answered).length}</span>
          <span className="text-slate-400"> / {state.activeCount}</span>
        </p>
        {isAdventure(state.mode) && <TacticTally state={state} />}
        <Button variant="secondary" onClick={onReveal} disabled={busy} className="gap-2">
          <SkipForward className="h-4 w-4" /> Natijani ko&apos;rsatish
        </Button>
      </div>
      <AnswerCrowd players={state.players.filter((p) => !p.eliminated)} teams={state.teamed ? state.standings : undefined} />
    </div>
  );
}

/** Savol paytida: hamma o'quvchilarning personajlari — javob berganlar sakraydi (✓), qolganlar o'ylaydi */
function AnswerCrowd({ players, teams }: { players: LiveHostState["players"]; teams?: LiveHostState["standings"] }) {
  if (players.length === 0) return null;
  if (teams && teams.length > 0) {
    const size = players.length > 24 ? 32 : 40;
    return (
      <div className="mt-auto flex shrink-0 flex-col gap-1">
        {teams.map((t) => {
          const members = players.filter((p) => p.team === t.team).sort((a, b) => Number(b.answered) - Number(a.answered));
          return (
            <div key={t.team} className={cn("flex items-center gap-2 rounded-2xl px-2 py-1 ring-1", TEAM_STYLES[t.team]?.soft)}>
              <span className="w-24 shrink-0 truncate text-left text-sm font-black text-white">{t.name}</span>
              <span className="w-12 shrink-0 font-mono text-xs font-bold text-white/70">
                {members.filter((p) => p.answered).length}/{members.length}
              </span>
              <div className="flex flex-1 flex-wrap items-end gap-x-0.5">
                {members.map((p) => (
                  <span key={p.id} className="relative" title={p.name}>
                    {p.answered && <span className="live-pop absolute -top-1 right-0 z-10 rounded-full bg-emerald-500 px-1 text-[9px] font-black">✓</span>}
                    <CharacterSvg look={p.look} size={size} key={`c${p.emote?.at ?? "i"}`} mood={p.answered ? "happy" : "idle"} pedestal={false} still={players.length > 36 && !p.emote} emote={p.emote?.id} />
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  const size = players.length > 28 ? 34 : players.length > 16 ? 42 : 50;
  const ordered = [...players].sort((a, b) => Number(b.answered) - Number(a.answered));
  return (
    <div className="mt-auto flex shrink-0 flex-wrap items-end justify-center gap-x-1 gap-y-1 rounded-3xl bg-black/20 px-3 pb-1.5 pt-3 ring-1 ring-white/5">
      {ordered.map((p) => (
        <div key={p.id} className="relative flex flex-col items-center" title={p.name}>
          <span
            className={cn(
              "absolute -top-3 z-10 rounded-full px-1.5 text-[11px] font-black shadow",
              p.answered ? "live-pop bg-emerald-500 text-white" : "animate-pulse bg-white/15 text-white/70"
            )}
          >
            {p.answered ? "✓" : "…"}
          </span>
          <CharacterSvg look={p.look} size={size} key={`c${p.emote?.at ?? "i"}`} mood={p.answered ? "happy" : "idle"} pedestal={false} still={players.length > 36 && !p.emote} emote={p.emote?.id} />
          <span className="max-w-[4.5rem] truncate text-[10px] font-bold text-white/70">
            <PremiumName name={p.name.split(" ")[0]} style={p.style} />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Proyektorda: qaysi taktikani nechta o'quvchi tanladi (sirli emas — natijada baribir ko'rinadi) */
function TacticTally({ state }: { state: LiveHostState }) {
  if (!isAdventure(state.mode)) return null;
  const list = TACTICS[state.mode];
  const count = (id: string) => state.players.filter((p) => p.tactic === id).length;
  const picked = state.players.filter((p) => p.tactic).length;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Taktikalar">
      <span className="text-sm font-bold text-slate-300">Taktika:</span>
      {list.map((t) => (
        <span key={t.id} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-black transition-colors", count(t.id) > 0 ? "bg-white/15" : "bg-white/5 text-white/40")}>
          <span>{t.icon}</span>
          <span className="font-mono">{count(t.id)}</span>
        </span>
      ))}
      {picked === 0 && <span className="text-xs text-slate-400">javob berganlar telefonda tanlaydi</span>}
    </div>
  );
}

function RevealView({
  state,
  busy,
  isLast,
  step,
  sound,
  onShowBoard,
  autoLeft,
  onStopAuto,
  onNext,
  onFinish,
}: {
  state: LiveHostState;
  busy: boolean;
  isLast: boolean;
  /** answer — to'g'ri javob va taqsimot, board — reyting sahnasi */
  step: "answer" | "board";
  sound: boolean;
  onShowBoard: () => void;
  /** Avto rejimda keyingi qadamgacha qolgan soniya */
  autoLeft: number | null;
  onStopAuto: () => void;
  onNext: () => void;
  onFinish: () => void;
}) {
  const q = state.question!;
  const max = Math.max(1, ...state.distribution.map((d) => d.count));
  return (
    <div className="space-y-5">
      {step === "board" ? (
        <>
          <p className="text-center text-sm font-black uppercase tracking-[0.35em] text-fuchsia-300">
            {state.mode === "team" ? "Jamoalar poygasi" : isTeamMode(state.mode) ? `${LIVE_MODES[state.mode].title} · ${state.index + 1}-savoldan keyin` : `${state.index + 1}-savoldan keyin reyting`}
          </p>
          {state.mode === "team" ? (
            <ModePanel state={state} />
          ) : isAdventure(state.mode) ? (
            <AdventureBoard key={state.index} state={state} sound={sound} />
          ) : (
            <LiveLeaderboard key={state.index} players={state.players} mode={state.mode} sound={sound} index={state.index} />
          )}
          {state.mode === "chest" && state.events.length > 0 && <ChestFeed events={state.events} />}
        </>
      ) : (
        <>
      <div className="rounded-3xl bg-white/[0.06] px-5 py-4 text-center">
        <p className="text-lg font-black sm:text-2xl">{q.prompt}</p>
        <p className="mt-1 text-sm text-slate-300">
          To&apos;g&apos;ri javob berdi: <strong className="text-emerald-300">{state.correctCount}</strong> / {state.players.length}
        </p>
      </div>

      {state.distribution.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {state.distribution.map((d, i) => (
            <div
              key={d.option}
              className={cn(
                "relative flex min-h-[60px] items-center gap-3 overflow-hidden rounded-2xl px-4 text-lg font-black",
                d.correct ? "bg-emerald-600 ring-4 ring-emerald-300" : "bg-white/10 text-white/60"
              )}
            >
              <span aria-hidden className="absolute inset-y-0 left-0 bg-black/20" style={{ width: `${(d.count / max) * 100}%` }} />
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/20 font-mono">
                {d.correct ? <Check className="h-5 w-5" strokeWidth={3} /> : LETTERS[i]}
              </span>
              <span className="relative min-w-0 flex-1 break-words">{d.option}</span>
              <span className="relative font-mono">{d.count}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl bg-emerald-600 px-4 py-3 text-center text-xl font-black">To&apos;g&apos;ri javob: {state.correctAnswers.join(" / ")}</p>
      )}
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {step === "answer" && (
          <Button variant="ghost" onClick={onShowBoard} className="gap-1.5 text-slate-300 hover:text-white">
            {isAdventure(state.mode) ? "Maydonni ko'rsatish" : "Reytingni ko'rsatish"}
          </Button>
        )}
        {autoLeft !== null && (
          <Button variant="ghost" onClick={onStopAuto} className="gap-1.5 text-slate-300 hover:text-white">
            <Pause className="h-4 w-4" /> Avtoni to&apos;xtatish
          </Button>
        )}
        {state.zoneNext ? (
          <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-green-400 via-emerald-500 to-sky-600 px-8 text-lg font-black text-white disabled:opacity-60">
            <Bot className="h-5 w-5" /> {isLast ? "Final zonaga!" : "Zonaga!"}
            {autoLeft !== null ? ` (${autoLeft})` : ""}
          </button>
        ) : state.galaxyNext ? (
          <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-8 text-lg font-black text-white disabled:opacity-60">
            <Rocket className="h-5 w-5" /> {isLast ? "Final poygaga!" : "Poygaga!"}
            {autoLeft !== null ? ` (${autoLeft})` : ""}
          </button>
        ) : state.arenaRoundNext ? (
          <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-indigo-600 px-8 text-lg font-black text-white disabled:opacity-60">
            <Swords className="h-5 w-5" /> Jangga!{autoLeft !== null ? ` (${autoLeft})` : ""}
          </button>
        ) : isLast && state.arenaNext ? (
          <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-indigo-600 px-8 text-lg font-black text-white disabled:opacity-60">
            <Swords className="h-5 w-5" /> Arenaga o&apos;tish{autoLeft !== null ? ` (${autoLeft})` : ""}
          </button>
        ) : isLast ? (
          <button type="button" onClick={onFinish} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-amber-400 px-8 text-lg font-black text-slate-900 disabled:opacity-60">
            <Crown className="h-5 w-5" /> G&apos;oliblarni ko&apos;rsatish{autoLeft !== null ? ` (${autoLeft})` : ""}
          </button>
        ) : (
          <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-[56px] cursor-pointer items-center gap-2 rounded-2xl bg-white px-8 text-lg font-black text-slate-900 disabled:opacity-60">
            Keyingi savol{autoLeft !== null ? ` (${autoLeft})` : ""} <SkipForward className="h-5 w-5" />
          </button>
        )}
        {!isLast && (
          <Button variant="ghost" onClick={onFinish} disabled={busy} className="gap-1.5 text-slate-300 hover:text-white">
            <Square className="h-4 w-4" /> Yakunlash
          </Button>
        )}
      </div>
    </div>
  );
}

function ModePanel({ state }: { state: LiveHostState }) {
  if (state.mode === "team") return <TeamRace state={state} />;
  return <ModeRows state={state} />;
}

/** Jamoalar poygasi: har jamoa o'z yo'lakchasida, a'zolarining personajlari birga yuguradi */
function TeamRace({ state }: { state: LiveHostState }) {
  const top = Math.max(1, ...state.standings.map((s) => s.average));
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGo(true), 150);
    const s = setTimeout(() => setGo(false), 1900);
    return () => {
      clearTimeout(t);
      clearTimeout(s);
    };
  }, [state.index]);
  return (
    <div className="space-y-3 rounded-3xl bg-[#0f172a]/70 p-3 ring-1 ring-white/10">
      {state.standings.map((s, i) => {
        const all = state.players.filter((p) => p.team === s.team);
        const members = all.slice(0, 14);
        const pct = Math.max(6, (s.average / top) * 88);
        return (
          <div key={s.team} className="relative h-20 overflow-hidden rounded-2xl bg-[#1f2937]">
            <div className={cn("absolute inset-y-0 left-0 opacity-25 transition-[width] duration-[1600ms] ease-out", TEAM_STYLES[s.team]?.bar)} style={{ width: `${pct}%` }} />
            <div className={cn("absolute inset-x-0 top-1/2 h-[3px] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.3)_0_40px,transparent_40px_80px)]", go && "adv-road")} />
            <div className="absolute right-3 top-0 h-full w-3 bg-[repeating-conic-gradient(#fff_0_25%,#111_0_50%)] bg-[length:12px_12px] opacity-70" />
            <span className="absolute left-3 top-2 z-10 text-sm font-black">
              {i === 0 && "👑 "}
              {s.name} <span className="font-mono text-white/70">· {formatNumberUz(s.average)}</span>
            </span>
            <div className="absolute bottom-0 flex items-end transition-[left] duration-[1600ms] ease-out" style={{ left: `max(8px, calc(${pct}% - ${members.length * (members.length > 7 ? 16 : 24) + 24}px))` }}>
              {members.map((p, k) => (
                <span key={p.id} className="first:ml-0" style={{ zIndex: 20 - k, marginLeft: k === 0 ? 0 : members.length > 7 ? -22 : -14 }}>
                  <CharacterSvg look={p.look} size={40} mood={go ? "run" : i === 0 ? "happy" : "idle"} pedestal={false} still={state.players.length > 30} />
                </span>
              ))}
              {all.length > members.length && <span className="mb-2 ml-1 rounded-full bg-black/50 px-2 text-xs font-black">+{all.length - members.length}</span>}
            </div>
            <span className="absolute bottom-1 right-6 text-[11px] text-white/50">{s.members} ta</span>
          </div>
        );
      })}
    </div>
  );
}

function ModeRows({ state }: { state: LiveHostState }) {
  const rows = state.players.slice(0, 5);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto]">
      <ol className="space-y-1.5">
        {rows.map((p, i) => (
          <li key={p.id} className={cn("flex items-center gap-3 rounded-2xl px-4 py-2.5", p.eliminated ? "bg-white/[0.03] text-white/40" : "bg-white/10")}>
            <span className="w-6 font-mono font-black text-slate-400">{i + 1}</span>
            <CharacterSvg look={p.look} size={34} headOnly still />
            <span className="min-w-0 flex-1 truncate text-base font-black">{p.name}</span>
            {state.mode === "survival" && <Lives lives={p.lives} max={SURVIVAL_LIVES} />}
            {p.lastPoints > 0 && <span className="font-mono text-xs font-black text-emerald-300">+{p.lastPoints}</span>}
            <span className="w-20 text-right font-mono text-base font-black">{formatNumberUz(p.score)}</span>
          </li>
        ))}
      </ol>
      {state.mode === "survival" && (
        <div className="rounded-2xl bg-white/[0.06] px-5 py-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Omon qolganlar</p>
          <p className="font-mono text-5xl font-black text-rose-300">{state.players.filter((p) => !p.eliminated).length}</p>
        </div>
      )}
      {state.mode === "chest" && state.events.length > 0 && (
        <ul className="space-y-1.5 lg:w-72">
          {state.events.slice(0, 5).map((e, i) => (
            <li key={i} className="quiz-pop rounded-xl bg-amber-400/15 px-3 py-2 text-sm font-bold text-amber-100">
              {e.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ChestFeed({ events }: { events: LiveHostState["events"] }) {
  return (
    <ul className="mx-auto grid grid-cols-1 max-w-3xl gap-1.5 sm:grid-cols-2">
      {events.slice(0, 4).map((e, i) => (
        <li key={i} className="quiz-pop rounded-xl bg-amber-400/15 px-3 py-2 text-sm font-bold text-amber-100" style={{ animationDelay: `${1.4 + i * 0.15}s` }}>
          {e.text}
        </li>
      ))}
    </ul>
  );
}

/** Musiqa tanlash: shu o'yin turi uchun tayyor kuy yoki o'yinning original kuylari */
/** Barcha ovoz sozlamalari bitta joyda: musiqa (kuy va balandlik), effektlar, ovozli suhbat */
function SoundMenu({
  open,
  onToggle,
  onClose,
  mode,
  choice,
  musicVolume,
  sound,
  onSound,
  voice,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  mode: LiveHostState["mode"];
  choice: MusicChoice;
  musicVolume: number;
  sound: boolean;
  onSound: () => void;
  voice: Voice | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, open, onClose);
  const options: { id: MusicChoice; title: string; hint: string }[] = [
    ...(Object.entries(MUSIC_TRACKS) as [MusicChoice, { title: string }][]).map(([id, t]) => ({ id, title: t.title, hint: "Tayyor kuy" })),
    { id: "synth", title: "Original kuylar", hint: "Holatga qarab o'zgaradi" },
  ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onToggle}
        title="Ovoz sozlamalari"
        aria-label="Ovoz sozlamalari"
        aria-expanded={open}
        className={cn("inline-flex min-h-[40px] cursor-pointer items-center rounded-xl px-2.5 text-slate-200 transition-colors", open ? "bg-white/25" : "bg-white/10 hover:bg-white/20")}
      >
        <Settings2 className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(92vw,320px)] divide-y divide-white/10 rounded-2xl bg-slate-900/95 text-left shadow-2xl ring-1 ring-white/15 backdrop-blur">
          <section className="p-3">
            <p className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <Music className="h-3.5 w-3.5" /> {LIVE_MODES[mode].title} · musiqa
            </p>
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              {options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setMusicChoice(mode, o.id)}
                  aria-pressed={choice === o.id}
                  className={cn(
                    "cursor-pointer rounded-xl px-2.5 py-2 text-left transition-colors",
                    choice === o.id ? "bg-fuchsia-500/25 ring-1 ring-fuchsia-400/70" : "bg-white/5 hover:bg-white/10"
                  )}
                >
                  <span className="block truncate text-xs font-bold">{o.title}</span>
                  <span className="block truncate text-[10px] text-slate-400">{o.hint}</span>
                </button>
              ))}
            </div>
            <RangeRow label="Musiqa balandligi" icon={<Music className="h-4 w-4" />} value={musicVolume} onChange={setMusicVolume} />
          </section>
          <section className="p-3">
            <button type="button" onClick={onSound} aria-pressed={sound} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl py-1 text-left">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Sparkles className="h-4 w-4" /> Effekt ovozlari
              </span>
              <span className={cn("relative h-5 w-9 rounded-full transition-colors", sound ? "bg-emerald-500" : "bg-white/20")} aria-hidden>
                <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", sound ? "left-[18px]" : "left-0.5")} />
              </span>
            </button>
          </section>
          {voice && (
            <section className="p-3">
              <p className="mb-1 text-[11px] font-black uppercase tracking-wider text-slate-400">Ovozli suhbat · {voice.others} kishi</p>
              <VoiceSliders v={voice} />
              <p className="mt-1 text-[11px] leading-snug text-slate-500">Ovoz yozib olinmaydi va saqlanmaydi.</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/** Kutish zali: ko'tarib otishda itaruvchi va otilgan personaj haqiqiy masofa bo'yicha birga harakatlanadi */
function PushActor({ p, className, children }: { p: LiveHostState["players"][number]; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const run = p.push ? `p${p.push.at}` : p.pushedBy ? `v${p.pushedBy.at}` : "";
  useEffect(() => {
    const el = ref.current;
    if (!run || !el) return;
    if (p.push) {
      const victim = document.querySelector<HTMLElement>(`[data-pid="${CSS.escape(p.push.to)}"]`);
      return playThrow(el, victim, p.push.dir);
    }
    // Otuvchi ko'rinmasa (boshqa jamoa qatori va h.k.) — otilgan o'zi harakatlanadi
    let stop: (() => void) | null = null;
    const id = requestAnimationFrame(() => {
      if (!el.classList.contains("pt-js") && p.pushedBy) stop = playThrow(null, el, p.pushedBy.dir === "left" ? "left" : "right");
    });
    return () => {
      cancelAnimationFrame(id);
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  return (
    <div ref={ref} data-pid={p.id} className={className}>
      {children}
    </div>
  );
}
