import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth/guards";
import { isSampleId, samplesForGrade, sampleTitle, getSample } from "@/lib/practice/samples";
import { gradeOfGroup } from "@/lib/practice/sample-service";

// Namuna test PDF'i (content/samples): ustoz — javob kaliti bilan to'liq nusxa (istalgan sinf),
// o'quvchi — faqat o'z sinfiniki va javob kaliti sahifasisiz. /api/samples?id=s8-cs[&download=1]
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const user = await getCurrentUser();
  if (!user) return new Response("Tizimga kiring", { status: 401 });
  if (!isSampleId(id)) return new Response("Topilmadi", { status: 404 });
  const mentor = user.role === "mentor";
  if (!mentor && !samplesForGrade(await gradeOfGroup(user.groupId)).some((s) => s.id === id)) return new Response("Bu fayl sizning sinfingiz uchun emas", { status: 403 });
  const file = path.join(process.cwd(), "content", "samples", `${id}${mentor ? "" : ".student"}.pdf`);
  const body = await readFile(file);
  const s = getSample(id);
  const name = `Namuna_${s.grade}-sinf_${s.subject.replace(/[^A-Za-z0-9]+/g, "_")}${mentor ? "_kalit_bilan" : ""}.pdf`;
  const download = url.searchParams.get("download") === "1";
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(`${sampleTitle(s)}.pdf`)}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
