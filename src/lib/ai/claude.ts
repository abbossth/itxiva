import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { generateStructuredWithGemini, GeminiError, isGeminiConfigured } from "./gemini";
import { generateStructuredWithWorkersAi, isWorkersAiConfigured, WorkersAiError } from "./workers-ai";
import { generateStructuredWithMistral, isMistralConfigured, MistralError } from "./mistral";

const MODEL = "claude-opus-5-5";

let client: Anthropic | null = null;

function isClaudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Kamida bitta AI provayder (Claude yoki zaxiradagi Gemini) sozlanganmi */
/** Kamida bitta AI provayder sozlanganmi: Gemini, bepul ochiq modellar (Workers AI) yoki Claude */
export function isAiConfigured(): boolean {
  return isClaudeConfigured() || isGeminiConfigured() || isMistralConfigured() || isWorkersAiConfigured();
}

function getClient(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

export class AiError extends Error {}

// Zaxiradagi Claude hisobida mablag' tugagan yoki kalit yaroqsiz bo'lsa, har safar uni qayta sinab
// vaqt yo'qotmaslik uchun shu vaqtgacha u o'tkazib yuboriladi
const CLAUDE_COOLDOWN_MS = 10 * 60 * 1000;
let claudeUnavailableUntil = 0;
// Gemini hududi/kaliti tufayli ishlamasa — shu vaqt davomida qayta sinalmaydi
const GEMINI_STICKY_MS = 30 * 60 * 1000;
let geminiUnavailableUntil = 0;
let geminiStickyError: AiError | null = null;

/** Claude xatosi: `sticky` — sabab o'z-o'zidan tuzalmaydi (balans, kalit) */
class ClaudeFailure extends AiError {
  constructor(message: string, readonly sticky = false) {
    super(message);
  }
}

const SYSTEM_PROMPT = `Sen ITXiva o'quv platformasida mentorga yordam beradigan metodist-yordamchisan.
O'quvchilar — Xiva shahridagi "Muhammad al-Xorazmiy vorislari" dasturining 8–11-sinf o'quvchilari; ular dasturlashni (web, back-end, DevOps) o'rganadi. Har bir dars 1 soat 30 daqiqa davom etadi.

Yozish qoidalari:
- Faqat o'zbek tilida, lotin alifbosida yoz. Atamalar (HTML, API, function va h.k.) asl holida qoladi.
- O'quvchi yoshiga mos, sodda va aniq tilda yoz; hayotiy misollar keltir.
- Faktlar va kod namunalari to'g'ri bo'lsin; ishonching komil bo'lmagan narsani yozma.
- Mentor bergan mavzudan chetga chiqma.`;

/** So'rovga qo'shiladigan rasm yoki PDF (base64) */
export interface AiAttachment {
  mimeType: string;
  data: string;
}

/** AI o'qiy oladigan fayl turlari */
export const AI_READABLE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

interface GenerateParams<Schema extends z.ZodType> {
  schema: Schema;
  prompt: string;
  attachments?: AiAttachment[];
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  /** Butun so'rov uchun chegara (ms): mentor oldida — qisqa, fondagi ishlarda — uzunroq */
  deadlineMs?: number;
}

/**
 * Berilgan Zod sxemasiga mos tuzilgan javob oladi: avval Gemini, u ishlamasa — Claude
 */
export async function generateStructured<Schema extends z.ZodType>(
  params: GenerateParams<Schema>
): Promise<z.infer<Schema>> {
  if (!isAiConfigured()) {
    throw new AiError("AI yordamchi sozlanmagan");
  }

  // Asosiy provayder — Gemini. Claude faqat Gemini sozlanmagan yoki javob bera olmagan holatda ishlatiladi.
  // Gemini tuzalmaydigan sabab bilan ishlamasa (hudud, kalit), u bir muddat umuman chaqirilmaydi — darhol Claude'ga
  let geminiError: AiError | null = Date.now() < geminiUnavailableUntil ? geminiStickyError : null;
  if (isGeminiConfigured() && !geminiError) {
    try {
      return await generateStructuredWithGemini({
        schema: params.schema,
        system: SYSTEM_PROMPT,
        prompt: params.prompt,
        attachments: params.attachments,
        maxTokens: params.maxTokens ?? 16000,
        deadlineMs: params.deadlineMs,
      });
    } catch (error) {
      if (error instanceof GeminiError) {
        geminiError = new AiError(error.message);
        if (error.sticky) {
          geminiUnavailableUntil = Date.now() + GEMINI_STICKY_MS;
          geminiStickyError = geminiError;
        }
      } else {
        console.error("Gemini request failed:", error);
        geminiError = new AiError("AI xizmatiga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring");
      }
    }
  }

  // Mistral (bepul tarif, Yevropadan ishlaydi, rasmni ko'radi)
  let mistralError: AiError | null = null;
  if (isMistralConfigured()) {
    try {
      return await generateStructuredWithMistral({
        schema: params.schema,
        system: SYSTEM_PROMPT,
        prompt: params.prompt,
        attachments: params.attachments,
        maxTokens: params.maxTokens ?? 16000,
        deadlineMs: params.deadlineMs,
      });
    } catch (error) {
      mistralError = new AiError(error instanceof MistralError ? error.message : "Mistral AI'ga ulanib bo'lmadi");
      if (!(error instanceof MistralError)) console.error("Mistral request failed:", error);
    }
  }

  // Bepul ochiq kodli modellar (Cloudflare Workers AI: gpt-oss, Gemma, Qwen, Llama) — o'zimizning worker orqali
  let freeError: AiError | null = null;
  if (isWorkersAiConfigured()) {
    try {
      return await generateStructuredWithWorkersAi({
        schema: params.schema,
        system: SYSTEM_PROMPT,
        prompt: params.prompt,
        maxTokens: params.maxTokens ?? 16000,
        hasAttachments: (params.attachments ?? []).length > 0,
        deadlineMs: params.deadlineMs,
      });
    } catch (error) {
      freeError = new AiError(error instanceof WorkersAiError ? error.message : "Bepul AI'ga ulanib bo'lmadi. Keyinroq qayta urinib ko'ring");
      if (!(error instanceof WorkersAiError)) console.error("Workers AI request failed:", error);
    }
  }

  if (!isClaudeConfigured() || ((geminiError || freeError) && Date.now() < claudeUnavailableUntil)) {
    throw freeError ?? mistralError ?? geminiError ?? new AiError("AI yordamchi sozlanmagan");
  }

  try {
    return await generateWithClaude(params);
  } catch (error) {
    if (error instanceof ClaudeFailure && error.sticky) {
      claudeUnavailableUntil = Date.now() + CLAUDE_COOLDOWN_MS;
    }
    // Boshqalari ham ishlamagan bo'lsa, mentorga bepul AI (yoki Gemini) xabari ko'rsatiladi
    if ((freeError || geminiError) && error instanceof AiError) throw freeError ?? geminiError!;
    throw error;
  }
}

async function generateWithClaude<Schema extends z.ZodType>({
  schema,
  prompt,
  attachments = [],
  effort = "medium",
  maxTokens = 16000,
  deadlineMs = 120_000,
}: GenerateParams<Schema>): Promise<z.infer<Schema>> {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    ...attachments.map((a): Anthropic.Beta.BetaContentBlockParam =>
      a.mimeType === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: a.data } }
        : {
            type: "image",
            source: { type: "base64", media_type: a.mimeType as "image/png", data: a.data },
          }
    ),
    { type: "text", text: prompt },
  ];
  try {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: maxTokens,
      // Xavfsizlik filtri so'rovni rad etsa, server o'zi tavsiya etilgan zaxira modelga o'tadi
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM_PROMPT,
      output_config: { effort, format: zodOutputFormat(schema) },
      messages: [{ role: "user", content }],
    }, { timeout: deadlineMs, maxRetries: 1 });

    if (response.stop_reason === "refusal") {
      throw new AiError("AI bu so'rovni bajara olmadi. Mavzuni boshqacha ifodalab ko'ring");
    }
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      throw new AiError("AI javobi to'liq chiqmadi. Qaytadan urinib ko'ring");
    }
    return response.parsed_output;
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      throw new ClaudeFailure("AI kaliti (ANTHROPIC_API_KEY) noto'g'ri yoki ruxsati yo'q", true);
    }
    // Hisobda mablag' tugaganda API 400 qaytaradi — mentorga aniq sababini ko'rsatamiz
    if (error instanceof Anthropic.BadRequestError && /credit balance/i.test(error.message)) {
      throw new ClaudeFailure(
        "Anthropic hisobida mablag' yetarli emas. console.anthropic.com → Plans & Billing bo'limida balansni to'ldiring",
        true
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new AiError("AI xizmati band. Bir daqiqadan keyin qayta urinib ko'ring");
    }
    if (error instanceof Anthropic.APIConnectionError) {
      throw new AiError("AI xizmatiga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring");
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Claude API error:", error.status, error.message);
      throw new AiError("AI xizmatida xatolik yuz berdi. Keyinroq urinib ko'ring");
    }
    throw error;
  }
}
