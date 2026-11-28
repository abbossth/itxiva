// Bepul ochiq kodli AI (Cloudflare Workers AI): sayt server'idan imzolangan so'rov keladi (ARENA_SECRET),
// shu yerda ochiq model (gpt-oss, Gemma, Qwen, Llama…) ishga tushiriladi va javob matni qaytariladi.
// Kunlik bepul limit (10 000 "neuron") — Cloudflare hisobida, karta yoki alohida kalit kerak emas.

import { hmacVerify } from "../../src/lib/live-game/arena-token";

export interface AiEnv {
  AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
  ARENA_SECRET: string;
}

const MODEL_RE = /^@(cf|hf)\/[\w.-]+\/[\w.-]+$/;
const MAX_TOKENS = 12_000;
const JSON_HEADERS = { "content-type": "application/json", "cache-control": "no-store" };

/** Turli modellarning javobidan matnni ajratadi (chat, OpenAI-mos va Responses API ko'rinishlari) */
export function textOf(r: unknown): string {
  if (typeof r === "string") return r;
  const o = (r ?? {}) as Record<string, unknown>;
  if (typeof o.response === "string") return o.response;
  if (o.response && typeof o.response === "object") return JSON.stringify(o.response);
  const choices = o.choices as { message?: { content?: unknown } }[] | undefined;
  const c = choices?.[0]?.message?.content;
  if (typeof c === "string") return c;
  if (typeof o.output_text === "string") return o.output_text;
  const output = o.output as { type?: string; content?: { type?: string; text?: string }[] }[] | undefined;
  if (Array.isArray(output)) {
    const parts = output.filter((x) => x.type === "message").flatMap((x) => x.content ?? []).map((p) => p.text ?? "");
    if (parts.length) return parts.join("");
  }
  return "";
}

/** Workers AI xato kodi (masalan 5028 — model o'chirilgan, 5035 — pullik tarif, 3036/4006 — kunlik limit) */
const codeOf = (e: unknown) => Number(String(e instanceof Error ? e.message : e).match(/\b([3-9]\d{3})\b/)?.[1] ?? 0);

export async function runAi(req: Request, env: AiEnv): Promise<Response> {
  if (req.method !== "POST") return new Response("Not found", { status: 404 });
  const raw = await req.text();
  if (!(await hmacVerify(env.ARENA_SECRET, raw, req.headers.get("x-arena-sig") ?? ""))) return new Response("Imzo noto'g'ri", { status: 401 });
  let body: { ts?: number; model?: string; messages?: unknown[]; max_tokens?: number; json_schema?: Record<string, unknown> };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  // Eski (qayta yuborilgan) so'rov qabul qilinmaydi
  if (!body.ts || Math.abs(Date.now() - body.ts) > 120_000) return new Response("Eskirgan so'rov", { status: 401 });
  if (!body.model || !MODEL_RE.test(body.model) || !Array.isArray(body.messages)) return new Response("Bad request", { status: 400 });
  const input: Record<string, unknown> = { messages: body.messages, max_tokens: Math.min(MAX_TOKENS, Math.max(16, body.max_tokens ?? 4000)) };
  if (body.json_schema) input.response_format = { type: "json_schema", json_schema: body.json_schema };
  try {
    const r = await env.AI.run(body.model, input);
    return new Response(JSON.stringify({ ok: true, text: textOf(r) }), { headers: JSON_HEADERS });
  } catch (e) {
    const message = String(e instanceof Error ? e.message : e).slice(0, 300);
    return new Response(JSON.stringify({ ok: false, code: codeOf(e), message }), { status: 200, headers: JSON_HEADERS });
  }
}

// Qaysi modellar hozir bepul ishlayapti — tekshirish (natija 6 soat eslab qolinadi: limit behuda sarflanmasin)
let probe: { at: number; result: Record<string, string> } | null = null;
export async function probeAi(env: AiEnv, models: string[]): Promise<Response> {
  if (!probe || Date.now() - probe.at > 6 * 3_600_000) {
    const result: Record<string, string> = {};
    for (const m of models.filter((x) => MODEL_RE.test(x)).slice(0, 8)) {
      try {
        const r = await env.AI.run(m, { messages: [{ role: "user", content: "Reply with one word: OK" }], max_tokens: 400 });
        const t = textOf(r);
        result[m] = t ? `ok: ${t.slice(0, 40)}` : `empty: ${JSON.stringify(r).slice(0, 300)}`;
      } catch (e) {
        result[m] = `error ${codeOf(e)}: ${String(e instanceof Error ? e.message : e).slice(0, 80)}`;
      }
    }
    probe = { at: Date.now(), result };
  }
  return new Response(JSON.stringify({ at: new Date(probe.at).toISOString(), models: probe.result }, null, 2), { headers: JSON_HEADERS });
}
