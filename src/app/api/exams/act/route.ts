import { NextRequest, NextResponse } from "next/server";
import { recordExamViolationAction, saveExamDraftAction, startExamAttemptAction, submitExamAction } from "@/actions/exam.actions";

// Imtihon paytidagi so'rovlar (qoralama saqlash, topshirish, qoidabuzarlik) — oddiy API orqali.
// Sabab: Server Action identifikatorlari har yangi versiyada (deploy) o'zgaradi va imtihon ochiq turgan
// eski sahifadan kelgan so'rov «Failed to find Server Action» bilan rad etilardi. Bu yo'l versiyaga bog'liq emas —
// imtihon o'rtasida sayt yangilansa ham javoblar saqlanadi va topshiriladi.
export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  let body: { op?: unknown; data?: unknown };
  try {
    body = (await req.json()) as { op?: unknown; data?: unknown };
  } catch {
    return NextResponse.json({ success: false, error: "Noto'g'ri so'rov" }, { status: 400, headers: NO_STORE });
  }
  const ops: Record<string, (d: unknown) => Promise<unknown>> = {
    start: (d) => startExamAttemptAction(String(d ?? "")),
    save: saveExamDraftAction,
    submit: submitExamAction,
    violation: recordExamViolationAction,
  };
  const run = typeof body.op === "string" && Object.hasOwn(ops, body.op) ? ops[body.op] : null;
  if (!run) return NextResponse.json({ success: false, error: "Noto'g'ri so'rov" }, { status: 400, headers: NO_STORE });
  try {
    return NextResponse.json(await run(body.data), { headers: NO_STORE });
  } catch (e) {
    // requireStudent() tizimga kirmaganlarni yo'naltiradi (redirect) — API'da 401
    const digest = (e as { digest?: string })?.digest ?? "";
    if (digest.startsWith("NEXT_REDIRECT")) return NextResponse.json({ success: false, error: "Tizimga qayta kiring" }, { status: 401, headers: NO_STORE });
    console.error("Exam act error:", e);
    return NextResponse.json({ success: false, error: "Server xatosi — qayta urinib ko'ring" }, { status: 500, headers: NO_STORE });
  }
}
