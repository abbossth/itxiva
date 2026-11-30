// Jonli o'yin diagnostikasi (server nusxasi xotirasida): holat so'rovlari qancha vaqt olayotgani va server
// "qotib qolganmi" (event loop kechikishi). Ustoz /api/live/diag sahifasida ko'radi. Bu fayl "use server" emas.

type Req = { at: number; ms: number };
const reqs: Req[] = [];
const lags: { at: number; ms: number }[] = [];
let sampler: ReturnType<typeof setInterval> | null = null;

/** Event loop kechikishi: 500 ms li taymer qanchaga kech qolayotgani (server band bo'lsa — oshadi) */
function startSampler() {
  if (sampler || process.env.VITEST) return;
  let last = Date.now();
  sampler = setInterval(() => {
    const now = Date.now();
    lags.push({ at: now, ms: Math.max(0, now - last - 500) });
    if (lags.length > 240) lags.splice(0, lags.length - 240);
    last = now;
  }, 500);
  sampler.unref?.();
}

export function recordStateRequest(ms: number) {
  startSampler();
  reqs.push({ at: Date.now(), ms });
  if (reqs.length > 3000) reqs.splice(0, reqs.length - 3000);
}

const pct = (xs: number[], p: number) => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

export function requestStats(windowMs = 60_000) {
  startSampler();
  const since = Date.now() - windowMs;
  const r = reqs.filter((x) => x.at >= since).map((x) => x.ms);
  const l = lags.filter((x) => x.at >= since).map((x) => x.ms);
  return {
    stateRequests: { count: r.length, perSec: +(r.length / (windowMs / 1000)).toFixed(1), p50: pct(r, 50), p95: pct(r, 95), max: Math.max(0, ...r) },
    eventLoopLagMs: { p50: pct(l, 50), p95: pct(l, 95), max: Math.max(0, ...l) },
  };
}
