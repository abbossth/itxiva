"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileArchive, FileImage, FileText, Loader2, ZoomIn } from "lucide-react";
import { ImageLightbox } from "./image-lightbox";
import { getHomeworkFileUrlAction } from "@/actions/homework.actions";
import { openResolvedUrl } from "@/lib/open-tab";
import type { IHomeworkFile } from "@/lib/db/models/homework-submission.model";
import { formatFileSize } from "@/lib/homework-status";

interface SubmissionContentProps {
  submissionId: string;
  text: string;
  links: string[];
  files: IHomeworkFile[];
}

function fileIcon(file: IHomeworkFile) {
  if (file.mimeType?.startsWith("image/")) return FileImage;
  if (/zip|compressed|rar|7z/.test(file.mimeType ?? "") || /\.(zip|rar|7z)$/i.test(file.name)) return FileArchive;
  return FileText;
}

/** Yuborilgan javob: matn/kod, havolalar va fayllar. Rasmlar kichik ko'rinishda chiqadi — bosilsa saytning o'zida
 * to'liq ekranda ochiladi; yuklab olish tugmasi faylni (asl nomi bilan) yuklab oladi; boshqa fayllar yangi oynada ochiladi */
export function SubmissionContent({ submissionId, text, links, files }: SubmissionContentProps) {
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [views, setViews] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const images = files.filter((f) => f.mimeType?.startsWith("image/"));
  const imageKeys = images.map((f) => f.key).join("|");

  // Rasmlarning kichik ko'rinishi darhol yuklanadi
  useEffect(() => {
    let alive = true;
    for (const f of images) {
      if (views[f.key]) continue;
      void getHomeworkFileUrlAction({ submissionId, key: f.key })
        .then((res) => {
          if (alive && res.success && res.downloadUrl) setViews((prev) => ({ ...prev, [f.key]: res.downloadUrl! }));
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submissionId, imageKeys]);

  const download = async (key: string) => {
    try {
      setLoadingKey(key);
      setErrorMsg(null);
      const res = await getHomeworkFileUrlAction({ submissionId, key, download: true });
      if (!res.success || !res.downloadUrl) {
        setErrorMsg(res.message || "Faylni yuklab bo'lmadi");
        return;
      }
      // Server "attachment" deb beradi: brauzer sahifadan chiqmasdan faylni yuklab oladi
      const a = document.createElement("a");
      a.href = res.downloadUrl;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      setErrorMsg("Faylni yuklab bo'lmadi");
    } finally {
      setLoadingKey(null);
    }
  };

  const openFile = async (file: IHomeworkFile) => {
    try {
      setLoadingKey(file.key);
      setErrorMsg(null);
      let message: string | undefined;
      const ok = await openResolvedUrl(async () => {
        const res = await getHomeworkFileUrlAction({ submissionId, key: file.key });
        message = res.message;
        return res.success ? res.downloadUrl ?? null : null;
      });
      if (!ok) setErrorMsg(message || "Faylni ochib bo'lmadi");
    } catch {
      setErrorMsg("Faylni ochib bo'lmadi");
    } finally {
      setLoadingKey(null);
    }
  };

  const lightboxImages = images.filter((f) => views[f.key]).map((f) => ({ key: f.key, name: f.name, url: views[f.key] }));

  return (
    <div className="space-y-3">
      {text.trim() && (
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 text-xs sm:text-sm font-mono leading-relaxed text-slate-800 dark:text-slate-200">
          {text}
        </pre>
      )}

      {links.length > 0 && (
        <ul className="space-y-1.5">
          {links.map((link) => (
            <li key={link}>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-2 max-w-full min-h-[36px] text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span className="truncate">{link}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {files.map((file) => {
            const Icon = fileIcon(file);
            const isLoading = loadingKey === file.key;
            const isImage = Boolean(file.mimeType?.startsWith("image/"));
            const view = views[file.key];
            return (
              <div key={file.key} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
                {isImage && (
                  <button
                    type="button"
                    onClick={() => setLightbox(Math.max(0, lightboxImages.findIndex((x) => x.key === file.key)))}
                    disabled={!view}
                    className="group relative block w-full cursor-zoom-in bg-slate-100 dark:bg-slate-800"
                    aria-label={`${file.name} — kattalashtirib ko'rish`}
                  >
                    {view ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={view} alt={file.name} loading="lazy" className="max-h-64 w-full object-cover object-top transition group-hover:opacity-90" />
                    ) : (
                      <span className="flex h-40 items-center justify-center">
                        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                      </span>
                    )}
                    <span className="absolute right-2 top-2 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </button>
                )}
                <div className="flex items-center gap-2 p-2 pl-3">
                  <button
                    type="button"
                    onClick={() => (isImage ? view && setLightbox(Math.max(0, lightboxImages.findIndex((x) => x.key === file.key))) : void openFile(file))}
                    className="flex min-h-[40px] min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    <Icon className="w-5 h-5 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-200">{file.name}</span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">{formatFileSize(file.size)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void download(file.key)}
                    disabled={isLoading}
                    aria-label={`${file.name} — yuklab olish`}
                    title="Yuklab olish"
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-teal-700 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin text-teal-600" /> : <Download className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}

      {lightbox !== null && lightboxImages.length > 0 && (
        <ImageLightbox images={lightboxImages} index={Math.min(lightbox, lightboxImages.length - 1)} onIndex={setLightbox} onClose={() => setLightbox(null)} onDownload={(key) => void download(key)} />
      )}
    </div>
  );
}
