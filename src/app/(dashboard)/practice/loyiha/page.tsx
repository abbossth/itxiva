import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckSquare, Download, ExternalLink, FileText } from "lucide-react";
import Link from "@/components/ui/link";
import { getCurrentUser } from "@/lib/auth/guards";
import { gradeOfGroup } from "@/lib/practice/sample-service";
import { PROJECT_SITE, QUARTER_PROJECTS, projectForGrade, type QuarterProject } from "@/lib/practice/projects";
import { CopyText } from "@/components/practice/project-guide";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Choraklik loyiha — ITXiva",
};

/** Choraklik loyihani al-xorazmiy.uz ga yuklash yo'riqnomasi; o'quvchi — o'z sinfining loyihasi, ustoz — hammasi */
export default async function QuarterProjectPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const mentor = user.role === "mentor";
  const own = mentor ? null : projectForGrade(await gradeOfGroup(user.groupId));
  const list = mentor ? QUARTER_PROJECTS : own ? [own] : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-16">
      <div className="flex items-center gap-3">
        <Link href="/practice" aria-label="Testlarga qaytish" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-wider text-rose-600">Imtihonga kirish sharti</p>
          <h1 className="text-lg font-black sm:text-xl">📦 Choraklik loyiha</h1>
        </div>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-rose-600 via-red-700 to-slate-900 p-5 text-white shadow-lg sm:p-6">
        <p className="text-lg font-black">Loyihani al-xorazmiy.uz saytiga yuklang!</p>
        <p className="mt-1 text-sm leading-relaxed text-white/90">
          Choraklik loyiha yuklanmasa va ustoz unga ball qo&apos;ymasa — <b>yakuniy imtihonni boshlay olmaysiz</b>. Loyiha reytingga ham qo&apos;shiladi (30 ball). Imtihondan oldin, kechiktirmasdan yuklang.
        </p>
        <a href={PROJECT_SITE} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-black text-rose-700 hover:bg-rose-50">
          al-xorazmiy.uz → Loyihalar <ExternalLink className="h-4 w-4" />
        </a>
      </section>

      {list.length === 0 && (
        <Card className="space-y-2 p-6 text-center">
          <p className="text-4xl">⏳</p>
          <p className="font-bold">Sinfingiz loyihasi tez orada shu yerda bo&apos;ladi</p>
          <p className="text-sm text-slate-500">Ustozingiz fayllarni joylagach, shu sahifada yuklab olasiz va yo&apos;riqnoma chiqadi.</p>
        </Card>
      )}

      {list.map((p) => (
        <section key={p.id} className="space-y-3">
          <ProjectCard p={p} mentor={mentor} />
          <Steps p={p} />
        </section>
      ))}
    </div>
  );
}

function ProjectCard({ p, mentor }: { p: QuarterProject; mentor: boolean }) {
  return (
    <Card className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl dark:bg-amber-500/15">{p.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            {p.grade}-sinf · {p.subtitle}
            {mentor ? "" : " · sizning sinfingiz"}
          </p>
          <h2 className="text-xl font-black leading-tight">{p.title}</h2>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`/api/projects?id=${p.id}`} download className="inline-flex h-11 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-black text-white hover:bg-teal-700">
          <Download className="h-4 w-4" /> {p.kind === "task" ? "Topshiriq to'plamini yuklab olish (ZIP)" : `${p.file} yuklab olish`}
        </a>
        {p.pdf && (
          <a href={`/api/projects?id=${p.id}&file=pdf`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800">
            <FileText className="h-4 w-4" /> Topshiriqni o&apos;qish (PDF)
          </a>
        )}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {p.features.map((f) => (
          <li key={f} className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {f}
          </li>
        ))}
      </ul>
      {p.about && (
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="mb-2 flex items-center gap-2">
            <p className="flex-1 text-xs font-bold text-slate-500">«Nimalar qildingiz?» maydoni uchun tayyor matn</p>
            <CopyText text={p.about} />
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{p.about}</p>
        </div>
      )}
      {p.kind === "task" && (
        <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          ⚠️ Bu — <b>topshiriq</b>: avval ishni o&apos;zingiz bajarasiz, keyin natijani yuklaysiz. Bo&apos;sh shablonni yuklash hisobga olinmaydi. Kod va dizayn o&apos;zingizniki bo&apos;lishi shart — bir xil ishlar ikkalasiga ham <b>0 ball</b>.
        </p>
      )}
    </Card>
  );
}

const SITE_LINK = (
  <a href={PROJECT_SITE} target="_blank" rel="noopener noreferrer" className="font-bold text-teal-700 underline dark:text-teal-400">
    al-xorazmiy.uz
  </a>
);

function Steps({ p }: { p: QuarterProject }) {
  const upload: ReactNode[] = [
    <>{SITE_LINK} saytiga o&apos;z login va parolingiz bilan kiring, chap menyudan <b>«Loyihalar»</b> bo&apos;limini oching va <b>«+ Yangi loyiha qo&apos;shish»</b>ni bosing.</>,
  ];
  const steps: ReactNode[] =
    p.kind === "ready"
      ? [
          <>Yuqoridagi tugma bilan loyiha faylini (<b>.zip</b>) yuklab oling. Uni ochish (arxivdan chiqarish) <b>shart emas</b>.</>,
          ...upload,
          <><b>Loyiha nomi</b>ga <b>{p.title}</b> deb yozing, <b>Turi</b> ro&apos;yxatidan loyihangizga mos turini tanlang.</>,
          <><b>«Nimalar qildingiz?»</b> maydoniga tavsif yozing — tayyor matnni yuqoridagi «Nusxalash» tugmasi bilan olishingiz mumkin.</>,
          <>GitHub va Demo link maydonlarini bo&apos;sh qoldiring. <b>«ZIP fayl»</b> qismida <b>«ZIP tanlash»</b>ni bosib, yuklab olgan faylingizni tanlang.</>,
        ]
      : [
          <>Topshiriq to&apos;plamini (ZIP) yuklab oling, arxivdan chiqaring va <b>TOPSHIRIQ.pdf</b> ni diqqat bilan o&apos;qing. Variantingiz — <b>jurnaldagi tartib raqamingiz</b> (15 dan kattasi qaytadan: 16 → 1).</>,
          <>Topshiriqni bajaring. GitHub&apos;da <b>public</b> repo oching (nomi: <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{p.repoName}</code>), har bosqichdan keyin commit qiling — kamida <b>5 ta commit</b>. <b>README.md</b> ni to&apos;ldiring.</>,
          <>{p.video} — Telegram yoki Google Drive&apos;ga joylab, havolasini oling.</>,
          ...upload,
          <><b>Loyiha nomi</b> va <b>Turi</b>ni kiriting. <b>«Nimalar qildingiz?»</b>ga o&apos;z so&apos;zingiz bilan yozing: variant raqamingiz, nima qildingiz, qaysi mavzular ishlatildi.</>,
          <><b>GitHub havolasi</b>ga repo havolangizni, <b>Demo link</b>ka video havolasini qo&apos;ying. Xohlasangiz, tayyor ishni <b>ZIP</b> (3 MB gacha) qilib ham yuklang.</>,
        ];
  steps.push(
    <>
      <span className="font-black text-rose-600 dark:text-rose-400">ENG MUHIMI:</span> pastdagi <b>«Choraklik loyiha sifatida belgilash»</b> katakchasini <CheckSquare className="inline h-4 w-4 text-rose-600" /> <b>belgilang</b>. Belgilanmasa, loyiha choraklik hisoblanmaydi va imtihonga kira olmaysiz.
    </>,
    <><b>«Yuborish»</b>ni bosing. Loyiha «Loyihalarim» ro&apos;yxatida paydo bo&apos;lsa — tayyor. Endi ustoz ball qo&apos;yishini kuting.</>
  );
  const key = steps.length - 2;
  return (
    <Card className="p-4 sm:p-5">
      <h3 className="mb-3 font-black">Qanday topshirish kerak — qadamma-qadam</h3>
      <ol className="space-y-3 text-sm leading-relaxed">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black", i === key ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200")}>{i + 1}</span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
