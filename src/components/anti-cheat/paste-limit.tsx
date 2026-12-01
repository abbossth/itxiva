"use client";

import { useEffect } from "react";
import { useToast } from "@/components/ui/toast";

// O'quvchi: saytdagi har qanday yozish maydoniga (chat, uy vazifasi javobi, test javobi…) uzun matnni nusxalab
// qo'yib bo'lmaydi — javob o'zi yozilsin. Rasm qo'yish (chatda) va qisqa matn (ism, havola) — mumkin.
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
    // capture: muharrirlar o'z ishlovchisidan oldin to'xtatiladi
    document.addEventListener("paste", onPaste, true);
    return () => document.removeEventListener("paste", onPaste, true);
  }, [toast]);
  return null;
}
