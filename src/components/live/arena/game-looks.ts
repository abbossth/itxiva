import type { GameLook } from "@/lib/character/catalog";
import { getGameLooksAction, getGameNameStylesAction } from "@/actions/live-game.actions";
import type { NameStyle } from "@/lib/premium";
import { preloadNameFonts } from "@/lib/premium-fonts";
import { charSheet } from "@/components/character/three/char-baker";
import { PLAYER_R } from "@/lib/live-game/pvp";

/**
 * O'yinchilar personajlari (robot o'rniga). So'rov ishlamasa — qayta uriniladi; ro'yxatda yo'q o'yinchi chiqsa
 * (kech qo'shilgan) — 5 soniyada bir yangilanadi. `get`: undefined — hali yuklanmagan, null — personaji yo'q.
 */
export class GameLooks {
  readonly map = new Map<string, GameLook>();
  /** Premium o'yinchilarning ism uslubi (shrift, belgi, rang) */
  readonly styles = new Map<string, NameStyle>();
  private ready = false;
  private busy = false;
  private stopped = false;
  private last = 0;

  constructor(private readonly gameId: string, private readonly onLoad?: (map: Map<string, GameLook>) => void) {
    void this.fetch(0);
  }

  private async fetch(attempt: number) {
    if (this.busy || this.stopped) return;
    this.busy = true;
    this.last = Date.now();
    try {
      const [r, st] = await Promise.all([getGameLooksAction(this.gameId), getGameNameStylesAction(this.gameId).catch(() => null)]);
      if (st?.success) {
        for (const [id, x] of Object.entries(st.data)) this.styles.set(id, x);
        preloadNameFonts([...this.styles.values()].map((x) => x.font));
      }
      if (r.success) {
        for (const [id, l] of Object.entries(r.data)) this.map.set(id, l);
        this.ready = true;
        this.onLoad?.(this.map);
      }
    } catch {
      /* keyingi urinish */
    } finally {
      this.busy = false;
    }
    if (!this.ready && !this.stopped && attempt < 15) setTimeout(() => void this.fetch(attempt + 1), 2000);
  }

  get(id: string): GameLook | null | undefined {
    if (!this.ready) return undefined;
    const look = this.map.get(id);
    if (!look && Date.now() - this.last > 5000) void this.fetch(15);
    return look ?? null;
  }

  /** Premium ism uslubi (yo'q bo'lsa — null) */
  style(id: string): NameStyle | null {
    return this.styles.get(id) ?? null;
  }

  stop() {
    this.stopped = true;
  }
}

/**
 * O'quvchi telefonidagi jangda personaj rasmi kengligi (qurilma px). Jang ekrani bilan bir xil formula — oldindan
 * tayyorlangan rasm jangda aynan ishlatilsin.
 */
export function phoneArenaLookW(): number {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.max(0.42, Math.min(1.3, Math.min(w / 1100, h / 640), Math.min(w, h) / 600));
  return (PLAYER_R * 3.2 * scale * dpr * 100) / 124;
}

/** Hamma personajlarni oldindan (xarita ovozi paytida) tayyorlash: jang paytida og'ir 3D chizish bo'lmasin */
export function prewarmLooks(map: Map<string, GameLook>, width: number) {
  for (const look of map.values()) charSheet(look, width);
}
