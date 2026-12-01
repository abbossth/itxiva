"use client";

import { useEffect } from "react";
import { useToast } from "@/components/ui/toast";

// O'quvchi: saytda 100 belgidan uzun matnni nusxalab (copy/cut) bo'lmaydi va yozish maydonlariga (chat, uy vazifasi
// javobi, test javobi…) qo'yib (paste) bo'lmaydi — javob o'zi yozilsin. Rasm qo'yish (chatda) va qisqa matn
// (ism, havola) — mumkin.
export const PASTE_MAX = 100;

const editable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|search|url|email|)$/i.test((el as HTMLInputElement).type)));

export function PasteLimit() {
  const { toast } = useToast();
  useEffect(() => {
    let lastToast = 0;
    const onPaste = (e: ClipboardEvent) => {
      // Kod muharriri (CodeMirror/Monaco) ichidagi maydonlar ham shu qoidaga bo'ysunadi
      const target = e.target as HTMLElement | null;
      const inEditor = target?.closest?.("[contenteditable='true'], .cm-editor, .monaco-editor");
      if (!editable(target) && !inEditor) return;
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (text.length <= PASTE_MAX) return;
      e.preventDefault();
      e.stopPropagation();
      // Sahifa (masalan, uy vazifasi) urinishni sanab, ustozga ko'rsatadi
      target?.dispatchEvent(new CustomEvent("itxiva:paste-blocked", { bubbles: true, detail: { length: text.length } }));
      if (Date.now() - lastToast > 1500) {
        lastToast = Date.now();
        toast.error(`Nusxalab ${PASTE_MAX} belgidan ko'p matn qo'yib bo'lmaydi — o'zingiz yozing ✍️`);
      }
    };
    // Nusxalash: belgilangan matn (sahifada yoki yozish maydoni ichida) 100 belgidan uzun bo'lsa — to'xtatiladi
    const onCopy = (e: ClipboardEvent) => {
      const el = e.target as HTMLElement | null;
      let picked = "";
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        picked = el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0);
      } else {
        picked = window.getSelection()?.toString() ?? "";
      }
      if (picked.length <= PASTE_MAX) return;
      e.preventDefault();
      e.stopPropagation();
      if (Date.now() - lastToast > 1500) {
        lastToast = Date.now();
        toast.error(`${PASTE_MAX} belgidan ko'p matnni nusxalab bo'lmaydi`);
      }
    };
    // capture: muharrirlar o'z ishlovchisidan oldin to'xtatiladi
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("copy", onCopy, true);
    document.addEventListener("cut", onCopy, true);
    return () => {
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("copy", onCopy, true);
      document.removeEventListener("cut", onCopy, true);
    };
  }, [toast]);
  return null;
}
