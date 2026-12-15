import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth/guards";
import { getProject, projectForGrade } from "@/lib/practice/projects";
import { gradeOfGroup } from "@/lib/practice/sample-service";

// Choraklik loyiha fayli (content/projects): ustoz — istalganini, o'quvchi — faqat o'z sinfinikini. /api/projects?id=minibankomat[&file=pdf]
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const user = await getCurrentUser();
  if (!user) return new Response("Tizimga kiring", { status: 401 });
  const project = getProject(id);
  if (!project) return new Response("Topilmadi", { status: 404 });
  if (user.role !== "mentor" && projectForGrade(await gradeOfGroup(user.groupId))?.id !== project.id) {
    return new Response("Bu loyiha sizning sinfingiz uchun emas", { status: 403 });
  }
  // &file=pdf — topshiriq PDF'i (brauzerda ochiladi), aks holda ZIP
  const pdf = url.searchParams.get("file") === "pdf";
  if (pdf && !project.pdf) return new Response("Topilmadi", { status: 404 });
  const name = pdf ? project.pdf! : project.file;
  const body = await readFile(path.join(process.cwd(), "content", "projects", name));
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "application/zip",
      "Content-Disposition": `${pdf ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
