"use client";

import { GameLooks, phoneArenaLookW, prewarmLooks } from "./game-looks";
import { useEffect, useRef, useState } from "react";
import { Crown, Skull, Swords, Trophy, Users } from "lucide-react";
import type { LiveArenaView, LivePlayerState } from "@/actions/live-game.actions";
import type { PvpFeedView, PvpWorld } from "@/lib/live-game/pvp-server";
import { BULLET_RANGE, BULLET_SPEED, PLAYER_R, POWERS, REVIVE_R, inBush, mapOf, sameTeam, skinOf, stepShots, teamColor, type MapId, type PackId, type Shot } from "@/lib/live-game/pvp";
import { resolveArenaVoteAction, voteArenaMapAction, voteArenaPackAction } from "@/actions/live-game.actions";
import { MapVote } from "./map-vote";
import { playSfx } from "@/lib/game/sfx";
import { alpha, theme } from "@/lib/game/theme";
import { useCountdown } from "../live-ui";
import { PvpGame, pvpFetch } from "./pvp-game";
import { Smoother } from "./interp";
import { decodeRoomMessage, newClientState } from "@/lib/live-game/pvp-room";
import {
  burst,
  colorFor,
  drawFloor,
  drawPickup,
  drawRobot,
  drawShot,
  drawTop,
  makeMapLayers,
  drawSparks,
  drawEmote,
  nameTag,
  spawnForeignShots,
  stepSparks,
  ArenaFx,
  drawZone,
} from "./pvp-draw";
import { cn, formatNumberUz } from "@/lib/utils";

// Proyektor: butun jang maydoni jonli — kim qayerda, kim kimga otyapti, kim nima oldi, kim chiqdi.
// O'quvchi: o'yinning o'zi, tugagach — o'rni va bonus.

const WATCH_MS = 250;

export function ArenaHost(props: { gameId: string; arena: LiveArenaView; sound?: boolean; actions?: React.ReactNode }) {
  if (props.arena.vote) return <ArenaVoteHost gameId={props.gameId} vote={props.arena.vote} final={props.arena.final} actions={props.actions} />;
  return <ArenaFight key={`${props.arena.round}:${props.arena.map}`} {...props} />;
}

/** Proyektor: xarita uchun ovoz berish (jonli hisob) */
function ArenaVoteHost({ gameId, vote, final, actions }: { gameId: string; vote: NonNullable<LiveArenaView["vote"]>; final: boolean; actions?: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const startNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await resolveArenaVoteAction(gameId, vote.stage);
    } catch {
      // Keyingi yangilanishda proyektor o'zi qayta urinadi
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-fuchsia-500/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-fuchsia-200">{final ? "Final jang" : "Raund jangi"}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startNow}
            disabled={busy}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-sm font-black text-slate-900 disabled:opacity-60"
          >
            {vote.stage === "pack" ? "Xaritaga o'tish" : "Hozir boshlash"}
          </button>
          {actions}
        </div>
      </div>
      <MapVote vote={vote} big />
    </div>
  );
}

function ArenaFight({
  gameId,
  arena,
  sound = true,
  actions,
}: {
  gameId: string;
  arena: LiveArenaView;
  sound?: boolean;
  /** Boshqaruv tugmalari (sarlavha qatorida — xaritaga ko'proq joy qoladi) */
  actions?: React.ReactNode;
}) {
  const starts = useCountdown(arena.startsInMs, arena.startsInMs > 0);
  const left = useCountdown(arena.remainingMs, !arena.ended && arena.startsInMs === 0);
  const [world, setWorld] = useState<PvpWorld | null>(null);
  const [shout, setShout] = useState<PvpFeedView | null>(null);
  const worldRef = useRef<PvpWorld | null>(null);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  // Butun maydon: real vaqt xonasidan (tomoshabin), bo'lmasa — tez so'rovlar
  const wsUrl = arena.ws ?? null;
  useEffect(() => {
    let alive = true;
    let busy = false;
    const seen = new Set<string>();
    let first = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let lastUi = 0;
    const onWorld = (w: PvpWorld) => {
      worldRef.current = w;
      // Jadval va lenta uchun React holati — soniyasiga ~4 marta yetadi (xarita canvas'da har kadrda)
      const now = performance.now();
      if (now - lastUi > 250) {
        lastUi = now;
        setWorld(w);
      }
      for (const f of [...w.feed].reverse()) {
        if (seen.has(f.key)) continue;
        seen.add(f.key);
        if (!first && f.kind === "kill" && f.ago < 3000) {
          setShout(f);
          if (soundRef.current) playSfx("boom");
        }
      }
      first = false;
    };
    const poll = async () => {
      if (!busy) {
        busy = true;
        try {
          const r = await pvpFetch<PvpWorld | null>(`/api/live/pvp?gameId=${gameId}`);
          if (alive && r.success && r.data) onWorld(r.data);
        } catch {
          // keyingi so'rovda
        } finally {
          busy = false;
        }
      }
      // Xonaga qayta ulangach — HTTP so'rovlar to'xtaydi
      if (alive && !live) timer = setTimeout(poll, WATCH_MS);
      else polling = false;
    };
    // Real vaqt xonasi: uzilsa — HTTP bilan ko'rsatishda davom etiladi va orqa fonda qayta ulaniladi
    let sock: WebSocket | null = null;
    let live = false;
    let lastMsg = 0;
    let retries = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let polling = false;
    const room = newClientState();
    const startPoll = () => {
      if (polling || !alive) return;
      polling = true;
      void poll();
    };
    const connect = () => {
      if (!wsUrl || !alive) return;
      let opened = false;
      let s: WebSocket;
      try {
        s = new WebSocket(wsUrl);
      } catch {
        startPoll();
        return;
      }
      sock = s;
      const fallback = setTimeout(() => {
        if (!opened) s.close();
      }, 4000);
      s.onopen = () => {
        opened = true;
        live = true;
        retries = 0;
        lastMsg = performance.now();
        clearTimeout(fallback);
      };
      s.onmessage = (ev) => {
        lastMsg = performance.now();
        const d = decodeRoomMessage(String(ev.data), room, null, null);
        if (d && alive) onWorld(d.world);
      };
      s.onclose = () => {
        clearTimeout(fallback);
        if (sock === s) {
          sock = null;
          live = false;
        }
        if (!alive) return;
        startPoll();
        retries = Math.min(retries + 1, 6);
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = setTimeout(connect, Math.min(5000, 800 * retries));
      };
    };
    const stale = setInterval(() => {
      if (live && sock && performance.now() - lastMsg > 2500) sock.close();
    }, 1000);
    if (wsUrl) connect();
    else startPoll();
    return () => {
      alive = false;
      sock?.close();
      clearInterval(stale);
      if (retryTimer) clearTimeout(retryTimer);
      if (timer) clearTimeout(timer);
    };
  }, [gameId, wsUrl]);

  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), 2200);
    return () => clearTimeout(t);
  }, [shout]);

  const rows = arena.rows;
  const liveRows = world
    ? rows.map((r) => {
        const p = world.peers.find((x) => x.id === r.id);
        return p ? { ...r, lives: p.lives, maxLives: p.maxLives, out: p.out, kills: p.kills } : r;
      })
    : rows;
  const winner = arena.ended ? rows.find((r) => r.place === 1) : null;
  const alive = world?.alive ?? arena.alive;
  // Jamoaviy arena: jamoalar holati jonli (kadrlardan), tugaganda — serverdagi yakuniy tartib
  const teams = arena.teams
    ? arena.ended
      ? arena.teams
      : arena.teams
          .map((t) => ({ ...t, alive: liveRows.filter((r) => r.team === t.team && !r.out).length }))
          .sort((a, b) => b.alive - a.alive)
    : null;
  const winnerTeam = arena.ended && teams && teams.length >= 2 ? teams[0] : null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      {/* Ixcham sarlavha: xaritaga iloji boricha ko'p joy */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="quiz-pulse flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-rose-600">
            <Swords className="h-5 w-5" />
          </span>
          <p className="text-2xl font-black sm:text-3xl">Kiber jang</p>
          <span className="rounded-full bg-fuchsia-500/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-fuchsia-200">
            {arena.final ? "Final" : "Raund"}
            {teams ? " · jamoaviy" : ""}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-black">
            {mapOf(arena.map).emoji} {mapOf(arena.map).name}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-lg font-black">
            <Users className="h-5 w-5 text-emerald-300" /> {alive}/{rows.length}
          </span>
          {starts > 0 ? (
            <span key={Math.ceil(starts / 1000)} className="quiz-count min-w-[3ch] text-center font-mono text-4xl font-black">
              {Math.ceil(starts / 1000)}
            </span>
          ) : arena.ended ? (
            <span className="live-pop rounded-full bg-emerald-500 px-4 py-1.5 text-base font-black">Tugadi!</span>
          ) : (
            <span className={cn("min-w-[3ch] text-center font-mono text-4xl font-black tabular-nums", left <= 10_000 && "text-rose-400 quiz-shake")}>{Math.ceil(left / 1000)}</span>
          )}
          {actions}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
        <div className="relative min-h-[300px] flex-1 overflow-hidden rounded-2xl ring-1 ring-fuchsia-400/30">
          <ArenaSpectator gameId={gameId} worldRef={worldRef} realtime={Boolean(wsUrl)} mapId={arena.map} />
          {shout && (
            <div key={shout.key} className="pointer-events-none absolute inset-x-0 top-6 flex justify-center">
              <span className="live-banner rounded-2xl bg-amber-500 px-6 py-3 text-3xl font-black text-white shadow-2xl sm:text-4xl">
                {shout.a} 💥 {shout.b}
              </span>
            </div>
          )}
          {winnerTeam ? (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-center">
              <Crown className="h-16 w-16 text-amber-300" />
              <p className="text-xl font-black uppercase tracking-[0.3em] text-amber-200">G&apos;olib jamoa</p>
              <p className="live-pop text-5xl font-black sm:text-7xl" style={{ color: teamColor(winnerTeam.team) ?? undefined }}>
                {winnerTeam.name}
              </p>
            </div>
          ) : winner && !teams && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-center">
              <Crown className="h-16 w-16 text-amber-300" />
              <p className="text-xl font-black uppercase tracking-[0.3em] text-amber-200">Jang g&apos;olibi</p>
              <p className="live-pop text-5xl font-black sm:text-7xl">{winner.name}</p>
            </div>
          )}
          {starts > 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
              <span className="rounded-2xl bg-black/60 px-5 py-2 text-lg font-bold">Hamma o&apos;z telefonida/kompyuterida o&apos;ynaydi. 3 o&apos;q — o&apos;yindan chiqish!</span>
            </div>
          )}
        </div>
        <div className="flex min-h-0 flex-col gap-2 lg:w-[300px]">
          {teams && (
            <div className="grid grid-cols-2 gap-1.5">
              {teams.map((t, i) => (
                <div
                  key={t.team}
                  className={cn("rounded-2xl px-3 py-2 ring-2 transition-all", i === 0 && t.alive > 0 ? "bg-white/15" : "bg-white/5")}
                  style={{ boxShadow: `inset 0 0 0 2px ${teamColor(t.team)}` }}
                >
                  <p className="truncate text-sm font-black" style={{ color: teamColor(t.team) ?? undefined }}>
                    {i === 0 && arena.ended && teams.length >= 2 ? "👑 " : ""}
                    {t.name}
                  </p>
                  <p className="font-mono text-lg font-black">
                    {t.alive}/{t.members} <span className="text-xs text-slate-400">tirik</span>
                  </p>
                </div>
              ))}
            </div>
          )}
          <ol className="live-noscroll grid min-h-0 flex-1 content-start gap-1.5 overflow-y-auto">
            {liveRows.map((r, i) => (
              <li
                key={r.id}
                className={cn(
                  "flex items-center gap-2.5 rounded-2xl px-3 py-2 transition-all",
                  r.out ? "bg-white/[0.04] text-white/45" : i === 0 && !arena.ended ? "bg-amber-500/15 ring-1 ring-amber-400/40" : "bg-white/10"
                )}
              >
                <span className="w-6 font-mono font-black text-slate-400">{arena.ended ? r.place : i + 1}</span>
                <span
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ background: skinOf(r.skin).body, boxShadow: teamColor(r.team) ? `0 0 0 3px ${teamColor(r.team)}` : undefined }}
                />
                <span className="min-w-0 flex-1 truncate text-lg font-black">{r.name}</span>
                {r.out ? (
                  <span className="truncate text-xs font-bold text-rose-300/80">
                    <Skull className="mr-0.5 inline h-3.5 w-3.5" />
                    {r.killedBy ?? ""}
                  </span>
                ) : (
                  <span className="w-16 text-right font-mono text-xs font-black text-rose-300">{r.maxLives > 10 ? `${r.lives} HP` : "❤".repeat(Math.max(0, r.lives))}</span>
                )}
                <span className="w-10 text-right text-sm font-black text-amber-300">💥{r.kills}</span>
                {arena.ended && <span className="live-pop w-16 text-right font-mono text-sm font-black text-emerald-300">+{formatNumberUz(r.points)}</span>}
              </li>
            ))}
          </ol>
          <div className="hidden min-h-[120px] flex-col gap-1 rounded-2xl bg-black/30 p-3 lg:flex">
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Jang lentasi</p>
            {(world?.feed ?? []).slice(0, 5).map((f) => (
              <p key={f.key} className="live-pop truncate text-sm font-bold">
                {f.kind === "kill" ? (
                  <>
                    <span className="text-amber-300">{f.a}</span> 💥 <span className="text-rose-300">{f.b}</span>
                  </>
                ) : f.kind === "revive" ? (
                  <>
                    <span className="text-emerald-300">{f.a}</span> 🩹 <span className="text-emerald-300">{f.b}</span>ni ko&apos;tardi
                  </>
                ) : f.kind === "down" ? (
                  <>
                    <span className="text-rose-300">{f.b}</span> yiqildi — yordam kerak 🩹
                  </>
                ) : (
                  <>
                    <span className="text-sky-300">{f.a}</span> {f.power ? `${POWERS[f.power].icon} ${POWERS[f.power].label} oldi` : ""}
                  </>
                )}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Butun maydon: hamma o'yinchilar, o'qlar va sovg'alar (so'rovlar orasida silliq harakat) */
function ArenaSpectator({ gameId, worldRef, realtime, mapId }: { gameId: string; worldRef: React.RefObject<PvpWorld | null>; realtime: boolean; mapId: MapId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const map = mapOf(mapId);
    const layers = makeMapLayers(map);
    const cam = { s: 0, x: 0, y: 0, target: 0 };
    const fired = new Map<string, number>();
    // Real vaqtda (tez kadrlar) kam kechikish, so'rovlarda — ko'proq bufer
    const smooth = new Smoother(realtime ? 160 : 400);
    const shown = new Map<string, { x: number; y: number; a: number; moving: boolean }>();
    const shots: Shot[] = [];
    const seenShots = new Map<string, number>();
    // Effects + each student's character animation (hit, knocked out, celebrating a kill)
    const sparks = new ArenaFx();
    const outSeen = new Set<string>();
    const prevState = new Map<string, { lives: number; kills: number }>();
    let lastWorld: PvpWorld | null = null;
    // Personajlar: robot o'rniga o'quvchilarning o'z personaji chiziladi (yuklanmasa — qayta uriniladi)
    const looks = new GameLooks(gameId);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const world = worldRef.current;
      if (world && world !== lastWorld) {
        lastWorld = world;
        const st = smooth.align(world.serverNow, now);
        for (const p of world.peers) smooth.push(p.id, st, p.x, p.y, p.a);
        for (const p of world.peers) if (p.shots.some((sh) => sh.age < 160)) fired.set(p.id, now);
        smooth.keep(new Set(world.peers.map((p) => p.id)));
        spawnForeignShots(shots, seenShots, world.peers, now, BULLET_SPEED, BULLET_RANGE);
        for (const p of world.peers) {
          if (p.out && !outSeen.has(p.id)) {
            outSeen.add(p.id);
            const s = shown.get(p.id) ?? p;
            burst(sparks, s.x, s.y, skinOf(p.skin).body, 40);
            sparks.shake.add(2);
          }
          // Lost health → flinch; new kill → celebrate (visual only)
          const prev = prevState.get(p.id);
          if (prev && p.lives < prev.lives) sparks.hit(p.id);
          if (prev && p.kills > prev.kills) {
            sparks.cheer(p.id);
            const s = shown.get(p.id) ?? p;
            sparks.confetti(s.x, s.y - 50, 14);
          }
          prevState.set(p.id, { lives: p.lives, kills: p.kills });
        }
        sparks.keep(new Set(world.peers.map((p) => p.id)));
      }
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
      }
      // Kamera: tiriklar to'plangan joyga yaqinlashadi (1,8× gacha), tarqalsa — butun xarita
      const fit = Math.min(r.width / map.w, r.height / map.h);
      const live = (world?.peers ?? []).filter((p) => !p.out).map((p) => shown.get(p.id) ?? p);
      let tw = map.w;
      let th = map.h;
      let tcx = map.w / 2;
      let tcy = map.h / 2;
      if (live.length > 0) {
        const xs = live.map((p) => p.x);
        const ys = live.map((p) => p.y);
        const pad = 260;
        const x0 = Math.max(0, Math.min(...xs) - pad);
        const x1 = Math.min(map.w, Math.max(...xs) + pad);
        const y0 = Math.max(0, Math.min(...ys) - pad);
        const y1 = Math.min(map.h, Math.max(...ys) + pad);
        tw = x1 - x0;
        th = y1 - y0;
        tcx = (x0 + x1) / 2;
        tcy = (y0 + y1) / 2;
      }
      const wanted = Math.max(fit, Math.min(fit * 1.8, Math.min(r.width / tw, r.height / th)));
      // Kamera "nafas olmasin": kichik o'zgarishlarda kattalashtirish joyida qoladi, kattasida — sekin o'tadi
      if (cam.target === 0 || Math.abs(wanted - cam.target) / cam.target > 0.12) cam.target = wanted;
      const targetScale = cam.target;
      cam.s = cam.s === 0 ? targetScale : cam.s + (targetScale - cam.s) * Math.min(1, dt * 0.8);
      const scale = cam.s;
      const halfW = r.width / 2 / scale;
      const halfH = r.height / 2 / scale;
      // Markaz xarita chegarasidan chiqib ketmasin (xarita ekrandan kichik bo'lsa — o'rtada)
      const clampC = (c: number, half: number, size: number) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, c)));
      const ccx = clampC(tcx, halfW, map.w);
      const ccy = clampC(tcy, halfH, map.h);
      cam.x = cam.x === 0 ? ccx : cam.x + (ccx - cam.x) * Math.min(1, dt * 1.0);
      cam.y = cam.y === 0 ? ccy : cam.y + (ccy - cam.y) * Math.min(1, dt * 1.0);
      const ox = r.width / 2 - cam.x * scale;
      const oy = r.height / 2 - cam.y * scale;
      sparks.pxScale = scale * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = theme.arena.void;
      ctx.fillRect(0, 0, r.width, r.height);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (ox + sparks.shake.x), dpr * (oy + sparks.shake.y));
      // Kichik ekranda ham ismlar va qahramonlar o'qiladigan bo'lsin
      const big = Math.min(2.2, Math.max(1, 0.55 / scale));
      // Personaj rasmi o'lchami bir marta tanlanadi: kamera yaqinlashib-uzoqlashganda qayta chizilmasin
      if (!sparks.lookW) sparks.lookW = Math.min(192, (PLAYER_R * 3.2 * big * scale * 1.4 * dpr * 100) / 124);
      drawFloor(ctx, t, layers);
      for (const p of world?.pickups ?? []) drawPickup(ctx, p, t);
      const peers = world?.peers ?? [];
      for (const p of peers) {
        const s = shown.get(p.id) ?? { x: p.x, y: p.y, a: p.a, moving: false };
        const v = smooth.sample(p.id, now);
        if (v) Object.assign(s, v);
        shown.set(p.id, s);
        drawRobot(
          ctx,
          { id: p.id, x: s.x, y: s.y, a: s.a, skin: p.skin, shield: p.shield, powers: p.powers, out: p.out, downed: Boolean(p.downed), moving: s.moving, ghost: inBush(s.x, s.y, map), size: big, ring: teamColor(p.team), fired: now - (fired.get(p.id) ?? -1e9) < 110, look: looks.get(p.id) },
          t,
          sparks
        );
      }
      // Yiqilgan jamoadoshni ko'tarish (o'quvchi ekranidagidek): halqa, ulush yoyi va ko'tarayotgandan yashil nur
      const helps: { x: number; y: number; text: string }[] = [];
      for (const p of peers) {
        if (!((p.downed && !p.out) || p.revivable)) continue;
        const s = shown.get(p.id) ?? p;
        const pct = p.revive ?? 0;
        const R = (PLAYER_R + 16) * big;
        let helper: (typeof peers)[number] | null = null;
        if (pct > 0) {
          let bd = (REVIVE_R * 1.6) ** 2;
          for (const q of peers) {
            if (q.id === p.id || q.out || q.downed || !sameTeam(q.team, p.team)) continue;
            const qs = shown.get(q.id) ?? q;
            const d = (qs.x - s.x) ** 2 + (qs.y - s.y) ** 2;
            if (d < bd) {
              bd = d;
              helper = q;
            }
          }
        }
        ctx.save();
        if (helper) {
          const hs = shown.get(helper.id) ?? helper;
          ctx.strokeStyle = alpha(theme.arena.revive, 0.75);
          ctx.lineWidth = 6 * big;
          ctx.lineCap = "round";
          ctx.setLineDash([4 * big, 12 * big]);
          ctx.lineDashOffset = -t * 50;
          ctx.beginPath();
          ctx.moveTo(hs.x, hs.y);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = alpha(theme.arena.revive, 0.22 + Math.sin(t * 8) * 0.1);
          ctx.beginPath();
          ctx.arc(hs.x, hs.y, (PLAYER_R + 10) * big, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.lineWidth = 5 * big;
        ctx.strokeStyle = alpha(theme.arena.revive, 0.25);
        ctx.beginPath();
        ctx.arc(s.x, s.y, R, 0, Math.PI * 2);
        ctx.stroke();
        if (pct > 0) {
          ctx.strokeStyle = theme.arena.revive;
          ctx.beginPath();
          ctx.arc(s.x, s.y, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
          ctx.stroke();
        }
        ctx.font = `${Math.round(22 * big)}px system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.globalAlpha = 0.7 + Math.sin(t * 5) * 0.3;
        ctx.fillText(p.out ? "💀" : "🩹", s.x, s.y - R - 14 * big);
        ctx.restore();
        const first = (n: string) => n.split(" ")[0] || n;
        helps.push({
          x: s.x,
          y: s.y + R + 18 * big,
          text: helper ? `🩹 ${first(helper.name)} ko'taryapti · ${pct}%` : pct > 0 ? `🩹 Ko'tarilmoqda · ${pct}%` : p.out ? "💀 Yordam kutyapti" : "🩹 Yordam kutyapti",
        });
      }
      const targets = peers.filter((p) => !p.out).map((p) => ({ id: p.id, ...(shown.get(p.id) ?? p) }));
      const teamOf = new Map(peers.map((p) => [p.id, p.team]));
      const step = stepShots(shots, dt, targets, (o, tg) => sameTeam(teamOf.get(o), teamOf.get(tg)), map);
      shots.length = 0;
      shots.push(...step.shots);
      for (const h of step.hits) burst(sparks, h.x, h.y, colorFor(h.owner), 8);
      for (const s of shots) drawShot(ctx, s, colorFor(s.owner));
      stepSparks(sparks, dt);
      drawTop(ctx, t, layers);
      drawSparks(ctx, sparks);
      if (world?.zone) drawZone(ctx, world.zone, t, map);
      for (const p of peers) {
        const s = shown.get(p.id) ?? p;
        nameTag(ctx, `${p.out ? "💀 " : ""}${p.name} · ${p.kills}`, s.x, s.y - PLAYER_R * big - 14, teamColor(p.team) ?? colorFor(p.id), p.lives, p.maxLives, big, looks.style(p.id));
        if (!p.out && p.emote >= 0) drawEmote(ctx, p.emote, s.x, s.y - PLAYER_R * big - 64 * big, t, big);
      }
      // Ko'tarish yorlig'i (yiqilgan o'yinchi ostida)
      for (const h of helps) {
        ctx.save();
        ctx.font = `800 ${Math.round(13 * big)}px system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const lw = ctx.measureText(h.text).width + 16 * big;
        const lh = 22 * big;
        ctx.fillStyle = alpha(theme.outline, 0.85);
        ctx.beginPath();
        ctx.roundRect(h.x - lw / 2, h.y - lh / 2, lw, lh, lh / 2);
        ctx.fill();
        ctx.fillStyle = theme.arena.revive;
        ctx.fillText(h.text, h.x, h.y + 1);
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [gameId, worldRef, realtime, mapId]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

type PlayerArena = NonNullable<LivePlayerState["arena"]>;

export function ArenaPlayer({ gameId, arena, myName }: { gameId: string; arena: PlayerArena; myName: string }) {
  if (arena.vote) return <ArenaVotePlayer gameId={gameId} round={arena.round} vote={arena.vote} />;
  // Xarita tanlandi, qahramon joylashtirilmoqda (bir lahza)
  if (!arena.ready && !arena.ended && arena.remainingMs > 0) {
    const m = mapOf(arena.map);
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <span className="quiz-pulse text-7xl">{m.emoji}</span>
        <p className="text-xs font-black uppercase tracking-[0.3em] text-fuchsia-300">Xarita tanlandi</p>
        <p className="text-3xl font-black">{m.name}</p>
        <p className="text-sm text-slate-300">Jang boshlanmoqda…</p>
      </div>
    );
  }
  if (!arena.ended && arena.remainingMs > 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PvpGame
          gameId={gameId}
          myName={myName}
          init={{ lives: arena.lives, maxLives: arena.maxLives, skin: arena.skin, weapon: arena.weapon, cooldown: arena.cooldown, playerId: arena.playerId, team: arena.team, map: arena.map }}
          ws={arena.ws}
          startsInMs={arena.startsInMs}
          remainingMs={arena.remainingMs}
        />
      </div>
    );
  }
  const teamed = arena.team >= 0 && Boolean(arena.teams && arena.teams.length >= 2);
  const won = arena.ended && arena.place === 1;
  const myTeamName = arena.teams?.find((t) => t.team === arena.team)?.name ?? "";
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      {won ? <Trophy className="h-16 w-16 text-amber-300" /> : arena.out ? <Skull className="h-16 w-16 text-rose-300" /> : <Swords className="h-16 w-16 text-fuchsia-300" />}
      <p className="text-3xl font-black lg:text-5xl">
        {!arena.ended ? "Jang tugadi" : teamed ? (won ? `${myTeamName} g'olib! 🤝` : `${myTeamName}: ${arena.place}-o'rin`) : won ? "Siz jang g'olibisiz!" : `${arena.place}-o'rin`}
      </p>
      <p className="font-mono text-lg text-slate-300 lg:text-2xl">
        💥 {arena.kills} yiqitdi{arena.out && arena.killedBy ? ` · ${arena.killedBy} yiqitdi` : !arena.out ? " · tirik qoldi" : ""}
      </p>
      {arena.ended ? (
        <>
          <p className="live-pop font-mono text-4xl font-black text-emerald-300 lg:text-6xl">+{formatNumberUz(arena.points)}</p>
          <p className="text-sm text-slate-400">Bonus ochko qo&apos;shildi</p>
        </>
      ) : (
        <p className="text-sm text-slate-400">Natijalar hisoblanmoqda…</p>
      )}
    </div>
  );
}

/** Telefon: xarita uchun ovoz (bosilgani darhol belgilanadi, server keyin tasdiqlaydi) */
function ArenaVotePlayer({ gameId, round, vote }: { gameId: string; round: number; vote: NonNullable<PlayerArena["vote"]> }) {
  const [mine, setMine] = useState<{ round: number; map: MapId } | null>(null);
  const [minePack, setMinePack] = useState<{ round: number; pack: PackId } | null>(null);
  // Ovoz berish paytida hamma personajlar oldindan tayyorlanadi — jang boshida telefon qotmasin
  useEffect(() => {
    const g = new GameLooks(gameId, (m) => prewarmLooks(m, phoneArenaLookW()));
    return () => g.stop();
  }, [gameId]);
  const myVote = mine?.round === round ? mine.map : vote.myVote;
  const myPack = minePack?.round === round ? minePack.pack : vote.myPack;
  const counts = { ...vote.counts };
  const packCounts = { ...vote.packCounts };
  let voted = vote.voted;
  // Server hisobi hali yangilanmagan bo'lsa ham o'z ovozi ko'rinsin
  if (vote.stage === "map" && mine?.round === round && vote.myVote !== mine.map) {
    counts[mine.map] = (counts[mine.map] ?? 0) + 1;
    if (vote.myVote) counts[vote.myVote] = Math.max(0, (counts[vote.myVote] ?? 0) - 1);
    else voted++;
  }
  if (vote.stage === "pack" && minePack?.round === round && vote.myPack !== minePack.pack) {
    packCounts[minePack.pack] = (packCounts[minePack.pack] ?? 0) + 1;
    if (vote.myPack) packCounts[vote.myPack] = Math.max(0, (packCounts[vote.myPack] ?? 0) - 1);
    else voted++;
  }
  const onVote = (id: MapId) => {
    setMine({ round, map: id });
    void voteArenaMapAction(gameId, round, id).catch(() => {});
  };
  const onPack = (id: PackId) => {
    setMinePack({ round, pack: id });
    void voteArenaPackAction(gameId, round, id).catch(() => {});
  };
  return <MapVote vote={{ ...vote, counts, packCounts, voted }} myVote={myVote} myPack={myPack} onVote={onVote} onPack={onPack} />;
}
