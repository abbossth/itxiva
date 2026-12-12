import type { AnyBulkWriteOperation } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { ensureInit } from "@/lib/db/ensure-init";
import { PracticeMeta, PracticeQuestion, type IPracticeQuestion } from "@/lib/db/models/practice.model";
import { BANK, BANK_HASH } from "./bank";
import type { BankQuestion } from "./types";

// Kodda yozilgan savollar bankini bazaga ko'chirish:
//  - yangi savollar qo'shiladi;
//  - mentor o'zgartirmagan (edited=false) savollar matni yangilanadi;
//  - koddan olib tashlangan va mentor o'zgartirmagan savollar o'chirilmaydi, faqat nofaol qilinadi (statistika saqlanadi).
// Bank xeshi bazada saqlanadi: bank o'zgarmagan bo'lsa hech narsa yozilmaydi (har server nusxasida bir marta tekshiriladi).

const META_KEY = "bank-hash";

function toDoc(q: BankQuestion) {
  return {
    course: q.course,
    topic: q.topic,
    level: q.level,
    type: q.type,
    prompt: q.prompt,
    options: q.type === "choice" ? q.options ?? [] : [],
    correctIndex: 0,
    answers: q.type === "text" ? q.answers ?? [] : [],
    explanation: q.explanation,
    tip: q.tip ?? "",
  };
}

export async function syncPracticeBank(): Promise<{ upserted: number; modified: number; retired: number; skipped: boolean }> {
  await connectToDatabase();
  await ensureInit(PracticeQuestion, PracticeMeta);
  const meta = await PracticeMeta.findOne({ key: META_KEY }).lean();
  if (meta?.value === BANK_HASH) return { upserted: 0, modified: 0, retired: 0, skipped: true };

  // Mentor tahrir qilgan savollar umuman tegilmaydi
  const edited = new Set(
    (await PracticeQuestion.find({ edited: true, key: { $type: "string" } }).select("key").lean()).map((d) => d.key as string)
  );
  const ops: AnyBulkWriteOperation<IPracticeQuestion>[] = BANK.filter((q) => !edited.has(q.key)).map((q) => ({
    updateOne: {
      // Shu orada tahrirlangan savol filtrga tushmaydi; unique kalit indeksi takroriy qo'shishga yo'l qo'ymaydi
      filter: { key: q.key, edited: { $ne: true } },
      update: { $set: { ...toDoc(q), active: true }, $setOnInsert: { key: q.key, source: "bank", edited: false } },
      upsert: true,
    },
  }));
  let upserted = 0;
  let modified = 0;
  for (let i = 0; i < ops.length; i += 500) {
    try {
      const r = await PracticeQuestion.bulkWrite(ops.slice(i, i + 500), { ordered: false });
      upserted += r.upsertedCount;
      modified += r.modifiedCount;
    } catch (error) {
      // Tahrirlangan savol uchun upsert dublikat kalit xatosini beradi — bu kutilgan holat, qolganlari yozilgan
      const e = error as { code?: number; writeErrors?: { code?: number }[]; result?: { upsertedCount?: number; modifiedCount?: number } };
      const errs = e.writeErrors ?? [];
      if (!(e.code === 11000 || (errs.length > 0 && errs.every((w) => w.code === 11000)))) throw error;
      upserted += e.result?.upsertedCount ?? 0;
      modified += e.result?.modifiedCount ?? 0;
    }
  }
  const keys = BANK.map((q) => q.key);
  const retired = await PracticeQuestion.updateMany(
    { source: "bank", edited: { $ne: true }, active: true, key: { $nin: keys } },
    { $set: { active: false } }
  );
  await PracticeMeta.updateOne({ key: META_KEY }, { $set: { value: BANK_HASH } }, { upsert: true });
  return { upserted, modified, retired: retired.modifiedCount, skipped: false };
}

let pending: Promise<void> | null = null;
let doneHash: string | null = null;

/** Bank bazada ekanini ta'minlaydi (server nusxasi bo'yicha bir marta; xato bo'lsa keyingi so'rovda qayta urinadi) */
export async function ensurePracticeBank(): Promise<void> {
  if (doneHash === BANK_HASH) return;
  if (!pending) {
    pending = syncPracticeBank()
      .then(() => {
        doneHash = BANK_HASH;
      })
      .finally(() => {
        pending = null;
      });
  }
  await pending;
}

/** Testlar uchun: keshni tozalash */
export function resetPracticeBankCache() {
  doneHash = null;
  pending = null;
}
