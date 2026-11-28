import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { inflateRawSync, inflateSync } from "node:zlib";

// AI tekshiruvi uchun o'quvchi javobidagi havolalar va fayllardan mazmun yig'ish: har bir havola birma-bir ochiladi
// (GitHub repozitoriy/fayl/gist, Google Docs/Sheets/Slides, Google Drive fayli, CodePen, Scratch, oddiy sayt),
// fayllardan matn olinadi (kod, matn, Word, PowerPoint, Excel, zip arxiv, Jupyter, matnli PDF).
// Xavfsizlik: faqat ochiq internet (ichki tarmoq manzillari bloklanadi), hajm va vaqt chegaralangan, redirectlar
// qayta tekshiriladi. Yig'ilgan matn — tekshiriladigan material, AI uchun buyruq emas (prompt shuni aytadi).

export interface SourceContent {
  /** Havola yoki fayl nomi */
  ref: string;
  kind: "link" | "file";
  ok: boolean;
  /** Qisqa izoh: nima o'qildi yoki nega ochilmadi */
  note: string;
  /** AI'ga beriladigan mazmun (ok bo'lsa) */
  text: string;
}

const UA = "ITXiva-homework-checker/1.0";
const MAX_LINKS = 6;
const LINK_TIMEOUT_MS = 12_000;
const MAX_FETCH_BYTES = 1_500_000;
/** Bitta manbadan AI'ga ko'pi bilan shuncha belgi */
const PER_SOURCE_CHARS = 9000;
/** Hammasi birga */
const TOTAL_CHARS = 26_000;

const TEXT_EXT = /\.(txt|md|py|js|jsx|ts|tsx|html?|css|scss|json|java|c|cc|cpp|h|hpp|cs|php|rb|go|rs|kt|swift|sql|sh|bat|ps1|xml|yml|yaml|csv|ini|cfg|toml|vue|svelte|ipynb|lua|pas|dart|r)$/i;
const SKIP_PATH = /(^|\/)(node_modules|dist|build|\.git|vendor|venv|__pycache__|\.next|coverage)(\/|$)|\.min\.(js|css)$|package-lock\.json$|yarn\.lock$/i;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}\n…(qisqartirildi)` : s);

// ---------- Xavfsiz yuklab olish ----------

function privateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:127.") || v.startsWith("::ffff:10.") || v.startsWith("::ffff:192.168.");
}

async function assertPublic(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("faqat http/https havolalar");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("nostandart port");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("ichki manzil");
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((x) => x.address);
  if (ips.length === 0 || ips.some(privateIp)) throw new Error("ichki tarmoq manzili");
}

export interface Fetched {
  url: string;
  status: number;
  type: string;
  body: Buffer;
}

/** Ochiq internetdan yuklab olish: redirectlar qo'lda (har biri qayta tekshiriladi), hajm va vaqt chegarasi */
export async function safeFetch(raw: string, o: { maxBytes?: number; timeoutMs?: number; accept?: string } = {}): Promise<Fetched> {
  let url = new URL(raw);
  const signal = AbortSignal.timeout(o.timeoutMs ?? LINK_TIMEOUT_MS);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublic(url);
    const res = await fetch(url, { redirect: "manual", signal, headers: { "user-agent": UA, accept: o.accept ?? "*/*" }, cache: "no-store" });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    const max = o.maxBytes ?? MAX_FETCH_BYTES;
    const chunks: Buffer[] = [];
    let size = 0;
    const reader = res.body?.getReader();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        chunks.push(Buffer.from(value.subarray(0, Math.max(0, value.byteLength - (size - max)))));
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(Buffer.from(value));
    }
    return { url: url.toString(), status: res.status, type: (res.headers.get("content-type") ?? "").toLowerCase(), body: Buffer.concat(chunks) };
  }
  throw new Error("juda ko'p yo'naltirish (redirect)");
}

// ---------- HTML ----------

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

const titleOf = (html: string) => decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");

// ---------- Zip (Word, PowerPoint, Excel, zip arxiv) — kutubxonasiz ----------

interface ZipEntry {
  name: string;
  read: () => Buffer;
  size: number;
}

export function readZip(buf: Buffer, maxEntries = 400): ZipEntry[] {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66_000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip emas");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: ZipEntry[] = [];
  for (let i = 0; i < Math.min(count, maxEntries); i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28);
    const elen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString("utf8");
    p += 46 + nlen + elen + clen;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    out.push({
      name,
      size: usize,
      read: () => {
        const data = buf.subarray(start, start + csize);
        if (method === 0) return Buffer.from(data);
        if (method === 8) return inflateRawSync(data, { maxOutputLength: 5_000_000 });
        throw new Error("qo'llab-quvvatlanmaydigan siqish");
      },
    });
  }
  return out;
}

const xmlText = (xml: string, tag: RegExp) => [...xml.matchAll(tag)].map((m) => decodeEntities(m[1])).join("");

function officeText(buf: Buffer, name: string): string {
  const entries = readZip(buf);
  const get = (n: string) => entries.find((e) => e.name === n)?.read().toString("utf8") ?? "";
  if (/\.docx$/i.test(name)) {
    const xml = get("word/document.xml");
    return xml
      .split(/<\/w:p>/)
      .map((para) => xmlText(para, /<w:t[^>]*>([^<]*)<\/w:t>/g))
      .filter(Boolean)
      .join("\n");
  }
  if (/\.pptx$/i.test(name)) {
    const slides = entries.filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a, b) => Number(a.name.match(/\d+/)![0]) - Number(b.name.match(/\d+/)![0]));
    return slides.map((s, i) => `--- ${i + 1}-slayd ---\n${xmlText(s.read().toString("utf8"), /<a:t>([^<]*)<\/a:t>/g)}`).join("\n");
  }
  if (/\.xlsx$/i.test(name)) {
    const strings = [...get("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xmlText(m[1], /<t[^>]*>([^<]*)<\/t>/g));
    return strings.join(" | ");
  }
  return "";
}

function zipListing(buf: Buffer): string {
  const entries = readZip(buf).filter((e) => !e.name.endsWith("/") && !SKIP_PATH.test(e.name));
  const parts = [`Arxivdagi fayllar (${entries.length}):\n${entries.slice(0, 80).map((e) => `- ${e.name}`).join("\n")}`];
  let used = 0;
  for (const e of entries.filter((x) => TEXT_EXT.test(x.name) && x.size < 60_000).slice(0, 12)) {
    if (used > PER_SOURCE_CHARS) break;
    try {
      const t = e.read().toString("utf8");
      parts.push(`--- ${e.name} ---\n${clip(t, 4000)}`);
      used += Math.min(t.length, 4000);
    } catch {
      /* buzilgan yozuv */
    }
  }
  return parts.join("\n");
}

// ---------- PDF (matnli PDF uchun soddalashtirilgan) ----------

function pdfText(buf: Buffer): string {
  const s = buf.toString("latin1");
  const out: string[] = [];
  const re = /<<([\s\S]*?)>>\s*stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) && out.join("").length < 60_000) {
    const start = m.index + m[0].length;
    const end = s.indexOf("endstream", start);
    if (end < 0) break;
    let data = buf.subarray(start, end);
    if (/FlateDecode/.test(m[1])) {
      try {
        data = inflateSync(data);
      } catch {
        try {
          data = inflateRawSync(data);
        } catch {
          continue;
        }
      }
    }
    const content = data.toString("latin1");
    if (!/T[Jj]/.test(content)) continue;
    const unesc = (x: string) => x.replace(/\\([nrtbf()\\]|\d{1,3})/g, (_, c: string) => (/\d/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: "\n", r: "", t: " ", b: "", f: "" } as Record<string, string>)[c] ?? c));
    for (const t of content.matchAll(/\[((?:\([^)]*\)|[^\]])*)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*Tj|(T\*|ET)/g)) {
      if (t[1]) out.push([...t[1].matchAll(/\(((?:\\.|[^\\)])*)\)/g)].map((x) => unesc(x[1])).join(""));
      else if (t[2] !== undefined) out.push(unesc(t[2]));
      else out.push("\n");
    }
  }
  return out.join("").replace(/\n{3,}/g, "\n\n").trim();
}

/** Matn odamga o'qiladigan darajadami (PDF shrift kodlashi buzilmagan) */
const readable = (t: string) => t.length >= 40 && (t.match(/[\p{L}\p{N}\s.,;:()'"-]/gu)?.length ?? 0) / t.length > 0.8;

// ---------- Fayl → matn ----------

/** Fayldan AI uchun matn. null — bu turdagi fayldan matn olib bo'lmaydi (rasm va h.k.) */
export function fileToText(buf: Buffer, name: string, mime = ""): { text: string; note: string } | null {
  try {
    if (/\.ipynb$/i.test(name)) {
      const nb = JSON.parse(buf.toString("utf8")) as { cells?: { cell_type: string; source: string | string[] }[] };
      const cells = (nb.cells ?? []).map((c, i) => `# [${i + 1}] ${c.cell_type}\n${Array.isArray(c.source) ? c.source.join("") : c.source}`);
      return { text: cells.join("\n\n"), note: `Jupyter daftar: ${cells.length} ta katak` };
    }
    if (TEXT_EXT.test(name) || mime.startsWith("text/") || mime === "application/json") return { text: buf.toString("utf8"), note: "matn/kod fayli o'qildi" };
    if (/\.(docx|pptx|xlsx)$/i.test(name)) {
      const t = officeText(buf, name);
      return t.trim() ? { text: t, note: "hujjat matni o'qildi" } : null;
    }
    if (/\.zip$/i.test(name) || mime === "application/zip") return { text: zipListing(buf), note: "arxiv ochildi" };
    if (/\.pdf$/i.test(name) || mime === "application/pdf") {
      const t = pdfText(buf);
      return readable(t) ? { text: t, note: "PDF matni o'qildi" } : null;
    }
  } catch {
    return null;
  }
  return null;
}

// ---------- Havolalar ----------

async function fetchText(url: string, accept?: string): Promise<{ text: string; type: string; url: string; status: number }> {
  const r = await safeFetch(url, { accept });
  return { text: r.body.toString("utf8"), type: r.type, url: r.url, status: r.status };
}

const gh = (path: string) => fetchText(`https://api.github.com${path}`, "application/vnd.github+json");

async function githubRepo(owner: string, repo: string, ref?: string, sub?: string): Promise<{ text: string; note: string }> {
  const meta = await gh(`/repos/${owner}/${repo}`);
  if (meta.status === 404) throw new Error("repozitoriy topilmadi yoki yopiq (private)");
  if (meta.status === 403) throw new Error("GitHub so'rovlar chegarasi — keyinroq qayta uriniladi");
  const branch = ref || (JSON.parse(meta.text) as { default_branch?: string }).default_branch || "main";
  const tree = await gh(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  const items = ((JSON.parse(tree.text) as { tree?: { path: string; type: string; size?: number }[] }).tree ?? []).filter(
    (t) => t.type === "blob" && !SKIP_PATH.test(t.path) && (!sub || t.path.startsWith(sub))
  );
  const score = (p: string) => (/readme/i.test(p) ? 0 : /index\.html?$|main\.|app\./i.test(p) ? 1 : p.split("/").length + 1);
  const files = items.filter((t) => (TEXT_EXT.test(t.path) || /(^|\/)(readme|makefile|dockerfile|procfile)$/i.test(t.path)) && (t.size ?? 0) < 60_000).sort((a, b) => score(a.path) - score(b.path)).slice(0, 10);
  const parts = [`GitHub: ${owner}/${repo} (${branch}). Fayllar (${items.length}):\n${items.slice(0, 60).map((t) => `- ${t.path}`).join("\n")}`];
  let used = 0;
  for (const f of files) {
    if (used > PER_SOURCE_CHARS * 1.5) break;
    const raw = await fetchText(`https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${f.path.split("/").map(encodeURIComponent).join("/")}`).catch(() => null);
    if (!raw || raw.status !== 200) continue;
    parts.push(`--- ${f.path} ---\n${clip(raw.text, 3500)}`);
    used += Math.min(raw.text.length, 3500);
  }
  return { text: parts.join("\n"), note: `repozitoriy: ${items.length} fayl, ${files.length} tasi o'qildi` };
}

interface ScratchBlock {
  opcode: string;
}
async function scratchProject(id: string): Promise<{ text: string; note: string }> {
  const meta = await fetchText(`https://api.scratch.mit.edu/projects/${id}`);
  if (meta.status !== 200) throw new Error("Scratch loyihasi topilmadi yoki ulashilmagan (Share bosilmagan)");
  const m = JSON.parse(meta.text) as { title?: string; instructions?: string; description?: string; project_token?: string };
  const proj = await fetchText(`https://projects.scratch.mit.edu/${id}${m.project_token ? `?token=${m.project_token}` : ""}`);
  const lines = [`Scratch loyiha: ${m.title ?? ""}`, m.instructions ? `Ko'rsatma: ${m.instructions}` : "", m.description ? `Izoh: ${m.description}` : ""];
  try {
    const p = JSON.parse(proj.text) as { targets?: { name: string; isStage?: boolean; blocks?: Record<string, ScratchBlock>; variables?: Record<string, unknown[]> }[] };
    for (const t of p.targets ?? []) {
      const counts = new Map<string, number>();
      for (const b of Object.values(t.blocks ?? {})) if (b && typeof b === "object" && b.opcode) counts.set(b.opcode, (counts.get(b.opcode) ?? 0) + 1);
      const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k}×${v}`).join(", ");
      const vars = Object.values(t.variables ?? {}).map((v) => String(v[0])).slice(0, 10).join(", ");
      lines.push(`${t.isStage ? "Sahna" : `Sprite «${t.name}»`}: ${counts.size ? top : "bloklar yo'q"}${vars ? `; o'zgaruvchilar: ${vars}` : ""}`);
    }
  } catch {
    lines.push("(loyiha bloklarini o'qib bo'lmadi)");
  }
  return { text: lines.filter(Boolean).join("\n"), note: "Scratch loyihasi: spritelar va bloklar o'qildi" };
}

const NOT_PUBLIC = "ochiq emas — havolani «Havolaga ega hamma ko'ra oladi» qilib ulashish kerak";

async function openLink(raw: string): Promise<{ text: string; note: string }> {
  const url = new URL(raw);
  const host = url.hostname.replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "github.com" && parts.length >= 2) {
    const [owner, repo, kind, ref, ...rest] = parts;
    if (kind === "blob" && ref) {
      const r = await fetchText(`https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${rest.join("/")}`);
      if (r.status !== 200) throw new Error("fayl topilmadi yoki yopiq");
      return { text: r.text, note: `GitHub fayli: ${rest.join("/")}` };
    }
    return githubRepo(owner, repo.replace(/\.git$/, ""), kind === "tree" ? ref : undefined, kind === "tree" ? rest.join("/") : undefined);
  }
  if (host === "gist.github.com" && parts.length >= 1) {
    const g = await gh(`/gists/${parts[parts.length - 1]}`);
    if (g.status !== 200) throw new Error("gist topilmadi");
    const files = Object.values((JSON.parse(g.text) as { files?: Record<string, { filename: string; content?: string }> }).files ?? {});
    return { text: files.map((f) => `--- ${f.filename} ---\n${clip(f.content ?? "", 4000)}`).join("\n"), note: `gist: ${files.length} fayl` };
  }
  if (host === "docs.google.com") {
    const id = url.pathname.match(/\/d\/([\w-]+)/)?.[1];
    if (id) {
      const kind = parts[0];
      const exportUrl =
        kind === "document"
          ? `https://docs.google.com/document/d/${id}/export?format=txt`
          : kind === "spreadsheets"
            ? `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`
            : kind === "presentation"
              ? `https://docs.google.com/presentation/d/${id}/export/txt`
              : null;
      if (exportUrl) {
        const r = await safeFetch(exportUrl);
        if (r.status !== 200 || /accounts\.google\.com|ServiceLogin/.test(r.url) || r.type.includes("text/html")) throw new Error(NOT_PUBLIC);
        return { text: r.body.toString("utf8"), note: kind === "document" ? "Google Docs matni o'qildi" : kind === "spreadsheets" ? "Google Sheets jadvali o'qildi" : "Google Slides matni o'qildi" };
      }
    }
  }
  if (host === "drive.google.com") {
    const id = url.pathname.match(/\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id");
    if (id) {
      const r = await safeFetch(`https://drive.google.com/uc?export=download&id=${id}`);
      if (r.status !== 200 || /accounts\.google\.com|ServiceLogin/.test(r.url)) throw new Error(NOT_PUBLIC);
      const name = decodeURIComponent(r.url.split("/").pop() ?? "fayl");
      const disp = r.type.includes("text/html") ? null : fileToText(r.body, name, r.type);
      if (!disp) throw new Error(r.type.includes("text/html") ? NOT_PUBLIC : "fayldan matn olib bo'lmadi (rasm yoki skanerlangan hujjat)");
      return { text: disp.text, note: `Google Drive fayli: ${disp.note}` };
    }
  }
  if (host === "codepen.io" && parts[1] === "pen" && parts[2]) {
    const base = `https://codepen.io/${parts[0]}/pen/${parts[2]}`;
    const [html, css, js] = await Promise.all([".html", ".css", ".js"].map((e) => fetchText(base + e).catch(() => null)));
    const text = [`--- HTML ---\n${html?.text ?? ""}`, `--- CSS ---\n${css?.text ?? ""}`, `--- JS ---\n${js?.text ?? ""}`].join("\n");
    return { text, note: "CodePen: HTML, CSS, JS o'qildi" };
  }
  if (host === "scratch.mit.edu" && parts[0] === "projects" && /^\d+$/.test(parts[1] ?? "")) return scratchProject(parts[1]);
  if (host === "youtube.com" || host === "youtu.be" || host === "m.youtube.com") {
    const o = await fetchText(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(raw)}`).catch(() => null);
    const title = o?.status === 200 ? (JSON.parse(o.text) as { title?: string }).title : null;
    return { text: `YouTube video${title ? `: «${title}»` : ""}. Video mazmunini AI ko'ra olmaydi.`, note: "faqat video sarlavhasi" };
  }

  // Oddiy sayt (masalan, GitHub Pages): sahifa manba kodi (web vazifalar uchun) va ko'rinadigan matn
  const r = await safeFetch(raw);
  if (r.status >= 400) throw new Error(`sahifa ochilmadi (HTTP ${r.status})`);
  if (r.type.includes("text/html")) {
    const html = r.body.toString("utf8");
    const styles = [...html.matchAll(/<link[^>]+rel=["']?stylesheet[^>]*href=["']([^"']+)["']/gi)].map((m) => m[1]).slice(0, 2);
    const scripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]).filter((s) => !/cdn|googleapis|jquery|bootstrap/i.test(s)).slice(0, 2);
    const extra: string[] = [];
    for (const rel of [...styles, ...scripts]) {
      try {
        const u = new URL(rel, r.url);
        if (u.hostname !== new URL(r.url).hostname) continue;
        const f = await fetchText(u.toString());
        if (f.status === 200) extra.push(`--- ${u.pathname} ---\n${clip(f.text, 2500)}`);
      } catch {
        /* o'tkazib yuboriladi */
      }
    }
    return {
      text: `Sahifa: ${titleOf(html)}\n--- Manba kodi (HTML) ---\n${clip(html, 5000)}\n--- Ko'rinadigan matn ---\n${clip(htmlToText(html), 2500)}${extra.length ? `\n${extra.join("\n")}` : ""}`,
      note: `sayt ochildi${extra.length ? ` (+${extra.length} CSS/JS fayl)` : ""}`,
    };
  }
  const asFile = fileToText(r.body, new URL(r.url).pathname, r.type);
  if (!asFile) throw new Error("bu turdagi mazmunni o'qib bo'lmaydi");
  return asFile;
}

/** Havolalarni birma-bir (3 tadan parallel) ochadi */
export async function collectLinkContents(links: string[]): Promise<SourceContent[]> {
  const list = [...new Set(links)].slice(0, MAX_LINKS);
  const out: SourceContent[] = new Array(list.length);
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next++;
      const ref = list[i];
      try {
        const r = await openLink(ref);
        out[i] = { ref, kind: "link", ok: true, note: r.note, text: r.text };
      } catch (error) {
        const msg = error instanceof Error ? (error.name === "TimeoutError" ? "javob bermadi (vaqt tugadi)" : error.message) : "ochilmadi";
        out[i] = { ref, kind: "link", ok: false, note: msg.slice(0, 160), text: "" };
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  if (links.length > MAX_LINKS) out.push({ ref: `+${links.length - MAX_LINKS} ta havola`, kind: "link", ok: false, note: `faqat birinchi ${MAX_LINKS} tasi ochildi`, text: "" });
  return out;
}

/** AI'ga beriladigan umumiy hajmni chegaralash: har biri PER_SOURCE_CHARS, hammasi TOTAL_CHARS */
export function budgetSources(sources: SourceContent[]): SourceContent[] {
  let left = TOTAL_CHARS;
  return sources.map((s) => {
    if (!s.ok) return s;
    const take = Math.max(0, Math.min(PER_SOURCE_CHARS, left));
    left -= Math.min(s.text.length, take);
    return take > 200 ? { ...s, text: clip(s.text, take) } : { ...s, ok: false, note: "hajm chegarasi tufayli o'qilmadi", text: "" };
  });
}
