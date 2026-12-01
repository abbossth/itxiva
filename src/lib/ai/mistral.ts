import { z } from "zod";
import { extractJson } from "./workers-ai";

// Mistral AI (bepul "Experiment" tarifi): Yevropa kompaniyasi — serverimiz Frankfurtda bo'lgani uchun Gemini'dan
// farqli ishlaydi. Rasmni ko'radi (vision). Kalit: MISTRAL_API_KEY (console.mistral.ai). SDK yo'q — REST.
// Bepul tarifda so'rovlar soniyasiga ~1 ta bilan cheklangan: 429 bo'lsa qisqa kutib qayta uriniladi.

const ENDPOINT = "https://api.mistral.ai/v1/chat/completions";
/** Baholash: kuchlisi birinchi, keyin tezroq/yengilrog'i */
const MODELS = ["mistral-medium-latest", "mistral-small-latest"];
/** Rasm o'qish (vision) */
const VISION_MODELS = ["mistral-small-latest", "pixtral-12b-latest"];
const REQUEST_TIMEOUT_MS = 75_000;
/** Kalit yaroqsiz bo'lsa — shu vaqt chaqirilmaydi */
const KEY_COOLDOWN_MS = 30 * 60_000;
let keyBadUntil = 0;

export class MistralError extends Error {
  constructor(
    message: string,
    readonly sticky = false
  ) {
    super(message);
  }
}

export function isMistralConfigured(): boolean {
  return Boolean(process.env.MISTRAL_API_KEY) && Date.now() >= keyBadUntil;
}

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: string };

interface MistralResponse {
  choices?: { message?: { content?: string | { type?: string; text?: string }[] }; finish_reason?: string }[];
  message?: string;
  detail?: unknown;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(body: Record<string, unknown>, signal: AbortSignal): Promise<{ status: number; data: MistralResponse }> {
  // 429 (soniyalik chegara) — ikki martagacha qisqa kutib qayta
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.MISTRAL_API_KEY ?? ""}` },
      body: JSON.stringify(body),
      signal: AbortSignal.any([AbortSignal.timeout(REQUEST_TIMEOUT_MS), signal]),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as MistralResponse;
    if (res.status === 429 && attempt < 2 && !signal.aborted) {
      await sleep(1200 * (attempt + 1));
      continue;
    }
    return { status: res.status, data };
  }
}

const textOf = (d: MistralResponse): string => {
  const c = d.choices?.[0]?.message?.content;
  if (typeof c === "string") return c;
  return (c ?? []).map((p) => (p.type === "text" ? p.text ?? "" : "")).join("");
};

function onAuthError(status: number) {
  if (status === 401 || status === 403) {
    keyBadUntil = Date.now() + KEY_COOLDOWN_MS;
    throw new MistralError("Mistral kaliti (MISTRAL_API_KEY) noto'g'ri yoki ruxsati yo'q", true);
  }
}

/** Mistral'dan Zod sxemasiga mos javob. Rasmlar ko'rsatiladi (PDF matni oldindan olingan bo'ladi — bu yerda o'tkaziladi) */
export async function generateStructuredWithMistral<Schema extends z.ZodType>({
  schema,
  system,
  prompt,
  attachments = [],
  maxTokens,
  deadlineMs = 90_000,
}: {
  schema: Schema;
  system: string;
  prompt: string;
  attachments?: { mimeType: string; data: string }[];
  maxTokens: number;
  deadlineMs?: number;
}): Promise<z.infer<Schema>> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema;
  const images: Part[] = attachments
    .filter((a) => a.mimeType.startsWith("image/"))
    .slice(0, 8)
    .map((a) => ({ type: "image_url", image_url: `data:${a.mimeType};base64,${a.data}` }));
  const deadline = AbortSignal.timeout(deadlineMs);
  const body = (model: string, strict: boolean) => ({
    model,
    max_tokens: Math.min(maxTokens, 16000),
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: [
          ...images,
          { type: "text", text: strict ? prompt : `${prompt}\n\nJavobni faqat quyidagi JSON sxemaga to'liq mos JSON ko'rinishida qaytar:\n${JSON.stringify(jsonSchema)}` },
        ],
      },
    ],
    response_format: strict ? { type: "json_schema", json_schema: { name: "answer", schema: jsonSchema, strict: false } } : { type: "json_object" },
  });

  let lastError = "";
  for (const model of MODELS) {
    if (deadline.aborted) break;
    for (const strict of [true, false]) {
      try {
        const { status, data } = await call(body(model, strict), deadline);
        onAuthError(status);
        // Sxema formatini qabul qilmasa — sxema matn ichida beriladi
        if (status === 400 || status === 422) {
          lastError = `${status}`;
          continue;
        }
        if (status !== 200) {
          lastError = `${status} ${typeof data.message === "string" ? data.message : ""}`.trim();
          break;
        }
        if (data.choices?.[0]?.finish_reason === "length") {
          lastError = "javob uzun";
          break;
        }
        const parsed = schema.safeParse(extractJson(textOf(data)));
        if (parsed.success) return parsed.data;
        lastError = "sxemaga mos emas";
      } catch (error) {
        if (error instanceof MistralError) throw error;
        if (deadline.aborted) break;
        lastError = error instanceof Error ? error.message : String(error);
      }
    }
  }
  console.error("Mistral failed:", lastError);
  if (deadline.aborted) throw new MistralError("AI belgilangan vaqtda javob bermadi. Keyinroq avtomatik qayta uriniladi");
  throw new MistralError("AI xizmati hozir band. Bir daqiqadan keyin qayta urinib ko'ring");
}

/** Rasmdagi kod/matnni aynan ko'chirish (baholovchi model shu matnga ham tayanadi). Bo'lmasa — null */
export async function transcribeImageWithMistral(base64: string, mime: string, prompt: string, deadlineMs = 60_000): Promise<string | null> {
  if (!isMistralConfigured()) return null;
  const deadline = AbortSignal.timeout(deadlineMs);
  for (const model of VISION_MODELS) {
    if (deadline.aborted) return null;
    try {
      const { status, data } = await call(
        {
          model,
          max_tokens: 2500,
          temperature: 0,
          messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: `data:${mime};base64,${base64}` }] }],
        },
        deadline
      );
      if (status === 401 || status === 403) {
        keyBadUntil = Date.now() + KEY_COOLDOWN_MS;
        return null;
      }
      if (status !== 200) continue;
      const text = textOf(data).trim();
      if (text.length >= 10) return text;
    } catch {
      if (deadline.aborted) return null;
    }
  }
  return null;
}

/** Testlar uchun */
export function resetMistralState() {
  keyBadUntil = 0;
}
