import { distinct, pick, rint, topic } from "./helpers";

// 10/11-sinf · III–IV bob: UI elementlari, vizual ierarxiya va prototiplash.

export const color = topic("ux10", "color", (t, rand) => {
  t.c(1, "Banklar va IT kompaniyalari ko'pincha qaysi rangni tanlaydi?", ["Ko'k — ishonch va xotirjamlik", "Qizil — xavf", "Qora — qayg'u", "To'q sariq — ochlik"], "Ko'k — ishonchlilik, barqarorlik bilan bog'lanadi.");
  t.c(1, "Xato yoki xavfni bildirish uchun odatda qaysi rang ishlatiladi?", ["Qizil", "Yashil", "Ko'k", "Binafsha"], "Qizil — diqqat, xavf, shoshilinchlik.");
  t.c(1, "Muvaffaqiyatli amal (masalan, «To'lov amalga oshdi») odatda qaysi rangda?", ["Yashil", "Qizil", "Kulrang", "Qora"], "Yashil — «hammasi joyida», muvaffaqiyat.");
  t.c(1, "Ogohlantirish (warning) uchun odatda qaysi rang?", ["Sariq / to'q sariq", "Yashil", "Ko'k", "Oq"], "Sariq — e'tibor talab qiladi, lekin xato emas.");
  t.c(1, "60-30-10 qoidasida 10% qaysi rangga to'g'ri keladi?", ["Urg'u (accent) rangi — tugmalar, muhim belgilar", "Fon rangi", "Ikkinchi darajali rang", "Matn rangi"], "60% — asosiy (fon), 30% — ikkinchi darajali, 10% — urg'u.", "60-30-10: fon — qism — urg'u.");
  t.c(2, "Ekran uchun dizaynda qaysi rang modellari ishlatiladi?", ["RGB va HEX", "CMYK", "Pantone faqat", "Ranglarsiz"], "CMYK — chop etish (printer) uchun.");
  t.c(2, "CMYK qayerda ishlatiladi?", ["Chop etishda (poligrafiya)", "Monitor ekranida", "Telefon ekranida", "Proyektorda"], "Cyan, Magenta, Yellow, Key (qora) — bo'yoq modeli.");
  t.c(2, "#FFFFFF qaysi rang?", ["Oq", "Qora", "Qizil", "Ko'k"], "HEX: FF — maksimal; uchala kanal maksimal → oq.");
  t.c(2, "#000000 qaysi rang?", ["Qora", "Oq", "Kulrang", "Yashil"], "Uchala kanal 0 → qora.");
  t.c(2, "Serif shriftning o'ziga xosligi?", ["Harf uchlarida kichik «tirnoqlar» (oyoqchalar) bor", "Harflar faqat qalin", "Faqat katta harflar", "Qo'lyozma ko'rinishi"], "Times New Roman — serif; Arial, Inter — sans-serif.");
  t.c(2, "Ekranda uzun matn o'qish uchun odatda qaysi shrift turi tavsiya etiladi?", ["Sans-serif (Inter, Roboto, Arial)", "Dekorativ qo'lyozma", "Faqat serif", "Monospace"], "Sans-serif ekran piksellarida aniqroq ko'rinadi.");
  t.c(2, "Mobil va veb uchun oddiy matnning tavsiya etilgan minimal o'lchami?", ["16px", "8px", "10px", "40px"], "16px dan kichik matn ko'zni charchatadi; iOS kichik shriftli input'larda ekranni kattalashtiradi.");
  t.c(2, "Matn uchun tavsiya etilgan qator oralig'i (line-height)?", ["Shrift o'lchamining ~1.4–1.6 barobari", "1.0 barobari", "3 barobari", "0.5 barobari"], "16px matn uchun ~24px qator oralig'i.");
  t.c(2, "Tipografik ierarxiya nima?", ["Sarlavha va matnlarni o'lcham, qalinlik orqali muhimlik darajasiga ko'ra ajratish (H1 > H2 > H3 > matn)", "Shriftlarni alifbo bo'yicha tartiblash", "Faqat bitta o'lchamdan foydalanish", "Ranglarni tartiblash"], "Ko'z avval eng katta va qalin elementni ko'radi.");
  t.c(3, "Bitta interfeysda nechta shrift oilasidan foydalanish tavsiya etiladi?", ["1–2 ta", "5–6 ta", "Har sahifaga boshqa shrift", "10 ta"], "Ko'p shrift tartibsizlik hosil qiladi. Ierarxiya o'lcham va qalinlik bilan beriladi.");
  t.c(3, "Shakl xatosini faqat qizil hoshiya bilan ko'rsatish yetarlimi?", ["Yo'q — rang ko'rlar uchun ikonka va xato matni ham kerak", "Ha, yetarli", "Ha, qizil hamma uchun tushunarli", "Faqat yashil kerak"], "Ma'lumotni faqat rang bilan bermaslik — accessibility qoidasi.");
  t.c(3, "Qora fonli (dark mode) interfeysda sof qora (#000) o'rniga ko'pincha nima ishlatiladi?", ["To'q kulrang (#121212 kabi) — ko'zni kamroq charchatadi va soyalar ko'rinadi", "Oq", "Qizil", "Sof qora shart"], "Material Design dark theme fon uchun #121212 ni tavsiya qiladi.");
  t.c(1, "Ranglar psixologiyasi nimani o'rganadi?", ["Ranglar odam kayfiyati va qaroriga qanday ta'sir qilishini", "Ranglarni aralashtirish kimyosini", "Monitor ishlab chiqarishni", "Bo'yoq narxini"], "Rang — UI ning hissiy tili.");
  t.c(3, "Restoran yetkazib berish ilovasi uchun qaysi urg'u rangi ko'proq mos (ishtahani ochadi)?", ["To'q sariq / qizil", "Kulrang", "Och binafsha", "Qora"], "Iliq ranglar ishtaha va energiya bilan bog'lanadi.");
  t.w(1, "Chop etish uchun ishlatiladigan rang modeli (4 harf).", ["CMYK"], "CMYK — Cyan, Magenta, Yellow, Key (qora): printer bo'yoqlari. Ekran uchun esa RGB/HEX ishlatiladi.");
  t.w(2, "60-30-10 qoidasida fon (asosiy) rangi necha foizni egallaydi? (son)", ["60", "60%"], "60% — asosiy (fon) rang, 30% — ikkinchi darajali rang, 10% — urg'u (accent) rangi.");
  t.w(3, "Harflarida «tirnoqcha»si bo'lmagan shrift turi inglizcha qanday ataladi?", ["sans-serif", "sans serif", "sansserif"], "Sans-serif — «tirnoqsiz».");

  // HEX → RGB generator
  const seenHex = new Set<string>();
  const comps = [0, 51, 102, 128, 153, 204, 255];
  let guard = 0;
  while (seenHex.size < 10 && guard++ < 300) {
    const rgb = [pick(rand, comps), pick(rand, comps), pick(rand, comps)];
    const hex = "#" + rgb.map((v) => v.toString(16).padStart(2, "0").toUpperCase()).join("");
    if (seenHex.has(hex)) continue;
    seenHex.add(hex);
    const ans = `rgb(${rgb.join(", ")})`;
    t.c(3, `${hex} rangining RGB ko'rinishi qaysi?`, distinct(ans, [`rgb(${[rgb[2], rgb[1], rgb[0]].join(", ")})`, `rgb(${rgb.map((v) => 255 - v).join(", ")})`, `rgb(${[rgb[1], rgb[0], rgb[2]].join(", ")})`], () => `rgb(${rgb.map((v) => Math.min(255, v + 17)).join(", ")})`), `HEX juftlik-juftlik o'qiladi: ${hex.slice(1, 3)} → ${rgb[0]} (R), ${hex.slice(3, 5)} → ${rgb[1]} (G), ${hex.slice(5, 7)} → ${rgb[2]} (B).`, "HEX: 00 = 0, 80 = 128, FF = 255.");
  }
  // line-height va 60-30-10 hisoblash
  const seen = new Set<string>();
  guard = 0;
  while (seen.size < 8 && guard++ < 200) {
    if (rand() < 0.5) {
      const fs = pick(rand, [12, 14, 16, 18, 20, 24, 32]);
      const lh = pick(rand, [1.25, 1.5, 1.75]);
      const prompt = `Shrift o'lchami ${fs}px, line-height ${lh}. Qator balandligi necha px?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(`${fs * lh}px`, [`${fs + lh}px`, `${fs}px`, `${fs * 2}px`], () => `${fs * lh + 4}px`), `${fs} × ${lh} = ${fs * lh}px.`);
    } else {
      const area = pick(rand, [1000, 1200, 2000, 5000, 600]);
      const which = pick(rand, [["asosiy (fon)", 60], ["ikkinchi darajali", 30], ["urg'u (accent)", 10]] as const);
      const prompt = `Ekran maydoni ${area} birlik. 60-30-10 qoidasiga ko'ra ${which[0]} rang qancha maydonni egallaydi?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(String((area * which[1]) / 100), [String((area * 60) / 100), String((area * 30) / 100), String((area * 10) / 100), String(Math.round(area / 3))], () => String(Math.round(area / 2))), `${area} × ${which[1]}% = ${(area * which[1]) / 100}.`);
    }
  }
});

export const grid = topic("ux10", "grid", (t, rand) => {
  t.c(1, "Grid (to'r) nimalardan iborat?", ["Ustunlar (columns), oraliqlar (gutters) va chetlar (margins)", "Faqat rasmlar", "Faqat shriftlar", "Faqat ranglar"], "Grid — elementlarni tartibli joylashtirish uchun ko'rinmas «to'r».");
  t.c(1, "Desktop uchun eng ko'p ishlatiladigan grid necha ustunli?", ["12", "3", "5", "7"], "12 ga 2, 3, 4, 6 ga bo'linadi — moslashuvchan.", "Desktop — 12, planshet — 8, mobil — 4.");
  t.c(1, "Mobil telefon uchun odatiy grid necha ustunli?", ["4", "12", "16", "1"], "Kichik ekranda 4 ustun yetarli.");
  t.c(1, "Gutter nima?", ["Ustunlar orasidagi bo'sh oraliq", "Ekran cheti", "Ustunning o'zi", "Sarlavha"], "Gutter — ustunlarni bir-biridan ajratadi.");
  t.c(1, "Margin (grid kontekstida) nima?", ["Grid bilan ekran cheti orasidagi bo'sh joy", "Ustunlar orasidagi joy", "Matn o'lchami", "Rasm"], "Margin — tashqi chet.");
  t.c(2, "8-pt grid tizimida qaysi qiymat MOS EMAS?", ["13px", "16px", "24px", "32px"], "Barcha o'lchamlar 8 ga karrali bo'ladi (mayda joylarda 4).");
  t.c(2, "8-pt tizimining afzalligi?", ["O'lchamlar izchil bo'ladi, dizayner va dasturchi oson kelishadi, ko'p ekranlarga yaxshi masshtablanadi", "Ranglar chiroyli bo'ladi", "Shrift kattalashadi", "Hech qanday afzallik yo'q"], "Ko'p ekran o'lchamlari 8 ga bo'linadi.");
  t.c(2, "Vizual ierarxiya nima?", ["Elementlarni o'lcham, rang, kontrast va joylashuv bilan muhimlik tartibida ko'rsatish", "Elementlarni alifbo bo'yicha tartiblash", "Hamma elementlarni bir xil qilish", "Faqat ranglar ro'yxati"], "Foydalanuvchi ko'zi avval eng muhim narsaga tushishi kerak.");
  t.c(2, "White space (bo'sh joy) haqida to'g'ri tasdiq?", ["U o'qishni osonlashtiradi va elementlarni guruhlaydi — isrof emas", "Bo'sh joy — yo'qotilgan joy, to'ldirish kerak", "Faqat oq rangda bo'ladi", "Faqat chop etishda kerak"], "Bo'sh joy — dizaynning «nafas olishi».");
  t.c(2, "Yaqinlik (proximity) qonuni nima deydi?", ["Bir-biriga yaqin joylashgan elementlar bir guruh sifatida qabul qilinadi", "Uzoqdagi elementlar muhimroq", "Rang guruhlaydi faqat", "Yaqin elementlar ko'rinmaydi"], "Gestalt tamoyili: label va uning input'i yaqin bo'lishi kerak.");
  t.c(2, "Figma'da Layout Grid'ni ko'rsatish/yashirish tezkor tugmasi?", ["Ctrl + Shift + 4 (macOS'da ⌃ + G)", "Ctrl + C", "Ctrl + Z", "Alt + F4"], "Windows'da Ctrl + Shift + 4, macOS'da Control + G — layout grid'larni ko'rsatish/yashirish.");
  t.c(3, "F-pattern nima?", ["Foydalanuvchilar matnli sahifani «F» harfi shaklida ko'zdan kechirishi", "Figma fayl formati", "Shrift turi", "Grid turi"], "Muhim ma'lumot yuqori chap tomonga va qator boshlariga qo'yiladi.");
  t.c(3, "Sahifada hamma sarlavhalar bir xil o'lcham va rangda. Bu qaysi tamoyilni buzadi?", ["Vizual ierarxiya", "Accessibility", "8-pt grid", "Yaqinlik"], "Hamma narsa muhim bo'lsa — hech narsa muhim emas.");
  t.c(3, "12 ustunli gridda kartochka 4 ustun egallasa, bir qatorga nechta kartochka sig'adi?", ["3", "4", "2", "6"], "Ustunlar soni ÷ kartochka kengligi: 12 / 4 = 3 ta kartochka.");
  t.c(3, "Grid tizimidan foydalanishning asosiy foydasi?", ["Tartib, izchillik va moslashuvchan (responsive) maket", "Sayt tezlashadi", "Ranglar ko'payadi", "Kod yozish shart bo'lmaydi"], "Grid dizayn va frontendni bir tilda gaplashtiradi.");
  t.w(1, "Ustunlar orasidagi oraliq inglizcha qanday ataladi? (1 so'z)", ["gutter"], "Gutter — ustunlar orasidagi bo'sh joy; margin — grid bilan ekran cheti orasidagi joy.");
  t.w(2, "Desktop grid'ida odatda nechta ustun bo'ladi? (son)", ["12"], "Desktop — 12 ustun (12 soni 2, 3, 4, 6 ga bo'linadi), planshet — 8, mobil — 4.");
  t.w(3, "8-pt tizimida 3 ta qadam (3 × 8) necha px? (son)", ["24", "24px"], "8-pt tizimida har qadam 8px: 3 × 8 = 24px.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 22 && guard++ < 600) {
    const kind = rint(rand, 0, 3);
    if (kind === 0) {
      const cols = pick(rand, [4, 8, 12]);
      const gutter = pick(rand, [16, 20, 24, 32]);
      const margin = pick(rand, [16, 24, 32, 40, 80]);
      const colW = pick(rand, [40, 48, 56, 60, 64, 72, 80]);
      const width = 2 * margin + cols * colW + (cols - 1) * gutter;
      const prompt = `Ekran kengligi ${width}px, ${cols} ustunli grid, margin ${margin}px, gutter ${gutter}px. Bitta ustun kengligi qancha?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const naive = Math.round((width / cols) * 10) / 10;
      const noGutter = Math.round(((width - 2 * margin) / cols) * 10) / 10;
      t.c(3, prompt, distinct(`${colW}px`, [`${naive}px`, `${noGutter}px`, `${colW + gutter}px`], () => `${colW + 8}px`), `Ustunlar uchun joy: ${width} − 2×${margin} − ${cols - 1}×${gutter} = ${cols * colW}; ${cols * colW} / ${cols} = ${colW}px.`, "Ustun = (kenglik − 2·margin − (ustunlar−1)·gutter) / ustunlar.");
    } else if (kind === 1) {
      const n = rint(rand, 2, 9);
      const odd = n * 8 + pick(rand, [2, 3, 5, 6, -3, -2]);
      const what = ["", "", "ikonka va matn orasidagi oraliq", "kartochkaning ichki chekinishi (padding)", "input maydoni balandligi", "tugma balandligi", "katta tugma balandligi", "bo'limlar orasidagi masofa", "avatar o'lchami", "header balandligi"][n];
      const key = `8pt|${n}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const others = [n * 8 + 4 === odd ? n * 8 + 1 : odd, n * 8 + 3, n * 8 - 1].map((x) => `${x}px`);
      t.c(1, `${what[0].toUpperCase() + what.slice(1)} uchun 8-pt tizimiga mos qiymatni tanlang.`, distinct(`${n * 8}px`, others, () => `${n * 8 + 7}px`), `${n * 8} = ${n} × 8. Qolganlari 8 ga bo'linmaydi.`, "8 ga karrali: 8, 16, 24, 32, 40, 48 ...");
    } else if (kind === 2) {
      const cols = pick(rand, [12, 12, 8]);
      const span = pick(rand, cols === 12 ? [2, 3, 4, 6] : [2, 4]);
      const prompt = `${cols} ustunli gridda har bir kartochka ${span} ustun egallaydi. Bir qatorga nechta kartochka sig'adi?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(String(cols / span), [String(span), String(cols - span), String(cols / span + 1)], () => String(cols)), `Ustunlar soni ÷ kartochka egallagan ustunlar: ${cols} / ${span} = ${cols / span} ta kartochka.`);
    } else {
      const v = rint(rand, 3, 12) * 8;
      const prompt = `8-pt tizimida ${v}px necha «qadam» (8px birlik)?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.w(1, prompt, String(v / 8), `8-pt tizimida har qadam 8px: ${v} / 8 = ${v / 8} qadam.`);
    }
  }
});

export const elements = topic("ux10", "elements", (t, rand) => {
  t.c(1, "Sichqoncha tugma ustiga kelgandagi holat qanday ataladi?", ["Hover", "Active", "Disabled", "Focus"], "Hover — kursor ustida.");
  t.c(1, "Tugma bosilib turgan paytdagi holat?", ["Active (pressed)", "Hover", "Disabled", "Default"], "Active — bosilgan lahza.");
  t.c(1, "Faol bo'lmagan, bosib bo'lmaydigan tugma holati?", ["Disabled", "Hover", "Focus", "Active"], "Disabled odatda xiraroq (past kontrast) ko'rsatiladi.");
  t.c(1, "Klaviatura (Tab) bilan tanlangan element holati?", ["Focus", "Hover", "Disabled", "Pressed"], "Focus aniq ko'rinishi kerak (masalan, ramka) — accessibility talabi.");
  t.c(1, "Breadcrumbs (non ushoqlari) nima?", ["Joriy sahifagacha bo'lgan yo'lni ko'rsatuvchi navigatsiya: Bosh › Katalog › Telefonlar", "Pastki menyu", "Qidiruv", "Reklama banneri"], "Foydalanuvchi qayerda ekanini va qanday qaytishni ko'radi.");
  t.c(2, "Sahifada nechta Primary (asosiy) tugma bo'lishi tavsiya etiladi?", ["Odatda bitta — asosiy amal uchun", "Iloji boricha ko'p", "Hech bo'lmasligi kerak", "Har bir element uchun"], "Ko'p primary tugma foydalanuvchini chalg'itadi.");
  t.c(2, "Mobil ilovadagi pastki Tab bar'da odatda nechta band bo'ladi?", ["3–5 ta", "1 ta", "10–12 ta", "20 ta"], "5 tadan ko'p band sig'maydi va eslab qolish qiyin.");
  t.c(2, "Hamburger menyu (☰) ning kamchiligi?", ["Bo'limlar yashirin — foydalanuvchi ularni kamroq topadi", "Juda ko'p joy egallaydi", "Ishlamaydi", "Faqat desktopda bor"], "Ko'rinmaydigan narsa kamroq ishlatiladi; muhim bo'limlarni ochiq qo'ying.");
  t.c(2, "Ikonkalar to'plami bilan ishlashda qaysi qoida to'g'ri?", ["Barcha ikonkalar bir uslubda: bir xil chiziq qalinligi, o'lcham va to'ldirish turi", "Har xil saytlardan turli uslubdagi ikonkalar", "Ikonkalar har xil o'lchamda", "Ikonkalarsiz ishlash"], "Izchillik — professional ko'rinish.");
  t.c(2, "Standart ikonka o'lchamlari qaysilar?", ["16, 20, 24 px", "13, 17, 29 px", "100, 200 px", "1, 2, 3 px"], "8-pt (yoki 4-pt) tizimiga mos o'lchamlar.");
  t.c(2, "iOS bo'yicha minimal bosish maydoni?", ["44 × 44 pt", "20 × 20 pt", "100 × 100 pt", "10 × 10 pt"], "Apple HIG: 44 pt. Android (Material): 48 dp.", "iOS 44, Android 48.");
  t.c(2, "Android (Material Design) bo'yicha minimal bosish maydoni?", ["48 × 48 dp", "44 × 44 dp", "24 × 24 dp", "64 × 64 dp"], "48 dp ≈ 9 mm — barmoq bilan aniq bosish uchun.");
  t.c(3, "Ikonka 24px, lekin bosish maydoni ham 24px. Qanday tuzatiladi?", ["Ikonka atrofiga padding qo'shib, bosiladigan maydonni kamida 44–48 px qilish", "Ikonkani 48px ga kattalashtirish shart", "Hech narsa qilmaslik", "Ikonkani olib tashlash"], "Ko'rinadigan o'lcham kichik qolishi mumkin, lekin bosish maydoni katta bo'ladi.");
  t.c(3, "Sidebar (yon panel) navigatsiya qayerda ko'proq qo'llanadi?", ["Ko'p bo'limli desktop ilovalar va admin panellarda", "Kichik mobil ekranlarda doimiy ochiq holda", "Faqat chop etishda", "Hech qayerda"], "Mobilda sidebar odatda yashirin (drawer) bo'ladi.");
  t.c(3, "«Saqlash» va «O'chirish» tugmalari yonma-yon, bir xil ko'rinishda. Muammo nimada?", ["Xavfli amal ajratilmagan — xato bosish ehtimoli yuqori; o'chirishni boshqa uslub/joy bilan ajratish kerak", "Muammo yo'q", "Tugmalar juda chiroyli", "Faqat rang masalasi emas"], "Xavfli (destruktiv) amallar odatda qizil/konturli va tasdiq so'raydi.");
  t.c(1, "Header (yuqori panel) navigatsiyasida odatda nima bo'ladi?", ["Logotip, asosiy bo'limlar, qidiruv, profil", "Faqat reklama", "Faqat footer havolalari", "Kod"], "Header — saytning «manzil taxtasi».");
  t.c(2, "Secondary tugma qanday ko'rinadi?", ["Primary'dan kamroq e'tibor tortadi: konturli yoki och fon", "Primary'dan yorqinroq", "Ko'rinmaydi", "Har doim qizil"], "Vizual og'irlik amalning muhimligiga mos.");
  t.w(1, "Kursor ustiga kelgandagi tugma holati inglizcha nomi?", ["hover"], "Hover — kursor element ustida turgan holat. Boshqalari: default, active (bosilgan), focus (klaviatura), disabled.");
  t.w(2, "Android bo'yicha minimal bosish maydoni necha dp? (son)", ["48"], "Android (Material Design) — kamida 48×48 dp; iOS (HIG) — 44×44 pt. Bu barmoq bilan xatosiz bosish uchun.");
  t.w(3, "Bosh › Katalog › Telefon ko'rinishidagi navigatsiya inglizcha nomi?", ["breadcrumbs", "breadcrumb"], "Breadcrumbs — «non ushoqlari» (ertakdagidek orqaga qaytish yo'li): foydalanuvchi qayerda ekanini ko'rsatadi.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 10 && guard++ < 300) {
    const os = pick(rand, ["iOS", "Android"] as const);
    const min = os === "iOS" ? 44 : 48;
    const size = pick(rand, [24, 32, 36, 40, 44, 48, 52, 56]);
    const prompt = `${os} ilovasida tugmaning bosish maydoni ${size}×${size} ${os === "iOS" ? "pt" : "dp"}. Bu platforma tavsiyasiga mosmi?`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    const ok = size >= min;
    t.c(2, prompt, ok ? [`Ha — kamida ${min} talab qilinadi`, `Yo'q — kamida 64 kerak`, `Yo'q — kamida 100 kerak`, "Bosish maydoni ahamiyatsiz"] : [`Yo'q — kamida ${min}×${min} bo'lishi kerak`, "Ha — har qanday o'lcham mos", `Ha — ${size} yetarli`, "Bosish maydoni ahamiyatsiz"], `${os}: minimal ${min}×${min} ${os === "iOS" ? "pt" : "dp"}. ${size} ${ok ? "≥" : "<"} ${min}.`);
  }
});

export const uikit = topic("ux10", "uikit", (t) => {
  t.c(1, "UI kit nima?", ["Tayyor interfeys komponentlari to'plami: tugmalar, inputlar, kartochkalar", "Dasturlash tili", "Kompyuter qismi", "Rasm formati"], "UI kit dizaynni tezlashtiradi va izchil qiladi.");
  t.c(1, "Dizayn tizimi UI kit'dan nimasi bilan farq qiladi?", ["U UI kit + ishlatish qoidalari + tamoyillar + kod komponentlari", "Farqi yo'q", "Dizayn tizimi faqat ranglar", "UI kit kattaroq"], "Material Design, Apple HIG — dizayn tizimlari.");
  t.c(1, "Style guide (uslub qo'llanmasi) da nima bo'ladi?", ["Ranglar palitrasi, matn uslublari, oraliqlar, ikonkalar va ularni qo'llash qoidalari", "Faqat logotip", "Faqat kod", "Xodimlar ro'yxati"], "Style guide — vizual til qoidalari.");
  t.c(1, "Figma'da asosiy komponent (main component) o'zgartirilsa nima bo'ladi?", ["Uning barcha nusxalari (instance) avtomatik yangilanadi", "Hech narsa", "Nusxalar o'chadi", "Fayl yopiladi"], "Bu komponentlarning asosiy kuchi.");
  t.c(2, "Figma'da Instance nima?", ["Asosiy komponentning nusxasi — asosiyga bog'langan", "Mustaqil yangi komponent", "Rasm", "Shrift"], "Instance'da matn yoki rangni override qilish mumkin, lekin tuzilma asosiyga bog'liq.");
  t.c(2, "Variants nima?", ["Bitta komponentning holatlari (size, state, type) bir to'plamda", "Turli fayllar", "Ranglar ro'yxati", "Turli sahifalar"], "Masalan, tugma: Primary/Secondary × Small/Large × Default/Hover/Disabled.");
  t.c(2, "Auto layout nima qiladi?", ["Elementlarni kontentga qarab avtomatik joylashtiradi va oraliqlarni saqlaydi (CSS Flexbox kabi)", "Rasmni chizadi", "Rangni avtomatik tanlaydi", "Faylni saqlaydi"], "Tugma matni uzaysa, tugma o'zi kengayadi.");
  t.c(2, "Figma'da komponent yaratish tezkor tugmasi?", ["Ctrl + Alt + K (Mac: ⌘ + ⌥ + K)", "Ctrl + C", "Shift + A", "Ctrl + D"], "Shift + A — auto layout; Ctrl + D — dublikat.");
  t.c(2, "Figma'da Auto layout qo'shish tezkor tugmasi?", ["Shift + A", "Ctrl + K", "Alt + A", "F"], "Shift + A — Auto layout: elementlar kontentga qarab avtomatik joylashadi (CSS Flexbox kabi).");
  t.c(2, "Dizayn tokeni nima?", ["Rang, o'lcham kabi qiymatning nomlangan o'zgaruvchisi: color/primary = #2563EB", "Kirish kaliti", "Pul birligi", "Shrift fayli"], "Tokenlar dizayn va kodda bir xil nom bilan ishlatiladi.");
  t.c(3, "Nega dizayn tizimi katta jamoalar uchun muhim?", ["Hamma bir xil komponent va qoidalardan foydalanadi — izchillik, tezlik, kamroq xato", "Dizaynerlar kerak bo'lmaydi", "Dastur o'z-o'zidan yoziladi", "Faqat chiroy uchun"], "Bir xil tugma 50 xil ko'rinishda chizilmaydi.");
  t.c(3, "Brend rangi o'zgardi. Tokenlar bilan qurilgan tizimda nima qilinadi?", ["Bitta tokenning qiymati o'zgartiriladi — hamma joy yangilanadi", "Har bir ekranni qo'lda qayta bo'yash", "Yangi dizayn tizimi yaratish", "Hech narsa"], "Tokenlarning kuchi — bitta joyda o'zgartirish.");
  t.c(3, "Tugma komponentida Variants qanday xususiyatlar (properties) bilan tashkil qilinadi?", ["Type = Primary/Secondary, Size = S/M/L, State = Default/Hover/Disabled", "Faqat rang nomi bilan", "Fayl nomi bilan", "Tasodifiy"], "Xususiyatlar orqali kerakli kombinatsiya bir bosishda tanlanadi.");
  t.c(1, "Mashhur dizayn tizimiga misol?", ["Google Material Design", "Microsoft Word", "Windows 11 Explorer", "Telegram kanal"], "Boshqa misollar: Apple HIG, IBM Carbon, Atlassian Design System.");
  t.c(2, "Text styles (matn uslublari) nima uchun yaratiladi?", ["Sarlavha, matn kabi uslublarni bir marta belgilab, hamma joyda izchil ishlatish uchun", "Matnni o'chirish uchun", "Rasm qo'shish uchun", "Faylni kichraytirish uchun"], "H1/H2/Body uslublari bir joyda o'zgartiriladi.");
  t.c(3, "Instance'da matnni o'zgartirdingiz, keyin asosiy komponentda matn rangini o'zgartirdingiz. Nima bo'ladi?", ["Instance yangi rangni oladi, lekin sizning matningiz (override) saqlanadi", "Instance o'chadi", "Matningiz yo'qoladi", "Hech narsa o'zgarmaydi"], "Override qilinmagan xususiyatlar asosiydan meros olinadi.");
  t.w(1, "Asosiy komponentning nusxasi Figma'da qanday ataladi? (1 so'z)", ["instance"], "Instance — asosiy (main) komponentning nusxasi; asosiy o'zgarsa, barcha instance'lar yangilanadi.");
  t.w(2, "Figma'da auto layout tezkor tugmasi (masalan: Shift + X).", ["Shift + A", "Shift+A", "shift a"], "Shift + A — Auto layout. Ctrl + Alt + K — komponent yaratish, Ctrl + D — dublikat.");
  t.w(3, "Komponent holatlarini bir to'plamda birlashtiruvchi Figma funksiyasi nomi? (1 so'z)", ["variants", "variant"], "Variants — bitta komponentning holatlari (size, state, type) bir to'plamda, masalan tugmaning Default/Hover/Disabled holatlari.");
  t.c(1, "UI kit'dan foydalanishning asosiy foydasi?", ["Vaqtni tejaydi va dizaynni izchil qiladi", "Saytni sekinlashtiradi", "Ranglarni o'chiradi", "Foydasi yo'q"], "Har gal tugmani noldan chizish shart emas.");
  t.c(2, "Auto layout'da «spacing between items» nimani boshqaradi?", ["Elementlar orasidagi masofani", "Shrift o'lchamini", "Rangni", "Burchak radiusini"], "Padding — ichki chet, spacing — elementlar orasidagi joy.");
});

export const prototype = topic("ux10", "prototype", (t) => {
  t.c(1, "Prototip nima?", ["Mahsulotni ishlab chiqishdan oldin g'oyani sinash uchun yaratilgan namuna", "Tayyor ilova", "Reklama", "Server"], "Prototip — arzon xato qilish imkoniyati.");
  t.c(1, "Low-fidelity (lo-fi) prototip qanday bo'ladi?", ["Oddiy, tez, arzon: qog'oz eskiz yoki kulrang wireframe", "Real ko'rinish va animatsiyalar bilan", "Tayyor kod", "3D model"], "Lo-fi — g'oya va tuzilmani tez sinash uchun.");
  t.c(1, "High-fidelity (hi-fi) prototip qanday bo'ladi?", ["Haqiqiy mahsulotga juda o'xshash: ranglar, rasmlar, interaktivlik", "Qog'ozdagi eskiz", "Faqat matn", "Faqat ovoz"], "Hi-fi — yakuniy tafsilotlarni sinash va investorlarga ko'rsatish uchun.");
  t.c(1, "Eng tez va arzon prototip turi?", ["Qog'oz prototip", "Hi-fi Figma prototipi", "To'liq kodlangan ilova", "3D animatsiya"], "Qalam va qog'oz — 5 daqiqada g'oya.");
  t.c(2, "To'g'ri tartib qaysi?", ["Sketch → Wireframe → Mockup → Prototip", "Prototip → Mockup → Sketch → Wireframe", "Mockup → Sketch → Prototip → Wireframe", "Wireframe → Prototip → Sketch"], "Eskizdan tuzilmaga, keyin vizualga, oxirida interaktivlikka.", "S-W-M-P: «Sketchdan Prototipgacha».");
  t.c(2, "Wireframe nima?", ["Ekran tuzilmasining sxemasi: elementlar joylashuvi, ranglarsiz", "Yakuniy rangli dizayn", "Interaktiv animatsiya", "Logotip"], "Wireframe — «binoning chizmasi».");
  t.c(2, "Mockup nima?", ["Statik, real ko'rinishdagi vizual dizayn (ranglar, shriftlar, rasmlar bilan), lekin bosilmaydi", "Qog'oz eskiz", "Interaktiv prototip", "Kod"], "Mockup — ko'rinish; prototip — ko'rinish + harakat.");
  t.c(2, "Dastlabki bosqichda nega hi-fi emas, lo-fi prototip tavsiya etiladi?", ["Tez va arzon — g'oyani o'zgartirish oson, foydalanuvchilar mayda tafsilotlarga emas, mazmunga e'tibor beradi", "Lo-fi chiroyliroq", "Hi-fi yasab bo'lmaydi", "Hech qanday farq yo'q"], "Ko'p vaqt sarflangan dizaynni tashlab yuborish og'ir — lo-fi bunda erkinlik beradi.");
  t.c(2, "Prototiplash vositasiga misol?", ["Figma, Adobe XD, ProtoPie, Framer", "Excel, Word", "Python, Java", "Chrome, Firefox"], "Figma — eng ommabop.");
  t.c(3, "Investorlarga ilovaning real ko'rinishini va animatsiyalarini ko'rsatish kerak. Qaysi prototip mos?", ["High-fidelity", "Qog'oz", "Lo-fi wireframe", "Faqat matn"], "Hi-fi — haqiqiy mahsulot taassurotini beradi.");
  t.c(3, "Jamoa navigatsiya tuzilmasini 1 soatda 3 variantda sinamoqchi. Eng mos usul?", ["Qog'oz yoki lo-fi wireframe prototiplari", "Har biri uchun hi-fi dizayn", "Har birini kodlash", "Hech qanday prototip yo'q"], "Tezlik va ko'p variant — lo-fi ning kuchi.");
  t.c(3, "Prototip testida foydalanuvchilar asosan rang haqida gapirib, vazifaga e'tibor bermadi. Bu nimaning belgisi bo'lishi mumkin?", ["Erta bosqichda haddan tashqari hi-fi prototip ishlatilgan", "Foydalanuvchilar noto'g'ri", "Test kerak emas", "Prototip juda oddiy"], "Tuzilma sinalayotganda vizual tafsilotlar chalg'itadi.");
  t.c(1, "Prototipning asosiy maqsadi?", ["G'oyani ishlab chiqishdan oldin foydalanuvchilar bilan sinab, xatolarni erta topish", "Mahsulotni sotish", "Kod yozishni o'rganish", "Rasm chizish"], "Prototipda xatoni tuzatish kodlangan mahsulotdagidan ancha arzon.");
  t.c(2, "Lo-fi prototipning kamchiligi?", ["Vizual detallar va mikro-interaksiyalarni sinab bo'lmaydi", "Juda qimmat", "Juda sekin yasaladi", "Faqat dasturchilar yasaydi"], "Har bir prototip turi o'z bosqichida foydali.");
  t.c(2, "Clickable (bosiladigan) prototip nima?", ["Ekranlar bog'langan, tugmalar bosilganda keyingi ekranga o'tadigan prototip", "Qog'oz eskiz", "Faqat bitta rasm", "Kod"], "Figma Prototype rejimida ekranlar ulanadi.");
  t.w(1, "Qog'ozdagi eskiz qaysi turdagi prototip? (lo-fi yoki hi-fi)", ["lo-fi", "low-fidelity", "lofi", "low fidelity"], "Lo-fi (low-fidelity) — oddiy, tez va arzon prototip: qog'oz eskiz, kulrang wireframe.");
  t.w(2, "Ranglarsiz, ekran tuzilmasini ko'rsatuvchi sxema inglizcha qanday ataladi? (1 so'z)", ["wireframe"], "Wireframe — ekranning «chizmasi»: elementlar joylashuvi, ranglarsiz. Tartib: Sketch → Wireframe → Mockup → Prototip.");
  t.w(3, "Statik, real ko'rinishli, lekin bosilmaydigan dizayn inglizcha qanday ataladi? (1 so'z)", ["mockup", "mock-up"], "Mockup — real ranglar va shriftlar bilan statik dizayn; prototipdan farqi — bosilmaydi.");
  t.c(3, "Prototip bilan MVP ning farqi?", ["Prototip — sinov uchun namuna (ko'pincha ishlamaydigan); MVP — real foydalanuvchilarga chiqarilgan minimal ishlaydigan mahsulot", "Farqi yo'q", "MVP — qog'oz eskiz", "Prototip — yakuniy mahsulot"], "MVP — Minimum Viable Product.");
  t.c(1, "Figma'da prototip qanday ko'riladi?", ["Present (▶) tugmasi orqali", "Export PDF", "Ctrl + P chop etish", "Faylni o'chirish"], "Present prototipni to'liq ekranda ochadi.");
});

export const flows = topic("ux10", "flows", (t) => {
  t.c(1, "User flow nima?", ["Foydalanuvchining kirish nuqtasidan maqsadgacha bo'lgan yo'li diagrammasi (tarmoqlar bilan)", "Saytning ranglari", "Server sxemasi", "Logotip"], "Masalan: kirish → mahsulot → savat → to'lov → tasdiq.");
  t.c(1, "Flow diagrammasida romb nimani bildiradi?", ["Qaror (Ha/Yo'q)", "Boshlanish", "Ekran", "Tugash"], "Romb — tarmoqlanish: «Tizimga kirganmi?»");
  t.c(1, "Flow diagrammasida oval (ellips) nimani bildiradi?", ["Boshlanish yoki tugash nuqtasi", "Qaror", "Ekran", "Ma'lumotlar bazasi"], "Oval — start/end (blok-sxemalardagi kabi).");
  t.c(1, "Flow diagrammasida to'rtburchak odatda nimani bildiradi?", ["Ekran (sahifa) yoki amal", "Qaror", "Boshlanish", "Xato"], "To'rtburchak — foydalanuvchi ko'radigan ekran yoki bajaradigan qadam.");
  t.c(2, "Task flow va user flow farqi?", ["Task flow — bitta vazifaning chiziqli yo'li (tarmoqsiz), user flow — tarmoqlar va turli holatlar bilan", "Farqi yo'q", "Task flow kattaroq", "User flow faqat qog'ozda"], "Task flow: «Parolni o'zgartirish» qadamlari ketma-ket.");
  t.c(2, "Wireflow nima?", ["Wireframe ekranlari va ular orasidagi o'tish strelkalari birga", "Faqat strelkalar", "Faqat ranglar", "Kod sxemasi"], "Wireflow — ekranlar + oqim; mobil ilovalar uchun qulay.");
  t.c(2, "Flow diagrammasi qanday muammolarni topishga yordam beradi?", ["Ortiqcha qadamlar va berk ko'chalar (dead end)", "Shrift xatolarini", "Server xatolarini", "Ranglar mosligini"], "Dead end — foydalanuvchi chiqib keta olmaydigan holat.");
  t.c(2, "Dead end (berk ko'cha) nima?", ["Foydalanuvchi keyingi qadamni topa olmaydigan yoki orqaga qayta olmaydigan ekran", "Sahifa oxiri", "Footer", "Reklama"], "Masalan, xato sahifasida «Bosh sahifaga» tugmasi yo'q.");
  t.c(3, "Kirish (login) flowidagi qaror nuqtasiga misol?", ["«Parol to'g'rimi?» — Ha: bosh sahifa; Yo'q: xato xabari va qayta urinish", "«Logotip ko'k rangdami?»", "«Server qayerda?»", "«Bugun dushanbami?»"], "Har qaror ikki (yoki ko'p) tarmoqqa olib boradi va har biri biror joyga yetishi kerak.");
  t.c(3, "Xarid flowida «To'lov muvaffaqiyatsiz» tarmog'i chizilmagan. Bu nimaga olib keladi?", ["Dizayner xato holatini o'ylamagan — real ilovada foydalanuvchi berk ko'chaga tushishi mumkin", "Hech narsaga", "Flow qisqaroq va yaxshiroq bo'ladi", "To'lov doim muvaffaqiyatli"], "Flow faqat «baxtli yo'l» (happy path) emas, xato holatlarini ham qamraydi.");
  t.c(3, "Happy path nima?", ["Hech qanday xatosiz, eng oddiy muvaffaqiyatli yo'l", "Eng uzun yo'l", "Xato yo'li", "Reklama yo'li"], "Dizayn happy path'dan boshlanadi, keyin chekka holatlar qo'shiladi.");
  t.c(1, "Flow diagrammasida strelkalar nimani ko'rsatadi?", ["Foydalanuvchi harakatining yo'nalishi", "Ekran o'lchami", "Rang", "Vaqt"], "Strelka — keyingi qadam.");
  t.c(2, "User flow qaysi bosqichda chiziladi?", ["Wireframe va prototipdan oldin — tuzilmani rejalashtirish uchun", "Mahsulot chiqqandan keyin", "Faqat marketingda", "Hech qachon"], "Avval yo'l, keyin ekranlar.");
  t.c(3, "Ro'yxatdan o'tish flowi 9 qadamdan iborat. Yaxshilash yo'li?", ["Ixtiyoriy maydonlarni keyinga qoldirib, qadamlarni birlashtirish (masalan, 3 qadam)", "Yana qadam qo'shish", "Flowni chizmaslik", "Har qadamga reklama"], "Har ortiqcha qadam foydalanuvchi yo'qotish ehtimolini oshiradi.");
  t.w(1, "Flow diagrammasida qaror qaysi shakl bilan belgilanadi? (1 so'z)", ["romb", "diamond"], "Romb — qaror (Ha/Yo'q). Oval — boshlanish/tugash, to'rtburchak — ekran yoki amal, strelka — yo'nalish.");
  t.w(2, "Wireframe ekranlari va o'tishlarni birlashtirgan diagramma nomi? (1 so'z)", ["wireflow"], "Wireflow = wireframe + flow: ekranlar va ular orasidagi o'tish strelkalari bitta diagrammada.");
  t.w(3, "Xatosiz eng oddiy muvaffaqiyatli yo'l inglizcha qanday ataladi? (2 so'z)", ["happy path"], "Happy path — «baxtli yo'l»: hech qanday xatosiz eng oddiy yo'l. Dizayn undan boshlanadi, keyin xato holatlari qo'shiladi.");
  t.c(2, "FigJam'da flow diagrammasini chizishning afzalligi?", ["Tayyor shakllar, ulanuvchi strelkalar va jamoa bilan birga ishlash", "Kod avtomatik yoziladi", "Faqat chop etish uchun", "Afzalligi yo'q"], "FigJam'da shakllar va connectorlar bilan tez chiziladi.");
  t.c(3, "Flowda «Tizimga kirgan?» qarori «Yo'q» tarmog'i qayerga olib borishi kerak?", ["Login/ro'yxatdan o'tish ekraniga, so'ng foydalanuvchi to'xtagan joyiga qaytarish", "Hech qayerga", "Ilovani yopishga", "Bosh sahifaga va hammasini qaytadan"], "Foydalanuvchi kirgandan so'ng boshlagan ishini davom ettira olishi kerak.");
});

export const figma = topic("ux10", "figma", (t) => {
  t.c(1, "Figma'da yangi Frame yaratish tugmasi?", ["F (yoki A)", "R", "T", "P"], "R — to'rtburchak, T — matn, P — pero (pen).");
  t.c(1, "Figma'da matn qo'shish tugmasi?", ["T", "F", "R", "O"], "T — Text. Boshqa tezkor tugmalar: F — Frame, R — to'rtburchak, O — ellips, P — pero.");
  t.c(1, "Figma'da to'rtburchak chizish tugmasi?", ["R", "T", "F", "L"], "R — Rectangle; O — ellips; L — chiziq.");
  t.c(1, "Frame nima?", ["Ekran yoki maket konteyneri — ichida elementlar joylashadi", "Rasm filtri", "Shrift", "Rang"], "Frame'ga tayyor o'lcham (iPhone, Desktop) tanlash mumkin.");
  t.c(1, "Prototipni ishga tushirib ko'rish uchun qaysi tugma?", ["Present (▶)", "Export", "Share", "Comment"], "Present — prototipni ko'rish rejimi.");
  t.c(2, "Prototype rejimida connection qanday tuziladi?", ["Element tanlanib, uning yonidagi doirachani kerakli frame'ga tortib ulash", "Elementni o'chirish", "Ctrl + C bosish", "Rangni o'zgartirish"], "Har ulanishda trigger, action va animation tanlanadi.");
  t.c(2, "Prototype'dagi «trigger» nima?", ["O'tishni ishga tushiradigan hodisa: On click, While hovering, After delay", "Ekran rangi", "Shrift turi", "Fayl nomi"], "Trigger → Action → Animation.");
  t.c(2, "«Navigate to» action nima qiladi?", ["Boshqa frame (ekran)ga o'tadi", "Oynani ochadi (ustiga)", "Faylni yopadi", "Rangni o'zgartiradi"], "Open overlay — joriy ekran ustida modal/menyu ochadi.");
  t.c(2, "«Open overlay» qachon ishlatiladi?", ["Modal oyna, ochiladigan menyu yoki pastki sheet ko'rsatish uchun", "Butunlay yangi sahifaga o'tish uchun", "Faylni saqlash uchun", "Rangni tanlash uchun"], "Overlay joriy ekran ustida paydo bo'ladi.");
  t.c(2, "Smart animate qanday ishlaydi?", ["Ikki frame'dagi bir xil nomli qatlamlarning o'zgarishini silliq animatsiya qiladi", "Tasodifiy animatsiya qo'shadi", "Videoni import qiladi", "Ranglarni avtomatik tanlaydi"], "Qatlam nomlari bir xil bo'lishi muhim!", "Smart animate — bir xil nom, har xil holat.");
  t.c(2, "Figma Mirror nima uchun?", ["Prototipni haqiqiy telefonda sinab ko'rish uchun", "Rasmni aks ettirish uchun", "Faylni nusxalash uchun", "Kod yozish uchun"], "Telefon ekranida o'lcham va bosish qulayligini tekshirish mumkin.");
  t.c(2, "Constraints nima?", ["Frame o'lchami o'zgarganda element qanday joylashishini belgilovchi qoidalar (chap, o'ng, markaz, scale)", "Rang cheklovi", "Fayl hajmi", "Shrift turi"], "Masalan, tugma doim pastda va markazda qolsin.");
  t.c(3, "Prototipda tugmaga sichqoncha kelganda rang o'zgarishi kerak. Qaysi trigger?", ["While hovering (yoki Variants bilan interactive component)", "On click", "After delay", "On drag"], "Hover holati uchun «While hovering» yoki variantlar orasidagi «Change to».");
  t.c(3, "Splash ekrandan 2 soniyadan keyin bosh ekranga avtomatik o'tish uchun qaysi trigger?", ["After delay (2000 ms)", "On click", "While pressing", "Key/Gamepad"], "After delay — vaqt o'tgach avtomatik o'tish.");
  t.c(3, "Smart animate ishlamayapti: element siljimasdan shunchaki almashmoqda. Eng ehtimolli sabab?", ["Ikki frame'dagi qatlam nomlari har xil", "Kompyuter sekin", "Rang noto'g'ri", "Frame juda katta"], "Figma qatlamlarni nomi bo'yicha moslaydi.");
  t.c(1, "Wireframe qanday ko'rinishda bo'ladi?", ["Asosan kulrang bloklar, oddiy shakllar va matn — ranglarsiz", "To'liq rangli va rasmlar bilan", "Animatsiyali", "3D"], "Avval struktura, keyin vizual dizayn.");
  t.c(2, "Figma'da elementni nusxalash (duplicate) tezkor tugmasi?", ["Ctrl + D", "Ctrl + G", "Ctrl + K", "Shift + A"], "Ctrl + G — guruhlash; Ctrl + Alt + K — komponent yaratish.");
  t.c(2, "Figma'da elementlarni guruhlash tezkor tugmasi?", ["Ctrl + G", "Ctrl + D", "Ctrl + Z", "Ctrl + B"], "Ctrl + G — group; Ctrl + Shift + G — guruhni bo'lish.");
  t.c(3, "Scroll qilinadigan ro'yxatni prototipda qanday qilinadi?", ["Frame'ning Overflow scrolling (Vertical) sozlamasi va kontent frame'dan uzunroq bo'lishi", "Har elementni alohida ulash", "Videoni qo'yish", "Imkonsiz"], "Prototype panelida Overflow behavior: Vertical scrolling.");
  t.c(3, "Pastki tab bar scroll paytida joyida qolishi uchun nima qilinadi?", ["Uni «Fix position when scrolling» (Fixed) deb belgilash", "Har ekranga qayta chizish", "Rangini o'zgartirish", "Uni o'chirish"], "Sticky/fixed elementlar uchun maxsus sozlama.");
  t.w(1, "Figma'da Frame yaratish tezkor tugmasi (1 harf).", ["F", "A"], "F (yoki A) — Frame: ekran yoki maket konteyneri. T — matn, R — to'rtburchak.");
  t.w(2, "Boshqa frame'ga o'tadigan prototype action nomi (2 so'z, inglizcha).", ["Navigate to", "navigate"], "Navigate to — boshqa frame'ga o'tadi. Open overlay esa joriy ekran ustida oyna ochadi.");
  t.w(3, "Bir xil nomli qatlamlarni silliq animatsiya qiluvchi Figma funksiyasi (2 so'z).", ["Smart animate", "smart-animate", "smartanimate"], "Smart animate — ikki frame'dagi BIR XIL NOMLI qatlamlarning o'zgarishini silliq animatsiya qiladi.");
  t.c(1, "Figma qayerda ishlaydi?", ["Brauzerda va desktop ilovada, bulutda saqlanadi", "Faqat telefonda", "Faqat internetsiz", "Faqat Linux'da"], "Figma — bulutli, jamoa bilan real vaqtda ishlash mumkin.");
});

export const mobile = topic("ux10", "mobile", (t, rand) => {
  t.c(1, "Material Design kimning dizayn tizimi?", ["Google (Android)", "Apple (iOS)", "Microsoft", "Meta"], "Apple'niki — Human Interface Guidelines (HIG).");
  t.c(1, "Apple'ning dizayn qo'llanmasi qanday ataladi?", ["Human Interface Guidelines (HIG)", "Material Design", "Fluent UI", "Bootstrap"], "HIG — iOS, iPadOS, macOS uchun.");
  t.c(1, "Mobile-first yondashuvi nima?", ["Avval kichik (mobil) ekran uchun loyihalab, keyin kattaroqlarga kengaytirish", "Faqat mobil ilova yaratish", "Avval desktop, keyin mobil", "Mobilni e'tiborsiz qoldirish"], "Kichik ekranda eng muhimi qoladi — bu dizaynni soddalashtiradi.");
  t.c(1, "FAB (Floating Action Button) qaysi platformaga xos?", ["Android (Material Design)", "iOS", "Windows", "Smart TV"], "FAB — ekran ustida «suzib» turuvchi asosiy amal tugmasi (+).");
  t.c(2, "iPhone 14/15 uchun odatiy frame o'lchami?", ["390 × 844 pt", "1920 × 1080 px", "360 × 640 pt", "1024 × 768 pt"], "Android uchun odatiy — 360 × 800 dp.");
  t.c(2, "Android uchun odatiy frame o'lchami?", ["360 × 800 dp", "390 × 844 dp", "1440 × 900 dp", "768 × 1024 dp"], "Ko'p Android telefonlarning mantiqiy kengligi 360 dp atrofida.");
  t.c(2, "«Bosh barmoq zonasi» (thumb zone) nima?", ["Telefonni bir qo'lda ushlaganda bosh barmoq oson yetadigan ekran qismi (asosan pastki o'rta)", "Barmoq izi skaneri", "Ekranning yuqori burchagi", "Telefon orqasi"], "Asosiy amallar pastda joylashtiriladi.");
  t.c(2, "Nega asosiy navigatsiya mobil ilovada ko'pincha pastga (tab bar) qo'yiladi?", ["Bosh barmoq osongina yetadi", "Chiroyli bo'lgani uchun", "Yuqorida joy yo'q", "Qonun talab qiladi"], "Katta ekranlarda yuqori burchakka yetish qiyin.");
  t.c(2, "iOS ilovalarida asosiy bo'limlar orasida o'tish odatda qanday?", ["Pastki Tab bar", "FAB", "Hamburger menyu faqat", "Klaviatura"], "HIG tab bar'ni asosiy navigatsiya uchun tavsiya etadi.");
  t.c(3, "Mobil prototipni sinashning eng ishonchli usuli?", ["Haqiqiy telefonda real foydalanuvchilar bilan (masalan, Figma Mirror orqali)", "Faqat kompyuter ekranida ko'rish", "Dizaynerning o'zi sinashi", "Sinamaslik"], "Telefonda o'lchamlar, bosish va o'qilish boshqacha seziladi.");
  t.c(3, "Mobil formada telefon raqami maydoni uchun qaysi yechim UX ga eng mos?", ["Raqamli klaviatura (inputmode=tel) va +998 prefiksi tayyor turishi", "Oddiy harfli klaviatura", "Raqamni 3 ta alohida oynaga bo'lish va prefikssiz", "Raqamni ovoz bilan aytish majburiy"], "Kerakli klaviatura — kamroq xato va tezroq kiritish.");
  t.c(3, "Mobil ilovada 6 ta asosiy bo'lim bor. Tab bar uchun nima qilinadi?", ["Eng muhim 4–5 tasi tab bar'da, qolganlari «Ko'proq» bo'limida", "Hammasini tab bar'ga sig'dirish", "Tab bar ishlatmaslik", "Har biri uchun alohida ilova"], "Tab bar 5 tadan oshmasligi kerak.");
  t.c(1, "dp (density-independent pixel) nima?", ["Ekran zichligiga bog'liq bo'lmagan Android o'lchov birligi", "Rang kodi", "Fayl formati", "Shrift nomi"], "iOS'da shunga o'xshash birlik — pt.");
  t.c(2, "Mobil ilovada matnning minimal tavsiya etilgan o'lchami?", ["~16 (body), mayda yozuvlar kamida 12", "6", "8", "40"], "Kichik matn telefonda o'qilmaydi.");
  t.c(2, "Responsive dizayn nima?", ["Interfeys turli ekran o'lchamlariga moslashadi", "Faqat bitta o'lcham", "Tez javob beruvchi server", "Animatsiya turi"], "Bitta sayt telefon, planshet va kompyuterda yaxshi ko'rinadi.");
  t.c(3, "Android'da asosiy «Yangi xabar yozish» amali uchun Material Design nimani taklif qiladi?", ["Pastki o'ng burchakdagi FAB (+ / qalam ikonka)", "Yuqori chap burchakdagi kichik matn", "Hamburger menyu ichida yashirish", "Har ekranda turli joyda"], "FAB — ekrandagi eng muhim amal.");
  t.w(1, "Google'ning dizayn tizimi nomi (2 so'z).", ["Material Design", "material"], "Material Design.");
  t.w(2, "Avval kichik ekran uchun loyihalash yondashuvi inglizcha nomi?", ["mobile-first", "mobile first"], "Mobile-first — avval telefon uchun, keyin kattaroq ekranlar uchun loyihalash: kichik ekranda eng muhimi qoladi.");
  t.w(3, "Apple dizayn qo'llanmasining qisqartmasi (3 harf).", ["HIG"], "HIG — Human Interface Guidelines.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 10 && guard++ < 300) {
    const w = pick(rand, [360, 375, 390, 393, 412]);
    const m = pick(rand, [16, 20, 24]);
    const n = pick(rand, [2, 3]);
    const g = pick(rand, [8, 12, 16]);
    const card = (w - 2 * m - (n - 1) * g) / n;
    if (!Number.isInteger(card)) continue;
    const prompt = `Mobil ekran kengligi ${w}, chetlar (margin) ${m}, kartochkalar orasi ${g}. Bir qatorda ${n} ta teng kartochka bo'lsa, bitta kartochka kengligi qancha?`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    const naive = Math.round((w / n) * 10) / 10;
    t.c(3, prompt, distinct(String(card), [String(naive), String((w - 2 * m) / n), String(card + g)], () => String(card - 8)), `(${w} − 2×${m} − ${n - 1}×${g}) / ${n} = ${w - 2 * m - (n - 1) * g} / ${n} = ${card}.`, "Kenglikdan avval chetlar va oraliqlar ayriladi.");
  }
});
