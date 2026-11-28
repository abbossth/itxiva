"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LightboxImage {
  key: string;
  name: string;
  url: string;
}

/** Saytning o'zida rasmni to'liq ekranda ko'rish: kattalashtirish, oldingi/keyingi, yuklab olish; Esc — yopish */
export function ImageLightbox({
  images,
  index,
  onIndex,
  onClose,
  onDownload,
}: {
  images: LightboxImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  onDownload: (key: string) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const img = images[index];
  const many = images.length > 1;
  const go = (d: number) => {
    setZoom(false);
    onIndex((index + d + images.length) % images.length);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && many) go(1);
      else if (e.key === "ArrowLeft" && many) go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  });

  if (!img || typeof document === "undefined") return null;
  const btn = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20";
  return createPortal(
    <div className="fixed inset-0 z-[90] flex flex-col bg-slate-950/95 animate-in fade-in" role="dialog" aria-modal="true" aria-label={img.name}>
      <div className="flex items-center gap-2 px-3 py-2 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">
          {img.name}
          {many && <span className="ml-2 text-white/60">{index + 1} / {images.length}</span>}
        </p>
        <button type="button" onClick={() => setZoom((z) => !z)} className={btn} aria-label={zoom ? "Kichraytirish" : "Kattalashtirish"}>
          {zoom ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
        </button>
        <button type="button" onClick={() => onDownload(img.key)} className={btn} aria-label="Yuklab olish">
          <Download className="h-5 w-5" />
        </button>
        <button type="button" onClick={onClose} className={btn} aria-label="Yopish">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className={cn("relative min-h-0 flex-1", zoom ? "overflow-auto" : "flex items-center justify-center overflow-hidden p-2 sm:p-6")} onClick={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={img.key}
          src={img.url}
          alt={img.name}
          onClick={() => setZoom((z) => !z)}
          className={cn("select-none animate-in fade-in", zoom ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in rounded-lg object-contain shadow-2xl")}
          style={zoom ? { width: "200%" } : undefined}
          draggable={false}
        />
        {many && !zoom && (
          <>
            <button type="button" onClick={() => go(-1)} className={cn(btn, "absolute left-3 top-1/2 -translate-y-1/2")} aria-label="Oldingi rasm">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => go(1)} className={cn(btn, "absolute right-3 top-1/2 -translate-y-1/2")} aria-label="Keyingi rasm">
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
