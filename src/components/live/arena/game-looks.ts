import type { GameLook } from "@/lib/character/catalog";
import { getGameLooksAction } from "@/actions/live-game.actions";

/**
 * O'yinchilar personajlari (robot o'rniga). So'rov ishlamasa — qayta uriniladi; ro'yxatda yo'q o'yinchi chiqsa
 * (kech qo'shilgan) — 5 soniyada bir yangilanadi. `get`: undefined — hali yuklanmagan, null — personaji yo'q.
 */
export class GameLooks {
  readonly map = new Map<string, GameLook>();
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
      const r = await getGameLooksAction(this.gameId);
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

  stop() {
    this.stopped = true;
  }
}
