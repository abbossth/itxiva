import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

// Bepul ochiq AI (Workers AI, o'zimizning worker orqali): navbat, o'chirilgan model, kunlik limit, JSON ajratish
vi.stubEnv("NEXT_PUBLIC_ARENA_WS_URL", "wss://ai.example.test");
vi.stubEnv("ARENA_SECRET", "s");

const { generateStructuredWithWorkersAi, extractJson, resetWorkersAiState, WorkersAiError, transcribeImageWithWorkersAi } = await import("@/lib/ai/workers-ai");
const { WORKERS_AI_MODELS, WORKERS_AI_VISION_MODELS } = await import("@/lib/ai/workers-ai-models");
const { hmacVerify } = await import("@/lib/live-game/arena-token");

const schema = z.object({ score: z.number(), feedback: z.string() });
const ask = () => generateStructuredWithWorkersAi({ schema, system: "s", prompt: "p", maxTokens: 500, deadlineMs: 5000 });
const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

beforeEach(() => resetWorkersAiState());
afterEach(() => vi.unstubAllGlobals());

describe("bepul ochiq AI", () => {
  it("imzolangan so'rov; birinchi model javobi (```json o'ramlari va <think> bilan) sxemaga mos bo'lsa — qaytadi", async () => {
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("https://ai.example.test/ai/run");
      const raw = String(init.body);
      expect(await hmacVerify("s", raw, (init.headers as Record<string, string>)["x-arena-sig"])).toBe(true);
      expect(JSON.parse(raw).model).toBe(WORKERS_AI_MODELS[0]);
      return reply({ ok: true, text: '<think>hmm</think>\n```json\n{"score": 80, "feedback": "Yaxshi"}\n```' });
    });
    vi.stubGlobal("fetch", fetch);
    expect(await ask()).toEqual({ score: 80, feedback: "Yaxshi" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("o'chirilgan (5028) model keyingi so'rovlarda chetlanadi; sxemaga mos kelmasa — keyingi model", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const model = JSON.parse(String(init.body)).model as string;
        calls.push(model);
        if (model === WORKERS_AI_MODELS[0]) return reply({ ok: false, code: 5028, message: "410 Gone" });
        if (model === WORKERS_AI_MODELS[1]) return reply({ ok: true, text: '{"score": "yaxshi"}' });
        return reply({ ok: true, text: '{"score": 60, "feedback": "Qisman"}' });
      })
    );
    expect(await ask()).toEqual({ score: 60, feedback: "Qisman" });
    expect(calls.slice(0, 3)).toEqual(WORKERS_AI_MODELS.slice(0, 3));
    calls.length = 0;
    await ask();
    expect(calls[0]).toBe(WORKERS_AI_MODELS[1]);
  });

  it("kunlik bepul limit tugasa — to'xtaydi va ertagacha qayta chaqirmaydi", async () => {
    const fetch = vi.fn(async () => reply({ ok: false, code: 4006, message: "you have used up your daily free allocation of 10,000 neurons" }));
    vi.stubGlobal("fetch", fetch);
    await expect(ask()).rejects.toBeInstanceOf(WorkersAiError);
    await expect(ask()).rejects.toThrow(/kunlik limiti/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("JSON ajratish: atrofdagi matn va o'ramlar olib tashlanadi", () => {
    expect(extractJson('Mana javob:\n```json\n{"a": 1}\n```\nTayyor')).toEqual({ a: 1 });
    expect(() => extractJson("JSON yo'q")).toThrow();
  });

  it("rasm o'qish: vision modelga rasm yuboriladi, <think> olib tashlanadi; birinchisi o'chirilgan bo'lsa — zaxira", async () => {
    const seen: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        seen.push(body.model);
        expect(body.messages[0].content[1].image_url.url).toBe("data:image/png;base64,AAAA");
        if (body.model === WORKERS_AI_VISION_MODELS[0]) return reply({ ok: false, code: 5028, message: "gone" });
        return reply({ ok: true, text: "<think>...</think>```python\nprint(1)\n```\nTavsif: kod" });
      })
    );
    expect(await transcribeImageWithWorkersAi("AAAA", "image/png")).toBe("```python\nprint(1)\n```\nTavsif: kod");
    expect([...seen].sort()).toEqual(WORKERS_AI_VISION_MODELS.slice(0, 2).sort());
  });

  it("rasm o'qish: aniq va tez model parallel; aniq model ulgursa — uning matni, aks holda tez modelniki", async () => {
    const [best, fast] = WORKERS_AI_VISION_MODELS;
    const started: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        started.push(body.model);
        if (body.model === best) {
          await new Promise((r) => setTimeout(r, 30));
          return reply({ ok: true, text: "aniq: print(1) va print(2)" });
        }
        return reply({ ok: true, text: "tez: print(1)" });
      })
    );
    expect(await transcribeImageWithWorkersAi("AAAA", "image/png")).toBe("aniq: print(1) va print(2)");
    expect(started.slice(0, 2).sort()).toEqual([best, fast].sort());

    // aniq model belgilangan vaqtga ulgurmaydi — tez modelning matni olinadi
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_u: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        if (body.model === best) {
          await new Promise((_, rej) => (init.signal as AbortSignal).addEventListener("abort", () => rej(new Error("abort"))));
        }
        return reply({ ok: true, text: "tez: print(1)" });
      })
    );
    expect(await transcribeImageWithWorkersAi("AAAA", "image/png", 200)).toBe("tez: print(1)");
  });
});
