"use client";

import { useEffect, useRef } from "react";
import { useSfxMuted } from "@/components/game/sfx-toggle";
import { playSfx } from "@/lib/game/sfx";
import { setSoundSilenced } from "@/lib/sound";
import type { LivePlayerState } from "@/actions/live-game.actions";
import { BackgroundTrack, MUSIC_TRACKS } from "./live-track";

// O'quvchi telefonidagi o'yin ovozi: fon musiqasi (audio fayl — telefonni sintezdan kam yuklaydi) va natija effektlari.
// O'chadi: o'quvchi o'zi ovozni o'chirsa (SfxToggle) yoki ustoz o'yinida proyektor ochiq va ustoz "O'quvchilarda ovoz"ni
// o'chirgan bo'lsa (soundOff). Shu paytda sahifadagi barcha sintez ovozlar ham jim (setSoundSilenced).

const LOBBY_TRACK = "/audio/lobby.mp3";
const GAME_TRACK = MUSIC_TRACKS["quiz-show"].src;

export function PlayerSound({ state }: { state: LivePlayerState }) {
  const muted = useSfxMuted();
  const silent = muted || state.soundOff;

  useEffect(() => {
    setSoundSilenced(silent);
  }, [silent]);
  useEffect(() => () => setSoundSilenced(false), []);

  // Natija: to'g'ri / noto'g'ri (har savolga bir marta)
  const played = useRef<number | null>(null);
  const me = state.me;
  useEffect(() => {
    if (state.status !== "reveal" || !me || me.lastCorrect === null || played.current === state.index) return;
    played.current = state.index;
    if (!silent) playSfx(me.lastCorrect ? "correct" : "wrong");
  }, [state.status, state.index, me, silent]);

  const joined = state.joined && !state.studentGame?.cancelled;
  const finished = state.status === "finished";
  const lobby = state.status === "lobby";
  // Real vaqtli janglarda effektlar ko'p — musiqa pastroq
  const action = state.status === "arena" || state.status === "zone" || state.status === "galaxy";
  return (
    <>
      <BackgroundTrack src={LOBBY_TRACK} playing={joined && !silent && lobby} volume={0.3} preload={false} />
      <BackgroundTrack src={GAME_TRACK} playing={joined && !silent && !lobby && !finished} volume={action ? 0.18 : 0.3} preload={false} />
    </>
  );
}
