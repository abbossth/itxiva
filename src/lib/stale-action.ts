"use client";

// Server action chaqiruvi deploydan keyin eski sahifadan kelsa, Next «Failed to find Server Action» bilan rad etadi.
// Imtihon sinovi va namuna test shu bilan qotib qolmasin: javoblar serverda (sinov) yoki qurilmada (namuna) saqlangan,
// shuning uchun sahifa yangi versiyada qayta ochiladi va o'quvchi qolgan joyidan davom etadi.

export function isStaleActionError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /server action/i.test(msg) || (typeof document !== "undefined" && document.documentElement.dataset.siteStale === "1");
}

/** Chaqiruv xato bersa: sayt yangilangan bo'lsa — xabar va qayta ochish, aks holda — `null` (tarmoq xatosi) */
export async function runAction<T>(fn: () => Promise<T>, onError: (message: string) => void): Promise<T | null> {
  try {
    return await fn();
  } catch (error) {
    if (isStaleActionError(error)) {
      onError("Sayt yangilandi — sahifa qayta ochilmoqda. Javoblaringiz saqlangan, qolgan joyingizdan davom etasiz.");
      setTimeout(() => window.location.reload(), 1500);
    } else {
      onError("Internet bilan muammo — qayta urinib ko'ring");
    }
    return null;
  }
}
