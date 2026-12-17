// Nutq ovozini tozalash va balandlatish (brauzer, Web Audio): ovozli xabar, dumaloq video va jonli o'yin suhbati uchun.
// 80 Hz dan past g'uvillash kesiladi → kompressor ovozni bir tekis qiladi (past gap ham eshitiladi) →
// qo'shimcha kuchaytirish → cheklovchi (limiter): baland qilinadi, lekin «yorilmaydi» (kliplanmaydi).

/** Mikrofon uchun tavsiya etilgan sozlamalar: aks-sado va shovqin bostirish, avtomatik balandlik, mono 48 kHz */
export const MIC_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  channelCount: 1,
  sampleRate: 48_000,
};

/** input → tozalangan va balandlatilgan chiqish (oxirgi tugun) */
export function speechChain(ctx: BaseAudioContext, input: AudioNode, makeup = 1.8): AudioNode {
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 80;
  hp.Q.value = 0.7;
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
  input.connect(hp).connect(comp).connect(gain).connect(limiter);
  return limiter;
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
    speechChain(ctx, src).connect(dst);
    return {
      stream: dst.stream,
      close: () => {
        dst.stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    void ctx.close().catch(() => {});
    return plain;
  }
}
