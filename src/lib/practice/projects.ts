// Choraklik loyihalar: o'quvchi al-xorazmiy.uz → «Loyihalar» bo'limiga yuklaydigan ish (fayllar — content/projects).
// "ready" — tayyor loyiha, o'zi yuklanadi (8-sinf); "task" — topshiriq to'plami: o'quvchi bajaradi, GitHub repo va video
// tayyorlaydi, keyin yuklaydi (9, 11-sinf). Fayl /api/projects?id=…[&file=pdf] orqali faqat shu sinf o'quvchilariga va ustozlarga.

export const PROJECT_SITE = "https://al-xorazmiy.uz/loyihalar";

export interface QuarterProject {
  id: string;
  grade: number;
  kind: "ready" | "task";
  emoji: string;
  title: string;
  /** Kartadagi qisqa yozuv: yo'nalish / dastur */
  subtitle: string;
  /** content/projects ichidagi ZIP */
  file: string;
  /** Topshiriq PDF'i (content/projects) — telefonda ham o'qish uchun */
  pdf?: string;
  /** «ready»: «Nimalar qildingiz?» uchun tayyor matn */
  about?: string;
  /** «task»: GitHub repo nomi namunasi */
  repoName?: string;
  /** «task»: video talabi */
  video?: string;
  features: string[];
}

export const QUARTER_PROJECTS: QuarterProject[] = [
  {
    id: "minibankomat",
    grade: 8,
    kind: "ready",
    emoji: "🏧",
    title: "Mini Bankomat",
    subtitle: "Flowgorithm loyihasi",
    file: "MiniBankomat.zip",
    about:
      "Flowgorithm'da mini bankomat dasturi: PIN kod tekshiruvi (3 ta urinish, keyin karta bloklanadi), balansni ko'rish, pul yechish (summa musbat, 1000 ga karrali va balansdan oshmasligi tekshiriladi), pul qo'yish va PIN kodni almashtirish. Ishlatilgan konstruksiyalar: Declare, Assign, Input, Output, While, Do, ichma-ich If va % (qoldiq).",
    features: ["PIN tekshiruvi — 3 ta urinish", "Balansni ko'rish", "Pul yechish va pul qo'yish", "PIN kodni almashtirish", "While, Do, ichma-ich If, %"],
  },
  {
    id: "minibank",
    grade: 9,
    kind: "task",
    emoji: "🏦",
    title: "MiniBank — Python OOP konsol bankomati",
    subtitle: "Python back-end · topshiriq to'plami",
    file: "9-sinf_1-chorak_MiniBank_loyiha.zip",
    pdf: "minibank-topshiriq.pdf",
    repoName: "minibank-ism-familiya",
    video: "1–2 daqiqalik video: dasturni ishlatib ko'rsating va individual variantingizni tushuntiring",
    features: ["Tayyor skelet: # TODO o'rniga kod yozasiz", "tekshir.py → 6/6", "Hisob va Bank klasslari, inkapsulyatsiya", "data/bank.json ga saqlash", "Individual variant (jurnal raqami)", "Baholash — 40 ball"],
  },
  {
    id: "ux-chorak1",
    grade: 11,
    kind: "task",
    emoji: "📱",
    title: "Mobil ilova: UX tadqiqot, UI kit va interaktiv prototip",
    subtitle: "UX/UI dizayn · topshiriq to'plami",
    file: "11-sinf_1-chorak_UX-UI_loyiha.zip",
    pdf: "ux-topshiriq.pdf",
    repoName: "ux-chorak1-ism-familiya",
    video: "2–3 daqiqalik video taqdimot: muammo → tadqiqot xulosasi → persona → prototipni bosib ko'rsatish",
    features: ["8 ta hujjat shabloni (docs/)", "Tadqiqot, persona, CJM, user flow", "Figma: wireframe, UI kit, hi-fi prototip", "Usability test va Nielsen auditi", "Variant — jurnal raqami bo'yicha ilova", "Baholash — 40 ball"],
  },
];

export function projectForGrade(grade: number | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.grade === grade) ?? null;
}

export function getProject(id: string | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.id === id) ?? null;
}
