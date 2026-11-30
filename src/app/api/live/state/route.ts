import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { getLivePlayerStateAction } from "@/actions/live-game.actions";
import { recordStateRequest } from "@/lib/live-game/diag";

// O'quvchi ekranining holat so'rovi (har ~1,5 s). Server action emas, oddiy GET:
// - brauzer server action'larni navbat bilan yuboradi — sekin internetda so'rovlar to'planib, javob tugmasi ham kutib qolardi;
// - deploydan keyin eski sahifa ham ishlayveradi.
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // Sessiya tugagan bo'lsa — redirect emas, 401: ekran buni "internet sust" deb o'ylamay, login sahifasiga o'tkazadi
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || user.role !== "student") {
    return NextResponse.json({ success: false, error: "Qayta kiring" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const t0 = Date.now();
  const res = await getLivePlayerStateAction(req.nextUrl.searchParams.get("gameId") ?? "");
  recordStateRequest(Date.now() - t0);
  return NextResponse.json(res, { headers: { "Cache-Control": "no-store" } });
}
