import { code, distinct, pick, rint, topic } from "./helpers";

// 9-sinf · Python asoslari (1): dasturlash tillari, asoslar, operatorlar, shartlar, sikllar.

/** Python'dagi // va % (manfiy sonlarda ham pastga yaxlitlash) */
const pyFloorDiv = (a: number, b: number) => Math.floor(a / b);
const pyMod = (a: number, b: number) => ((a % b) + b) % b;
/** Python float ko'rinishi: 3 → "3.0", 2.5 → "2.5" */
const pyFloat = (x: number) => (Number.isInteger(x) ? `${x}.0` : String(x));

export const intro = topic("py9", "intro", (t) => {
  t.c(1, "Dasturlash nima?", ["Kompyuter bajarishi uchun buyruqlarni maxsus tilda yozish jarayoni", "Kompyuterni yig'ish", "Internetdan ma'lumot qidirish", "Matn terish"], "Dasturlash — algoritmni kompyuter tushunadigan tilda (Python, C++ ...) yozish.");
  t.c(1, "Python qaysi turdagi dasturlash tili?", ["Yuqori darajali, interpretatsiyalanuvchi", "Past darajali, mashina kodi", "Faqat veb-sahifa belgilash tili", "Ma'lumotlar bazasi tili"], "Python — odamga yaqin (yuqori darajali) va interpretator orqali qatorma-qator bajariladi.");
  t.c(1, "Python tilini kim yaratgan?", ["Guido van Rossum", "Bill Gates", "Linus Torvalds", "Mark Zuckerberg"], "Gollandiyalik dasturchi Guido van Rossum Python'ni 1991-yilda e'lon qilgan. Linus Torvalds — Linux muallifi.");
  t.c(1, "Quyidagilardan qaysi biri past darajali til?", ["Assembler", "Python", "JavaScript", "Java"], "Assembler protsessor buyruqlariga juda yaqin — past darajali til.");
  t.c(2, "Kompilyator nima qiladi?", ["Butun dasturni oldindan mashina kodiga o'giradi", "Dasturni qatorma-qator bajaradi", "Dasturni internetga joylaydi", "Xatolarni avtomatik tuzatadi"], "Kompilyator (C, C++, Go) dasturdan alohida bajariladigan fayl yaratadi. Interpretator (Python) esa kodni o'qib, darhol bajaradi.", "Kompilyator — kitobni to'liq tarjima qiluvchi, interpretator — sinxron tarjimon.");
  t.c(2, "Interpretatorning kompilyatordan farqi?", ["Kodni qatorma-qator o'qib, darhol bajaradi", "Kodni hech qachon bajarmaydi", "Faqat rasmlar bilan ishlaydi", "Kod yozishni taqiqlaydi"], "Interpretator dasturni bevosita bajaradi; xato bo'lgan qatorga yetganda to'xtaydi.");
  t.c(2, "Sintaksis xatosi nima?", ["Til yozilish qoidasining buzilishi (masalan, qavs yopilmagan)", "Dastur ishlaydi, lekin natija noto'g'ri", "Kompyuter buzilishi", "Internet uzilishi"], "Sintaksis xatosida dastur umuman ishga tushmaydi: SyntaxError.");
  t.c(2, "Mantiqiy xato nima?", ["Dastur xatosiz ishlaydi, lekin natija noto'g'ri chiqadi", "Dastur umuman ishga tushmaydi", "Fayl topilmadi", "Qavs yopilmagan"], "Masalan, o'rtachani (a + b) / 2 o'rniga a + b / 2 deb yozish — Python xato bermaydi, lekin javob noto'g'ri.");
  t.c(2, "Quyidagi qaysi muhit Python kodi yozish uchun ishlatiladi?", ["VS Code", "Photoshop", "Excel", "Telegram"], "VS Code, PyCharm va IDLE — Python uchun eng ko'p ishlatiladigan muharrirlar.");
  t.c(2, "Python qaysi sohalarda keng qo'llaniladi?", ["Backend, ma'lumotlar tahlili, AI, avtomatlashtirish", "Faqat o'yin konsollarida", "Faqat printerlarda", "Faqat telefon qo'ng'iroqlarida"], "Python universal til: Django/FastAPI (backend), pandas (data), PyTorch (AI), skriptlar.");
  t.c(3, "Python «dinamik tiplashgan» til degani nimani anglatadi?", ["O'zgaruvchi turi qiymatga qarab bajarilish paytida aniqlanadi", "O'zgaruvchilar turi oldindan e'lon qilinishi shart", "O'zgaruvchilar umuman bo'lmaydi", "Faqat sonlar bilan ishlaydi"], "x = 5 (int), keyin x = \"salom\" (str) — Python bunga ruxsat beradi.");
  t.c(3, "Algoritm va dastur o'rtasidagi bog'liqlik qaysi?", ["Dastur — algoritmning biror dasturlash tilida yozilgan ko'rinishi", "Algoritm — dasturning nusxasi", "Ular bir xil narsa", "Dastur algoritmsiz yoziladi"], "Avval yechim g'oyasi (algoritm), keyin uning tildagi ifodasi (dastur).");
  t.c(3, "Qaysi tasdiq NOTO'G'RI?", ["Python — kompilyatsiya qilinadigan past darajali til", "Python — ochiq kodli", "Python'da chekinish (indentation) muhim", "Python yuqori darajali til"], "Python yuqori darajali va interpretatsiyalanuvchi til.");
  t.c(1, "Ifoda (expression) nima?", ["Qiymat hosil qiladigan kod bo'lagi: 2 + 3, x * y", "Faqat izoh", "Fayl nomi", "Kompyuter qismi"], "Ifoda hisoblanadi va natija beradi. Operator (+, *, ==) esa amalni bildiradi.");
  t.w(1, "Python yaratilgan yil (son bilan).", ["1991"], "Python 1991-yilda e'lon qilingan.");
  t.w(2, "Butun dasturni oldindan mashina kodiga o'giruvchi dastur qanday ataladi?", ["kompilyator", "compiler"], "Kompilyator — oldindan to'liq tarjima.");
  t.w(2, "Python kodni qatorma-qator bajaruvchi qanday dastur orqali ishlaydi?", ["interpretator", "interpreter", "interpretor"], "Interpretator — qatorma-qator bajarish.");
  t.w(3, "Til qoidasi buzilganda Python qanday xato beradi? (inglizcha, 1 so'z)", ["SyntaxError"], "SyntaxError — sintaksis xatosi.");
  t.c(3, "Ifoda bilan operatorning farqi qaysi misolda to'g'ri ko'rsatilgan?", ["«x + 1» — ifoda, «+» — operator", "«+» — ifoda, «x + 1» — operator", "Ikkalasi bir xil", "«x» — operator"], "Operator — amal belgisi; ifoda — operator va qiymatlardan tuzilgan, natija beradigan bo'lak.");
  t.c(1, "Python fayllari qaysi kengaytmaga ega?", [".py", ".pt", ".pyt", ".exe"], "Python skriptlari .py kengaytmali bo'ladi: main.py.");
});

export const basics = topic("py9", "basics", (t, rand) => {
  t.c(1, "Ekranga matn chiqaruvchi Python funksiyasi qaysi?", ["print()", "input()", "echo()", "write()"], "print() natijani konsolga chiqaradi.");
  t.c(1, "Foydalanuvchidan ma'lumot oluvchi funksiya qaysi?", ["input()", "print()", "get()", "read()"], "input() klaviaturadan kiritilgan matnni qaytaradi.");
  t.c(1, "input() qaysi turdagi qiymat qaytaradi?", ["str (matn)", "int", "float", "bool"], "input() HAR DOIM str qaytaradi. Son kerak bo'lsa: int(input()).", "input() — doim matn!");
  t.c(1, "Python'da izoh qaysi belgi bilan boshlanadi?", ["#", "//", "--", "/*"], "# dan keyingi matn bajarilmaydi.");
  t.c(1, "Qaysi qiymat bool turida?", ["True", "\"True\"", "1.0", "\"bool\""], "True va False — bool qiymatlari (katta harf bilan). \"True\" — bu matn.");
  t.c(1, "3.14 qaysi turdagi qiymat?", ["float", "int", "str", "bool"], "Nuqtali son — float.");
  t.c(2, "Qaysi o'zgaruvchi nomi to'g'ri?", ["talaba_ismi", "2talaba", "talaba ismi", "class"], "Nom raqam bilan boshlanmaydi, bo'sh joy bo'lmaydi va kalit so'z (class, if, for) bo'la olmaydi.");
  t.c(2, "Python'da ism va Ism o'zgaruvchilari haqida to'g'ri tasdiq?", ["Ular ikki xil o'zgaruvchi (katta-kichik harf farqlanadi)", "Ular bir xil", "Ikkinchisi xato beradi", "Python katta harfni qabul qilmaydi"], "Python case-sensitive: ism ≠ Ism ≠ ISM.");
  t.c(2, "Natija qanday?\n" + code(`print("Salom", "dunyo", sep="-")`), ["Salom-dunyo", "Salom dunyo", "Salom-dunyo-", "Salomdunyo"], "sep — qiymatlar orasiga qo'yiladigan ajratuvchi (odatda bo'sh joy).");
  t.c(2, "Natija qanday?\n" + code(`print("A", end="")\nprint("B")`), ["AB", "A\nB", "A B", "B"], "end=\"\" — print oxirida yangi qatorga o'tmaydi, shuning uchun B shu qatorga yoziladi.");
  t.c(2, "Natija qanday?\n" + code(`ism = "Ali"\nprint(f"Salom, {ism}!")`), ["Salom, Ali!", "Salom, {ism}!", "Salom, ism!", "Xato"], "f-string ichidagi {ism} o'rniga o'zgaruvchi qiymati qo'yiladi.");
  t.c(2, "type(5 / 1) natijasi?", ["<class 'float'>", "<class 'int'>", "<class 'str'>", "<class 'bool'>"], "/ amali har doim float qaytaradi: 5 / 1 = 5.0.");
  t.c(2, "x = input() ga foydalanuvchi 7 kiritdi. print(x * 2) nima chiqaradi?", ["77", "14", "7 7", "Xato"], "x — bu \"7\" (matn). Matnni 2 ga ko'paytirish uni 2 marta takrorlaydi: \"77\".", "input() dan keyin int() ni unutmang!");
  t.c(3, "Natija qanday?\n" + code(`print(int("12") + 3)`), ["15", "123", "Xato", "12 3"], "int(\"12\") — 12 soni. 12 + 3 = 15.");
  t.c(3, "int(\"3.5\") nima beradi?", ["ValueError xatosi", "3", "4", "3.5"], "int() kasr ko'rinishidagi matnni bevosita butun songa o'gira olmaydi. Avval float(\"3.5\"), keyin int() kerak.");
  t.c(3, "int(3.9) natijasi?", ["3", "4", "3.9", "Xato"], "int() kasr qismini shunchaki tashlab yuboradi (yaxlitlamaydi).");
  t.c(3, "round(2.5) natijasi Python'da?", ["2", "3", "2.5", "Xato"], "Python «bankir yaxlitlashi»dan foydalanadi: .5 holatda eng yaqin JUFT songa yaxlitlaydi. round(3.5) esa 4.", "round(2.5) → 2, round(3.5) → 4.");
  t.c(3, "bool(\"False\") natijasi?", ["True", "False", "Xato", "None"], "Bo'sh bo'lmagan har qanday matn True. Faqat \"\" (bo'sh satr) False.");
  t.c(2, "Kalit so'z bo'lgani uchun o'zgaruvchi nomi bo'la OLMAYDIGAN so'z?", ["for", "son", "ism1", "_x"], "for, if, while, class, def, return — Python kalit so'zlari.");
  t.c(1, "Qaysi qator «Hello, World!» ni to'g'ri chiqaradi?", ["print(\"Hello, World!\")", "print Hello, World!", "echo(\"Hello, World!\")", "Print(\"Hello, World!\")"], "Python 3 da print — funksiya, qavs shart; Print (katta P) — boshqa nom, NameError.");
  t.w(1, "Matnni butun songa aylantiruvchi funksiya nomini yozing.", ["int", "int()"], "int(\"25\") → 25.");
  t.w(1, "Kasr sonlar turi Python'da qanday ataladi?", ["float"], "float — haqiqiy (kasr) sonlar.");
  t.w(2, "O'zgaruvchi turini aniqlovchi funksiya nomini yozing.", ["type", "type()"], "type(x) — x ning turini qaytaradi.");
  t.w(2, "Natijani yozing:\n" + code(`print(type(True).__name__)`), ["bool"], "True — bool turidagi qiymat.");
  t.w(3, "Natijani yozing:\n" + code(`x = "5"\ny = 2\nprint(x * y)`), ["55"], "Matn × son = matn takrori: \"5\" * 2 = \"55\".");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 10 && guard++ < 200) {
    const a = rint(rand, 2, 30), b = rint(rand, 2, 9);
    const kind = rint(rand, 0, 1);
    if (kind === 0) {
      const prompt = `Natija qanday?\n${code(`a = "${a}"\nb = "${b}"\nprint(a + b)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(`${a}${b}`, [String(a + b), `${a} ${b}`, "Xato"], () => String(a * b)), `Qo'shtirnoq ichidagi qiymatlar — matn. Matnlarni + bilan qo'shish ularni ulaydi: "${a}" + "${b}" = "${a}${b}".`, "Matn + matn = ulash, son + son = qo'shish.");
    } else {
      const prompt = `Natija qanday?\n${code(`a = int("${a}")\nb = ${b}\nprint(a + b)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(1, prompt, distinct(String(a + b), [`${a}${b}`, "Xato", String(a * b)], () => String(a + b + 1)), `int("${a}") → ${a} (son). ${a} + ${b} = ${a + b}.`);
    }
  }
});

export const operators = topic("py9", "operators", (t, rand) => {
  t.c(1, "7 // 2 natijasi?", ["3", "3.5", "4", "1"], "// — butun bo'lish: kasr qismi tashlanadi (pastga yaxlitlanadi).");
  t.c(1, "7 % 2 natijasi?", ["1", "3", "3.5", "0"], "% — qoldiq: 7 = 2 × 3 + 1.");
  t.c(1, "2 ** 4 natijasi?", ["16", "8", "6", "24"], "** — darajaga ko'tarish: 2⁴ = 16.");
  t.c(1, "10 / 2 natijasi?", ["5.0", "5", "2", "Xato"], "/ har doim float qaytaradi.", "/ — float, // — int (butun sonlarda).");
  t.c(1, "Qaysi operator «teng emas»ni bildiradi?", ["!=", "<>", "=!", "=="], "Python'da != — teng emas.");
  t.c(2, "x = 10; x += 5; x *= 2 dan keyin x nechaga teng?", ["30", "25", "20", "15"], "x += 5 → 15, x *= 2 → 30.");
  t.c(2, "not True and False natijasi?", ["False", "True", "Xato", "None"], "not birinchi bajariladi: not True = False; False and False = False.");
  t.c(2, "True or False and False natijasi?", ["True", "False", "Xato", "None"], "and birinchi: False and False = False; True or False = True.", "Ustunlik: not > and > or.");
  t.c(2, "3 == 3.0 natijasi?", ["True", "False", "Xato", "None"], "Son qiymatlari teng — int va float bo'lishi muhim emas.");
  t.c(2, "1 < 5 < 10 natijasi?", ["True", "False", "Xato", "None"], "Python zanjirli taqqoslashni qo'llab-quvvatlaydi: 1 < 5 and 5 < 10.");
  t.c(3, "2 ** 3 ** 2 natijasi?", ["512", "64", "36", "12"], "** o'ngdan chapga bajariladi: 3 ** 2 = 9, 2 ** 9 = 512.", "Daraja — o'ngdan chapga!");
  t.c(3, "-2 ** 2 natijasi?", ["-4", "4", "Xato", "-2"], "** ustunligi unar minusdan yuqori: -(2 ** 2) = -4. (-2) ** 2 esa 4.");
  t.c(3, "-7 // 2 natijasi?", ["-4", "-3", "-3.5", "3"], "// pastga (manfiy cheksizlik tomon) yaxlitlaydi: -3.5 → -4.");
  t.c(3, "\"10\" < \"9\" natijasi?", ["True", "False", "Xato", "None"], "Matnlar belgilab-belgilab solishtiriladi: \"1\" < \"9\", shuning uchun True. Sonlarni solishtirish uchun int() ga o'giring.");
  t.c(3, "0.1 + 0.2 == 0.3 natijasi?", ["False", "True", "Xato", "0.3"], "Kasr sonlar xotirada aniq saqlanmaydi: 0.1 + 0.2 = 0.30000000000000004. Bunday holda round() yoki math.isclose() ishlatiladi.");
  t.c(2, "5 and 0 ifodasining qiymati?", ["0", "5", "True", "False"], "and birinchi «yolg'on» qiymatni (yo'q bo'lsa oxirgisini) qaytaradi: 5 rost, 0 yolg'on → 0.");
  t.c(3, "0 or \"salom\" ifodasining qiymati?", ["\"salom\"", "0", "True", "False"], "or birinchi «rost» qiymatni qaytaradi: 0 yolg'on, \"salom\" rost.");
  t.c(2, "divmod(17, 5) natijasi?", ["(3, 2)", "(2, 3)", "3.4", "(3.4, 2)"], "divmod(a, b) = (a // b, a % b).");
  t.w(1, "Natijani yozing: print(17 // 5)", ["3"], "17 ni 5 ga butun bo'lish: 3.");
  t.w(1, "Natijani yozing: print(17 % 5)", ["2"], "17 = 5 × 3 + 2 → qoldiq 2.");
  t.w(2, "Natijani yozing: print(9 / 3)", ["3.0"], "/ doim float: 3.0.");
  t.w(3, "Natijani yozing: print(-9 % 4)", ["3"], "Python'da qoldiq bo'luvchi ishorasida: -9 = 4 × (-3) + 3.");

  const seen = new Set<string>();
  const add = (level: 1 | 2 | 3, expr: string, ans: string, wrongs: string[], why: string, tip?: string) => {
    const prompt = `Natija qanday?\n${code(`print(${expr})`)}`;
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, distinct(ans, wrongs, () => String(rint(rand, 0, 99))), why, tip);
  };
  let guard = 0;
  while (seen.size < 36 && guard++ < 900) {
    const kind = rint(rand, 0, 5);
    const a = rint(rand, 7, 60), b = rint(rand, 2, 9);
    if (kind === 0) add(1, `${a} // ${b}`, String(pyFloorDiv(a, b)), [pyFloat(a / b), String(pyFloorDiv(a, b) + 1), String(pyMod(a, b))], `${a} // ${b}: ${b} soni ${a} ning ichida ${pyFloorDiv(a, b)} marta to'liq bor.`);
    else if (kind === 1) add(1, `${a} % ${b}`, String(pyMod(a, b)), [String(pyFloorDiv(a, b)), String(b - pyMod(a, b)), pyFloat(a / b)], `${a} = ${b} × ${pyFloorDiv(a, b)} + ${pyMod(a, b)} → qoldiq ${pyMod(a, b)}.`, "% — qoldiq.");
    else if (kind === 2) {
      const x = b * rint(rand, 2, 12) + (rand() < 0.5 ? 0 : b / 2);
      if (!Number.isInteger(x)) continue;
      add(2, `${x} / ${b}`, pyFloat(x / b), [String(Math.floor(x / b)), pyFloat(Math.floor(x / b)), String(x % b)], `/ oddiy bo'lish, natija har doim float: ${pyFloat(x / b)}.`);
    } else if (kind === 3) {
      const base = rint(rand, 2, 5), e = rint(rand, 2, 4);
      add(1, `${base} ** ${e}`, String(base ** e), [String(base * e), String(base + e), String(e ** base)], `${base} ** ${e} = ${Array(e).fill(base).join(" × ")} = ${base ** e}.`);
    } else if (kind === 4) {
      const c = rint(rand, 2, 6), d = rint(rand, 1, 9);
      add(2, `${a} + ${b} * ${c} - ${d}`, String(a + b * c - d), [String((a + b) * c - d), String(a + b * (c - d)), String(a + b + c - d)], `Avval ko'paytirish: ${b} × ${c} = ${b * c}; keyin chapdan o'ngga: ${a} + ${b * c} − ${d} = ${a + b * c - d}.`);
    } else {
      const neg = -a;
      add(3, `${neg} // ${b}`, String(pyFloorDiv(neg, b)), [String(Math.trunc(neg / b)), pyFloat(neg / b), String(-pyFloorDiv(neg, b))], `${neg} / ${b} = ${(neg / b).toFixed(2)}; // pastga (−∞ tomon) yaxlitlaydi: ${pyFloorDiv(neg, b)}.`, "Manfiy sonda // — «kichikroq» butun songa.");
    }
  }
});

export const ifelse = topic("py9", "ifelse", (t, rand) => {
  t.c(1, "Python'da shart blokini to'g'ri boshlash?", ["if x > 5:", "if (x > 5)", "if x > 5 then", "if x > 5 {"], "if dan keyin shart va ikki nuqta (:) yoziladi, blok chekinish bilan.");
  t.c(1, "Python'da blok (shart ichidagi kod) qanday belgilanadi?", ["Chekinish (odatda 4 ta bo'sh joy)", "Jingalak qavslar {}", "begin/end", "Nuqtali vergul"], "Python'da chekinish (indentation) — sintaksisning bir qismi. Noto'g'ri chekinish — IndentationError.");
  t.c(1, "«aks holda, agar» ma'nosidagi kalit so'z?", ["elif", "else if", "elseif", "otherwise"], "Python'da else if emas, elif yoziladi.");
  t.c(1, "= va == ning farqi?", ["= qiymat beradi, == tenglikni tekshiradi", "Farqi yo'q", "== qiymat beradi, = tekshiradi", "Ikkalasi ham faqat sonlar uchun"], "x = 5 — yozish; x == 5 — savol: «x 5 ga tengmi?».");
  t.c(2, "if/elif/else zanjirida nechta tarmoq bajariladi?", ["Faqat birinchi rost shartli bitta tarmoq (yoki else)", "Barcha rost tarmoqlar", "Har doim hammasi", "Faqat else"], "Birinchi rost shart topilgach, qolganlari tekshirilmaydi.");
  t.c(2, "Qaysi qiymat shartda False hisoblanadi?", ["0", "\"0\"", "[0]", "-1"], "0, 0.0, \"\", [], {}, None — yolg'on. \"0\" — bo'sh bo'lmagan matn, shuning uchun rost.");
  t.c(2, "Ternary (bir qatorli shart) to'g'ri yozilishi?", ["natija = \"juft\" if x % 2 == 0 else \"toq\"", "natija = x % 2 == 0 ? \"juft\" : \"toq\"", "natija = if x % 2 == 0 \"juft\" else \"toq\"", "natija = \"juft\" when x % 2 == 0"], "Python'da: A if shart else B.");
  t.c(2, "Yosh 18 dan 60 gacha (ikkalasi ham) ekanini tekshirishning eng «pythonik» usuli?", ["if 18 <= yosh <= 60:", "if yosh >= 18 or yosh <= 60:", "if 18 < yosh < 60:", "if yosh in 18..60:"], "Zanjirli taqqoslash qisqa va o'qilishi oson. or bilan yozilsa deyarli har qanday yosh o'tib ketadi.");
  t.c(3, "Natija qanday?\n" + code(`x = 15\nif x > 10:\n    print("A")\nif x > 5:\n    print("B")\nelse:\n    print("C")`), ["A\nB", "A", "B", "A\nC"], "Bu ikkita ALOHIDA if: birinchisi A ni, ikkinchisi (15 > 5) B ni chiqaradi.");
  t.c(3, "Natija qanday?\n" + code(`x = 15\nif x > 10:\n    print("A")\nelif x > 5:\n    print("B")\nelse:\n    print("C")`), ["A", "A\nB", "B", "C"], "elif zanjirda birinchi rost shart (x > 10) ishlaydi, qolganlari tekshirilmaydi.");
  t.c(3, "Natija qanday?\n" + code(`s = ""\nif s:\n    print("bor")\nelse:\n    print("bo'sh")`), ["bo'sh", "bor", "Xato", "Hech narsa"], "Bo'sh satr shartda False.");
  t.c(3, "Qaysi kod IndentationError beradi?", [code(`if True:\nprint("ha")`), code(`if True:\n    print("ha")`), code(`if True: print("ha")`), code(`if True:\n    pass`)], "if blokidagi qator chekinishsiz yozilgan. Bir qatorli if: print(...) yozish esa ruxsat etilgan.");
  t.c(2, "pass operatori nima qiladi?", ["Hech narsa qilmaydi — bo'sh blok uchun «joy egallovchi»", "Sikldan chiqadi", "Dasturni to'xtatadi", "Xato chiqaradi"], "Blok bo'sh bo'lmasligi kerak; hali yozilmagan kod o'rniga pass qo'yiladi.");
  t.c(2, "x = 7 bo'lsa: print(\"juft\" if x % 2 == 0 else \"toq\") nima chiqaradi?", ["toq", "juft", "True", "Xato"], "7 % 2 = 1, shart yolg'on → else qismi: \"toq\".");
  t.w(1, "«aks holda agar» uchun Python kalit so'zini yozing.", ["elif"], "elif — else + if.");
  t.w(2, "Natijani yozing:\n" + code(`x = 0\nif x:\n    print("A")\nelse:\n    print("B")`), ["B"], "0 — yolg'on qiymat, shuning uchun else ishlaydi.");
  t.w(3, "Bo'sh blok uchun ishlatiladigan kalit so'zni yozing.", ["pass"], "pass — hech narsa qilmaydi.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 18 && guard++ < 500) {
    const kind = rint(rand, 0, 2);
    if (kind === 0) {
      const ball = rint(rand, 20, 100);
      const out = ball >= 90 ? "A" : ball >= 75 ? "B" : ball >= 60 ? "C" : "F";
      const prompt = `ball = ${ball} bo'lsa, nima chiqadi?\n${code(`if ball >= 90:\n    print("A")\nelif ball >= 75:\n    print("B")\nelif ball >= 60:\n    print("C")\nelse:\n    print("F")`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(1, prompt, distinct(out, ["A", "B", "C", "F"], () => "D"), `Shartlar yuqoridan tekshiriladi; ${ball} uchun birinchi rosti — ${out === "F" ? "hech biri, shuning uchun else" : `«${out === "A" ? ">= 90" : out === "B" ? ">= 75" : ">= 60"}»`} → ${out}.`);
    } else if (kind === 1) {
      const x = rint(rand, -10, 30), y = rint(rand, -10, 30);
      const op = pick(rand, ["and", "or"] as const);
      const r = op === "and" ? x > 0 && y % 2 === 0 : x > 0 || y % 2 === 0;
      const prompt = `x = ${x}, y = ${y}. Natija?\n${code(`print(x > 0 ${op} y % 2 == 0)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, [r ? "True" : "False", r ? "False" : "True", "Xato", "None"], `x > 0 → ${x > 0}; y % 2 == 0 → ${pyMod(y, 2) === 0}. ${op === "and" ? "and ikkalasi rost bo'lsa" : "or kamida bittasi rost bo'lsa"} True → ${r ? "True" : "False"}.`);
    } else {
      const a = rint(rand, 1, 50), b = rint(rand, 1, 50), c = rint(rand, 1, 50);
      if (new Set([a, b, c]).size < 3) continue;
      const m = Math.max(a, b, c);
      const prompt = `Natija qanday?\n${code(`a, b, c = ${a}, ${b}, ${c}\nif a >= b and a >= c:\n    print(a)\nelif b >= c:\n    print(b)\nelse:\n    print(c)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(String(m), [String(Math.min(a, b, c)), String(a), String(c)], () => String(m + 1)), `Bu uchta sondan eng kattasini topadi: ${m}.`);
    }
  }
});

export const loops = topic("py9", "loops", (t, rand) => {
  t.c(1, "range(5) qaysi sonlarni beradi?", ["0, 1, 2, 3, 4", "1, 2, 3, 4, 5", "0, 1, 2, 3, 4, 5", "5"], "range(n) 0 dan n-1 gacha; oxirgi son kirmaydi.", "range'ning oxiri doim «kirmaydi».");
  t.c(1, "list(range(2, 6)) natijasi?", ["[2, 3, 4, 5]", "[2, 3, 4, 5, 6]", "[3, 4, 5]", "[2, 6]"], "range(a, b): a dan b-1 gacha.");
  t.c(1, "Sikldan butunlay chiqish uchun qaysi operator?", ["break", "continue", "exit", "stop"], "break — sikl to'xtaydi; continue — faqat joriy qadam tashlab ketiladi.");
  t.c(1, "Siklning joriy qadamini tashlab, keyingisiga o'tish operatori?", ["continue", "break", "pass", "return"], "continue — keyingi iteratsiyaga o'tadi.");
  t.c(2, "list(range(10, 0, -3)) natijasi?", ["[10, 7, 4, 1]", "[10, 7, 4, 1, -2]", "[10, 7, 4]", "[1, 4, 7, 10]"], "10 dan boshlab 3 dan kamaytiriladi, 0 ga yetmay to'xtaydi.");
  t.c(2, "while va for ning farqi?", ["while shart rost ekan ishlaydi, for ketma-ketlik elementlari bo'ylab yuradi", "Farqi yo'q", "for cheksiz ishlaydi", "while faqat bir marta ishlaydi"], "Takrorlanish soni ma'lum bo'lsa — for, shartga bog'liq bo'lsa — while.");
  t.c(2, "Natija qanday?\n" + code(`for i in range(5):\n    if i == 3:\n        break\n    print(i, end=" ")`), ["0 1 2 ", "0 1 2 3 ", "0 1 2 4 ", "3 "], "i = 3 bo'lganda sikl to'xtaydi, 3 chiqmaydi.");
  t.c(2, "Natija qanday?\n" + code(`for i in range(5):\n    if i == 3:\n        continue\n    print(i, end=" ")`), ["0 1 2 4 ", "0 1 2 ", "0 1 2 3 4 ", "3 "], "continue faqat i = 3 qadamini tashlab ketadi.");
  t.c(2, "Matn harflari bo'ylab yurish to'g'ri yozilgani?", ["for h in \"salom\":", "for h in range(\"salom\"):", "for h = \"salom\":", "foreach h in \"salom\":"], "Satr — ketma-ketlik, for uning har bir belgisini beradi.");
  t.c(3, "Natija qanday?\n" + code(`for i in range(3):\n    pass\nelse:\n    print("tugadi")`), ["tugadi", "Hech narsa", "Xato", "tugadi tugadi tugadi"], "for...else: sikl break siz tugasa, else bir marta bajariladi.");
  t.c(3, "Natija qanday?\n" + code(`for i in range(3):\n    if i == 1:\n        break\nelse:\n    print("tugadi")\nprint(i)`), ["1", "tugadi\n1", "tugadi\n2", "2"], "break bilan chiqilgani uchun else bajarilmaydi; i ning oxirgi qiymati 1.");
  t.c(3, "Natija qanday?\n" + code(`n = 0\nwhile n < 10:\n    n += 3\nprint(n)`), ["12", "9", "10", "3"], "n: 0 → 3 → 6 → 9 → 12. 12 < 10 yolg'on — sikl to'xtaydi.");
  t.c(2, "match/case da «boshqa barcha holatlar» qanday yoziladi?", ["case _:", "case else:", "default:", "case *:"], "_ — «hammasi» (wildcard) namunasi.");
  t.c(2, "match/case Python'ning qaysi versiyasidan boshlab bor?", ["3.10", "2.7", "3.0", "3.6"], "Strukturaviy moslashtirish (match/case) Python 3.10 da qo'shilgan.");
  t.c(3, "Natija qanday?\n" + code(`kun = 6\nmatch kun:\n    case 6 | 7:\n        print("Dam olish")\n    case _:\n        print("Ish kuni")`), ["Dam olish", "Ish kuni", "Dam olish\nIsh kuni", "Xato"], "| — «yoki»: 6 yoki 7 bo'lsa birinchi case ishlaydi. match da faqat bitta (birinchi mos) case bajariladi.");
  t.c(3, "Qaysi sikl cheksiz ishlaydi?", [code(`i = 0\nwhile i < 5:\n    print(i)`), code(`i = 0\nwhile i < 5:\n    i += 1`), code(`for i in range(5):\n    print(i)`), code(`i = 5\nwhile i > 0:\n    i -= 1`)], "Birinchi kodda i o'zgarmaydi — shart doim rost.");
  t.w(1, "Sikldan butunlay chiqish operatorini yozing.", ["break"], "break — siklni to'xtatadi.");
  t.w(2, "Natijani yozing: print(len(range(3, 15)))", ["12"], "range(3, 15): 3..14 — 15 − 3 = 12 ta son.");
  t.w(2, "Natijani yozing: print(sum(range(1, 6)))", ["15"], "1 + 2 + 3 + 4 + 5 = 15.");
  t.w(3, "Natijani yozing: print(list(range(0, 10, 4)))", ["[0, 4, 8]"], "0, 4, 8 — keyingisi 12 ≥ 10.");

  const seen = new Set<string>();
  const addC = (level: 1 | 2 | 3, prompt: string, ans: string, wrongs: string[], why: string, tip?: string) => {
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, distinct(ans, wrongs, () => String(rint(rand, 0, 99))), why, tip);
  };
  let guard = 0;
  while (seen.size < 34 && guard++ < 900) {
    const kind = rint(rand, 0, 5);
    if (kind === 0) {
      const a = rint(rand, 0, 5), b = rint(rand, 8, 25), st = rint(rand, 2, 5);
      const vals: number[] = [];
      for (let i = a; i < b; i += st) vals.push(i);
      addC(2, `Natija qanday?\n${code(`print(list(range(${a}, ${b}, ${st})))`)}`, `[${vals.join(", ")}]`, [`[${[...vals, vals[vals.length - 1] + st].join(", ")}]`, `[${vals.slice(1).join(", ")}]`, `[${vals.map((v) => v + 1).join(", ")}]`], `${a} dan boshlab ${st} dan qo'shiladi, ${b} ga yetmasdan to'xtaydi.`, "range(a, b, qadam) — b kirmaydi.");
    } else if (kind === 1) {
      const n = rint(rand, 4, 15);
      const s = (n * (n - 1)) / 2;
      addC(1, `Natija qanday?\n${code(`s = 0\nfor i in range(${n}):\n    s += i\nprint(s)`)}`, String(s), [String(s + n), String((n * (n + 1)) / 2 + n), String(n)], `range(${n}) = 0..${n - 1}; yig'indi 0 + 1 + … + ${n - 1} = ${s}.`, "range(n) da n kirmaydi — yig'indida ko'p xato shu yerda.");
    } else if (kind === 2) {
      const n = rint(rand, 3, 8), m = rint(rand, 2, 5);
      addC(2, `«*» belgisi necha marta chiqadi?\n${code(`for i in range(${n}):\n    for j in range(${m}):\n        print("*", end="")`)}`, String(n * m), [String(n + m), String(n * m + 1), String(n * (m - 1))], `Tashqi sikl ${n} marta, ichki ${m} marta: ${n} × ${m} = ${n * m}.`);
    } else if (kind === 3) {
      const x = rint(rand, 20, 99), k = rint(rand, 2, 9);
      let y = x, c = 0;
      while (y > 0) {
        y -= k;
        c++;
      }
      addC(3, `Natija qanday?\n${code(`x = ${x}\nc = 0\nwhile x > 0:\n    x -= ${k}\n    c += 1\nprint(c, x)`)}`, `${c} ${y}`, [`${c - 1} ${y + k}`, `${c + 1} ${y - k}`, `${Math.floor(x / k)} ${pyMod(x, k)}`], `Har qadamda x dan ${k} ayriladi. ${c} qadamdan keyin x = ${y} (≤ 0), sikl to'xtaydi.`);
    } else if (kind === 4) {
      const n = rint(rand, 10, 30), d = rint(rand, 3, 7);
      const vals = Array.from({ length: n }, (_, i) => i + 1).filter((i) => i % d === 0);
      addC(2, `Natija qanday?\n${code(`c = 0\nfor i in range(1, ${n + 1}):\n    if i % ${d} == 0:\n        c += 1\nprint(c)`)}`, String(vals.length), [String(vals.length + 1), String(Math.floor(n / d) - 1 || n), String(n - vals.length)], `1..${n} oralig'ida ${d} ga bo'linadiganlar: ${vals.join(", ")} — ${vals.length} ta.`);
    } else {
      const w = pick(rand, ["python", "xorazm", "dastur", "kompyuter", "algoritm", "telegram"]);
      const ch = pick(rand, [...new Set(w.split(""))]);
      const c = w.split("").filter((x) => x === ch).length;
      addC(2, `Natija qanday?\n${code(`c = 0\nfor h in "${w}":\n    if h == "${ch}":\n        c += 1\nprint(c)`)}`, String(c), [String(c + 1), String(w.length), String(w.indexOf(ch))], `"${w}" so'zida "${ch}" harfi ${c} marta uchraydi.`, `Qisqa usul: "${w}".count("${ch}").`);
    }
  }
});
