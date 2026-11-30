// Bepul (Workers AI Free) ochiq kodli modellar — sifati bo'yicha navbat. Biri o'chirilsa (410) yoki pullik bo'lib
// qolsa (403), keyingisi ishlatiladi. Sayt server'i ham, realtime worker (/ai/probe) ham shu ro'yxatdan foydalanadi.
export const WORKERS_AI_MODELS = [
  "@cf/openai/gpt-oss-120b",
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/qwen/qwen3.8-27b",
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/zai-org/glm-4.7-flash",
  "@cf/openai/gpt-oss-20b",
];

/** Rasmni o'qiydigan (vision) bepul modellar: rasmdagi kod/matnni aynan ko'chiradi. Sinovda Qwen 3.8 kodni harfma-harf
 * to'g'ri ko'chirdi va mantiqiy xatoni ham topdi; Llama 4 Scout — zaxira */
/** Rasm o'qish: birinchi ikkitasi parallel ishlaydi — qwen aniqroq (~50 s), mistral tez (~7 s, ba'zan qator tushirib qoldiradi) */
export const WORKERS_AI_VISION_MODELS = ["@cf/qwen/qwen3.8-27b", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-4-scout-17b-16e-instruct"];

/** JSON sxemani (response_format: json_schema) qo'llab-quvvatlaydigan modellar */
export const WORKERS_AI_JSON_SCHEMA_MODELS = new Set(["@cf/meta/llama-3.3-70b-instruct-fp8-fast"]);
