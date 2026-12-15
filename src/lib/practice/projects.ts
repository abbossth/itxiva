// Choraklik loyihalar: o'quvchi al-xorazmiy.uz → «Loyihalar» bo'limiga yuklaydigan tayyor loyiha fayllari (content/projects).
// Har sinfga bittadan; fayl /api/projects?id=… orqali faqat shu sinf o'quvchilariga va ustozlarga beriladi.

export const PROJECT_SITE = "https://al-xorazmiy.uz/loyihalar";

export interface QuarterProject {
  id: string;
  grade: number;
  title: string;
  /** content/projects ichidagi fayl */
  file: string;
  /** «Nimalar qildingiz?» maydoniga tavsiya etilgan matn */
  about: string;
  features: string[];
}

export const QUARTER_PROJECTS: QuarterProject[] = [
  {
    id: "minibankomat",
    grade: 8,
    title: "Mini Bankomat",
    file: "MiniBankomat.zip",
    about:
      "Flowgorithm'da mini bankomat dasturi: PIN kod tekshiruvi (3 ta urinish, keyin karta bloklanadi), balansni ko'rish, pul yechish (summa musbat, 1000 ga karrali va balansdan oshmasligi tekshiriladi), pul qo'yish va PIN kodni almashtirish. Ishlatilgan konstruksiyalar: Declare, Assign, Input, Output, While, Do, ichma-ich If va % (qoldiq).",
    features: ["PIN tekshiruvi — 3 ta urinish", "Balansni ko'rish", "Pul yechish va pul qo'yish", "PIN kodni almashtirish", "While, Do, ichma-ich If, %"],
  },
];

export function projectForGrade(grade: number | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.grade === grade) ?? null;
}

export function getProject(id: string | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.id === id) ?? null;
}
