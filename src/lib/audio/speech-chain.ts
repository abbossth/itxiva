// Nutq ovozini tozalash va balandlatish (brauzer, Web Audio): ovozli xabar, dumaloq video va jonli o'yin suhbati uchun.
// 80–100 Hz dan past g'uvillash va 7,5 kHz dan yuqori shitirlash kesiladi → (xabarlarda) gap orasidagi shovqin pasaytiriladi → kompressor ovozni bir tekis qiladi (past gap ham eshitiladi) →
// qo'shimcha kuchaytirish → cheklovchi (limiter): baland qilinadi, lekin «yorilmaydi» (kliplanmaydi).
// Xabarlarda bundan tashqari RNNoise (ochiq kodli neyron tarmoq, brauzerda — WASM, bepul): fon shovqini (shamol, mashina,
// klaviatura, odamlar g'ovuri, ventilyator) deyarli butunlay o'chiriladi. Fayllar public/audio/ da (paketdan nusxa).

/** Mikrofon uchun tavsiya etilgan sozlamalar: aks-sado va shovqin bostirish, avtomatik balandlik, mono 48 kHz */
export const MIC_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  channelCount: 1,
  sampleRate: 48_000,
  // Qo'llaydigan brauzerlarda — tizimning ovozni ajratish rejimi (qolganlari e'tiborsiz qoldiradi)
  ...({ voiceIsolation: true } as MediaTrackConstraints),
};

const RNNOISE_WORKLET = "/audio/rnnoise-worklet.js";
let rnnoiseBin: Promise<ArrayBuffer | null> | null = null;
/** RNNoise WASM — bir marta yuklanadi (xato bo'lsa keyingi safar qayta urinadi) */
function rnnoiseWasm(): Promise<ArrayBuffer | null> {
  rnnoiseBin ??= import("@sapphi-red/web-noise-suppressor")
    .then(({ loadRnnoise }) => loadRnnoise({ url: "/audio/rnnoise.wasm", simdUrl: "/audio/rnnoise_simd.wasm" }))
    .catch(() => {
      rnnoiseBin = null;
      return null;
    });
  return rnnoiseBin;
}
/** Shovqin o'chirgichni oldindan yuklab qo'yish (yozish boshlanganda kutilmasin) */
export function preloadNoiseSuppressor() {
  if (typeof window !== "undefined" && typeof AudioWorkletNode !== "undefined") void rnnoiseWasm();
}

/** RNNoise tuguni (48 kHz va AudioWorklet kerak); bo'lmasa — null (oddiy zanjir ishlaydi) */
async function rnnoiseNode(ctx: AudioContext): Promise<(AudioNode & { destroy: () => void }) | null> {
  if (ctx.sampleRate !== 48_000 || !ctx.audioWorklet) return null;
  try {
    const [bin, mod] = await Promise.all([
      Promise.race([rnnoiseWasm(), new Promise<null>((r) => setTimeout(() => r(null), 2500))]),
      import("@sapphi-red/web-noise-suppressor"),
      ctx.audioWorklet.addModule(RNNOISE_WORKLET),
    ]);
    if (!bin) return null;
    return new mod.RnnoiseWorkletNode(ctx, { maxChannels: 1, wasmBinary: bin });
  } catch {
    return null;
  }
}

/** Shovqin darvozasi: gapirilmayotganda fon shovqini shuncha marta pasaytiriladi (butunlay o'chmaydi — tabiiy eshitiladi) */
const GATE_FLOOR = 0.15;
const GATE_OPEN = 0.012;
const GATE_CLOSE = 0.007;
const GATE_HOLD_MS = 250;

/**
 * input → tozalangan va balandlatilgan chiqish (oxirgi tugun).
 * gate: true bo'lsa — gap orasidagi fon shovqini pasaytiriladi; darvozani to'xtatish — natijadagi `stopGate()`.
 */
export function speechChain(ctx: BaseAudioContext, input: AudioNode, makeup = 1.8, gate = false, denoise: AudioNode | null = null): AudioNode & { stopGate?: () => void } {
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = gate ? 100 : 80;
  hp.Q.value = 0.7;
  // Yuqori shitirlash (nutq uchun 7,5 kHz dan yuqorisi kerak emas)
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 7500;
  lp.Q.value = 0.7;
  const door = ctx.createGain();
  let stopGate: (() => void) | undefined;
  if (gate) {
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    lp.connect(an);
    const buf = new Float32Array(an.fftSize);
    let openUntil = 0;
    let open = true;
    const id = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const now = performance.now();
      if (rms > GATE_OPEN || (open && rms > GATE_CLOSE)) openUntil = now + GATE_HOLD_MS;
      const want = now < openUntil;
      if (want !== open) {
        open = want;
        // Ochilish — tez (so'z boshi kesilmasin), yopilish — sekin (so'z oxiri yutilmasin)
        door.gain.setTargetAtTime(want ? 1 : GATE_FLOOR, ctx.currentTime, want ? 0.005 : 0.08);
      }
    }, 20);
    stopGate = () => clearInterval(id);
  }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -28;
  comp.knee.value = 10;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  const gain = ctx.createGain();
  gain.gain.value = makeup;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.08;
  (denoise ? input.connect(hp).connect(denoise) : input.connect(hp)).connect(lp).connect(door).connect(comp).connect(gain).connect(limiter);
  return Object.assign(limiter, { stopGate });
}

/**
 * Mikrofon oqimini yozishdan oldin tozalash va balandlatish. Natija — yangi oqim (faqat ovoz yo'li).
 * Brauzer ovozni yoqishga ruxsat bermasa (AudioContext ishga tushmasa) — asl oqim qaytadi (yozuv baribir ishlaydi).
 */
export async function enhanceMic(stream: MediaStream): Promise<{ stream: MediaStream; close: () => void }> {
  const plain = { stream, close: () => {} };
  if (typeof AudioContext === "undefined" || stream.getAudioTracks().length === 0) return plain;
  let ctx: AudioContext;
  try {
    ctx = new AudioContext({ sampleRate: 48_000, latencyHint: "interactive" });
  } catch {
    try {
      ctx = new AudioContext();
    } catch {
      return plain;
    }
  }
  try {
    await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
    if (ctx.state !== "running") throw new Error("suspended");
    const src = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    const dst = ctx.createMediaStreamDestination();
    dst.channelCount = 1;
    // Xabarlar uchun: shovqin darvozasi bilan, kuchaytirish biroz yumshoqroq (fon shovqini ko'tarilmasin)
    const denoise = await rnnoiseNode(ctx);
    const out = speechChain(ctx, src, 1.5, true, denoise);
    out.connect(dst);
    return {
      stream: dst.stream,
      close: () => {
        out.stopGate?.();
        try {
          denoise?.destroy();
        } catch {}
        dst.stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    void ctx.close().catch(() => {});
    return plain;
  }
}
