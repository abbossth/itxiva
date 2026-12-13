import { classify, distinct, pairQuestions, sample, topic, type Pair } from "./helpers";

// 10–11-sinf · UI/UX (qo'shimcha, 2): rang va tipografiya, grid, elementlar, UI kit, prototip, flow, Figma, mobil.

const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");

export const colorMore = topic("ux10", "color", (t, rand) => {
  // HEX ↔ RGB
  const cols: [number, number, number, string][] = [[255, 0, 0, "qizil"], [0, 128, 0, "yashil"], [0, 0, 255, "ko'k"], [255, 255, 255, "oq"], [0, 0, 0, "qora"], [255, 255, 0, "sariq"], [128, 128, 128, "kulrang"], [255, 165, 0, "to'q sariq"]];
  for (const [r, g, b, name] of cols) {
    const hex = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
    t.c(3, `RGB(${r}, ${g}, ${b}) rangining HEX kodi qaysi?`, distinct(hex, [`#${hex2(b)}${hex2(g)}${hex2(r)}`, `#${hex2(255 - r)}${hex2(255 - g)}${hex2(255 - b)}`, `#${hex2(g)}${hex2(r)}${hex2(b)}`], () => sample(rand, ["#F0F0F0", "#FF00FF", "#00FFFF", "#808000", "#7F7F7F", "#FFFFFE", "#0A0A0A"], 1)[0]), `HEX — har kanal 2 ta 16-lik raqam: ${r} → ${hex2(r)}, ${g} → ${hex2(g)}, ${b} → ${hex2(b)}. Bu — ${name}.`, "#RRGGBB: 00 — yo'q, FF (255) — to'liq.");
  }
  for (const [hex, name, wr] of [["#FFFFFF", "oq", ["qora", "kulrang", "ko'k"]], ["#000000", "qora", ["oq", "kulrang", "qizil"]], ["#FF0000", "qizil", ["yashil", "ko'k", "sariq"]], ["#00FF00", "yashil", ["qizil", "ko'k", "sariq"]], ["#0000FF", "ko'k", ["qizil", "yashil", "qora"]], ["#FFFF00", "sariq", ["ko'k", "qizil", "oq"]]] as const) {
    t.c(2, `${hex} qaysi rang?`, [name, ...wr], `${hex}: R = ${hex.slice(1, 3)}, G = ${hex.slice(3, 5)}, B = ${hex.slice(5, 7)} → ${name}.`, "Qizil + yashil = sariq (ekranda, RGB da).");
  }
  const psy: Pair[] = [
    { a: "Ko'k", b: "ishonch va xotirjamlik — bank va IT kompaniyalari" },
    { a: "Qizil", b: "xavf, shoshilinchlik, «chegirma tugayapti»" },
    { a: "Yashil", b: "muvaffaqiyat, tabiat, «to'lov amalga oshdi»" },
    { a: "Sariq", b: "ogohlantirish va quvonch" },
    { a: "Qora", b: "hashamat va jiddiylik — premium brendlar" },
    { a: "To'q sariq", b: "energiya va do'stona chaqiriq (CTA tugmalari)" },
  ];
  pairQuestions(t, rand, psy, { fwd: (p) => `${p.a} rang odatda qanday his uyg'otadi?`, back: (p) => `Qaysi rang ko'pincha ${p.b} bilan bog'lanadi?`, levels: [1, 2] });
  // 60-30-10
  for (const area of [1000, 1440, 800, 2000]) {
    t.c(3, `60-30-10 qoidasi bo'yicha ${area} px balandlikdagi sahifaning qancha qismi urg'u (accent) rangda bo'ladi?`, distinct(`${area * 0.1} px`, [`${area * 0.3} px`, `${area * 0.6} px`, `${area * 0.01} px`], () => `${area * 0.2} px`), `Urg'u — 10%: ${area} × 0.1 = ${area * 0.1} px. Asosiy rang — 60% (${area * 0.6}), ikkinchi daraja — 30% (${area * 0.3}).`);
  }
  classify(t, rand, 2, (x) => `«${x}» — qaysi shrift turi?`, ["Serif (tirnoqli)", "Sans-serif (tirnoqsiz)", "Monospace (bir xil kenglik)", "Script (qo'lyozma)"], [
    ["Times New Roman", "Serif (tirnoqli)", "Harflar uchida kichik «tirnoq»lar bor — serif."],
    ["Georgia", "Serif (tirnoqli)", "Klassik tirnoqli shrift."],
    ["Arial", "Sans-serif (tirnoqsiz)", "Tirnoqsiz, ekranda o'qishga qulay."],
    ["Inter", "Sans-serif (tirnoqsiz)", "Zamonaviy interfeys shrifti — sans-serif."],
    ["Roboto", "Sans-serif (tirnoqsiz)", "Android standart shrifti — sans-serif."],
    ["Courier New", "Monospace (bir xil kenglik)", "Har belgi bir xil kenglikda — kod uchun."],
  ]);
  classify(t, rand, 2, (x) => `${x} — qaysi rang modeli kerak?`, ["RGB / HEX", "CMYK"], [
    ["Mobil ilova interfeysi", "RGB / HEX", "Ekran nur chiqaradi — RGB."],
    ["Veb-sayt tugmasi rangi", "RGB / HEX", "Brauzer HEX/RGB bilan ishlaydi."],
    ["Bosmaxonada chop etiladigan afisha", "CMYK", "Qog'ozga bo'yoq — CMYK (Cyan, Magenta, Yellow, Key/qora)."],
    ["Vizit kartochka (qog'oz)", "CMYK", "Chop etish — CMYK."],
  ]);
  t.c(1, "Oddiy matn uchun tavsiya etiladigan minimal shrift o'lchami?", ["16px", "8px", "10px", "40px"], "16px — ekranda qulay o'qiladigan minimal o'lcham.");
  t.c(2, "Qator oralig'i (line-height) uchun tavsiya etiladigan qiymat?", ["1.4–1.6", "0.5", "3.0", "1.0 dan kam"], "Juda zich qatorlar o'qishni qiyinlashtiradi; ~1.5 — optimal.");
  t.c(3, "Bitta sahifada nechta shrift oilasi ishlatish tavsiya etiladi?", ["1–2 ta", "5–6 ta", "Har sarlavhaga alohida", "Cheklov yo'q"], "Ko'p shrift tartibsizlik beradi; 1–2 oila va ularning qalinliklari yetarli.");
  t.w(2, "Chop etish uchun ishlatiladigan rang modeli (4 harf).", ["CMYK"], "CMYK — bosma uchun.");
});

export const gridMore = topic("ux10", "grid", (t, rand) => {
  // Ustun kengligi
  const gs: [number, number, number, number][] = [[1200, 12, 24, 24], [1440, 12, 24, 72], [768, 8, 16, 32], [360, 4, 16, 16], [1280, 12, 32, 80], [390, 4, 16, 19], [1024, 8, 24, 40], [960, 12, 20, 10]];
  for (const [w, c, g, m] of gs) {
    const col = (w - 2 * m - (c - 1) * g) / c;
    const cs = Number.isInteger(col) ? String(col) : col.toFixed(1);
    t.c(3, `Ekran ${w}px, ${c} ustun, gutter ${g}px, chetlar (margin) ${m}px. Bitta ustun kengligi qancha?`, distinct(`${cs}px`, [`${(w / c).toFixed(Number.isInteger(w / c) ? 0 : 1)}px`, `${((w - c * g) / c).toFixed(Number.isInteger((w - c * g) / c) ? 0 : 1)}px`, `${((w - 2 * m) / c).toFixed(Number.isInteger((w - 2 * m) / c) ? 0 : 1)}px`], () => `${Math.round(col) + 4}px`), `Ustunlar uchun joy: ${w} − 2×${m} − ${c - 1}×${g} = ${w - 2 * m - (c - 1) * g}px. ${c} ga bo'lamiz: ${cs}px.`, `Gutter'lar soni ustunlardan bitta kam: ${c} ustun → ${c - 1} gutter.`);
  }
  // 8-pt
  t.c(1, "Qaysi oraliq (spacing) 8-pt tizimiga mos?", ["24px", "15px", "30px", "45px"], "8-pt tizimida qiymatlar 8 ga karrali: 24 = 8 × 3. 15, 30, 45 — 8 ga bo'linmaydi.", "8, 16, 24, 32, 40, 48 … (mayda joylarda 4).");
  t.c(2, "Qaysi qatordagi barcha qiymatlar 8-pt tizimiga mos?", ["8, 16, 32, 48", "8, 15, 30, 45", "10, 20, 30, 40", "6, 12, 18, 24"], "Faqat birinchi qatordagi qiymatlarning hammasi 8 ga karrali.");
  for (const v of [7, 13, 22, 35, 50, 30, 45, 60]) {
    const near = Math.round(v / 8) * 8 || 8;
    t.c(3, `8-pt tizimida ${v}px oraliqni qaysi qiymatga yaxlitlash to'g'ri?`, distinct(`${near}px`, [`${v + 1}px`, `${near + 8}px`, `${Math.max(near - 8, 4) === near ? near + 16 : Math.max(near - 8, 4)}px`], () => `${near + 16}px`), `${v} ga eng yaqin 8 ga karrali son — ${near}.`);
  }
  for (const [d, n] of [["desktop", "12"], ["planshet", "8"], ["mobil telefon", "4"]] as const) {
    t.c(1, `Odatda ${d} uchun nechta ustunli grid ishlatiladi?`, [n, ...["12", "8", "4", "16"].filter((x) => x !== n)] as [string, string, string, string], "Desktop — 12, planshet — 8, mobil — 4 ustun.");
  }
  const parts: Pair[] = [
    { a: "Column (ustun)", b: "kontent joylashadigan vertikal bo'lak" },
    { a: "Gutter", b: "ustunlar orasidagi bo'sh joy" },
    { a: "Margin", b: "grid bilan ekran cheti orasidagi bo'sh joy" },
    { a: "Breakpoint", b: "layout o'zgaradigan ekran kengligi (masalan 768px)" },
    { a: "White space", b: "elementlar atrofidagi «nafas oladigan» bo'sh joy" },
  ];
  pairQuestions(t, rand, parts, { fwd: (p) => `Gridda «${p.a}» nima?`, back: (p) => `Qaysi atama: ${p.b}?`, levels: [1, 2] });
  classify(t, rand, 2, (x) => `«${x}» — qaysi gestalt tamoyili?`, ["Yaqinlik (proximity)", "O'xshashlik (similarity)", "Yopiqlik (closure)", "Davomiylik (continuity)"], [
    ["Bir-biriga yaqin turgan forma maydonlari bitta guruh bo'lib ko'rinadi", "Yaqinlik (proximity)", "Yaqin elementlarni miya bir guruh deb qabul qiladi."],
    ["Barcha havolalar ko'k va tagi chizilgan — biz ularni bir xil vazifali deb bilamiz", "O'xshashlik (similarity)", "Bir xil ko'rinish → bir xil vazifa."],
    ["Uzilgan doiradan iborat logotipni baribir doira deb ko'ramiz", "Yopiqlik (closure)", "Miya yetishmagan qismni o'zi to'ldiradi."],
    ["Gorizontal karusel chetida yarim kartochka ko'rinib turadi — davomi borligini tushunamiz", "Davomiylik (continuity)", "Ko'z chiziq yo'nalishini davom ettiradi."],
  ]);
  t.c(2, "Vizual ierarxiya qanday yaratiladi?", ["O'lcham, rang, kontrast va joylashuv orqali", "Hamma narsani bir xil o'lchamda qilish orqali", "Faqat animatsiya orqali", "Matnni ko'paytirish orqali"], "Eng muhim element katta, kontrastli va yuqorida bo'ladi.");
  t.w(2, "Figma'da Layout Grid'ni ko'rsatish/yashirish tugmalari (masalan: Shift+Ctrl+X).", ["Shift+Ctrl+4", "Ctrl+Shift+4"], "Shift+Ctrl+4 — layout grid'ni yoqish/o'chirish.");
});

export const elementsMore = topic("ux10", "elements", (t, rand) => {
  classify(t, rand, 2, (x) => `Tugma holati: «${x}» — bu qaysi holat?`, ["Default", "Hover", "Active (pressed)", "Focus", "Disabled"], [
    ["Sichqoncha tugma ustiga kelganda rang biroz to'qlashadi", "Hover", "Kursor ustida — hover."],
    ["Barmoq bosib turilganda tugma biroz ichkariga «botadi»", "Active (pressed)", "Bosilgan payt — active."],
    ["Tab bilan kelinganda tugma atrofida ko'k chiziq paydo bo'ladi", "Focus", "Klaviatura fokusi — focus; accessibility uchun muhim."],
    ["Forma to'ldirilmaguncha tugma kulrang va bosilmaydi", "Disabled", "Faol emas — disabled."],
    ["Sahifa ochilgandagi oddiy ko'rinish", "Default", "Hech qanday ta'sir yo'q — default."],
  ]);
  classify(t, rand, 2, (x) => `«${x}» — qaysi navigatsiya turi?`, ["Tab bar", "Breadcrumbs", "Sidebar", "Hamburger menyu", "Header"], [
    ["Bosh sahifa › Katalog › Telefonlar › iPhone 15", "Breadcrumbs", "Qaysi sahifadaligingizni ko'rsatadigan yo'l — breadcrumbs (non ushoqlari)."],
    ["Ilova pastida 4 ta ikonka: Asosiy, Qidiruv, Savat, Profil", "Tab bar", "Mobil pastki panel — tab bar (3–5 band)."],
    ["Admin panelda chap tomonda vertikal bo'limlar ro'yxati", "Sidebar", "Yon panel — sidebar."],
    ["Mobil saytda ☰ belgisi bosilganda menyu ochiladi", "Hamburger menyu", "Joy tejaydi, lekin bo'limlarni yashiradi."],
    ["Sayt tepasida logotip va gorizontal menyu", "Header", "Yuqori navigatsiya — header."],
  ]);
  // Bosish maydoni
  const tgt: [number, "iOS" | "Android"][] = [[40, "iOS"], [44, "iOS"], [48, "Android"], [36, "Android"], [52, "iOS"], [44, "Android"]];
  for (const [s, p] of tgt) {
    const need = p === "iOS" ? 44 : 48;
    const ok = s >= need;
    t.c(3, `${p} ilovasida tugmaning bosish maydoni ${s}×${s} ${p === "iOS" ? "pt" : "dp"}. Bu tavsiyaga mosmi?`, [ok ? "Ha, mos" : "Yo'q, kichik", ok ? "Yo'q, kichik" : "Ha, mos", "Yo'q, juda katta", "O'lcham muhim emas"], `${p}: kamida ${need}×${need}. ${s} ${ok ? "≥" : "<"} ${need}.`, "iOS — 44 pt, Android — 48 dp.");
  }
  t.c(2, "Ikonkalar to'plami qanday bo'lishi kerak?", ["Bir uslubda: bir xil chiziq qalinligi va o'lcham", "Har biri boshqa uslubda", "Faqat rangli rasmlar", "Har xil o'lchamda"], "Izchil ikonkalar interfeysni tartibli ko'rsatadi.");
  t.c(3, "«O'chirish» kabi xavfli amal tugmasi qanday ko'rinishda bo'lgani ma'qul?", ["Qizil rangli va tasdiqlash oynasi bilan", "Eng katta primary tugma", "Ko'rinmas", "Yashil rangli"], "Xavfli amal ajralib turishi va tasodifan bosilmasligi kerak.");
  t.w(2, "Android bo'yicha minimal bosish maydoni (son, dp).", ["48", "48dp"], "48×48 dp.");
});

export const uikitMore = topic("ux10", "uikit", (t, rand) => {
  const pairs: Pair[] = [
    { a: "Component (main)", b: "asosiy element — o'zgarsa barcha nusxalar yangilanadi" },
    { a: "Instance", b: "komponentning nusxasi" },
    { a: "Variants", b: "bitta komponentning holatlari (size, state, type) bir to'plamda" },
    { a: "Auto layout", b: "kontentga qarab avtomatik o'lcham va oraliq (Flexbox'ga o'xshash)" },
    { a: "Dizayn tokeni", b: "rang yoki o'lcham qiymatining nomlangan o'zgaruvchisi (color/primary)" },
    { a: "Style guide", b: "ranglar, matn uslublari, oraliqlar va ularni ishlatish qoidalari" },
    { a: "UI kit", b: "tayyor komponentlar to'plami (tugma, input, kartochka)" },
    { a: "Dizayn tizimi", b: "UI kit + qoidalar + tamoyillar + kod" },
  ];
  pairQuestions(t, rand, pairs, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi tushuncha: ${p.b}?`, levels: [1, 2] });
  classify(t, rand, 3, (x) => `Vaziyat: ${x}. Qaysi Figma vositasi yordam beradi?`, ["Component va Instance", "Variants", "Auto layout", "Dizayn tokenlari / Styles"], [
    ["30 ta ekrandagi «Saqlash» tugmasining radiusini bir joyda o'zgartirish kerak", "Component va Instance", "Asosiy komponent o'zgarsa, barcha nusxalar yangilanadi."],
    ["Tugmaning Small/Medium/Large va Default/Hover/Disabled holatlarini bitta komponentda saqlash", "Variants", "Holatlar to'plami — variants."],
    ["Tugma matni uzaysa, tugma o'zi kengayishi kerak", "Auto layout", "Kontentga moslashadigan o'lcham — auto layout."],
    ["Brend rangi o'zgardi — hamma joyda yangilash kerak", "Dizayn tokenlari / Styles", "Nomlangan rang (color/primary) bir joyda o'zgartiriladi."],
    ["Kartochkalar ro'yxatida oraliqlar har doim 16px bo'lishi kerak", "Auto layout", "Auto layout'da gap = 16 qo'yiladi."],
  ]);
  t.c(2, "Qaysi token nomi eng yaxshi?", ["color/primary/500", "ko'k2", "rang", "new-color-final-final"], "Token nomi vazifani bildiradi va tizimli bo'ladi.");
  t.c(3, "Instance'dagi matnni o'zgartirdingiz. Asosiy komponent o'zgarganda nima bo'ladi?", ["Boshqa xususiyatlar yangilanadi, siz o'zgartirgan matn (override) saqlanadi", "Barcha o'zgarishlaringiz o'chadi", "Instance komponentdan uziladi", "Hech narsa o'zgarmaydi"], "Override — instance'da qayta yozilgan xususiyat; qolganlari asosiy komponentdan keladi.");
  t.c(1, "Mashhur ochiq dizayn tizimlaridan biri?", ["Material Design (Google)", "Microsoft Word", "Photoshop", "Telegram"], "Material Design, Apple HIG, Fluent (Microsoft) — dizayn tizimlari.");
  t.w(2, "Figma'da komponent yaratish tugmalari (masalan: Ctrl+Alt+X).", ["Ctrl+Alt+K", "Ctrl + Alt + K", "Cmd+Option+K"], "Ctrl+Alt+K (Mac: ⌘⌥K) — Create component.");
});

export const prototypeMore = topic("ux10", "prototype", (t, rand) => {
  classify(t, rand, 2, (x) => `«${x}» — qaysi darajadagi prototip?`, ["Low-fidelity (lo-fi)", "High-fidelity (hi-fi)"], [
    ["Qog'ozga qalam bilan chizilgan ekranlar", "Low-fidelity (lo-fi)", "Tez va arzon — lo-fi."],
    ["Kulrang to'rtburchaklardan iborat wireframe", "Low-fidelity (lo-fi)", "Faqat tuzilma — lo-fi."],
    ["Stikerlar bilan doskada yig'ilgan ekranlar", "Low-fidelity (lo-fi)", "Dastlabki g'oya — lo-fi."],
    ["Haqiqiy ranglar, rasmlar va animatsiyali Figma maketi", "High-fidelity (hi-fi)", "Real mahsulotga o'xshash — hi-fi."],
    ["ProtoPie'da sensor va gestlar bilan ishlaydigan prototip", "High-fidelity (hi-fi)", "Yuqori interaktivlik — hi-fi."],
    ["Haqiqiy matnli, brend shriftli bosiladigan maket", "High-fidelity (hi-fi)", "Hi-fi — yakuniy ko'rinishga yaqin."],
  ], "Lo-fi — g'oyani tez sinash; hi-fi — tafsilot va hissni sinash.");
  const seq = ["Sketch", "Wireframe", "Mockup", "Prototip"];
  for (let i = 0; i < 3; i++) t.c(1, `Odatiy ketma-ketlikda «${seq[i]}» dan keyin nima keladi?`, [seq[i + 1], ...seq.filter((s, j) => j !== i + 1 && j !== i), "Kod"].slice(0, 4) as [string, string, string, string], `Sketch → Wireframe → Mockup → Prototip.`);
  const defs: Pair[] = [
    { a: "Wireframe", b: "rangsiz tuzilma: qayerda nima joylashishi" },
    { a: "Mockup", b: "statik vizual dizayn — ranglar va rasmlar bor, lekin bosilmaydi" },
    { a: "Prototip", b: "bosiladigan, interaktiv namuna" },
    { a: "Sketch (eskiz)", b: "qo'lda tez chizilgan g'oya" },
  ];
  pairQuestions(t, rand, defs, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi biri: ${p.b}?`, levels: [1, 2] });
  t.c(3, "Loyiha boshida 3 xil g'oyani 1 kunda solishtirish kerak. Qaysi prototip mos?", ["Qog'oz (lo-fi) prototip", "To'liq hi-fi prototip", "Tayyor ilova kodi", "Video reklama"], "Boshlang'ich bosqichda tezlik muhim — qog'oz eng arzon.");
  t.c(3, "Investorga mahsulot «hissini» ko'rsatish kerak. Qaysi prototip mos?", ["Hi-fi interaktiv prototip", "Qog'oz eskiz", "Matnli hujjat", "Excel jadval"], "Hi-fi real ko'rinish va harakatni ko'rsatadi.");
  t.w(2, "Rangsiz, faqat tuzilmani ko'rsatuvchi maket inglizcha nomi (1 so'z).", ["wireframe"], "Wireframe — «sim karkas».");
});

export const flowsMore = topic("ux10", "flows", (t, rand) => {
  classify(t, rand, 2, (x) => `«${x}» — qaysi diagramma turi?`, ["User flow", "Task flow", "Wireflow"], [
    ["Kirish → (login bormi?) → ha: Bosh sahifa / yo'q: Ro'yxatdan o'tish", "User flow", "Tarmoqlanish (qaror) bor — user flow."],
    ["Savat → Manzil → To'lov → Tasdiq (shoxlanishsiz)", "Task flow", "Bitta vazifa, chiziqli — task flow."],
    ["Wireframe ekranlari va ular orasidagi strelkalar", "Wireflow", "Ekran + oqim — wireflow."],
    ["Parolni tiklash: email kiritish → kod → yangi parol", "Task flow", "Bitta chiziqli vazifa."],
    ["Turli kirish nuqtalaridan (reklama, qidiruv) xaridgacha bo'lgan yo'llar", "User flow", "Bir nechta yo'l va tarmoqlar — user flow."],
  ]);
  const sym: Pair[] = [
    { a: "Oval", b: "boshlanish yoki tugash" },
    { a: "To'g'ri to'rtburchak", b: "ekran yoki amal" },
    { a: "Romb", b: "qaror (ha/yo'q)" },
    { a: "Strelka", b: "yo'nalish (keyingi qadam)" },
  ];
  pairQuestions(t, rand, sym, { fwd: (p) => `Flow diagrammasida «${p.a}» nimani bildiradi?`, back: (p) => `Flow diagrammasida ${p.b} qaysi belgi bilan ko'rsatiladi?`, levels: [1, 2] });
  t.c(2, "Dead end (berk ko'cha) nima?", ["Foydalanuvchi davom eta olmaydigan, chiqish yo'li yo'q ekran", "Eng tez yo'l", "Boshlanish nuqtasi", "Tugma holati"], "Flow chizilganda berk ko'chalar ko'rinib qoladi va tuzatiladi.");
  t.c(3, "Flow'da to'lov ekrani 7 qadam. UX nuqtai nazaridan birinchi qilinadigan ish?", ["Ortiqcha qadamlarni topib birlashtirish yoki olib tashlash", "Har qadamga animatsiya qo'shish", "Qadamlarni 10 taga oshirish", "Ranglarni o'zgartirish"], "Flow'ning asosiy foydasi — keraksiz qadamlarni ko'rish.");
  t.c(3, "«Xato: karta rad etildi» holati flow'da qanday ko'rsatiladi?", ["Romb (qaror)dan chiquvchi alohida tarmoq bilan", "Ko'rsatilmaydi", "Faqat matn bilan izohda", "Boshlanish ovali bilan"], "Xato holatlari ham tarmoq sifatida chiziladi — aks holda dasturchi ularni unutadi.");
  t.w(2, "Ekranlar va ular orasidagi strelkalarni birga ko'rsatuvchi diagramma (1 so'z).", ["wireflow"], "Wireflow = wireframe + flow.");
});

export const figmaMore = topic("ux10", "figma", (t, rand) => {
  const keys: Pair[] = [
    { a: "F (yoki A)", b: "Frame yaratish" },
    { a: "R", b: "to'g'ri to'rtburchak (Rectangle)" },
    { a: "O", b: "ellips / doira" },
    { a: "T", b: "matn (Text)" },
    { a: "P", b: "pero (Pen) — erkin shakl chizish" },
    { a: "Shift+A", b: "Auto layout qo'shish" },
    { a: "Ctrl+G", b: "guruhlash" },
    { a: "Ctrl+D", b: "nusxa (duplicate) yaratish" },
    { a: "Shift+1", b: "hamma narsani ekranga sig'dirish (zoom to fit)" },
    { a: "I", b: "pipetka — rang olish" },
    { a: "K", b: "proporsional masshtablash (Scale)" },
  ];
  pairQuestions(t, rand, keys, { fwd: (p) => `Figma'da «${p.a}» tugmasi nima qiladi?`, back: (p) => `Figma'da ${p.b} uchun qaysi tugma?`, levels: [1, 2], tip: "Tez ishlash uchun eng ko'p ishlatiladigan tugmalarni yodlang." });
  const proto: Pair[] = [
    { a: "On click", b: "bosilganda" },
    { a: "While hovering", b: "kursor ustida turganda" },
    { a: "After delay", b: "belgilangan vaqtdan keyin (masalan, splash ekran)" },
    { a: "Navigate to", b: "boshqa frame'ga o'tish" },
    { a: "Open overlay", b: "joriy ekran ustida oyna (modal) ochish" },
    { a: "Smart animate", b: "ikki frame'dagi bir xil nomli qatlamlarni silliq animatsiya qilish" },
  ];
  pairQuestions(t, rand, proto, { fwd: (p) => `Figma Prototype rejimida «${p.a}» nimani bildiradi?`, back: (p) => `Figma prototipida qaysi sozlama: ${p.b}?`, levels: [2, 3] });
  classify(t, rand, 3, (x) => `Vazifa: ${x}. Qaysi trigger + action mos?`, ["On click → Navigate to", "After delay → Navigate to", "On click → Open overlay", "While hovering → Change to"], [
    ["Logotip ekrani 2 soniyadan keyin avtomatik bosh sahifaga o'tsin", "After delay → Navigate to", "Vaqt bo'yicha o'tish — After delay."],
    ["«Kirish» tugmasi bosilganda profil sahifasi ochilsin", "On click → Navigate to", "Bosish → boshqa ekranga o'tish."],
    ["«O'chirish» bosilganda tasdiqlash oynasi ekran ustida chiqsin", "On click → Open overlay", "Modal — overlay."],
    ["Kursor kelganda tugma hover holatiga o'tsin", "While hovering → Change to", "Variant holatini almashtirish — Change to."],
  ]);
  t.c(2, "Constraints nima uchun kerak?", ["Frame o'lchami o'zgarganda element qanday joylashishini belgilash", "Rang tanlash", "Prototipni telefonga yuborish", "Shrift o'rnatish"], "Masalan, tugma doim pastki o'ng burchakka yopishib turadi.");
  t.c(3, "Prototipni telefonda sinab ko'rish uchun nima ishlatiladi?", ["Figma Mirror (Figma mobil ilovasi)", "Ctrl+P", "Export PNG", "Layout grid"], "Figma Mirror — prototipni haqiqiy qurilmada ko'rsatadi.");
  t.w(2, "Figma'da Auto layout qo'shish tugmalari (masalan: Shift+X).", ["Shift+A", "Shift + A"], "Shift+A — auto layout.");
});

export const mobileMore = topic("ux10", "mobile", (t, rand) => {
  const plat: Pair[] = [
    { a: "Material Design", b: "Google'ning (Android) dizayn tizimi" },
    { a: "Human Interface Guidelines", b: "Apple'ning (iOS) dizayn qo'llanmasi" },
    { a: "dp", b: "Android'dagi zichlikka bog'liq bo'lmagan o'lchov birligi" },
    { a: "pt", b: "iOS'dagi mantiqiy o'lchov birligi (point)" },
    { a: "FAB", b: "Android'da asosiy amal uchun suzuvchi dumaloq tugma" },
    { a: "Tab bar", b: "iOS ilovalarda pastki asosiy navigatsiya" },
  ];
  pairQuestions(t, rand, plat, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi atama: ${p.b}?`, levels: [1, 2] });
  classify(t, rand, 2, (x) => `«${x}» — telefonning qaysi zonasida joylashgani ma'qul?`, ["Pastki (bosh barmoq oson yetadi)", "Yuqori burchak (qiyin yetadi)"], [
    ["Asosiy navigatsiya (Tab bar)", "Pastki (bosh barmoq oson yetadi)", "Tez-tez bosiladigan narsa — bosh barmoq zonasida."],
    ["«Buyurtma berish» asosiy tugmasi", "Pastki (bosh barmoq oson yetadi)", "Asosiy amal — oson yetadigan joyda."],
    ["Hisobni o'chirish sozlamasi", "Yuqori burchak (qiyin yetadi)", "Kam ishlatiladigan va xavfli amal — tasodifan bosilmasligi uchun uzoqroqda."],
    ["Kamdan-kam kerak bo'ladigan «Tahrirlash» havolasi", "Yuqori burchak (qiyin yetadi)", "Kam ishlatiladigan amallarni yuqoriga qo'yish mumkin."],
  ]);
  const scr: [string, string, string[]][] = [
    ["iPhone 14/15 (iOS)", "390×844 pt", ["360×800 dp", "1920×1080 px", "768×1024 pt"]],
    ["Odatiy Android telefon", "360×800 dp", ["390×844 pt", "1440×900 px", "1024×768 dp"]],
  ];
  for (const [d, s, w] of scr) t.c(2, `Figma'da ${d} uchun odatiy frame o'lchami?`, [s, ...w] as [string, string, string, string], `${d}: ${s}.`);
  t.c(1, "Mobile-first nimani anglatadi?", ["Avval kichik ekran uchun loyihalab, keyin kattaroq ekranlarga kengaytirish", "Faqat mobil ilova qilish", "Desktopni birinchi chizish", "Telefonda kod yozish"], "Kichik ekran eng muhim narsani tanlashga majbur qiladi.");
  t.c(3, "Mobil prototipni sinashning eng to'g'ri usuli?", ["Haqiqiy telefonda real foydalanuvchilar bilan", "Faqat kompyuter monitorida", "Faqat dizaynerning o'zi", "Sinamasdan chiqarish"], "Barmoq, ekran o'lchami va yorug'lik — faqat real qurilmada seziladi.");
  t.c(3, "Mobil formada telefon raqami kiritiladigan maydonda qaysi klaviatura ochilishi kerak?", ["Raqamli klaviatura", "To'liq harfli klaviatura", "Emoji klaviatura", "Klaviatura ochilmasligi kerak"], "To'g'ri klaviatura turi kiritishni tezlashtiradi va xatoni kamaytiradi.");
  t.w(2, "iOS bo'yicha minimal bosish maydoni (son, pt).", ["44", "44pt"], "44×44 pt.");
});
