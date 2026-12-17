"use client";

import { useExamBusy } from "@/lib/exam-focus";

/** Imtihon paytida ichidagilar (modal oynalar, tabriklar, chat oynasi) ko'rsatilmaydi — imtihon tugagach qaytadi */
export function ExamQuiet({ children }: { children: React.ReactNode }) {
  return useExamBusy() ? null : <>{children}</>;
}
