import { classify, distinct, pairQuestions, sample, topic, type Pair } from "./helpers";

// 10–11-sinf · UI/UX (qo'shimcha, 1): strategiya, UCD, tamoyillar, user journey, tadqiqot, persona, story, CJM.
// Ko'p savollar «vaziyat → tushuncha» ko'rinishida: o'quvchi atamani yodlamay, uni qo'llay olishi kerak.

export const strategyMore = topic("ux10", "strategy", (t, rand) => {
  // Konversiya
  const conv: [number, number][] = [[2000, 50], [5000, 150], [1000, 35], [8000, 200], [400, 22], [12000, 360], [2500, 125], [600, 9]];
  for (const [v, b] of conv) {
    const r = (b / v) * 100;
    const rs = Number.isInteger(r) ? String(r) : r.toFixed(1);
    t.c(2, `Saytga ${v} kishi kirdi, ${b} kishi xarid qildi. Konversiya necha foiz?`, distinct(`${rs}%`, [`${((v / b)).toFixed(0)}%`, `${(r * 10).toFixed(0)}%`, `${b}%`], () => `${(r + 1).toFixed(1)}%`), `Konversiya = ${b} / ${v} × 100% = ${rs}%.`, "Konversiya = maqsadli amal / tashriflar × 100%.");
  }
  // A/B test
  const ab: [number, number, number, number][] = [[1000, 40, 1000, 55], [2000, 90, 2000, 70], [500, 25, 800, 32], [1200, 36, 1500, 60], [3000, 150, 2000, 80]];
  for (const [va, ca, vb, cb] of ab) {
    const ra = (ca / va) * 100;
    const rb = (cb / vb) * 100;
    const win = rb > ra ? "B" : "A";
    t.c(3, `A/B test: A variantini ${va} kishi ko'rib ${ca} tasi ro'yxatdan o'tdi; B ni ${vb} kishi ko'rib ${cb} tasi. Qaysi biri yaxshiroq?`, [`${win} — konversiyasi yuqori`, `${win === "A" ? "B" : "A"} — konversiyasi yuqori`, cb > ca ? "B — chunki ro'yxatdan o'tganlar soni ko'p" : "A — chunki ro'yxatdan o'tganlar soni ko'p", "Farqi yo'q"].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4) as [string, string, string], `Sonni emas, foizni solishtiramiz: A = ${ra.toFixed(1)}%, B = ${rb.toFixed(1)}%. ${win} yaxshiroq.`, "Turli hajmdagi guruhlarni faqat foiz bilan solishtirish mumkin.");
  }
  const kpi: Pair[] = [
    { a: "Konversiya", b: "tashrif buyuruvchilarning maqsadli amalni bajargan ulushi" },
    { a: "Retention", b: "foydalanuvchilarning mahsulotga qaytib kelish darajasi" },
    { a: "NPS", b: "«Do'stingizga tavsiya qilasizmi?» (0–10) savoli asosidagi sodiqlik ko'rsatkichi" },
    { a: "Vazifani bajarish vaqti", b: "foydalanuvchi maqsadga necha soniyada erishishi" },
    { a: "Bounce rate", b: "sahifani hech narsa qilmay tark etganlar ulushi" },
    { a: "Churn", b: "mahsulotdan voz kechgan (ketgan) mijozlar ulushi" },
  ];
  pairQuestions(t, rand, kpi, { fwd: (p) => `«${p.a}» ko'rsatkichi nimani o'lchaydi?`, back: (p) => `Qaysi ko'rsatkich: ${p.b}?`, levels: [2, 2] });
  t.c(1, "UX va UI farqi qaysi javobda to'g'ri?", ["UX — butun tajriba (qulaylik, his), UI — ko'rinadigan interfeys", "UX — faqat ranglar, UI — faqat kod", "Ikkalasi bir narsa", "UI — tadqiqot, UX — tugmalar"], "UI — ekrandagi tugma, rang, shrift; UX — foydalanuvchining butun yo'li va hissi.");
  t.c(2, "Yaxshi UX biznesga qanday foyda keltiradi?", ["Konversiya oshadi va qo'llab-quvvatlashga murojaat kamayadi", "Sayt og'irroq bo'ladi", "Reklama keraksiz bo'ladi", "Dasturchilar kerak bo'lmaydi"], "Qulay mahsulotda xatolar va savollar kam — xarajat kamayadi, sotuv oshadi.");
  t.c(3, "Onlayn do'konda xaridni yakunlaganlar kam. Qaysi UX o'zgarishi biznes maqsadiga eng bog'liq?", ["To'lov qadamlarini 5 tadan 2 taga qisqartirish va natijani konversiya bilan o'lchash", "Logotipni kattalashtirish", "Fon rangini almashtirish", "Sahifaga ko'proq animatsiya qo'shish"], "UX qarori aniq muammoga yo'naltirilishi va KPI bilan o'lchanishi kerak.");
  t.c(3, "NPS da 9–10 baho berganlar qanday ataladi?", ["Promouterlar (targ'ibotchilar)", "Detraktorlar", "Passivlar", "Lidlar"], "9–10 — promouterlar, 7–8 — passivlar, 0–6 — detraktorlar. NPS = promouterlar% − detraktorlar%.");
  t.w(2, "Ikki variantni turli foydalanuvchilarga ko'rsatib solishtirish usuli (masalan: X/Y test).", ["A/B test", "A/B", "AB test"], "A/B test — ma'lumotga asoslangan qaror.");
  t.w(3, "Promouterlar 50%, detraktorlar 20%. NPS nechaga teng? (son)", ["30"], "NPS = 50 − 20 = 30.");
});

export const ucdMore = topic("ux10", "ucd", (t, rand) => {
  const stages = ["Empathize", "Define", "Ideate", "Prototype", "Test"];
  classify(t, rand, 2, (x) => `Design Thinking: «${x}» — qaysi bosqich?`, stages, [
    ["O'quvchilar bilan suhbatlashib, ular uyga vazifani qanday topshirishini kuzatish", "Empathize", "Foydalanuvchini tushunish, uning o'rniga o'zini qo'yish — Empathize."],
    ["Intervyu yozuvlarini o'qib, foydalanuvchi his-tuyg'ularini yozib chiqish", "Empathize", "Ma'lumot to'plash va empatiya — Empathize."],
    ["«O'quvchilar muddatni unutib qo'yadi, chunki eslatma yo'q» degan muammo bayonini yozish", "Define", "Muammoni aniq shakllantirish — Define."],
    ["«Qanday qilib … ?» (How might we) savolini tuzish", "Define", "HMW savoli muammoni aniqlash bosqichida tuziladi."],
    ["Jamoa bilan 15 daqiqada 40 ta g'oya yozish (brainstorm)", "Ideate", "Ko'p g'oya yaratish — Ideate."],
    ["Crazy 8s: 8 daqiqada 8 ta eskiz chizish", "Ideate", "Tez g'oya generatsiyasi — Ideate."],
    ["Qog'ozda ilova ekranlarini chizib, ularni bir-biriga bog'lash", "Prototype", "Sinash uchun namuna yasash — Prototype."],
    ["Figma'da bosiladigan maket yasash", "Prototype", "Interaktiv namuna — Prototype."],
    ["5 ta o'quvchiga maketni berib, qayerda qiynalishini kuzatish", "Test", "Prototipni real foydalanuvchida sinash — Test."],
    ["Sinov natijasiga ko'ra qaysi ekran tushunarsizligini yozib olish", "Test", "Sinov xulosalari — Test bosqichi; keyin iteratsiya."],
  ], "Empathize → Define → Ideate → Prototype → Test.");
  const order = [["Empathize", "Define"], ["Define", "Ideate"], ["Ideate", "Prototype"], ["Prototype", "Test"]];
  for (const [a, b] of order) t.c(1, `Design Thinking'da «${a}» dan keyin qaysi bosqich keladi?`, [b, ...stages.filter((s) => s !== b && s !== a).slice(0, 3)] as [string, string, string, string], `Tartib: ${stages.join(" → ")}.`);
  t.c(1, "UCD ning asosiy g'oyasi nima?", ["Har bosqichda foydalanuvchi ehtiyojini markazga qo'yish", "Dizaynerning didini birinchi o'ringa qo'yish", "Faqat biznes talablarini bajarish", "Eng arzon yechimni tanlash"], "User-Centered Design — foydalanuvchiga yo'naltirilgan dizayn.");
  t.c(2, "Iteratsiya nima?", ["Sinov natijasiga qarab dizaynni qayta-qayta yaxshilash", "Dizaynni bir marta chizib tugatish", "Faqat rangni o'zgartirish", "Loyihani bekor qilish"], "UCD — doira: sinab, o'rganib, yaxshilab, yana sinash.");
  t.c(2, "FigJam asosan nima uchun ishlatiladi?", ["Jamoa bilan g'oya, diagramma va stikerlar ustida ishlash", "Video montaj", "Kod yozish", "Ma'lumotlar bazasi"], "FigJam — Figma'ning onlayn doskasi (whiteboard).");
  t.c(3, "Prototip sinovida 5 kishidan 4 tasi «Yuborish» tugmasini topa olmadi. UCD bo'yicha keyingi qadam?", ["Tugma joyi/ko'rinishini o'zgartirib, yana sinash", "Foydalanuvchilarni «e'tiborsiz» deb hisoblash", "Loyihani shundayicha chiqarish", "Tugmani olib tashlash"], "Muammo — dizaynda; o'zgartirib qayta sinaladi (iteratsiya).");
  t.c(3, "Qaysi yondashuv UCD ga ZID?", ["«Foydalanuvchi bilan gaplashish shart emas, men nima kerakligini bilaman»", "Har prototipni foydalanuvchida sinash", "Kontekstni o'rganish", "Natijaga qarab qayta ishlash"], "UCD taxminga emas, foydalanuvchi bilan ishlashga tayanadi.");
  t.w(2, "«How might we…?» savolining o'zbekcha tarjimasi boshlanishi (2 so'z: «Qanday …»).", ["qanday qilib", "qanday qilib?"], "«Qanday qilib … ?» — muammoni imkoniyatga aylantiradi.");
});

const HEURISTICS: Pair[] = [
  { a: "Tizim holati ko'rinishi", b: "fayl yuklanayotganda progress-bar va «72%» ko'rsatiladi" },
  { a: "Real dunyo tili", b: "«Savat» belgisi va «Xaridni rasmiylashtirish» kabi tanish so'zlar" },
  { a: "Foydalanuvchi nazorati va erkinligi", b: "xat yuborilgach 5 soniya «Bekor qilish» tugmasi chiqadi" },
  { a: "Izchillik va standartlar", b: "barcha sahifalarda «Saqlash» tugmasi bir xil rang va joyda" },
  { a: "Xatoning oldini olish", b: "o'tgan sana kalendarda tanlab bo'lmaydigan qilib o'chirilgan" },
  { a: "Eslab qolish emas — tanib olish", b: "qidiruvda oxirgi so'rovlar ro'yxati ko'rsatiladi" },
  { a: "Moslashuvchanlik va samaradorlik", b: "tajribali foydalanuvchi Ctrl+K bilan tez qidiradi" },
  { a: "Estetik va minimalistik dizayn", b: "kirish sahifasida faqat login, parol va bitta tugma qoldirilgan" },
  { a: "Xatoni tanish va tuzatishga yordam", b: "«Parol kamida 8 belgi bo'lishi kerak» degan aniq xabar" },
  { a: "Yordam va hujjatlar", b: "murakkab sozlama yonida «?» belgisi va qisqa yo'riqnoma" },
];

export const principlesMore = topic("ux10", "principles", (t, rand) => {
  pairQuestions(t, rand, HEURISTICS, {
    back: (p) => `Nielsen evristikasi: ${p.b}. Bu qaysi tamoyil?`,
    fwd: (p) => `«${p.a}» evristikasiga qaysi misol mos?`,
    levels: [2, 3],
    tip: "Nielsenning 10 evristikasi — interfeysni tez baholash ro'yxati.",
  });
  // Kontrast
  const ratios: [number, "oddiy" | "katta"][] = [[2.8, "oddiy"], [4.6, "oddiy"], [3.2, "katta"], [3.2, "oddiy"], [7.1, "oddiy"], [2.5, "katta"], [4.5, "oddiy"], [4.4, "oddiy"]];
  for (const [r, kind] of ratios) {
    const need = kind === "oddiy" ? 4.5 : 3;
    const ok = r >= need;
    t.c(3, `Kontrast ${r}:1, ${kind} matn uchun. WCAG AA talabiga javob beradimi?`, [ok ? "Ha" : "Yo'q", ok ? "Yo'q" : "Ha", "Faqat qorong'i rejimda", "Kontrast ahamiyatsiz"], `WCAG AA: ${kind} matn uchun kamida ${need}:1. ${r} ${ok ? "≥" : "<"} ${need} — ${ok ? "javob beradi" : "javob bermaydi"}.`, "Oddiy matn 4.5:1, katta matn 3:1.");
  }
  classify(t, rand, 2, (x) => `«${x}» — qaysi tamoyilga tegishli?`, ["Usability", "Accessibility", "Simplicity"], [
    ["Rasmga ekran o'quvchi uchun alt matn yozish", "Accessibility", "Ko'rish qobiliyati cheklanganlar uchun — accessibility."],
    ["Saytni faqat klaviatura (Tab) bilan boshqarish mumkinligi", "Accessibility", "Sichqoncha ishlata olmaydiganlar uchun — accessibility."],
    ["Videoga subtitr qo'shish", "Accessibility", "Eshitish qobiliyati cheklanganlar uchun — accessibility."],
    ["Yangi foydalanuvchi ilovani 2 daqiqada o'rganib olishi", "Usability", "O'rganish osonligi — usability mezoni."],
    ["Buyurtma berish 6 qadamdan 3 qadamga tushirilgani", "Usability", "Samaradorlik — usability."],
    ["Sahifadagi 12 ta tugmadan faqat 3 ta asosiysi qoldirilgani", "Simplicity", "Ortiqchani olib tashlash — simplicity."],
    ["Bosh sahifada faqat bitta asosiy harakatga chaqiriq (CTA)", "Simplicity", "Asosiy vazifaga e'tibor — simplicity."],
    ["Xatolar sonining kamligi va ularni oson tuzatish", "Usability", "Xatolar kamligi — usability'ning 5 mezonidan biri."],
  ]);
  t.c(1, "Accessibility qisqacha qanday yoziladi?", ["a11y", "acc", "ax", "a-y"], "a + 11 ta harf + y = a11y.");
  t.c(2, "Holatni bildirishda nega faqat rangga tayanmaslik kerak?", ["Rang ko'rlik bo'lgan foydalanuvchi farqni sezmasligi mumkin", "Ranglar qimmat", "Brauzer rangni ko'rsatmaydi", "Rang faqat chop etishda ishlaydi"], "Rang + belgi/matn: ✔ «To'landi», ✖ «Xato».");
  t.w(2, "WCAG AA bo'yicha oddiy matn uchun minimal kontrast (masalan: 3:1).", ["4.5:1", "4.5"], "Oddiy matn — 4.5:1, katta matn — 3:1.");
});

export const journeyMore = topic("ux10", "journey", (t, rand) => {
  classify(t, rand, 2, (x) => `Taksi ilovasi yo'lida «${x}» — bu nima?`, ["Aloqa nuqtasi (touchpoint)", "Og'riqli nuqta (pain point)", "Imkoniyat (opportunity)", "Maqsad"], [
    ["Push-bildirishnoma «Haydovchi yetib keldi»", "Aloqa nuqtasi (touchpoint)", "Foydalanuvchi brend bilan uchrashadigan joy — touchpoint."],
    ["Qo'llab-quvvatlash xizmatiga qo'ng'iroq", "Aloqa nuqtasi (touchpoint)", "Call-markaz ham aloqa nuqtasi."],
    ["Ilova do'konidagi sahifa va sharhlar", "Aloqa nuqtasi (touchpoint)", "Yuklashdan oldingi uchrashuv joyi — touchpoint."],
    ["Narx oxirida kutilganidan 2 baravar qimmat chiqishi", "Og'riqli nuqta (pain point)", "Foydalanuvchi asabiylashadigan joy — pain point."],
    ["Haydovchi qayerdaligi xaritada noto'g'ri ko'rsatilishi", "Og'riqli nuqta (pain point)", "Chalkashtiradigan joy — pain point."],
    ["Karta qo'shishda 3 marta SMS kod so'ralishi", "Og'riqli nuqta (pain point)", "Ortiqcha qadamlar — pain point."],
    ["Narxni buyurtmadan oldin aniq ko'rsatish", "Imkoniyat (opportunity)", "Og'riqli nuqtani yechish g'oyasi — imkoniyat."],
    ["Uy va ish manzilini bir bosishda tanlash", "Imkoniyat (opportunity)", "Yo'lni qisqartiruvchi g'oya — imkoniyat."],
    ["Belgilangan vaqtda manzilga yetib borish", "Maqsad", "Foydalanuvchi aynan shunga erishmoqchi — maqsad."],
  ], "Touchpoint — uchrashuv joyi; pain point — qiynalish; opportunity — yaxshilash g'oyasi.");
  const steps = ["Persona", "Maqsad", "Bosqichlar", "Harakatlar", "His-tuyg'ular", "Muammolar", "Imkoniyatlar"];
  for (let i = 0; i < steps.length - 1; i++) {
    t.c(2, `User journey chizishda «${steps[i]}» dan keyin nima keladi?`, [steps[i + 1], ...sample(rand, steps.filter((s, j) => j !== i + 1 && j !== i), 3)] as [string, string, string, string], `Tartib: ${steps.join(" → ")}.`);
  }
  t.c(1, "User journey nima?", ["Foydalanuvchi maqsadiga erishguncha bosib o'tadigan bosqichlar ketma-ketligi", "Saytning ranglar sxemasi", "Dasturchining ish rejasi", "Ilovaning kodi"], "Journey — yo'l: boshidan maqsadgacha.");
  t.c(3, "User journey'ni chizishdan asosiy maqsad nima?", ["Og'riqli nuqtalarni topib, yo'lni qisqartirish va yengillashtirish", "Chiroyli rasm yasash", "Kod hajmini oshirish", "Reklama joylash"], "Journey — muammolarni ko'rish va yechish vositasi.");
  t.c(3, "Bitta foydalanuvchining kafeda qahva buyurtma qilish yo'lida nechta touchpoint bo'lishi mumkin?", ["Bir nechta: Instagram post, menyu, kassir, chek, ilova", "Faqat bitta — kassa", "Hech qancha", "Faqat sayt"], "Har bir uchrashuv joyi — alohida touchpoint.");
  t.w(2, "Foydalanuvchi qiynaladigan joy inglizcha qanday ataladi? (2 so'z)", ["pain point", "painpoint"], "Pain point — og'riqli nuqta.");
});

export const researchMore = topic("ux10", "research", (t, rand) => {
  classify(t, rand, 2, (x) => `«${x}» — qaysi turdagi tadqiqot?`, ["Sifat (qualitative)", "Miqdoriy (quantitative)"].concat(["Prototiplash (tadqiqot emas)", "Vizual dizayn (tadqiqot emas)"]), [
    ["8 ta o'quvchi bilan 30 daqiqalik intervyu", "Sifat (qualitative)", "«Nega?» ga javob beradi — sifat usuli."],
    ["Foydalanuvchini ilovadan foydalanayotganda kuzatish", "Sifat (qualitative)", "Xatti-harakat sabablarini ko'rish — sifat."],
    ["5 kishi bilan usability test", "Sifat (qualitative)", "Kam odam, chuqur tahlil — sifat."],
    ["600 kishiga Google Forms so'rovnomasi", "Miqdoriy (quantitative)", "Ko'p odam, raqamlar — miqdoriy."],
    ["Google Analytics'da sahifaga kirishlar soni", "Miqdoriy (quantitative)", "«Qancha?» — miqdoriy."],
    ["Ikki tugma variantini 10 000 kishida A/B test qilish", "Miqdoriy (quantitative)", "Statistik solishtiruv — miqdoriy."],
    ["Issiqlik xaritasi (heatmap)da bosishlar soni", "Miqdoriy (quantitative)", "Bosishlar statistikasi — miqdoriy."],
    ["Fokus-guruh muhokamasi", "Sifat (qualitative)", "Fikr va his-tuyg'ular — sifat."],
  ], "Sifat — «nega?», miqdoriy — «qancha?».");
  classify(t, rand, 3, (x) => `Intervyu savoli: «${x}». Bu qanday savol?`, ["Ochiq (yaxshi)", "Yo'naltiruvchi (yomon)", "Yopiq (ha/yo'q)"], [
    ["Oxirgi marta onlayn xarid qilganingizni gapirib bering", "Ochiq (yaxshi)", "Hikoya qilishga undaydi — ochiq savol."],
    ["Uyga vazifani qanday topshirasiz?", "Ochiq (yaxshi)", "Tajribani batafsil ochadi."],
    ["Bu ilovada sizni nima qiynaydi?", "Ochiq (yaxshi)", "Javobni cheklamaydi."],
    ["Yangi dizayn ancha qulay, to'g'rimi?", "Yo'naltiruvchi (yomon)", "Javobni oldindan aytib qo'yadi — yo'naltiruvchi."],
    ["Siz ham tez yetkazib berishni yoqtirasiz, shundaymi?", "Yo'naltiruvchi (yomon)", "«Siz ham … shundaymi?» — foydalanuvchini kerakli javobga itaradi."],
    ["Ilovani ishlatasizmi?", "Yopiq (ha/yo'q)", "Faqat «ha» yoki «yo'q» — kam ma'lumot."],
    ["Sizga qizil tugma yoqdimi?", "Yopiq (ha/yo'q)", "Ha/yo'q javobli va tor savol."],
  ], "Yaxshi intervyu savoli — ochiq va neytral.");
  t.c(1, "Usability test uchun Nielsen bo'yicha nechta foydalanuvchi asosiy muammolarning ko'pini topadi?", ["5", "1", "50", "500"], "5 kishi ~85% muammoni topadi; keyin tuzatib, yana 5 kishi bilan sinash samaraliroq.");
  t.c(2, "Kuzatish usulining afzalligi nima?", ["Odam nima deyishini emas, nima qilishini ko'rasiz", "Juda ko'p odamni tez qamraydi", "Hech qanday vaqt talab qilmaydi", "Faqat raqamlar beradi"], "Odamlar aytgan va qilgan narsa ko'pincha farq qiladi.");
  t.c(3, "Analitika: 70% foydalanuvchi to'lov sahifasida chiqib ketmoqda. «Nega?» ni bilish uchun keyingi qadam?", ["Bir nechta foydalanuvchi bilan usability test yoki intervyu o'tkazish", "Yana bir analitika grafigi qo'shish", "To'lov sahifasini o'chirish", "Hech narsa qilmaslik"], "Miqdoriy usul «qancha»ni ko'rsatdi; sababini sifat usuli ochadi.");
  t.c(3, "So'rovnomadagi qaysi savol yomon tuzilgan?", ["«Ilova tez va chiroylimi?» (ikki narsani birga so'raydi)", "«Ilovadan haftada necha marta foydalanasiz?»", "«Yoshingiz?»", "«Qaysi funksiyadan ko'p foydalanasiz?»"], "Bitta savolda bitta narsa so'raladi — aks holda javobni talqin qilib bo'lmaydi.");
  t.w(2, "Ko'p odamdan tez ma'lumot olish uchun ishlatiladigan usul (1 so'z).", ["so'rovnoma", "sorovnoma", "anketa"], "So'rovnoma — miqdoriy usul.");
});

export const personaMore = topic("ux10", "persona", (t, rand) => {
  classify(t, rand, 2, (x) => `Empatiya xaritasi: «${x}» — qaysi qismga yoziladi?`, ["Says (aytadi)", "Thinks (o'ylaydi)", "Does (qiladi)", "Feels (his qiladi)"], [
    ["«Menga tez yetkazib berish muhim»", "Says (aytadi)", "Foydalanuvchi ovoz chiqarib aytgan gap — Says."],
    ["«Bu ilova juda chalkash» deb yozdi", "Says (aytadi)", "Aytilgan/yozilgan fikr — Says."],
    ["«Pulim yetarmikin?» deb ichida xavotirlanadi", "Thinks (o'ylaydi)", "Ichki fikr, aytilmagan — Thinks."],
    ["«Boshqalar meni sekin deb o'ylasa-chi» degan o'y", "Thinks (o'ylaydi)", "Yashirin fikr — Thinks."],
    ["Narxlarni 3 ta saytda solishtiradi", "Does (qiladi)", "Kuzatiladigan harakat — Does."],
    ["Buyurtmani tun soat 23 da beradi", "Does (qiladi)", "Xatti-harakat — Does."],
    ["To'lov xato bo'lganda asabiylashadi", "Feels (his qiladi)", "Hissiyot — Feels."],
    ["Buyurtma vaqtida kelganda xursand bo'ladi", "Feels (his qiladi)", "Emotsiya — Feels."],
  ], "Says va Does — ko'rinadi; Thinks va Feels — xulosa qilinadi.");
  classify(t, rand, 3, (x) => `Persona kartasida «${x}» — qaysi bo'limga tegishli?`, ["Maqsadlar", "Muammolar (pain points)", "Odatlar", "Demografiya"], [
    ["17 yosh, Urganch, 11-sinf o'quvchisi", "Demografiya", "Yosh, joy, kasb — demografik ma'lumot."],
    ["Universitetga grant asosida kirish", "Maqsadlar", "Erishmoqchi bo'lgan narsa — maqsad."],
    ["Oyiga 3 ta onlayn kurs ko'radi", "Odatlar", "Doimiy xatti-harakat — odat."],
    ["Testlarni telefonda yechish noqulay — matn mayda", "Muammolar (pain points)", "Qiynalish — pain point."],
    ["Har kuni ertalab Telegram kanallarni o'qiydi", "Odatlar", "Kundalik odat."],
    ["Internet sekin bo'lganda video darslar to'xtab qoladi", "Muammolar (pain points)", "To'siq — muammo."],
  ]);
  t.c(1, "Persona nimaga asoslanadi?", ["Real tadqiqot ma'lumotlariga (intervyu, so'rovnoma)", "Dizaynerning tasavvuriga", "Tasodifiy ismga", "Raqobatchining saytiga"], "Persona — o'ylab topilgan obraz, lekin real ma'lumotdan umumlashtirilgan.");
  t.c(2, "Persona dizaynda qanday ishlatiladi?", ["«Bu funksiya Dilnozaga kerakmi?» deb qarorlarni tekshirish uchun", "Saytga chiroyli rasm qo'yish uchun", "Kod yozish uchun", "Narx belgilash uchun"], "Persona jamoani real foydalanuvchi atrofida birlashtiradi.");
  t.c(3, "Qaysi persona tavsifi eng foydali?", ["«Dilnoza, 16, ertalab avtobusda telefondan test yechadi; mayda shrift va sekin internetdan qiynaladi»", "«Hamma o'quvchilar»", "«Yosh, zamonaviy odam»", "«Dilnoza, ko'k rangni yoqtiradi»"], "Foydali persona — aniq kontekst, maqsad va muammoga ega.");
  t.w(2, "Empatiya xaritasining 4 qismidan «qiladi» inglizcha qanday? (1 so'z)", ["Does"], "Says, Thinks, Does, Feels.");
});

export const storiesMore = topic("ux10", "stories", (t, rand) => {
  classify(t, rand, 2, (x) => `«${x}» — bu nima?`, ["User story", "Qabul qilish mezoni", "Senariy"], [
    ["Men o'quvchi sifatida uyga vazifani telefondan topshirishni istayman, chunki kompyuterim yo'q", "User story", "Rol + maqsad + sabab — user story formati."],
    ["Men ota-ona sifatida farzandim bahosini ko'rishni istayman, chunki o'qishini nazorat qilmoqchiman", "User story", "«Men … sifatida … istayman, chunki …» — user story."],
    ["Berilgan: fayl 10 MB dan katta. Qachon: o'quvchi yuklasa. Unda: «Fayl juda katta» xabari chiqadi", "Qabul qilish mezoni", "Given–When–Then — qabul qilish mezoni."],
    ["Fayl yuklangach, ustoz panelida «Yangi topshiriq» belgisi paydo bo'ladi", "Qabul qilish mezoni", "Story bajarilganini tekshiriladigan aniq shart."],
    ["Aziz darsdan qaytayotib avtobusda vazifani suratga oladi, ilovada yuklaydi va ustoz izohini kutadi", "Senariy", "Kontekst va qadamlar bilan qisqa hikoya — senariy."],
    ["Malika imtihon kechasi testlarni takrorlaydi va xatolarini qayta ishlaydi", "Senariy", "Foydalanuvchi hikoyasi — senariy."],
  ]);
  const invest: Pair[] = [
    { a: "I — Independent", b: "boshqa story'larga bog'liq emas (mustaqil)" },
    { a: "N — Negotiable", b: "tafsilotlari muhokama qilinadi (kelishiladigan)" },
    { a: "V — Valuable", b: "foydalanuvchi yoki biznesga qiymat beradi" },
    { a: "E — Estimable", b: "qancha ish ekanini baholash mumkin" },
    { a: "S — Small", b: "bitta qisqa iteratsiyada bajariladigan darajada kichik" },
    { a: "T — Testable", b: "bajarilganini tekshirish mumkin" },
  ];
  pairQuestions(t, rand, invest, { fwd: (p) => `INVEST: «${p.a}» nimani bildiradi?`, back: (p) => `INVEST'dagi qaysi harf: story ${p.b}?`, levels: [2, 3] });
  t.c(1, "User story'ning to'g'ri formati qaysi?", ["Men [rol] sifatida [maqsad]ni istayman, chunki [sabab]", "[Ekran] → [tugma] → [rang]", "Agar [shart] bo'lsa, [xato]", "[Funksiya]([parametr])"], "Rol — kim, maqsad — nima, sabab — nega.");
  t.c(3, "Qaysi story INVEST ning «Small» talabini buzadi?", ["«Men foydalanuvchi sifatida butun onlayn do'konni istayman»", "«Men xaridor sifatida savatdan mahsulotni o'chirishni istayman»", "«Men o'quvchi sifatida parolimni tiklashni istayman»", "«Men ustoz sifatida bahoni tahrirlashni istayman»"], "Butun do'kon — bu ko'plab story'lar (epic), bitta iteratsiyaga sig'maydi.");
  t.w(2, "Qabul qilish mezonidagi «Given — When — …» uchinchi so'z.", ["Then"], "Given (berilgan) — When (qachon) — Then (natija).");
});

export const cjmMore = topic("ux10", "cjm", (t, rand) => {
  const st = ["Xabardorlik", "Qidiruv va taqqoslash", "Xarid / ro'yxatdan o'tish", "Foydalanish", "Sodiqlik"];
  classify(t, rand, 2, (x) => `O'quv markazi mijozi: «${x}» — CJM ning qaysi bosqichi?`, st, [
    ["Instagram'da markaz reklamasini ko'rdi", "Xabardorlik", "Brend haqida birinchi marta bilish — xabardorlik."],
    ["Do'stidan markaz haqida eshitdi", "Xabardorlik", "Og'zaki tavsiya orqali bilib olish — xabardorlik."],
    ["3 ta markazning narxi va sharhlarini solishtirdi", "Qidiruv va taqqoslash", "Variantlarni o'rganish — qidiruv/taqqoslash."],
    ["Bepul sinov darsiga yozildi va to'lovni amalga oshirdi", "Xarid / ro'yxatdan o'tish", "Qaror va to'lov — xarid bosqichi."],
    ["Har hafta darslarga qatnashib, uy vazifalarini topshiradi", "Foydalanish", "Xizmatdan foydalanish."],
    ["Ikkinchi kursga ham yozildi va do'stini olib keldi", "Sodiqlik", "Qaytib kelish va tavsiya — sodiqlik."],
  ], `Tartib: ${st.join(" → ")}.`);
  classify(t, rand, 3, (x) => `CJM jadvalida «${x}» qaysi qatorga yoziladi?`, ["Harakatlar", "Aloqa nuqtalari", "Fikrlar", "His-tuyg'ular", "Muammolar", "Imkoniyatlar"], [
    ["Saytdagi narxlar sahifasini ochadi", "Harakatlar", "Mijoz nima qiladi — harakat."],
    ["Telegram bot, kassa, administrator", "Aloqa nuqtalari", "Mijoz kompaniya bilan uchrashadigan kanallar."],
    ["«Bu yerda ustozlar yaxshimikan?»", "Fikrlar", "Ichki savol — fikr."],
    ["Xavotir → yengillik", "His-tuyg'ular", "Emotsiya egri chizig'i."],
    ["Jadval faqat qog'ozda osilgan — telefondan ko'rib bo'lmaydi", "Muammolar", "Og'riqli nuqta — muammo."],
    ["Dars jadvalini botga qo'shish", "Imkoniyatlar", "Muammoga yechim g'oyasi — imkoniyat."],
  ]);
  t.c(1, "CJM nimaga asoslanishi kerak?", ["Real tadqiqot ma'lumotlariga (intervyu, analitika)", "Faqat taxminga", "Raqobatchi saytiga", "Dizaynerning sevimli ranglariga"], "Taxminiy CJM — xato qarorlarga olib keladi.");
  t.c(2, "Emotsiya egri chizig'i eng pastga tushgan joy nimani bildiradi?", ["Og'riqli nuqtani — birinchi navbatda yaxshilash kerak bo'lgan joyni", "Eng yaxshi bosqichni", "Reklama joyini", "Hech narsani"], "Past nuqta — mijoz eng ko'p qiynalgan joy.");
  t.c(3, "User journey va CJM farqi qaysi javobda to'g'riroq?", ["CJM — mijozning brend bilan butun munosabatini (xariddan oldin va keyin) jadvalda ko'rsatadi", "CJM faqat bitta ekranni ko'rsatadi", "User journey faqat chop etiladi", "Ular hech qachon his-tuyg'ularni ko'rsatmaydi"], "Journey — ko'pincha mahsulot ichidagi yo'l; CJM — kengroq, butun mijoz tajribasi.");
  t.w(2, "Customer Journey Map qisqartmasi (3 harf).", ["CJM"], "CJM — mijoz yo'li xaritasi.");
});
