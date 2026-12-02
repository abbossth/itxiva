import type { Model } from "mongoose";

// Mongoose `Model.init()` (kolleksiya va indekslarni yaratish) natijasini doimiy eslab qoladi — XATONI ham.
// Baza ulanishi bir lahza uzilgan paytda chaqirilsa ("Cannot read properties of undefined (reading
// 'createCollection')"), o'sha server nusxasida keyingi HAR BIR chaqiruv shu xato bilan yiqilardi: coin berish,
// bosh sahifa, jonli o'yinga qo'shilish to'xtab qolardi (2026-12-02). Bu yerda:
//  - muvaffaqiyatli natija eslab qolinadi (keyin tekshiruv yo'q);
//  - xato bo'lsa Mongoose keshi tozalanadi va keyingi chaqiruvda qayta uriniladi;
//  - xato asosiy ishni TO'XTATMAYDI: production bazada indekslar allaqachon bor (takroriy coin himoyasi
//    bazaning unique indeksida ishlayveradi), indeks yaratilmagani uchun o'quvchi coinsiz qolmasin.
// Faqat yangi, bo'sh bazada (testlar) indeks muhim — u yerda birinchi urinish muvaffaqiyatli bo'ladi.

const ready = new WeakSet<object>();
const inflight = new WeakMap<object, Promise<void>>();
const lastFail = new WeakMap<object, number>();
/** Xatodan keyin shuncha vaqt qayta urinilmaydi (har so'rov bazani kutib qolmasin) */
const RETRY_MS = 30_000;
const TIMEOUT_MS = 8000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any>;

async function initOne(model: AnyModel): Promise<void> {
  if (ready.has(model)) return;
  const failedAt = lastFail.get(model);
  if (failedAt && Date.now() - failedAt < RETRY_MS) return;
  let p = inflight.get(model);
  if (!p) {
    p = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          model.init(),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error("init timeout")), TIMEOUT_MS);
          }),
        ]);
        ready.add(model);
      } catch (error) {
        lastFail.set(model, Date.now());
        // Mongoose yiqilgan natijani qayta ishlatmasin — keyingi safar haqiqatan qayta urinsin
        (model as unknown as { $init?: unknown }).$init = undefined;
        console.error(`Model init failed (${model.modelName}), continuing:`, error instanceof Error ? error.message : error);
      } finally {
        clearTimeout(timer);
        inflight.delete(model);
      }
    })();
    inflight.set(model, p);
  }
  await p;
}

/** Modellar kolleksiyasi/indekslari tayyorligini kutadi; xato bo'lsa — ishni to'xtatmaydi */
export async function ensureInit(...models: AnyModel[]): Promise<void> {
  await Promise.all(models.map(initOne));
}
