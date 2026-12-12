import { code, distinct, pick, rint, topic } from "./helpers";

// 8-sinf · III bob. Algoritmlash, Flowgorithm va dasturlash asoslari.
// Kod namunalarida Flowgorithm uslubi: «=» — qiymat berish, «==» — tenglik, mod — qoldiq.

export const algo = topic("cs8", "algo", (t) => {
  t.c(1, "Algoritm nima?", ["Maqsadga erishish uchun bajariladigan amallarning aniq va tartibli ketma-ketligi", "Kompyuterning qismi", "Dasturlash tili", "Tasodifiy buyruqlar to'plami"], "Algoritm — aniq qadamlar ketma-ketligi. Uni odam ham, kompyuter ham bajarishi mumkin.", "Algoritm so'zi al-Xorazmiy nomidan kelib chiqqan!");
  t.c(1, "«Algoritm» so'zi qaysi olim nomidan kelib chiqqan?", ["Muhammad al-Xorazmiy", "Abu Ali ibn Sino", "Mirzo Ulug'bek", "Abu Rayhon Beruniy"], "Xivalik buyuk olim Muhammad ibn Muso al-Xorazmiy nomining lotincha talaffuzi «Algoritmi» — «algoritm» so'zining asosi.");
  t.c(1, "Har bir qadam tushunarli va bir ma'noli bo'lishi — algoritmning qaysi xossasi?", ["Aniqlik", "Ommaviylik", "Diskretlik", "Natijaviylik"], "Aniqlik — har bir buyruq faqat bitta ma'noda tushuniladi.");
  t.c(1, "Algoritm albatta natijaga olib kelishi — qaysi xossa?", ["Natijaviylik", "Aniqlik", "Diskretlik", "Ommaviylik"], "Natijaviylik — chekli qadamlardan keyin natija olinadi.");
  t.c(2, "Algoritmning alohida qadamlarga bo'linishi qaysi xossa?", ["Diskretlik", "Ommaviylik", "Natijaviylik", "Aniqlik"], "Diskret — uzlukli, alohida-alohida qadamlardan iborat.");
  t.c(2, "Algoritm faqat bitta emas, bir turdagi ko'plab masalalar uchun ishlashi — qaysi xossa?", ["Ommaviylik", "Diskretlik", "Aniqlik", "Natijaviylik"], "Ommaviylik — masalan, «ikki sonni qo'shish» algoritmi istalgan ikki son uchun ishlaydi.");
  t.c(1, "Quyidagi qaysi usul algoritmni ifodalash usuli EMAS?", ["Tasodifiy taxmin", "So'z bilan ifodalash", "Blok-sxema", "Dastur kodi"], "Algoritm so'z bilan, blok-sxema yoki dasturlash tilida yoziladi.");
  t.c(2, "Buyruqlari faqat ketma-ket, shartsiz bajariladigan algoritm turi?", ["Chiziqli", "Tarmoqlanuvchi", "Takrorlanuvchi", "Rekursiv"], "Chiziqli algoritm — har bir qadam bir marta va tartib bilan bajariladi.");
  t.c(2, "Shartga qarab turli amallar bajariladigan algoritm?", ["Tarmoqlanuvchi", "Chiziqli", "Takrorlanuvchi", "Tasodifiy"], "Masalan: «Agar yomg'ir yog'sa — soyabon ol, aks holda — olma».");
  t.c(2, "Bir xil amallar bir necha marta qaytariladigan algoritm?", ["Takrorlanuvchi (sikl)", "Chiziqli", "Tarmoqlanuvchi", "Diskret"], "Masalan: «10 marta o'tirib-tur».");
  t.c(2, "«Choy damlash» algoritmida qaysi qadam birinchi bo'lishi kerak?", ["Choynakka suv quyish", "Choyni piyolaga quyish", "Choy ichish", "Choynakni yuvib qo'yish"], "Algoritmda qadamlar tartibi muhim: suvsiz choy damlab bo'lmaydi.");
  t.c(3, "Katta masalani kichik, oson qismlarga bo'lish qanday ataladi?", ["Dekompozitsiya", "Kompilyatsiya", "Formatlash", "Shifrlash"], "Dekompozitsiya — algoritmik fikrlashning asosiy usuli: «katta filni bo'laklab yeyish».");
  t.c(3, "Qaysi ko'rsatma algoritm bo'la OLMAYDI?", ["«Bir oz tuz qo'shing va mazali qilib pishiring»", "«Suvni 100 °C gacha qaynating»", "«2 ga ko'paytiring va 3 ni qo'shing»", "«Chiroqni o'chiring»"], "«Bir oz», «mazali qilib» — aniq emas, har kim har xil tushunadi. Algoritm aniqlik xossasini buzadi.");
  t.c(3, "Algoritm bilan dasturning farqi nimada?", ["Algoritm — yechim g'oyasi (qadamlar), dastur — uning biror dasturlash tilidagi yozilishi", "Farqi yo'q", "Dastur har doim qisqaroq", "Algoritmni faqat kompyuter bajaradi"], "Bitta algoritmni Python, C++ yoki Flowgorithm'da turli dasturlar ko'rinishida yozish mumkin.");
  t.c(1, "Svetofor ishlashi qaysi turdagi algoritmga yaxshi misol?", ["Takrorlanuvchi (qizil → sariq → yashil qayta-qayta)", "Faqat chiziqli", "Tasodifiy", "Algoritm emas"], "Svetofor ranglari doimiy sikl bo'yicha almashadi.");
  t.w(1, "Algoritmning qadamlarga bo'linish xossasi qanday ataladi? (1 so'z)", ["diskretlik"], "Diskretlik — alohida qadamlardan iborat bo'lish.");
  t.w(2, "Shartga qarab turli yo'ldan ketadigan algoritm turi qanday ataladi?", ["tarmoqlanuvchi", "tarmoqlanuvchi algoritm"], "Tarmoqlanuvchi algoritm — If/Else.");
  t.w(3, "Katta masalani kichik qismlarga bo'lish usuli qanday ataladi? (1 so'z)", ["dekompozitsiya", "decomposition"], "Dekompozitsiya — bo'lib tashlab yechish.");
  t.c(3, "Qaysi tartib algoritmni dasturga aylantirishning to'g'ri bosqichlari?", ["Masalani tushunish → algoritm tuzish → kod yozish → sinash", "Kod yozish → masalani tushunish → sinash → algoritm", "Sinash → kod yozish → algoritm", "Algoritm → sinash → masalani tushunish"], "Avval masala, keyin yechim rejasi (algoritm), keyin kod va oxirida test.");
});

export const flow = topic("cs8", "flow", (t) => {
  t.c(1, "Flowgorithm nima?", ["Algoritmlarni blok-sxema ko'rinishida tuzib, ishga tushiradigan bepul dastur", "Antivirus", "Brauzer", "Matn muharriri"], "Flowgorithm'da kod yozmasdan, bloklar bilan dastur tuziladi va u darhol ishlaydi.");
  t.c(1, "Blok-sxemada algoritm boshlanishi va tugashi qaysi shakl bilan belgilanadi?", ["Oval (ellips)", "Romb", "Parallelogramm", "To'g'ri to'rtburchak"], "Oval — Start (Main) va End.");
  t.c(1, "Shart (If) bloki qaysi shaklda chiziladi?", ["Romb", "Oval", "Parallelogramm", "Doira"], "Romb ichida shart yoziladi, undan ikki yo'l chiqadi: True (Ha) va False (Yo'q).", "Romb — savol: «Ha yoki Yo'q?»");
  t.c(1, "Ma'lumot kiritish (Input) va chiqarish (Output) bloklari qaysi shaklda?", ["Parallelogramm", "Romb", "Oval", "Uchburchak"], "Parallelogramm — kiritish/chiqarish.");
  t.c(1, "Hisoblash yoki qiymat berish (Assign) bloki qaysi shaklda?", ["To'g'ri to'rtburchak", "Romb", "Oval", "Parallelogramm"], "To'g'ri to'rtburchak — jarayon (process): x = a + b kabi amallar.");
  t.c(1, "Blok-sxemada bloklarning bajarilish tartibi nima bilan ko'rsatiladi?", ["Strelkalar (chiziqlar)", "Ranglar", "Raqamlar", "Ramkalar"], "Strelkalar oqim yo'nalishini ko'rsatadi.");
  t.c(2, "Flowgorithm'da o'zgaruvchi qaysi blok bilan e'lon qilinadi?", ["Declare", "Assign", "Output", "Call"], "Declare — o'zgaruvchi nomi va turini e'lon qiladi; Assign — unga qiymat beradi.");
  t.c(2, "Foydalanuvchidan son so'rab, uni o'zgaruvchiga saqlaydigan blok?", ["Input", "Output", "Assign", "Declare"], "Input — dastur to'xtab, foydalanuvchi qiymat kiritishini kutadi.");
  t.c(2, "Romb (If) blokidan nechta chiqish yo'li bo'ladi?", ["2 ta (True va False)", "1 ta", "3 ta", "4 ta"], "Shart rost (True) yoki yolg'on (False) bo'ladi — ikki yo'l.");
  t.c(2, "Flowgorithm'da sikl bloklari qaysilar?", ["While, For, Do", "If, Else, Elif", "Input, Output", "Start, End"], "While — shart bilan, For — hisoblagich bilan, Do — kamida bir marta.");
  t.c(2, "Dastur mantiqining to'g'ri tartibi qaysi?", ["Kiritish → qayta ishlash → chiqarish", "Chiqarish → kiritish → qayta ishlash", "Qayta ishlash → chiqarish → kiritish", "Kiritish → chiqarish → qayta ishlash"], "Har qanday oddiy dastur: ma'lumot oladi, uni hisoblaydi, natijani beradi.");
  t.c(2, "Buyruq (instruction) nima?", ["Kompyuterga bitta aniq amalni bajarishni aytuvchi ko'rsatma", "Butun dastur", "Kompyuter qismi", "Fayl turi"], "Dastur — buyruqlar ketma-ketligi; kod — shu buyruqlarning yozilishi.");
  t.c(3, "Blok-sxemada If blokining «False» tarmog'i hech qayerga ulanmagan. Bu qanday xato?", ["Algoritm uzilib qoladi — shart yolg'on bo'lsa davom etolmaydi", "Xato emas", "Dastur tezlashadi", "Faqat ranglar o'zgaradi"], "Har bir tarmoq oxir-oqibat End ga yetib borishi kerak.");
  t.c(3, "Flowgorithm'da yozilgan blok-sxemani boshqa tillarga o'girish mumkinmi?", ["Ha, Source Code Viewer orqali Python, C++, Java va boshqa tillarda ko'rish mumkin", "Yo'q, umuman mumkin emas", "Faqat rasmga", "Faqat Word'ga"], "Flowgorithm blok-sxemadan avtomatik kod yaratib ko'rsatadi — dasturlashga o'tishda juda foydali.");
  t.c(3, "Qaysi blok-sxema elementi dasturda «agar ... bo'lsa» ma'nosini beradi?", ["Romb (If)", "Oval", "Parallelogramm", "To'rtburchak"], "If — «agar». Shart rost bo'lsa bir tarmoq, aks holda boshqasi bajariladi.");
  t.c(1, "Natijani ekranga chiqaruvchi blok?", ["Output", "Input", "Declare", "Assign"], "Output — natijani konsolga chiqaradi.");
  t.c(2, "Flowgorithm'da dastur qaysi tugma bilan ishga tushiriladi?", ["Run (▶) tugmasi", "Delete", "Save", "Zoom"], "Yashil ▶ (Run) tugmasi algoritmni bajaradi va konsolda natija chiqadi.");
  t.w(1, "Shart bloki qaysi geometrik shaklda chiziladi? (1 so'z)", ["romb"], "Romb — shart (If).");
  t.w(1, "Kiritish va chiqarish bloklari qaysi shaklda? (1 so'z)", ["parallelogramm", "parallelogram"], "Parallelogramm — Input/Output.");
  t.w(2, "Flowgorithm'da o'zgaruvchini e'lon qiluvchi blok inglizcha qanday ataladi?", ["Declare"], "Declare — e'lon qilish.");
  t.w(3, "Flowgorithm'da qiymat berish (hisoblash) bloki inglizcha qanday ataladi?", ["Assign"], "Assign — o'zgaruvchiga qiymat berish.");
  t.c(3, "Algoritmni tekshirish (test) uchun eng yaxshi usul qaysi?", ["Turli qiymatlar (oddiy, chegaraviy, noto'g'ri) bilan ishga tushirib, natijani qo'lda hisoblangan bilan solishtirish", "Bir marta ishga tushirish kifoya", "Faqat chiroyli ko'rinishini tekshirish", "Sinab ko'rmaslik"], "Yaxshi test bir nechta holatni qamrab oladi, ayniqsa chegaradagi qiymatlarni (0, manfiy, juda katta).");
});

export const vars = topic("cs8", "vars", (t, rand) => {
  t.c(1, "O'zgaruvchi nima?", ["Qiymat saqlanadigan nomlangan xotira joyi («quti»)", "Doim bir xil son", "Blok-sxema shakli", "Dastur nomi"], "O'zgaruvchiga qiymat yoziladi, o'qiladi va o'zgartiriladi.", "O'zgaruvchi — ustiga nom yozilgan quti.");
  t.c(1, "Flowgorithm'da butun son turi qanday ataladi?", ["Integer", "Real", "String", "Boolean"], "Integer — butun sonlar: −3, 0, 25.");
  t.c(1, "Kasr (haqiqiy) son turi qanday ataladi?", ["Real", "Integer", "String", "Boolean"], "Real — kasr sonlar: 3.14, −0.5.");
  t.c(1, "Matn saqlash uchun qaysi tur ishlatiladi?", ["String", "Integer", "Real", "Boolean"], "String — belgilar ketma-ketligi: \"Salom\".");
  t.c(1, "Faqat true yoki false qiymat oladigan tur?", ["Boolean", "String", "Integer", "Real"], "Boolean — mantiqiy tur: rost yoki yolg'on.");
  t.c(2, "Qaysi o'zgaruvchi nomi NOTO'G'RI?", ["2son", "son2", "umumiyBall", "yosh"], "O'zgaruvchi nomi raqam bilan boshlanmaydi va ichida bo'sh joy bo'lmaydi.");
  t.c(2, "Quyidagi o'zgaruvchi nomlaridan qaysi biri xato yozilgan?", ["mening yoshim", "meningYoshim", "mening_yoshim", "yosh1"], "Bo'sh joy (probel) nomni ikkiga bo'lib yuboradi — taqiqlangan.");
  t.c(2, "O'quvchining bahosi (masalan, 4.5) qaysi turda saqlanadi?", ["Real", "Integer", "Boolean", "String"], "4.5 — kasr son, shuning uchun Real.");
  t.c(2, "«Bugun dars bormi?» savoliga javob saqlash uchun qaysi tur mos?", ["Boolean", "Integer", "Real", "String"], "Ha/yo'q — ikki qiymat, Boolean.");
  t.c(2, "Telefon raqami \"+998901234567\" qaysi turda saqlangani to'g'ri?", ["String", "Integer", "Real", "Boolean"], "Telefon raqami ustida hisob-kitob qilinmaydi va unda + belgisi bor — matn (String) sifatida saqlanadi.");
  t.c(3, "Flowgorithm'da \"Salom, \" & ism ifodasi nima qiladi (ism = \"Ali\")?", ["\"Salom, Ali\" matnini hosil qiladi", "Xato beradi", "Sonlarni qo'shadi", "Ism o'zgaruvchisini o'chiradi"], "& — matnlarni ulash (konkatenatsiya).");
  t.c(3, "Integer turidagi o'zgaruvchiga 7.8 qiymatini Input orqali kiritsak nima bo'ladi?", ["Xato beriladi — Integer faqat butun son qabul qiladi", "7.8 saqlanadi", "8 saqlanadi", "Matn sifatida saqlanadi"], "Tur va qiymat mos bo'lishi kerak. Kasr son uchun Real turdan foydalaning.");
  t.w(1, "Matn saqlaydigan tur Flowgorithm'da qanday ataladi?", ["String"], "String — matn turi.");
  t.w(2, "True yoki False qiymat oladigan tur qanday ataladi?", ["Boolean"], "Boolean — mantiqiy tur.");
  t.w(3, "Matnlarni ulash (birlashtirish) amali qanday ataladi? (1 so'z)", ["konkatenatsiya", "concatenation", "ulash"], "Konkatenatsiya — matnlarni ketma-ket ulash.");

  // ---------- Qiymat qayta berilishi (generator) ----------
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 16 && guard++ < 300) {
    const a = rint(rand, 2, 9);
    const b = rint(rand, 2, 9);
    const k = rint(rand, 2, 4);
    const variant = rint(rand, 0, 2);
    if (a === b) continue;
    let lines: string[];
    let ans: number;
    let wrong: number[];
    let why: string;
    if (variant === 0) {
      lines = [`x = ${a}`, `x = x + ${b}`, `x = x * ${k}`, "Output x"];
      ans = (a + b) * k;
      wrong = [a + b * k, a * k, a + b];
      why = `x = ${a}; keyin x = ${a} + ${b} = ${a + b}; keyin x = ${a + b} × ${k} = ${ans}.`;
    } else if (variant === 1) {
      lines = [`a = ${a}`, `b = ${b}`, "a = b", "b = a", "Output a & \" \" & b"];
      ans = NaN;
      wrong = [];
      why = `a = b dan keyin a = ${b}. So'ng b = a — b ga yangi a (${b}) yoziladi. Ikkalasi ham ${b} bo'lib qoladi: ${a} yo'qoldi! Almashtirish uchun yordamchi o'zgaruvchi kerak.`;
      const prompt = `Dastur nimani chiqaradi?\n${code(lines.join("\n"))}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(3, prompt, [`${b} ${b}`, `${b} ${a}`, `${a} ${b}`, `${a} ${a}`], why, "Almashtirish: t = a, a = b, b = t.");
      continue;
    } else {
      lines = [`s = ${a}`, `s = s - ${Math.min(a, b) - 1}`, `s = s * s`, "Output s"];
      const s1 = a - (Math.min(a, b) - 1);
      ans = s1 * s1;
      wrong = [s1 * 2, a * a, ans + 1];
      why = `s = ${a}; s = ${a} − ${Math.min(a, b) - 1} = ${s1}; s = ${s1} × ${s1} = ${ans}.`;
    }
    const prompt = `Dastur bajarilgach nima chiqadi?\n${code(lines.join("\n"))}`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    t.c(2, prompt, distinct(String(ans), wrong.map(String), () => String(ans + rint(rand, 2, 9))), why, "O'zgaruvchiga yangi qiymat berilsa, eskisi o'chadi.");
  }
});

export const linear = topic("cs8", "linear", (t, rand) => {
  t.c(1, "Chiziqli algoritm qanday bajariladi?", ["Buyruqlar yuqoridan pastga bittadan, shartsiz va takrorlanmasdan", "Shartga qarab tanlab", "Qayta-qayta", "Tasodifiy tartibda"], "Chiziqli algoritmda har bir qadam bir martadan, ketma-ket bajariladi.");
  t.c(1, "To'g'ri to'rtburchak yuzasini hisoblash formulasi qaysi?", ["S = a * b", "S = 2 * (a + b)", "S = a + b", "S = a * a * b"], "Yuz = bo'yi × eni. 2 × (a + b) — perimetr.", "Yuza — ko'paytirish, perimetr — atrofi bo'ylab qo'shish.");
  t.c(1, "Uchta sonning o'rta arifmetigi qanday hisoblanadi?", ["(a + b + c) / 3", "a + b + c / 3", "(a * b * c) / 3", "a + b + c"], "Qavs muhim: a + b + c / 3 da faqat c bo'linadi.");
  t.c(2, "Ikki o'zgaruvchi qiymatini almashtirishning to'g'ri usuli?", ["t = a, a = b, b = t", "a = b, b = a", "a = a, b = b", "a = b + a, b = a"], "Yordamchi o'zgaruvchi (t) bo'lmasa, birinchi qiymat yo'qolib qoladi.");
  t.c(2, "Flowgorithm'da qoldiqni hisoblash amali qaysi?", ["mod (yoki %)", "/", "div", "^"], "17 mod 5 = 2 — bo'lishdagi qoldiq.");
  t.c(2, "Ifodada amallar bajarilish tartibi qanday?", ["Avval qavs, keyin * / mod, keyin + −", "Chapdan o'ngga ketma-ket", "Avval + −, keyin * /", "Tartib ahamiyatsiz"], "Matematikadagi kabi: qavs → ko'paytirish/bo'lish → qo'shish/ayirish.");
  t.c(3, "Narx 80 000 so'm, chegirma 15%. Chegirmadagi narxni hisoblovchi to'g'ri formula?", ["narx - narx * 15 / 100", "narx - 15", "narx * 15", "narx / 15 * 100"], "Chegirma summasi = narx × 15 / 100; yangi narx = narx − chegirma = 68 000.");
  t.c(3, "Daqiqalarni soat va daqiqaga ajratish uchun (m = 135) qaysi juftlik to'g'ri?", ["soat = (m - m mod 60) / 60, daqiqa = m mod 60", "soat = m mod 60, daqiqa = m / 60", "soat = m * 60, daqiqa = m", "soat = m / 100, daqiqa = m mod 100"], "135 mod 60 = 15 daqiqa; (135 − 15) / 60 = 2 soat.");
  t.w(1, "Kvadratning tomoni a. Uning perimetri formulasini yozing. (P = ...)", ["P = 4 * a", "P=4*a", "4*a", "4a", "P = 4a", "P = a * 4", "a*4"], "Kvadratning 4 ta teng tomoni bor: P = 4 × a.");
  t.w(3, "a = 5, b = 9 qiymatlarini yordamchi o'zgaruvchisiz almashtirish mumkinmi? Ha yoki yo'q deb yozing.", ["ha"], "Mumkin: a = a + b (14), b = a − b (5), a = a − b (9). Lekin yordamchi o'zgaruvchi bilan yozish soddaroq va tushunarliroq.");

  const seen = new Set<string>();
  const add = (level: 1 | 2 | 3, prompt: string, ans: number, wrongs: number[], why: string, tip?: string) => {
    if (seen.has(prompt)) return false;
    seen.add(prompt);
    t.c(level, prompt, distinct(String(ans), wrongs.map(String), () => String(ans + rint(rand, -9, 9) || ans + 11)), why, tip);
    return true;
  };
  let guard = 0;
  while (seen.size < 42 && guard++ < 800) {
    const kind = rint(rand, 0, 5);
    if (kind === 0) {
      const a = rint(rand, 2, 12), b = rint(rand, 2, 9), k = rint(rand, 2, 5);
      add(1, `Natija qanday?\n${code(`a = ${a}\nb = ${b}\nc = a + b * ${k}\nOutput c`)}`, a + b * k, [(a + b) * k, a * k + b, a + b + k], `Avval ko'paytirish: ${b} × ${k} = ${b * k}, keyin qo'shish: ${a} + ${b * k} = ${a + b * k}.`, "Ko'paytirish qo'shishdan oldin bajariladi.");
    } else if (kind === 1) {
      const a = rint(rand, 2, 12), b = rint(rand, 2, 9), k = rint(rand, 2, 5);
      add(2, `Natija qanday?\n${code(`a = ${a}\nb = ${b}\nc = (a + b) * ${k}\nOutput c`)}`, (a + b) * k, [a + b * k, a * k + b, a + b + k], `Avval qavs: ${a} + ${b} = ${a + b}, keyin × ${k} = ${(a + b) * k}.`);
    } else if (kind === 2) {
      const x = rint(rand, 11, 60), y = rint(rand, 3, 9);
      add(2, `Natija qanday?\n${code(`x = ${x}\nOutput x mod ${y}`)}`, x % y, [Math.floor(x / y), y - (x % y), x % (y + 1)], `${x} ni ${y} ga bo'lsak: ${Math.floor(x / y)} × ${y} = ${Math.floor(x / y) * y}, qoldiq ${x} − ${Math.floor(x / y) * y} = ${x % y}.`, "mod — bo'lishdan keyingi qoldiq.");
    } else if (kind === 3) {
      const a = rint(rand, 3, 15), b = rint(rand, 2, 12);
      if (rand() < 0.5) add(1, `Bo'yi ${a} sm, eni ${b} sm bo'lgan to'g'ri to'rtburchakning yuzasi (sm²) qancha?\n${code(`a = ${a}\nb = ${b}\nS = a * b\nOutput S`)}`, a * b, [2 * (a + b), a + b, a * b * 2], `S = ${a} × ${b} = ${a * b} sm².`);
      else add(1, `Bo'yi ${a} sm, eni ${b} sm bo'lgan to'g'ri to'rtburchakning perimetri qancha?\n${code(`a = ${a}\nb = ${b}\nP = 2 * (a + b)\nOutput P`)}`, 2 * (a + b), [a * b, a + b, 2 * a + b], `P = 2 × (${a} + ${b}) = ${2 * (a + b)} sm.`);
    } else if (kind === 4) {
      const base = rint(rand, 2, 9);
      const nums = [base * 3 - 4, base * 3, base * 3 + 4].map((n) => n + rint(rand, 0, 1) * 3);
      const sum = nums.reduce((s, n) => s + n, 0);
      if (sum % 3 !== 0) continue;
      add(2, `O'rtacha qiymat nechaga teng?\n${code(`a = ${nums[0]}\nb = ${nums[1]}\nc = ${nums[2]}\nort = (a + b + c) / 3\nOutput ort`)}`, sum / 3, [sum, nums[0] + nums[1] + nums[2] / 3, Math.round(sum / 2)], `(${nums.join(" + ")}) / 3 = ${sum} / 3 = ${sum / 3}.`);
    } else {
      const p = pick(rand, [10, 20, 25, 50]);
      const n = pick(rand, [40, 80, 120, 200, 360, 400]);
      add(2, `Sonning ${p}% i qancha?\n${code(`son = ${n}\nfoiz = ${p}\nnatija = son * foiz / 100\nOutput natija`)}`, (n * p) / 100, [n * p, n / p, n + p], `${n} × ${p} / 100 = ${(n * p) / 100}.`, "Foiz — yuzdan bir qism: son × p / 100.");
    }
  }
});

export const branch = topic("cs8", "branch", (t, rand) => {
  t.c(1, "Tarmoqlanuvchi algoritmda qaysi blok ishlatiladi?", ["If (shart, romb)", "Faqat Output", "Faqat Assign", "Faqat Input"], "If bloki shartga qarab ikki yo'ldan birini tanlaydi.");
  t.c(1, "«Teng emas» qaysi belgi bilan yoziladi?", ["!=", "==", "=<", "<>="], "!= — teng emas; == — teng.");
  t.c(1, "Son juft ekanini tekshiruvchi shart qaysi?", ["son mod 2 == 0", "son mod 2 == 1", "son / 2 == 1", "son * 2 == 0"], "Juft son 2 ga qoldiqsiz bo'linadi.", "Juft — qoldiq 0, toq — qoldiq 1.");
  t.c(2, "AND (va) amali qachon rost (true) bo'ladi?", ["Ikkala shart ham rost bo'lganda", "Kamida bittasi rost bo'lganda", "Ikkalasi ham yolg'on bo'lganda", "Har doim"], "true AND true = true, qolgan hamma holatda false.");
  t.c(2, "OR (yoki) amali qachon yolg'on (false) bo'ladi?", ["Ikkala shart ham yolg'on bo'lganda", "Bittasi yolg'on bo'lganda", "Ikkalasi rost bo'lganda", "Hech qachon"], "OR uchun kamida bitta rost shart yetarli; faqat ikkalasi ham yolg'on bo'lsa false.");
  t.c(2, "NOT (true) natijasi nima?", ["false", "true", "0 va 1", "Xato"], "NOT qiymatni teskarisiga aylantiradi.");
  t.c(2, "Yosh 7 dan 17 gacha (ikkalasi ham kiradi) ekanini tekshiruvchi to'g'ri shart?", ["yosh >= 7 AND yosh <= 17", "yosh >= 7 OR yosh <= 17", "yosh > 7 AND yosh < 17", "yosh == 7 AND yosh == 17"], "Oraliq tekshiruvi — ikki shart AND bilan. OR bo'lsa, deyarli har qanday yosh o'tib ketadi.");
  t.c(3, "Bahoni aniqlashda shartlarni qaysi tartibda tekshirish to'g'ri?", ["Avval eng katta chegara (>= 86), keyin kichikroqlari", "Avval eng kichik chegara (>= 0)", "Tartib ahamiyatsiz", "Faqat bitta shart yetarli"], "Agar avval «ball >= 0» tekshirilsa, hamma shu tarmoqqa tushadi. Yuqoridan pastga tekshiriladi.");
  t.c(3, "x = 0 bo'lsa, quyidagi shart natijasi nima? (x > 0) OR (x == 0)", ["true", "false", "Xato", "0"], "x > 0 yolg'on, lekin x == 0 rost. OR uchun bitta rost yetarli.");
  t.w(1, "Tenglikni tekshirish belgisi qaysi? (Flowgorithm/Python uslubida, 2 belgi)", ["=="], "== — tenglikni solishtiradi; = esa qiymat beradi.");
  t.w(2, "true AND false natijasini yozing.", ["false", "yolg'on"], "AND da bitta yolg'on — butun natija yolg'on.");
  t.w(2, "true OR false natijasini yozing.", ["true", "rost"], "OR da bitta rost yetarli.");

  const seen = new Set<string>();
  const add = (level: 1 | 2 | 3, prompt: string, opts: [string, string, string, string], why: string, tip?: string) => {
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, opts, why, tip);
  };
  let guard = 0;
  while (seen.size < 38 && guard++ < 800) {
    const kind = rint(rand, 0, 4);
    if (kind === 0) {
      const a = rint(rand, 1, 30), b = rint(rand, 1, 30);
      if (a === b) continue;
      const out = a > b ? a : b;
      add(1, `Natija qanday?\n${code(`a = ${a}\nb = ${b}\nIf a > b\n    Output a\nElse\n    Output b`)}`, distinct(String(out), [String(Math.min(a, b)), String(a + b), `${a} ${b}`], () => String(out + 1)), `${a} > ${b} — ${a > b ? "rost, shuning uchun a" : "yolg'on, shuning uchun Else: b"} chiqadi. Bu ikki sondan kattasini topish algoritmi.`);
    } else if (kind === 1) {
      const n = rint(rand, 3, 99);
      add(1, `n = ${n} bo'lsa, nima chiqadi?\n${code(`If n mod 2 == 0\n    Output "Juft"\nElse\n    Output "Toq"`)}`, [n % 2 === 0 ? "Juft" : "Toq", n % 2 === 0 ? "Toq" : "Juft", "Hech narsa", "Xato"], `${n} mod 2 = ${n % 2}, shuning uchun «${n % 2 === 0 ? "Juft" : "Toq"}».`);
    } else if (kind === 2) {
      const ball = rint(rand, 30, 100);
      const baho = ball >= 86 ? 5 : ball >= 71 ? 4 : ball >= 56 ? 3 : 2;
      add(2, `ball = ${ball} bo'lsa, qaysi baho chiqadi?\n${code(`If ball >= 86\n    baho = 5\nElse If ball >= 71\n    baho = 4\nElse If ball >= 56\n    baho = 3\nElse\n    baho = 2\nOutput baho`)}`, distinct(String(baho), ["5", "4", "3", "2"], () => "1"), `Shartlar yuqoridan tekshiriladi: ${ball} uchun birinchi rost shart — «${baho === 5 ? ">= 86" : baho === 4 ? ">= 71" : baho === 3 ? ">= 56" : "Else"}», demak baho = ${baho}.`, "Birinchi rost shart ishlaydi — qolganlari tekshirilmaydi.");
    } else if (kind === 3) {
      const a = rint(rand, 0, 12), b = rint(rand, 0, 12);
      const op = pick(rand, ["AND", "OR"] as const);
      const c1 = a > 5, c2 = b < 4;
      const res = op === "AND" ? c1 && c2 : c1 || c2;
      add(2, `a = ${a}, b = ${b}. Nima chiqadi?\n${code(`If a > 5 ${op} b < 4\n    Output "Ha"\nElse\n    Output "Yo'q"`)}`, [res ? "Ha" : "Yo'q", res ? "Yo'q" : "Ha", "Ha Yo'q", "Hech narsa"], `a > 5 → ${c1 ? "rost" : "yolg'on"}; b < 4 → ${c2 ? "rost" : "yolg'on"}. ${op === "AND" ? "AND ikkalasi rost bo'lishini talab qiladi" : "OR uchun bittasi rost bo'lsa yetarli"}: natija ${res ? "rost → «Ha»" : "yolg'on → «Yo'q»"}.`);
    } else {
      const xs = [rint(rand, 1, 50), rint(rand, 1, 50), rint(rand, 1, 50)];
      if (new Set(xs).size < 3) continue;
      const max = Math.max(...xs);
      add(3, `Uchta sondan nima chiqadi?\n${code(`a = ${xs[0]}\nb = ${xs[1]}\nc = ${xs[2]}\nm = a\nIf b > m\n    m = b\nIf c > m\n    m = c\nOutput m`)}`, distinct(String(max), [String(Math.min(...xs)), String(xs[0]), String(xs[2])], () => String(max - 1)), `m avval a (${xs[0]}); har bir sonni m bilan solishtirib, kattasini m ga yozamiz. Natija — eng katta son ${max}.`, "Maksimumni topish: «hozircha eng kattasi»ni saqlab, qolganlarini solishtirish.");
    }
  }
});

export const loops = topic("cs8", "loops", (t, rand) => {
  t.c(1, "For siklining While dan asosiy farqi nimada?", ["For'da takrorlanish soni oldindan ma'lum (hisoblagich bilan)", "For hech qachon tugamaydi", "While faqat bir marta ishlaydi", "Farqi yo'q"], "For — «1 dan N gacha», While — «shart rost ekan».");
  t.c(1, "Do siklining o'ziga xosligi nima?", ["Tanasi kamida bir marta bajariladi (shart oxirida tekshiriladi)", "Hech qachon bajarilmaydi", "Faqat ikki marta ishlaydi", "Shart birinchi tekshiriladi"], "Do: avval bajar, keyin tekshir. While: avval tekshir, keyin bajar.");
  t.c(2, "Yig'indi hisoblashdan oldin s o'zgaruvchisiga qanday boshlang'ich qiymat beriladi?", ["0", "1", "−1", "Istalgan"], "Qo'shishda «neytral» son 0: s = 0, keyin s = s + i.", "Yig'indi — 0 dan, ko'paytma — 1 dan.");
  t.c(2, "Ko'paytmani hisoblashdan oldin p ga qanday boshlang'ich qiymat beriladi?", ["1", "0", "10", "−1"], "0 ga ko'paytirsangiz natija doim 0 bo'ladi. Ko'paytmada neytral son — 1.");
  t.c(2, "Cheksiz sikl qachon yuzaga keladi?", ["Sikl sharti hech qachon yolg'on bo'lmasa", "Sikl 10 marta bajarilsa", "For ishlatilsa", "Output bo'lsa"], "Masalan, While i <= 10 ichida i oshirilmasa — sikl abadiy davom etadi.");
  t.c(3, "Quyidagi sikl necha marta bajariladi?\n```\ni = 10\nWhile i < 5\n    Output i\n    i = i + 1\n```", ["0 marta", "5 marta", "1 marta", "Cheksiz"], "Shart boshidanoq yolg'on (10 < 5 emas), shuning uchun While tanasi umuman bajarilmaydi.");
  t.c(3, "Hisoblagich (count = count + 1) siklda nima uchun ishlatiladi?", ["Biror shartga mos elementlar sonini sanash uchun", "Yig'indini hisoblash uchun", "Sikldan chiqish uchun", "Sonni ikkiga bo'lish uchun"], "Masalan, nechta o'quvchi 5 olganini sanash.");
  t.w(1, "Necha marta takrorlanishi oldindan ma'lum bo'lgan sikl qanday ataladi? (1 so'z)", ["For"], "For — hisoblagichli sikl.");
  t.w(2, "Tanasi kamida bir marta bajariladigan sikl Flowgorithm'da qanday ataladi?", ["Do"], "Do — shartdan oldin tana bajariladi.");
  t.w(3, "Ko'paytma hisoblashda p o'zgaruvchisining boshlang'ich qiymatini yozing.", ["1"], "Ko'paytmada boshlang'ich qiymat 1.");

  const seen = new Set<string>();
  const addC = (level: 1 | 2 | 3, prompt: string, ans: number, wrongs: number[], why: string, tip?: string) => {
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, distinct(String(ans), wrongs.map(String), () => String(ans + rint(rand, 1, 9))), why, tip);
  };
  const addW = (level: 1 | 2 | 3, prompt: string, ans: number, why: string) => {
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.w(level, prompt, String(ans), why);
  };
  let guard = 0;
  while (seen.size < 40 && guard++ < 900) {
    const kind = rint(rand, 0, 5);
    if (kind === 0) {
      const n = rint(rand, 3, 12);
      const s = (n * (n + 1)) / 2;
      addC(1, `Natija qanday?\n${code(`s = 0\nFor i = 1 to ${n}\n    s = s + i\nOutput s`)}`, s, [s - n, s + n + 1, n * n], `1 + 2 + … + ${n} = ${s}. (Formula: n × (n + 1) / 2.)`, "Gauss usuli: 1 dan n gacha yig'indi = n(n+1)/2.");
    } else if (kind === 1) {
      const a = rint(rand, 1, 5), b = rint(rand, 8, 20), st = rint(rand, 2, 4);
      let c = 0;
      for (let i = a; i <= b; i += st) c++;
      addC(2, `Sikl necha marta bajariladi?\n${code(`For i = ${a} to ${b} step ${st}\n    Output i`)}`, c, [c + 1, c - 1, b - a], `i qiymatlari: ${Array.from({ length: c }, (_, k) => a + k * st).join(", ")} — jami ${c} ta.`, "Qadam (step) bilan siklda qiymatlarni yozib chiqib sanang.");
    } else if (kind === 2) {
      const x = rint(rand, 15, 60), k = rint(rand, 3, 9);
      let y = x, c = 0;
      while (y > 0) {
        y -= k;
        c++;
      }
      addC(3, `Natija qanday?\n${code(`x = ${x}\nc = 0\nWhile x > 0\n    x = x - ${k}\n    c = c + 1\nOutput c`)}`, c, [Math.floor(x / k), c + 1, x % k], `x ${k} dan ayrilib boradi va ${c} qadamdan keyin 0 dan kichik yoki teng bo'ladi (${x} − ${c} × ${k} = ${x - c * k}). Shuning uchun c = ${c}.`, "While — har qadamdan oldin shartni tekshiradi.");
    } else if (kind === 3) {
      const n = rint(rand, 3, 6);
      let p = 1;
      for (let i = 1; i <= n; i++) p *= i;
      addC(2, `Natija qanday?\n${code(`p = 1\nFor i = 1 to ${n}\n    p = p * i\nOutput p`)}`, p, [p / n, (n * (n + 1)) / 2, p * (n + 1)], `1 × 2 × … × ${n} = ${p} (bu ${n}! — faktorial).`);
    } else if (kind === 4) {
      const n = rint(rand, 5, 20), d = rint(rand, 2, 5);
      let c = 0;
      for (let i = 1; i <= n; i++) if (i % d === 0) c++;
      addC(3, `Natija qanday?\n${code(`c = 0\nFor i = 1 to ${n}\n    If i mod ${d} == 0\n        c = c + 1\nOutput c`)}`, c, [c + 1, n - c, Math.ceil(n / d) + 1], `1 dan ${n} gacha ${d} ga qoldiqsiz bo'linadiganlar: ${Array.from({ length: c }, (_, k) => (k + 1) * d).join(", ")} — ${c} ta.`, "Sikl + shart + hisoblagich — sanash algoritmi.");
    } else {
      const n = rint(rand, 3, 9), k = rint(rand, 2, 5);
      addW(2, `Bu sikl necha marta «Salom» chiqaradi? (faqat son)\n${code(`For i = 1 to ${n}\n    For j = 1 to ${k}\n        Output "Salom"`)}`, n * k, `Tashqi sikl ${n} marta, har birida ichki sikl ${k} marta: ${n} × ${k} = ${n * k}.`);
    }
  }
});

export const projects = topic("cs8", "projects", (t) => {
  t.c(1, "«Kalkulyator» loyihasida foydalanuvchi tanlagan amalni (+, −, *, /) aniqlash uchun qaysi blok ishlatiladi?", ["If (Decision)", "Output", "Declare", "Comment"], "Har bir amal uchun shart tekshiriladi: If amal == \"+\" ...");
  t.c(2, "Kalkulyatorda bo'lishdan oldin nimani tekshirish shart?", ["Bo'luvchi 0 ga teng emasligini", "Bo'linuvchi musbatligini", "Sonlar juftligini", "Natija butunligini"], "Nolga bo'lish mumkin emas — dastur xato beradi. Shuning uchun If b == 0 → «Nolga bo'lib bo'lmaydi».");
  t.c(1, "«Bankomat» loyihasida foydalanuvchi hisobidagi pul qaysi o'zgaruvchida saqlanadi?", ["balans", "parol", "menyu", "kod"], "Balans o'zgaruvchisi pul yechilganda kamayadi, kiritilganda oshadi.");
  t.c(2, "Bankomatda pul yechishdan oldin qaysi shart tekshiriladi?", ["summa <= balans", "summa >= balans", "summa == 0", "balans == 0"], "Yechiladigan summa balansdan oshmasligi kerak, aks holda «Mablag' yetarli emas».");
  t.c(2, "Bankomat menyusini foydalanuvchi «Chiqish»ni tanlaguncha qayta ko'rsatish uchun nima ishlatiladi?", ["While (yoki Do) sikli", "Faqat bitta If", "Faqat Output", "Declare"], "Menyu sikl ichida bo'ladi: tanlov «Chiqish» bo'lmaguncha takrorlanadi.");
  t.c(2, "«Login va parol» loyihasida to'g'ri shart qaysi?", ["login == \"admin\" AND parol == \"12345\"", "login == \"admin\" OR parol == \"12345\"", "login != \"admin\" AND parol != \"12345\"", "login == parol"], "Ikkalasi ham to'g'ri bo'lishi shart — AND. OR bo'lsa, faqat login bilan ham kirib ketish mumkin bo'lardi.");
  t.c(3, "Login tizimida 3 marta xato kiritilsa bloklash uchun nima kerak?", ["Xato urinishlar hisoblagichi va sikl (urinish < 3)", "Faqat Output", "Faqat bitta If", "Hech narsa"], "Sikl foydalanuvchiga qayta urinish beradi, hisoblagich esa xatolarni sanaydi: urinish = urinish + 1.");
  t.c(2, "«Talaba baholash tizimi»da foiz qanday hisoblanadi?", ["foiz = ball / maxBall * 100", "foiz = ball * maxBall", "foiz = ball + 100", "foiz = maxBall / ball"], "Masalan 45 / 60 × 100 = 75%.");
  t.c(3, "Baholash tizimida 120 ball kiritildi (maksimum 100). To'g'ri yondashuv qaysi?", ["«Noto'g'ri ball» xabarini chiqarish (0 ≤ ball ≤ 100 tekshiruvi)", "Baho 5 deb chiqarish", "Dasturni to'xtatmasdan davom etish", "Ballni 0 ga tenglash"], "Kiruvchi ma'lumotni tekshirish (validatsiya) — yaxshi dasturning belgisi.");
  t.c(3, "Bankomatda balans = 50 000. Foydalanuvchi 70 000 yechmoqchi. To'g'ri ishlaydigan dastur nima qiladi?", ["«Mablag' yetarli emas» deb, balansni o'zgartirmaydi", "Balansni −20 000 qiladi", "70 000 beradi", "Dasturni o'chiradi"], "If summa <= balans sharti yolg'on — Else tarmog'ida ogohlantirish chiqadi.");
  t.c(1, "Loyihani test qilish nima?", ["Dasturni turli qiymatlar bilan ishga tushirib, to'g'ri ishlashini tekshirish", "Dasturni o'chirish", "Kodni chiroyli qilish", "Faqat nomini o'zgartirish"], "Test — xatolarni foydalanuvchidan oldin topish.");
  t.c(3, "Kalkulyatorda foydalanuvchi «%» amalini kiritdi, lekin dastur faqat + − * / ni biladi. Yaxshi dastur nima qiladi?", ["«Noma'lum amal» deb xabar chiqaradi (oxirgi Else)", "Hech narsa chiqarmaydi", "Har doim 0 chiqaradi", "Kompyuterni o'chiradi"], "Oxirgi Else barcha kutilmagan holatlarni ushlaydi.");
  t.c(2, "«Tasodifiy son topish» o'yinida kompyuter taxminni qanday baholaydi?", ["If taxmin > son → «Kichikroq», If taxmin < son → «Kattaroq», aks holda «Topdingiz!»", "Har doim «Topdingiz!»", "Faqat Output", "Sonni ekranga chiqaradi"], "Shartlar bilan foydalanuvchiga yo'nalish beriladi, sikl esa topguncha takrorlaydi.");
  t.c(2, "«Valyuta konvertori»da 100 dollarni so'mga o'girish formulasi (kurs = 12 700)?", ["som = dollar * kurs", "som = dollar / kurs", "som = dollar + kurs", "som = kurs / dollar"], "100 × 12 700 = 1 270 000 so'm.");
  t.c(3, "Baholash tizimida foiz = 85. Quyidagi zanjir qaysi bahoni beradi?\n```\nIf foiz >= 90\n    baho = \"A'lo\"\nElse If foiz >= 70\n    baho = \"Yaxshi\"\nElse If foiz >= 60\n    baho = \"Qoniqarli\"\nElse\n    baho = \"Qoniqarsiz\"\n```", ["Yaxshi", "A'lo", "Qoniqarli", "Qoniqarsiz"], "85 >= 90 yolg'on, 85 >= 70 rost — «Yaxshi». Keyingi shartlar tekshirilmaydi.");
  t.w(1, "Nolga bo'lishni tekshiruvchi shartni yozing (bo'luvchi o'zgaruvchi — b).", ["b == 0", "b==0", "b = 0", "b != 0", "b!=0"], "If b == 0 → xabar chiqarish; Else → a / b ni hisoblash.");
  t.w(2, "Balans = 100 000, foydalanuvchi 30 000 yechdi. Yangi balansni yozing (faqat son).", ["70000", "70 000"], "balans = balans − summa = 100 000 − 30 000 = 70 000.");
  t.w(2, "Ball 42, maksimal ball 60. Foizni hisoblang (faqat son).", ["70"], "42 / 60 × 100 = 70.");
  t.w(3, "Login va parol ikkalasi ham to'g'ri bo'lishini tekshirishda qaysi mantiqiy amal ishlatiladi?", ["AND", "va"], "AND — ikkala shart ham rost bo'lishi kerak.");
  t.c(3, "Kundalik xarajatlar dasturida 7 kunlik xarajat yig'indisini hisoblash uchun eng mos tuzilma?", ["For i = 1 to 7 sikli ichida Input va s = s + xarajat", "7 ta alohida If", "Faqat bitta Output", "While true cheksiz sikl"], "Takrorlanuvchi kiritish va yig'ish — For sikl + yig'indi o'zgaruvchisi.");
});
