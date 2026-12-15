// Choraklik loyihalar: o'quvchi al-xorazmiy.uz → «Loyihalar» bo'limiga yuklaydigan ish (fayllar — content/projects).
// "ready" — tayyor loyiha, ZIP o'zi yuklanadi (8, 9, 11-sinf); "task" — topshiriq to'plami: o'quvchi bajaradi, GitHub repo
// va video tayyorlaydi, keyin yuklaydi. Fayl /api/projects?id=…[&file=pdf] orqali faqat shu sinf o'quvchilariga va ustozlarga.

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
    kind: "ready",
    emoji: "🏦",
    title: "MiniBank",
    subtitle: "Python OOP konsol bankomati",
    file: "MiniBank.zip",
    about:
      "Python'da OOP asosidagi konsol bankomati. Hisob va Bank klasslari: yashirin balans va PIN (inkapsulyatsiya), @property, @staticmethod, @classmethod, __str__ va __len__. Imkoniyatlar: hisob ochish, PIN bilan kirish (3 marta xato bo'lsa karta bloklanadi), balans, pul qo'yish va yechish, o'tkazma, tarix, PIN almashtirish, data/bank.json faylga saqlash, noto'g'ri kiritishlarni try/except bilan ushlash. «Qo'shimcha xizmatlar» menyusida 15 ta individual variant bor: valyuta, omonat va kredit kalkulyatori, chek, kommunal va telefon to'lovlari, statistika va boshqalar. tekshir.py natijasi — 6/6.",
    features: ["Hisob va Bank klasslari, inkapsulyatsiya", "PIN — 3 ta urinish, bloklash", "Pul qo'yish, yechish, o'tkazma, tarix", "data/bank.json ga saqlash", "15 ta individual variant", "tekshir.py → 6/6", "README va skrinshotlar"],
  },
  {
    id: "xivagid",
    grade: 11,
    kind: "ready",
    emoji: "📱",
    title: "XivaGid",
    subtitle: "UX tadqiqot va mobil prototip",
    file: "XivaGid_UX.zip",
    about:
      "XivaGid — Xiva bo'yicha turistik gid mobil ilovasi uchun UX tadqiqot va interaktiv prototip. Ishga muammo bayoni va maqsadlar, 5 ta intervyu, 18 javobli so'rovnoma va kuzatish kiradi. Tadqiqot asosida 2 ta persona va empatiya xaritasi, 9 ta user story, Customer Journey Map va 2 ta user flow tuzilgan. UI kit: WCAG AA kontrastli ranglar, tipografiya, 8-pt grid va komponentlar. 9 ta ekranli bosiladigan hi-fi prototip (marshrut, audio gid, QR chipta) prototip/index.html faylida. Oxirida 3 kishi bilan usability test va Nielsen'ning 10 evristikasi bo'yicha audit o'tkazilgan.",
    features: ["Tadqiqot: 5 intervyu, 18 javob", "2 persona, CJM, user flow", "9 ta user story", "UI kit — WCAG AA", "9 ekranli hi-fi prototip", "Usability test va Nielsen auditi"],
  },  {
    id: "xivagid-10",
    grade: 10,
    kind: "ready",
    emoji: "📱",
    title: "XivaGid",
    subtitle: "UX tadqiqot va mobil prototip",
    file: "XivaGid_UX.zip",
    about:
      "XivaGid — Xiva bo'yicha turistik gid mobil ilovasi uchun UX tadqiqot va interaktiv prototip. Ishga muammo bayoni va maqsadlar, 5 ta intervyu, 18 javobli so'rovnoma va kuzatish kiradi. Tadqiqot asosida 2 ta persona va empatiya xaritasi, 9 ta user story, Customer Journey Map va 2 ta user flow tuzilgan. UI kit: WCAG AA kontrastli ranglar, tipografiya, 8-pt grid va komponentlar. 9 ta ekranli bosiladigan hi-fi prototip (marshrut, audio gid, QR chipta) prototip/index.html faylida. Oxirida 3 kishi bilan usability test va Nielsen'ning 10 evristikasi bo'yicha audit o'tkazilgan.",
    features: ["Tadqiqot: 5 intervyu, 18 javob", "2 persona, CJM, user flow", "9 ta user story", "UI kit — WCAG AA", "9 ekranli hi-fi prototip", "Usability test va Nielsen auditi"],
  },
];

export function projectForGrade(grade: number | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.grade === grade) ?? null;
}

export function getProject(id: string | null | undefined): QuarterProject | null {
  return QUARTER_PROJECTS.find((p) => p.id === id) ?? null;
}
