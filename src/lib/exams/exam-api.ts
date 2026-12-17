"use client";

// Imtihon paytida serverga so'rovlar — /api/exams/act orqali (sayt yangilansa ham ishlaydi, Server Action emas)
type Res<T> = { success: boolean; error?: string; message?: string; data?: T };

export async function examAct<T = unknown>(op: "start" | "save" | "submit" | "violation", data: unknown): Promise<Res<T>> {
  const r = await fetch("/api/exams/act", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, data }), cache: "no-store", keepalive: op !== "submit" });
  const json = (await r.json().catch(() => null)) as Res<T> | null;
  if (!json) throw new Error("network");
  return json;
}
