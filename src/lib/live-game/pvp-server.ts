// "Kiber jang" server qismi: har o'yinchi ~4-5 marta/soniyada o'z joylashuvi, otgan o'qlari va tekkizganlarini yuboradi.
// Jonni faqat server ayiradi (atomik shartli yangilash: qalqon, daxlsizlik, tiriklik tekshiriladi).
// Sovg'alarni birinchi yetib kelgan oladi. Bir zumda ko'p so'rov bo'lgani uchun o'yin va o'yinchilar qisqa keshlanadi.

import mongoose from "mongoose";
import { LiveGame, type ILiveArena, type ILiveArenaFeed, type ILiveArenaPickup } from "@/lib/db/models/live-game.model";
import { LiveGamePlayer, type ILiveArenaPlayer } from "@/lib/db/models/live-game-player.model";
import type { PvpMe, PvpPeer, PvpTickInput, PvpTickResult, PvpWorld } from "./pvp-types";
import { hmacVerify, signTicket, type ArenaTicket } from "./arena-token";
import type { RoomResults } from "./pvp-room";
import {
  BULLET_RANGE,
  EMOTES,
  EMOTE_MS,
  HIT_GRACE_MS,
  mapOf,
  MAX_HP,
  MAX_REVIVES,
  BLEED_MS,
  DOWN_HP,
  regenStep,
  REGEN_CAP,
  REVIVE_GRACE_MS,
  REVIVE_HP,
  REVIVE_MS,
  REVIVE_DEAD_HP,
  REVIVE_DEAD_MS,
  revivableDead,
  REVIVE_R,
  HEART_HP,
  ZONE_DAMAGE,
  hitDamage,
  MAX_PICKUPS,
  PICKUP_EVERY_MS,
  PICKUP_R,
  PLAYER_R,
  POWERS,
  SKINS,
  SPAWN_SHIELD_MS,
  TEAM_WIN_BONUS,
  freeSpot,
  livingTeams,
  teamPickupWave,
  teamStartPickups,
  TEAM_PICKUP_EVERY_MS,
  pvpBonus,
  pvpLoadout,
  pvpStandings,
  rollPower,
  sameTeam,
  spawnPoint,
  teamArenaStandings,
  teamSpawn,
  outsideZone,
  zoneAt,
  zoneStep,
  ZONE_KILLER,
  type PowerKind,
} from "./pvp";
import { isFresh } from "@/lib/utils";

type Id = mongoose.Types.ObjectId | string;

export type { PvpFeedView, PvpMe, PvpPeer, PvpShotView, PvpTickInput, PvpTickResult, PvpWorld } from "./pvp-types";

// ---- Qisqa kesh (bir vaqtda o'nlab so'rov keladi) ----
const TTL = process.env.VITEST ? 0 : 150;
type CachedGame = { _id: mongoose.Types.ObjectId; groupId: mongoose.Types.ObjectId; grade?: number | null; status: string; arena?: ILiveArena | null };
type CachedPlayer = { _id: mongoose.Types.ObjectId; name: string; studentId: mongoose.Types.ObjectId; arena?: ILiveArenaPlayer | null; createdAt?: Date | string };
const gameCache = new Map<string, { at: number; v: CachedGame | null }>();
const playersCache = new Map<string, { at: number; v: CachedPlayer[] }>();

function sweep() {
  const old = Date.now() - 60_000;
  for (const [k, v] of gameCache) if (v.at < old) gameCache.delete(k);
  for (const [k, v] of playersCache) if (v.at < old) playersCache.delete(k);
}

export function invalidatePvp(gameId: Id) {
  gameCache.delete(String(gameId));
  playersCache.delete(String(gameId));
}

export async function loadPvpGame(gameId: Id): Promise<CachedGame | null> {
  const k = String(gameId);
  const c = gameCache.get(k);
  if (c && isFresh(c.at, TTL, Date.now())) return c.v;
  const v = (await LiveGame.findById(gameId).select("groupId grade status arena").lean()) as CachedGame | null;
  if (gameCache.size > 200) sweep();
  gameCache.set(k, { at: Date.now(), v });
  return v;
}

async function loadPlayers(gameId: Id): Promise<CachedPlayer[]> {
  const k = String(gameId);
  const c = playersCache.get(k);
  if (c && isFresh(c.at, TTL, Date.now())) return c.v;
  const v = (await LiveGamePlayer.find({ gameId, arena: { $ne: null } }).select("name studentId arena createdAt").lean()) as CachedPlayer[];
  playersCache.set(k, { at: Date.now(), v });
  return v;
}

const num = (v: unknown, min: number, max: number, def: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

const POWER_FIELDS: Record<Exclude<PowerKind, "heart">, "shieldUntil" | "speedUntil" | "rapidUntil" | "tripleUntil"> = {
  shield: "shieldUntil",
  speed: "speedUntil",
  rapid: "rapidUntil",
  triple: "tripleUntil",
};

function activePowers(a: ILiveArenaPlayer, now: number): PowerKind[] {
  return (Object.keys(POWER_FIELDS) as (keyof typeof POWER_FIELDS)[]).filter((k) => (a[POWER_FIELDS[k]] ?? 0) > now);
}

// ---- Boshlash va yakunlash ----

/** Arena boshlanadi: har o'yinchiga jon (to'g'ri javoblarga qarab), qurol, qahramon va joy beriladi */
export async function setupPvp(gameId: Id, startedAt: Date, teams = false, mapId: string | null = null) {
  const map = mapOf(mapId);
  const players = await LiveGamePlayer.find({ gameId }).select("answers createdAt team").sort({ createdAt: 1 }).lean();
  const start = startedAt.getTime();
  // Jamoaviy arenada: har jamoa o'z burchagidan, a'zolar yonma-yon
  const teamIndex = new Map<number, number>();
  if (players.length > 0) {
    await LiveGamePlayer.bulkWrite(
      players.map((p, i) => {
        const load = pvpLoadout(p.answers.filter((a) => a.isCorrect).length);
        const team = teams ? Math.max(0, p.team ?? 0) : -1;
        const k = teamIndex.get(team) ?? 0;
        teamIndex.set(team, k + 1);
        const pos = teams ? teamSpawn(team, k, map) : spawnPoint(i, map);
        const arena: ILiveArenaPlayer = {
          lives: load.lives,
          maxLives: load.lives,
          kills: 0,
          hits: 0,
          hitsTaken: 0,
          out: false,
          outAt: null,
          killedBy: null,
          skin: SKINS[i % SKINS.length].id,
          weapon: load.weapon,
          cooldown: load.cooldown,
          x: pos.x,
          y: pos.y,
          a: Math.atan2(map.h / 2 - pos.y, map.w / 2 - pos.x),
          shieldUntil: start + SPAWN_SHIELD_MS,
          speedUntil: 0,
          rapidUntil: 0,
          tripleUntil: 0,
          hitUntil: 0,
          shots: [],
          used: [],
          points: 0,
          place: 0,
          team,
          emote: -1,
          emoteAt: 0,
          zoneSince: 0,
          revTarget: null,
          revSince: 0,
          revives: 0,
          downed: false,
          bleedAt: 0,
          downedBy: null,
          downedById: null,
          lastHurt: 0,
          regenAt: 0,
        };
        return { updateOne: { filter: { _id: p._id }, update: { $set: { arena } } } };
      })
    );
  }
  // Boshida: individualda — markazda va yon tomonlarda uchta sovg'a; jamoaviyda — har jamoa uyiga qalqon va jon
  const [c, l, r] = map.pickups;
  const pickups: ILiveArenaPickup[] = teams
    ? teamStartPickups([...teamIndex.keys()].sort((a, b) => a - b), map).map((p, i) => ({ id: i + 1, ...p }))
    : [
        { id: 1, kind: "triple", x: c.x, y: c.y },
        { id: 2, kind: "shield", x: l.x, y: l.y },
        { id: 3, kind: "speed", x: r.x, y: r.y },
      ];
  await LiveGame.updateOne({ _id: gameId }, { $set: { "arena.pickups": pickups, "arena.seq": pickups.length, "arena.nextPickupAt": start + (teams ? TEAM_PICKUP_EVERY_MS : PICKUP_EVERY_MS), "arena.feed": [] } });
  invalidatePvp(gameId);
}

/** Yakun: o'rinlar va bonus ochkolar (bir marta — chaqiruvchi shartli yangilash bilan kafolatlaydi) */
export async function finishPvp(gameId: Id, factor = 1): Promise<{ winnerTeam: number | null }> {
  const players = await LiveGamePlayer.find({ gameId, arena: { $ne: null } }).select("arena").lean();
  const rows = players.map((p) => ({ id: p._id, lives: p.arena!.lives, out: p.arena!.out, outAt: p.arena!.outAt ?? 0, kills: p.arena!.kills, team: p.arena!.team ?? -1 }));
  // Jamoaviy arena: o'rin — jamoa o'rni; g'olib jamoaning har a'zosi (yiqilganlar ham) bonus oladi
  if (rows.some((r) => r.team >= 0)) {
    const teams = teamArenaStandings(rows);
    // Raqib jamoa bo'lmasa — g'olib ham yo'q
    const winner = teams.length >= 2 ? teams[0].team : null;
    const placeOf = new Map(teams.map((t, i) => [t.team, i + 1]));
    await Promise.all(
      rows.map((r) => {
        const pts = Math.round((pvpBonus(r.kills, !r.out, false) + (r.team === winner ? TEAM_WIN_BONUS : 0)) * factor);
        return LiveGamePlayer.updateOne({ _id: r.id }, { $inc: { score: pts }, $set: { "arena.points": pts, "arena.place": placeOf.get(r.team) ?? teams.length + 1 } });
      })
    );
    invalidatePvp(gameId);
    return { winnerTeam: winner };
  }
  const alive = rows.filter((r) => !r.out).length;
  const ordered = pvpStandings(rows);
  await Promise.all(
    ordered.map((r, i) => {
      const pts = Math.round(pvpBonus(r.kills, !r.out, alive === 1 && !r.out && rows.length >= 2) * factor);
      return LiveGamePlayer.updateOne({ _id: r.id }, { $inc: { score: pts }, $set: { "arena.points": pts, "arena.place": i + 1 } });
    })
  );
  invalidatePvp(gameId);
  return { winnerTeam: null };
}

// ---- Ko'rinish ----

export function pvpWorld(game: CachedGame, players: CachedPlayer[], meId: string | null, now = Date.now()): PvpWorld {
  const a = game.arena!;
  const start = new Date(a.startedAt).getTime();
  // Kimni hozir tiriltirishyapti (eng katta ulush)
  const reviving = new Map<string, number>();
  for (const p of players) {
    const s = p.arena;
    if (!s || s.out || !s.revTarget || !s.revSince || now - s.revSince > REVIVE_DEAD_MS + 1500) continue;
    const target = players.find((x) => String(x._id) === s.revTarget);
    const need = target?.arena?.out ? REVIVE_DEAD_MS : REVIVE_MS;
    reviving.set(s.revTarget, Math.max(reviving.get(s.revTarget) ?? 0, Math.min(99, Math.round(((now - s.revSince) / need) * 100))));
  }
  const peers: PvpPeer[] = players
    .filter((p) => p.arena)
    .map((p) => {
      const s = p.arena!;
      const isMe = String(p._id) === meId;
      return {
        id: String(p._id),
        name: p.name,
        skin: s.skin,
        x: s.x,
        y: s.y,
        a: s.a,
        lives: s.lives,
        maxLives: s.maxLives,
        out: s.out,
        kills: s.kills,
        shield: s.shieldUntil > now,
        powers: activePowers(s, now),
        shots: isMe ? [] : (s.shots ?? []).filter((x) => now - x.at < 900).map((x) => ({ id: x.id, x: x.x, y: x.y, a: x.a, age: Math.max(0, now - x.at) })),
        isMe,
        team: s.team ?? -1,
        emote: (s.emote ?? -1) >= 0 && now - (s.emoteAt ?? 0) < EMOTE_MS ? s.emote ?? -1 : -1,
        revive: reviving.get(String(p._id)) ?? 0,
        downed: Boolean(s.downed) && !s.out,
        revivable: revivableDead({ out: s.out, outAt: s.outAt, revives: s.revives, team: s.team }, now),
      };
    });
  return {
    startsInMs: Math.max(0, start - now),
    remainingMs: Math.max(0, new Date(a.endsAt).getTime() - now),
    ended: Boolean(a.endedAt),
    peers,
    pickups: a.pickups ?? [],
    feed: (a.feed ?? [])
      .slice(-8)
      .reverse()
      .map((f: ILiveArenaFeed) => ({ key: `${f.at}:${f.kind}:${f.a}:${f.b ?? f.power}`, kind: f.kind, a: f.a, b: f.b ?? null, power: (f.power as PowerKind) ?? null, ago: now - f.at })),
    alive: peers.filter((p) => !p.out).length,
    total: peers.length,
    map: mapOf(a.map).id,
    zone: now >= start ? zoneAt(mapOf(a.map), start, new Date(a.endsAt).getTime(), now) : null,
    serverNow: now,
  };
}

export function pvpMeOf(p: CachedPlayer, now = Date.now()): PvpMe {
  const s = p.arena!;
  const left = (until: number) => Math.max(0, (until ?? 0) - now);
  return {
    id: String(p._id),
    name: p.name,
    skin: s.skin,
    weapon: s.weapon,
    cooldown: s.cooldown,
    lives: s.lives,
    maxLives: s.maxLives,
    out: s.out,
    downed: Boolean(s.downed) && !s.out,
    killedBy: s.killedBy ?? null,
    kills: s.kills,
    hits: s.hits,
    x: s.x,
    y: s.y,
    powers: { shield: left(s.shieldUntil), speed: left(s.speedUntil), rapid: left(s.rapidUntil), triple: left(s.tripleUntil) },
    points: s.points,
    place: s.place,
  };
}

/** Proyektor uchun butun maydon */
export async function watchPvp(gameId: Id): Promise<PvpWorld | null> {
  const game = await loadPvpGame(gameId);
  if (!game?.arena || game.status !== "arena") return null;
  return pvpWorld(game, await loadPlayers(gameId), null);
}

// ---- Bir qadam ----

// ---- Jamoaviy jang: yiqilish (HTTP yo'li; real vaqt xonasidagi qoidalar bilan bir xil) ----

const VICTIM_FIELDS = { name: 1, "arena.lives": 1, "arena.downed": 1, "arena.team": 1, "arena.revives": 1, "arena.downedBy": 1, "arena.downedById": 1, "arena.out": 1 } as const;
type Victim = { _id: mongoose.Types.ObjectId; name: string; arena?: { lives: number; downed?: boolean; team?: number; revives?: number; downedBy?: string | null; downedById?: string | null; out?: boolean } | null };

/** Jamoasida tik turgan (yiqilmagan, chiqmagan) boshqa o'yinchi bormi */
const teamStanding = (players: CachedPlayer[], id: string, team: number) =>
  players.some((p) => String(p._id) !== id && p.arena && (p.arena.team ?? -1) === team && !p.arena.out && !p.arena.downed);

/** Chiqarish: kill yiqitganga (bo'lsa), aks holda oxirgi zarar berganga */
async function eliminate(v: Victim, now: number, by: { id: string | null; name: string }): Promise<{ feed: ILiveArenaFeed[]; creditId: string | null }> {
  const killerName = v.arena?.downedBy ?? by.name;
  const creditId = v.arena?.downedById ?? by.id;
  const out = await LiveGamePlayer.updateOne(
    { _id: v._id, "arena.out": false },
    { $set: { "arena.out": true, "arena.outAt": now, "arena.killedBy": killerName, "arena.lives": 0, "arena.downed": false, "arena.revTarget": null } }
  );
  if (out.modifiedCount === 0) return { feed: [], creditId: null };
  return { feed: [{ at: now, kind: "kill", a: killerName, b: v.name }], creditId };
}

/** Zarardan keyin: yiqiladi (jamoaviy, HP ≤ 10) yoki chiqadi (HP 0) */
async function afterDamage(players: CachedPlayer[], v: Victim, now: number, by: { id: string | null; name: string }): Promise<{ feed: ILiveArenaFeed[]; killedByMe: boolean }> {
  const s = v.arena;
  if (!s || s.out) return { feed: [], killedByMe: false };
  const team = s.team ?? -1;
  if (!s.downed && team >= 0 && s.lives <= DOWN_HP && (s.revives ?? 0) < MAX_REVIVES && teamStanding(players, String(v._id), team)) {
    await LiveGamePlayer.updateOne(
      { _id: v._id, "arena.out": false, "arena.downed": { $ne: true } },
      { $set: { "arena.downed": true, "arena.lives": DOWN_HP, "arena.bleedAt": now, "arena.downedBy": by.name, "arena.downedById": by.id, "arena.revTarget": null } }
    );
    return { feed: [{ at: now, kind: "down", a: by.name, b: v.name }], killedByMe: false };
  }
  if (s.lives > 0) return { feed: [], killedByMe: false };
  const r = await eliminate(v, now, by);
  // Kill boshqa o'yinchiga (uni yiqitganga) yoziladigan bo'lsa — o'sha yerda qo'shiladi
  if (r.creditId && r.creditId !== by.id) await LiveGamePlayer.updateOne({ _id: r.creditId }, { $inc: { "arena.kills": 1 } });
  return { feed: r.feed, killedByMe: Boolean(r.creditId) && r.creditId === by.id };
}

/** Yiqilganlar: HP har soniyada 1 kamayadi; jamoasida tik turgan qolmasa — darhol chiqadi */
async function processDowned(players: CachedPlayer[], now: number): Promise<ILiveArenaFeed[]> {
  const feed: ILiveArenaFeed[] = [];
  for (const p of players) {
    const s = p.arena;
    if (!s || s.out || !s.downed) continue;
    const v = { _id: p._id, name: p.name, arena: s } as Victim;
    if (!teamStanding(players, String(p._id), s.team ?? -1)) {
      const r = await eliminate(v, now, { id: null, name: s.downedBy ?? "?" });
      if (r.creditId) await LiveGamePlayer.updateOne({ _id: r.creditId }, { $inc: { "arena.kills": 1 } });
      feed.push(...r.feed);
      continue;
    }
    const steps = Math.floor((now - (s.bleedAt ?? now)) / BLEED_MS);
    if (steps <= 0) continue;
    const lives = s.lives - steps;
    if (lives <= 0) {
      const r = await eliminate(v, now, { id: null, name: s.downedBy ?? "?" });
      if (r.creditId) await LiveGamePlayer.updateOne({ _id: r.creditId }, { $inc: { "arena.kills": 1 } });
      feed.push(...r.feed);
    } else {
      // Shartli: bir vaqtdagi ikki so'rov HP ni ikki marta kamaytirmasin
      await LiveGamePlayer.updateOne({ _id: p._id, "arena.bleedAt": s.bleedAt, "arena.downed": true }, { $set: { "arena.lives": lives, "arena.bleedAt": (s.bleedAt ?? now) + steps * BLEED_MS } });
    }
  }
  return feed;
}

export async function pvpTick(game: CachedGame, studentId: Id, input: PvpTickInput): Promise<PvpTickResult | null> {
  const a = game.arena!;
  const now = Date.now();
  const start = new Date(a.startedAt).getTime();
  const end = new Date(a.endsAt).getTime();
  const playing = !a.endedAt && now >= start - 300 && now <= end + 2000;

  const map = mapOf(a.map);
  const x = num(input?.x, PLAYER_R, map.w - PLAYER_R, map.w / 2);
  const y = num(input?.y, PLAYER_R, map.h - PLAYER_R, map.h / 2);
  const em = Number(input?.em);
  const emote = Number.isInteger(em) && em >= 0 && em < EMOTES.length ? em : null;
  const ang = num(input?.a, -7, 7, 0);
  const incoming = (Array.isArray(input?.shots) ? input.shots : [])
    .slice(0, 10)
    .filter((s) => Number.isInteger(s?.id))
    .map((s) => ({ id: s.id, x: num(s.x, 0, map.w, x), y: num(s.y, 0, map.h, y), a: num(s.a, -7, 7, 0), at: now }));

  let before: CachedPlayer | null = null;
  if (playing && now >= start) {
    before = (await LiveGamePlayer.findOneAndUpdate(
      { gameId: game._id, studentId, arena: { $ne: null }, "arena.out": false },
      {
        $set: { "arena.x": Math.round(x), "arena.y": Math.round(y), "arena.a": Number(ang.toFixed(2)), ...(emote !== null ? { "arena.emote": emote, "arena.emoteAt": now } : {}) },
        ...(incoming.length > 0 ? { $push: { "arena.shots": { $each: incoming, $slice: -40 } } } : {}),
      },
      { returnDocument: "before", projection: { name: 1, studentId: 1, arena: 1 } }
    ).lean()) as CachedPlayer | null;
  }
  const meDoc = before ?? ((await LiveGamePlayer.findOne({ gameId: game._id, studentId }).select("name studentId arena").lean()) as CachedPlayer | null);
  if (!meDoc?.arena) return null;
  const meId = String(meDoc._id);

  let accepted = 0;
  let kills = 0;
  let claimed: PowerKind | null = null;
  let changed = false;
  let zoneHurt = false;
  const feed: ILiveArenaFeed[] = [];

  if (before) {
    changed = true;
    const players = await loadPlayers(game._id);
    // ---- Yiqilganlar: HP kamayishi, jamoasi qolmasa — chiqish ----
    feed.push(...(await processDowned(players, now)));
    // Yiqilgan o'zi: ota olmaydi, sovg'a ololmaydi, qutqara olmaydi
    const iAmDown = Boolean(before.arena!.downed);

    // ---- HP sekin tiklanishi (o'z so'rovida; shartli — ikki so'rov ikki marta qo'shmasin) ----
    if (!iAmDown) {
      const b = before.arena!;
      const r = regenStep({ lives: b.lives, lastHurt: b.lastHurt ?? 0, regenAt: b.regenAt ?? 0 }, now, start);
      if (r.add > 0) {
        const up = await LiveGamePlayer.updateOne(
          { _id: meDoc._id, "arena.out": false, "arena.downed": { $ne: true }, "arena.regenAt": b.regenAt ?? 0, "arena.lastHurt": b.lastHurt ?? 0 },
          // 80% dan oshirmaydi, lekin oraliqda ❤ bilan ko'tarilgan HP ni ham kamaytirmaydi
          [{ $set: { "arena.lives": { $max: ["$arena.lives", { $min: [REGEN_CAP, { $add: ["$arena.lives", r.add] }] }] }, "arena.regenAt": r.regenAt } }],
          { updatePipeline: true }
        );
        if (up.modifiedCount > 0) zoneHurt = true; // o'z holati qayta o'qilsin
      }
    }

    // ---- Tekkizishlar ----
    const hits = iAmDown ? [] : (Array.isArray(input?.hits) ? input.hits : []).slice(0, 8);
    if (hits.length > 0) {
      const recent = new Map<number, { x: number; y: number }>();
      // Sekin internetda tekkani kechroq keladi — shuning uchun 3 soniyalik oyna
      for (const s of before.arena!.shots ?? []) if (now - s.at < 3000) recent.set(s.id, s);
      for (const s of incoming) recent.set(s.id, s);
      const used = new Set(before.arena!.used ?? []);
      const spent: number[] = [];
      for (const h of hits) {
        const shot = recent.get(Number(h?.shot));
        if (!shot || used.has(Number(h.shot)) || typeof h.target !== "string" || h.target === meId) continue;
        const target = players.find((p) => String(p._id) === h.target);
        if (!target?.arena || target.arena.out || sameTeam(before.arena!.team, target.arena.team)) continue;
        // Kechikish hisobga olingan holda: o'q chiqqan joydan nishongacha masofa o'q uchadigan masofadan oshmasin
        if (Math.hypot(target.arena.x - shot.x, target.arena.y - shot.y) > BULLET_RANGE + 260) continue;
        used.add(Number(h.shot));
        spent.push(Number(h.shot));
        const hit = await LiveGamePlayer.findOneAndUpdate(
          {
            _id: target._id,
            gameId: game._id,
            "arena.out": false,
            "arena.lives": { $gt: 0 },
            "arena.shieldUntil": { $lt: now },
            "arena.hitUntil": { $lt: now },
          },
          { $inc: { "arena.lives": -hitDamage(before.arena!.weapon), "arena.hitsTaken": 1 }, $set: { "arena.hitUntil": now + HIT_GRACE_MS, "arena.revTarget": null, "arena.lastHurt": now } },
          { returnDocument: "after", projection: VICTIM_FIELDS }
        ).lean();
        if (!hit) continue;
        accepted++;
        const res = await afterDamage(players, hit as Victim, now, { id: meId, name: meDoc.name });
        if (res.killedByMe) kills++;
        feed.push(...res.feed);
      }
      if (spent.length > 0) {
        await LiveGamePlayer.updateOne(
          { _id: meDoc._id },
          { $push: { "arena.used": { $each: spent, $slice: -80 } }, $inc: { "arena.hits": accepted, "arena.kills": kills } }
        );
      }
    }

    // ---- Toraluvchi zona: tashqarida har 2,5 s da 1 jon (qalqon himoya qilmaydi) ----
    {
      const zone = zoneAt(map, start, end, now);
      const z = zoneStep(before.arena!.zoneSince ?? 0, outsideZone(zone, x, y), now);
      if (z.damage) {
        const hurt = await LiveGamePlayer.findOneAndUpdate(
          { _id: meDoc._id, "arena.out": false, "arena.lives": { $gt: 0 } },
          { $inc: { "arena.lives": -ZONE_DAMAGE, "arena.hitsTaken": 1 }, $set: { "arena.zoneSince": z.since, "arena.revTarget": null, "arena.lastHurt": now } },
          { returnDocument: "after", projection: VICTIM_FIELDS }
        ).lean();
        if (hurt) feed.push(...(await afterDamage(players, hurt as Victim, now, { id: null, name: ZONE_KILLER })).feed);
        zoneHurt = true;
      } else if (z.since !== (before.arena!.zoneSince ?? 0)) {
        await LiveGamePlayer.updateOne({ _id: meDoc._id }, { $set: { "arena.zoneSince": z.since } });
      }
    }

    // ---- Tiriltirish (jamoaviy): yiqilgan jamoadosh yonida tugma bosib turiladi ----
    {
      const rvId = !iAmDown && typeof input?.rv === "string" ? input.rv : null;
      const t = rvId ? players.find((pl) => String(pl._id) === rvId) : null;
      const dead = Boolean(t?.arena && revivableDead({ out: t.arena.out, outAt: t.arena.outAt, revives: t.arena.revives, team: t.arena.team }, now));
      const ok =
        !before.arena!.downed &&
        t?.arena &&
        ((t.arena.downed && !t.arena.out) || dead) &&
        String(t._id) !== meId &&
        sameTeam(before.arena!.team, t.arena.team) &&
        Math.hypot(t.arena.x - x, t.arena.y - y) <= REVIVE_R;
      const cur = before.arena!.revTarget ?? null;
      if (ok && t) {
        if (cur !== rvId) {
          await LiveGamePlayer.updateOne({ _id: meDoc._id }, { $set: { "arena.revTarget": rvId, "arena.revSince": now } });
        } else if (now - (before.arena!.revSince ?? now) >= (dead ? REVIVE_DEAD_MS : REVIVE_MS)) {
          const up = await LiveGamePlayer.updateOne(
            dead ? { _id: t._id, "arena.out": true, "arena.revives": { $lt: MAX_REVIVES } } : { _id: t._id, "arena.out": false, "arena.downed": true },
            {
              $set: {
                "arena.downed": false,
                "arena.downedBy": null,
                "arena.downedById": null,
                "arena.out": false,
                "arena.outAt": null,
                "arena.killedBy": null,
                "arena.lives": dead ? REVIVE_DEAD_HP : REVIVE_HP,
                "arena.hitUntil": now + REVIVE_GRACE_MS,
                "arena.zoneSince": 0,
                "arena.lastHurt": now,
              },
              $inc: { "arena.revives": 1 },
            }
          );
          await LiveGamePlayer.updateOne({ _id: meDoc._id }, { $set: { "arena.revTarget": null } });
          if (up.modifiedCount > 0) {
            feed.push({ at: now, kind: "revive", a: meDoc.name, b: t.name });
            zoneHurt = true; // ro'yxat qayta o'qilsin
          }
        }
      } else if (cur) {
        await LiveGamePlayer.updateOne({ _id: meDoc._id }, { $set: { "arena.revTarget": null } });
      }
    }

    // ---- Sovg'ani olish: birinchi yetib kelgan ----
    const claimId = iAmDown ? NaN : Number(input?.claim);
    if (Number.isInteger(claimId)) {
      const pick = (a.pickups ?? []).find((p) => p.id === claimId);
      if (pick && Math.hypot(pick.x - x, pick.y - y) <= PICKUP_R + PLAYER_R + 50) {
        const pulled = await LiveGame.updateOne({ _id: game._id, "arena.pickups.id": claimId }, { $pull: { "arena.pickups": { id: claimId } } });
        if (pulled.modifiedCount > 0) {
          claimed = pick.kind;
          if (pick.kind === "heart") {
            await LiveGamePlayer.updateOne(
              { _id: meDoc._id, "arena.lives": { $lt: MAX_HP }, "arena.out": false },
              [{ $set: { "arena.lives": { $min: [MAX_HP, { $add: ["$arena.lives", HEART_HP] }] }, "arena.maxLives": { $max: ["$arena.maxLives", MAX_HP] } } }],
              { updatePipeline: true }
            );
          } else {
            await LiveGamePlayer.updateOne({ _id: meDoc._id }, { $set: { [`arena.${POWER_FIELDS[pick.kind]}`]: now + POWERS[pick.kind].ms } });
          }
          feed.push({ at: now, kind: "pickup", a: meDoc.name, power: pick.kind });
        }
      }
    }

    // ---- Yangi sovg'a ----
    const pickups = a.pickups ?? [];
    const teamsAlive = livingTeams(players.map((p) => ({ team: p.arena?.team, out: p.arena?.out })));
    if (teamsAlive.length >= 2 && now >= (a.nextPickupAt ?? 0)) {
      // Jamoaviy: har jamoa uyiga bir xil sovg'a
      const wave = teamPickupWave(pickups, teamsAlive, Math.random, map);
      await LiveGame.updateOne(
        { _id: game._id, "arena.nextPickupAt": a.nextPickupAt ?? 0, "arena.endedAt": null },
        {
          $set: { "arena.nextPickupAt": now + TEAM_PICKUP_EVERY_MS },
          $inc: { "arena.seq": wave.length },
          $push: { "arena.pickups": { $each: wave.map((w, i) => ({ id: (a.seq ?? 0) + 1 + i, ...w })) } },
        }
      );
    } else if (teamsAlive.length < 2 && now >= (a.nextPickupAt ?? 0) && pickups.length < MAX_PICKUPS) {
      const spot = freeSpot(pickups, Math.random, map);
      if (spot) {
        await LiveGame.updateOne(
          { _id: game._id, "arena.nextPickupAt": a.nextPickupAt ?? 0, "arena.endedAt": null },
          {
            $set: { "arena.nextPickupAt": now + PICKUP_EVERY_MS },
            $inc: { "arena.seq": 1 },
            $push: { "arena.pickups": { id: (a.seq ?? 0) + 1, kind: rollPower(), x: spot.x, y: spot.y } },
          }
        );
      }
    }
    if (feed.length > 0) await LiveGame.updateOne({ _id: game._id }, { $push: { "arena.feed": { $each: feed, $slice: -20 } } });
    if (accepted > 0 || claimed || feed.length > 0 || zoneHurt) invalidatePvp(game._id);
  }

  const fresh = changed && (accepted > 0 || claimed || zoneHurt)
    ? ((await LiveGamePlayer.findById(meDoc._id).select("name studentId arena").lean()) as CachedPlayer | null) ?? meDoc
    : before
    ? { ...meDoc, arena: { ...meDoc.arena!, x: Math.round(x), y: Math.round(y), a: ang, ...(emote !== null ? { emote, emoteAt: now } : {}) } }
    : meDoc;
  const latestGame = accepted > 0 || claimed ? (await loadPvpGame(game._id)) ?? game : game;
  const players = (await loadPlayers(game._id)).map((p) => (String(p._id) === meId ? fresh : p));
  return { world: pvpWorld(latestGame, players, meId, now), me: pvpMeOf(fresh, now), accepted, claimed };
}

// ---- Real vaqt xonasi (Cloudflare) bilan bog'lanish ----

/** Real vaqt xonasi sozlanganmi (Vercel muhit o'zgaruvchilari) */
export function arenaRealtimeEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_ARENA_WS_URL && process.env.ARENA_SECRET);
}

/**
 * Xonaga ulanish manzili (imzolangan bilet bilan). Sozlanmagan yoki jang tugagan bo'lsa — null (o'yin HTTP yo'lida ishlaydi).
 * `player` berilmasa — proyektor uchun tomoshabin bileti.
 */
export async function arenaSocketUrl(
  game: { _id: unknown; arena?: ILiveArena | null },
  player: { _id: unknown; name: string; arena?: ILiveArenaPlayer | null } | null
): Promise<string | null> {
  const base = process.env.NEXT_PUBLIC_ARENA_WS_URL;
  const secret = process.env.ARENA_SECRET;
  const a = game.arena;
  if (!base || !secret || !a || a.endedAt || typeof a.round !== "number" || a.round < 0) return null;
  // Xarita uchun ovoz berish davomida jang hali yo'q
  if (a.voteEndsAt && !a.map) return null;
  const st = new Date(a.startedAt).getTime();
  const en = new Date(a.endsAt).getTime();
  const pa = player?.arena;
  if (player && !pa) return null;
  const ticket: ArenaTicket = pa
    ? {
        g: String(game._id),
        r: a.round,
        role: "player",
        p: String(player!._id),
        n: player!.name,
        skin: pa.skin,
        lives: pa.lives,
        maxLives: pa.maxLives,
        weapon: pa.weapon,
        cooldown: pa.cooldown,
        x: pa.x,
        y: pa.y,
        shieldUntil: pa.shieldUntil,
        team: pa.team ?? -1,
        m: mapOf(a.map).id,
        st,
        en,
        exp: en + 60_000,
      }
    : { g: String(game._id), r: a.round, role: "watch", p: "watch", n: "", skin: "", lives: 0, maxLives: 0, weapon: "", cooldown: 0, x: 0, y: 0, shieldUntil: 0, m: mapOf(a.map).id, st, en, exp: en + 60_000 };
  return `${base.replace(/\/$/, "")}/room/${String(game._id)}/${a.round}?t=${encodeURIComponent(await signTicket(secret, ticket))}`;
}

/** Xonadan kelgan natija (imzo bilan): jonlar, yiqitishlar va lenta Mongo'ga yoziladi — bonusni `finishPvp` hisoblaydi */
export async function applyRoomResults(raw: string, sig: string | null): Promise<{ status: number; error?: string }> {
  const secret = process.env.ARENA_SECRET;
  if (!secret || !sig || !(await hmacVerify(secret, raw, sig))) return { status: 401, error: "Imzo noto'g'ri" };
  let body: RoomResults;
  try {
    body = JSON.parse(raw);
  } catch {
    return { status: 400, error: "Noto'g'ri ma'lumot" };
  }
  if (!mongoose.isValidObjectId(body?.g) || !Number.isInteger(body?.r)) return { status: 400, error: "Noto'g'ri ma'lumot" };
  const game = await LiveGame.findById(body.g).select("status arena").lean();
  const a = game?.arena;
  if (!game || game.status !== "arena" || !a || a.endedAt || a.round !== body.r) return { status: 409, error: "Jang tugagan" };
  const n = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  const players = (Array.isArray(body.players) ? body.players : []).filter((p) => mongoose.isValidObjectId(p?.id)).slice(0, 80);
  if (players.length > 0) {
    await LiveGamePlayer.bulkWrite(
      players.map((p) => ({
        updateOne: {
          filter: { _id: new mongoose.Types.ObjectId(p.id), gameId: game._id, arena: { $ne: null } },
          update: {
            $set: {
              "arena.lives": n(p.lives, 0, MAX_HP),
              "arena.maxLives": n(p.maxLives, 0, MAX_HP),
              "arena.kills": n(p.kills, 0, 200),
              "arena.hits": n(p.hits, 0, 2000),
              "arena.hitsTaken": n(p.hitsTaken, 0, 2000),
              "arena.out": Boolean(p.out),
              "arena.outAt": p.outAt ? n(p.outAt, 0, Number.MAX_SAFE_INTEGER) : null,
              "arena.killedBy": typeof p.killedBy === "string" ? p.killedBy.slice(0, 80) : null,
              "arena.x": n(p.x, 0, mapOf(a.map).w),
              "arena.y": n(p.y, 0, mapOf(a.map).h),
            },
          },
        },
      }))
    );
  }
  const feed = (Array.isArray(body.feed) ? body.feed : []).slice(-20).map((f) => ({
    at: n(f.at, 0, Number.MAX_SAFE_INTEGER),
    kind: f.kind === "kill" ? "kill" : f.kind === "revive" ? "revive" : f.kind === "down" ? "down" : "pickup",
    a: String(f.a ?? "").slice(0, 80),
    b: f.b ? String(f.b).slice(0, 80) : null,
    power: f.power ? String(f.power).slice(0, 12) : null,
  }));
  await LiveGame.updateOne({ _id: game._id, "arena.endedAt": null }, { $set: { "arena.feed": feed } });
  invalidatePvp(game._id);
  return { status: 200 };
}
