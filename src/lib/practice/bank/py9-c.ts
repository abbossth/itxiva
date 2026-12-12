import { code, distinct, pick, rint, topic } from "./helpers";

// 9-sinf · II bob. OOP: tamoyillar, klass/obyekt, metodlar, inkapsulyatsiya.

export const oop = topic("py9", "oop", (t) => {
  t.c(1, "OOP qisqartmasi nimani anglatadi?", ["Obyektga yo'naltirilgan dasturlash", "Ochiq operatsion platforma", "Oddiy ortiqcha protsedura", "Onlayn operator paneli"], "OOP (Object-Oriented Programming) — dasturni obyektlar orqali qurish.");
  t.c(1, "Klass nima?", ["Obyektlar yaratiladigan chizma (shablon)", "Tayyor obyekt", "Bitta o'zgaruvchi", "Fayl turi"], "Klass — «chizma», obyekt — shu chizma bo'yicha qurilgan «uy».", "Klass — pechenye qolipi, obyekt — pechenyening o'zi.");
  t.c(1, "Obyekt nima?", ["Klass asosida yaratilgan aniq nusxa (instance)", "Klassning nomi", "Funksiya kalit so'zi", "Modul"], "t = Talaba(\"Ali\") — t obyekt (Talaba klassining nusxasi).");
  t.c(1, "Atribut nima?", ["Obyektning xususiyati (ma'lumoti): ism, yosh, rang", "Obyekt bajaradigan amal", "Klassning nomi", "Xato turi"], "Atribut — «nima?» savoliga javob (ma'lumot).");
  t.c(1, "Metod nima?", ["Klass ichida yozilgan, obyekt bajaradigan funksiya", "Obyekt rangi", "O'zgaruvchi turi", "Fayl nomi"], "Metod — «nima qiladi?» savoliga javob: yurish(), gapirish().");
  t.c(1, "OOP ning 4 ta asosiy tamoyili qaysilar?", ["Inkapsulyatsiya, merosxo'rlik, polimorfizm, abstraksiya", "Sikl, shart, funksiya, o'zgaruvchi", "Kiritish, chiqarish, saqlash, o'chirish", "List, tuple, set, dict"], "Yodlash uchun: «IMPA» — Inkapsulyatsiya, Merosxo'rlik, Polimorfizm, Abstraksiya.", "IMPA — to'rt ustun.");
  t.c(2, "Inkapsulyatsiya nima?", ["Ma'lumotni yashirib, unga faqat metodlar orqali kirishga ruxsat berish", "Klassdan yangi klass yaratish", "Bir nomli metodning turlicha ishlashi", "Dasturni fayllarga bo'lish"], "Masalan, bank balansini tashqaridan o'zgartirib bo'lmaydi — faqat deposit()/withdraw() orqali.");
  t.c(2, "Merosxo'rlik (vorislik) nima?", ["Yangi klass mavjud klassning atribut va metodlarini meros qilib olishi", "Ma'lumotni yashirish", "Obyektni o'chirish", "Metodni yashirish"], "class It(Hayvon): — It klassi Hayvon dagi hamma narsani oladi va o'zinikini qo'shadi.");
  t.c(2, "Polimorfizm nima?", ["Bir xil nomli metod turli klasslarda turlicha ishlashi", "Bitta klassdan bitta obyekt yaratish", "Ma'lumotni shifrlash", "Faqat bitta metodga ega bo'lish"], "Mushuk.ovoz() → «Miyov», It.ovoz() → «Vov». Nom bir, natija har xil.", "Poli — ko'p, morf — shakl.");
  t.c(2, "Abstraksiya nima?", ["Muhim xususiyatlarni ko'rsatib, ortiqcha tafsilotlarni yashirish", "Klassni nusxalash", "Kodni takrorlash", "Faqat sonlar bilan ishlash"], "Mashina haydovchisi rulni biladi, dvigatel ichki tuzilishini bilishi shart emas.");
  t.c(2, "Python'da Mushuk klassi Hayvon klassidan meros olishi qanday yoziladi?", ["class Mushuk(Hayvon):", "class Mushuk extends Hayvon:", "class Mushuk : Hayvon", "class Mushuk -> Hayvon:"], "Ota klass qavs ichida yoziladi.");
  t.c(2, "Ota klass metodini bola klassdan chaqirish uchun qaysi funksiya?", ["super()", "parent()", "base()", "self.parent()"], "super().__init__(ism) — ota klass konstruktorini chaqiradi.");
  t.c(3, "Natija qanday?\n" + code(`class Hayvon:\n    def ovoz(self):\n        return "..."\n\nclass It(Hayvon):\n    def ovoz(self):\n        return "Vov"\n\nclass Baliq(Hayvon):\n    pass\n\nfor h in [It(), Baliq()]:\n    print(h.ovoz())`), ["Vov\n...", "...\n...", "Vov\nVov", "Xato"], "It ovoz() ni qayta yozgan (override) — «Vov». Baliq yozmagan — ota klassnikini oladi: «...». Bu polimorfizm.");
  t.c(3, "Natija qanday?\n" + code(`class A:\n    def salom(self):\n        return "A"\n\nclass B(A):\n    def salom(self):\n        return super().salom() + "B"\n\nprint(B().salom())`), ["AB", "B", "A", "BA"], "super().salom() → \"A\", unga \"B\" qo'shiladi.");
  t.c(3, "isinstance(It(), Hayvon) natijasi qanday (It — Hayvon dan meros olgan)?", ["True", "False", "Xato", "None"], "Bola klass obyekti ota klassning ham nusxasi hisoblanadi.");
  t.c(3, "Metodni bola klassda qayta yozish qanday ataladi?", ["Override (qayta aniqlash)", "Overload", "Encapsulation", "Import"], "Override — ota klass metodini bola klassda o'zgacha yozish; polimorfizmning asosi.");
  t.c(3, "Qaysi holat merosxo'rlikdan foydalanish uchun eng mos?", ["Avtomobil va Yuk mashinasi — Yuk mashinasi «avtomobilning bir turi»", "Talaba va Kitob — talabaning kitobi bor", "Uy va Deraza — uyda deraza bor", "Kompyuter va Sichqoncha"], "Meros «bu — ...ning turi» (is-a) munosabati uchun. «...ga ega» (has-a) bo'lsa, atribut sifatida saqlanadi.");
  t.c(2, "Bitta klassdan nechta obyekt yaratish mumkin?", ["Istalgancha", "Faqat bitta", "Faqat ikkita", "Klassdan obyekt yaratib bo'lmaydi"], "Bitta Talaba klassidan minglab talaba obyekti yaratish mumkin.");
  t.c(1, "Real hayotdagi «Telefon» obyekti uchun qaysi biri METOD bo'ladi?", ["qongiroq_qilish()", "rang", "xotira_hajmi", "narx"], "Rang, xotira, narx — atributlar (ma'lumot). Qo'ng'iroq qilish — amal, ya'ni metod.");
  t.c(1, "«Mashina» obyekti uchun qaysi biri ATRIBUT?", ["rang", "yurish()", "tormoz_berish()", "signal_chalish()"], "Rang — xususiyat (atribut). Qolganlari amallar (metodlar).");
  t.c(2, "OOP ning asosiy afzalligi?", ["Kodni qayta ishlatish va tartibli tashkil qilish oson", "Dastur doim qisqaroq bo'ladi", "Xatolar umuman bo'lmaydi", "Internet kerak emas"], "Merosxo'rlik takrorlanishni kamaytiradi, inkapsulyatsiya xatolardan himoya qiladi.");
  t.w(1, "Obyektlar uchun chizma (shablon) vazifasini bajaruvchi tuzilma qanday ataladi? (1 so'z)", ["klass", "class", "sinf"], "Klass — chizma.");
  t.w(2, "Bir nomli metod turli klasslarda turlicha ishlashi qanday ataladi? (1 so'z)", ["polimorfizm", "polymorphism"], "Polimorfizm — ko'p shakllilik.");
  t.w(2, "Ota klass metodlarini chaqirish uchun ishlatiladigan funksiya nomini yozing.", ["super", "super()"], "super() — ota klassga murojaat.");
  t.w(3, "Ma'lumotni yashirish tamoyili qanday ataladi? (1 so'z)", ["inkapsulyatsiya", "encapsulation", "inkapsulatsiya"], "Inkapsulyatsiya — kapsula ichiga yashirish.");
  t.w(3, "Natijani yozing:\n" + code(`class A:\n    x = 1\nclass B(A):\n    pass\nprint(B.x)`), ["1"], "B o'zida x yo'q, lekin A dan meros oladi.");
  t.c(3, "Natija qanday?\n" + code(`class Shakl:\n    def yuza(self):\n        return 0\n\nclass Kvadrat(Shakl):\n    def __init__(self, a):\n        self.a = a\n    def yuza(self):\n        return self.a ** 2\n\nshakllar = [Shakl(), Kvadrat(3)]\nprint(sum(s.yuza() for s in shakllar))`), ["9", "0", "3", "Xato"], "Shakl().yuza() = 0, Kvadrat(3).yuza() = 9. Yig'indi 9.");
  t.c(2, "Bola klass ota klassda yo'q yangi metod qo'sha oladimi?", ["Ha, istalgancha", "Yo'q, faqat ota klassnikini ishlatadi", "Faqat bitta", "Faqat super() orqali"], "Bola klass ota klassni kengaytiradi — yangi atribut va metodlar qo'shadi.");
});

export const classes = topic("py9", "classes", (t, rand) => {
  t.c(1, "Python'da klass qaysi kalit so'z bilan e'lon qilinadi?", ["class", "def", "object", "new"], "class Talaba: ...");
  t.c(1, "Obyekt yaratilganda avtomatik chaqiriladigan metod?", ["__init__", "__str__", "__new_obj__", "start"], "__init__ — konstruktor: atributlarga boshlang'ich qiymat beradi.");
  t.c(1, "self nimani bildiradi?", ["Joriy obyektning o'zini", "Klass nomini", "Ota klassni", "Global o'zgaruvchini"], "t.salom() chaqirilganda self = t.");
  t.c(1, "Klass nomlari odatda qanday yoziladi?", ["PascalCase: TalabaKarta", "snake_case: talaba_karta", "HAMMASI_KATTA", "kichik harflarda"], "PEP 8: klasslar PascalCase, funksiya va o'zgaruvchilar snake_case.");
  t.c(1, "Talaba klassidan obyekt yaratish to'g'ri yozilgani?", ["t = Talaba(\"Ali\")", "t = new Talaba(\"Ali\")", "t = Talaba.create(\"Ali\")", "t = class Talaba(\"Ali\")"], "Python'da new kalit so'zi yo'q — klass funksiya kabi chaqiriladi.");
  t.c(2, "Natija qanday?\n" + code(`class Talaba:\n    def __init__(self, ism):\n        self.ism = ism\n\nt = Talaba("Laylo")\nprint(t.ism)`), ["Laylo", "ism", "self.ism", "Xato"], "self.ism = ism obyektga ism atributini yozadi.");
  t.c(2, "Instance atribut bilan class atributning farqi?", ["Instance — har bir obyektning o'ziniki, class atribut — hamma obyektlar uchun umumiy", "Farqi yo'q", "Class atribut faqat bitta obyektda", "Instance atribut klass ichida, metoddan tashqarida yoziladi"], "class Talaba: maktab = \"ITXiva\" — umumiy; self.ism — shaxsiy.");
  t.c(2, "Natija qanday?\n" + code(`class Talaba:\n    maktab = "ITXiva"\n\na = Talaba()\nb = Talaba()\nprint(a.maktab == b.maktab)`), ["True", "False", "Xato", "None"], "maktab — class atribut, ikkalasida ham bir xil.");
  t.c(2, "__init__ ichida self.ism yozilmasa (faqat ism = ism), nima bo'ladi?", ["ism lokal o'zgaruvchi bo'lib qoladi — t.ism AttributeError beradi", "Hammasi to'g'ri ishlaydi", "Klass o'chadi", "SyntaxError"], "self. siz o'zgaruvchi __init__ tugashi bilan yo'qoladi.");
  t.c(2, "Talaba(\"Ali\") da __init__(self, ism) ga necha argument qo'lda beriladi?", ["1 ta (ism), self avtomatik", "2 ta", "0 ta", "3 ta"], "self ni Python o'zi uzatadi.");
  t.c(2, "type(t).__name__ natijasi (t = Talaba(...))?", ["'Talaba'", "'object'", "'t'", "'class'"], "type(obj) — obyekt klassini qaytaradi.");
  t.c(3, "Natija qanday?\n" + code(`class Hisob:\n    soni = 0\n    def __init__(self):\n        Hisob.soni += 1\n\nHisob(); Hisob(); Hisob()\nprint(Hisob.soni)`), ["3", "1", "0", "Xato"], "Har bir obyekt yaratilganda umumiy hisoblagich 1 ga oshadi.");
  t.c(3, "Natija qanday?\n" + code(`class A:\n    x = 5\n\na = A()\na.x = 10\nprint(A.x, a.x)`), ["5 10", "10 10", "5 5", "Xato"], "a.x = 10 obyektga YANGI instance atribut yaratadi; klassdagi x o'zgarmaydi.");
  t.c(3, "Natija qanday?\n" + code(`class Nuqta:\n    def __init__(self, x=0, y=0):\n        self.x = x\n        self.y = y\n\np = Nuqta(y=4)\nprint(p.x, p.y)`), ["0 4", "4 0", "4 4", "Xato"], "x default 0, y nomlangan argument bilan 4.");
  t.c(3, "Qaysi kod TypeError beradi?", [code(`class A:\n    def __init__(self, n):\n        self.n = n\n\na = A()`), code(`class A:\n    def __init__(self, n=1):\n        self.n = n\n\na = A()`), code(`class A:\n    pass\n\na = A()`), code(`class A:\n    def __init__(self):\n        self.n = 0\n\na = A()`)], "__init__ n ni talab qiladi, lekin u berilmagan: missing 1 required positional argument.");
  t.c(2, "hasattr(t, \"ism\") nima qiladi?", ["t obyektida ism atributi bor-yo'qligini tekshiradi", "ism atributini o'chiradi", "ism ni o'zgartiradi", "Klass yaratadi"], "hasattr → True/False. getattr(t, \"ism\") — qiymatini oladi.");
  t.w(1, "Konstruktor metodining nomini yozing.", ["__init__"], "__init__ — initialize.");
  t.w(2, "Natijani yozing:\n" + code(`class Kitob:\n    def __init__(self, nom, bet):\n        self.nom = nom\n        self.bet = bet\nk = Kitob("Alpomish", 320)\nprint(k.bet)`), ["320"], "k.bet = 320.");
  t.w(3, "Natijani yozing:\n" + code(`class A:\n    n = 0\n    def __init__(self):\n        A.n += 2\na = A()\nb = A()\nprint(A.n)`), ["4"], "Ikki marta 2 dan qo'shildi.");

  const names = ["Ali", "Laylo", "Bekzod", "Madina", "Jasur", "Nilufar", "Sardor", "Dilnoza"];
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 14 && guard++ < 400) {
    const kind = rint(rand, 0, 2);
    const ism = pick(rand, names);
    const yosh = rint(rand, 13, 17);
    if (kind === 0) {
      const k = rint(rand, 1, 4);
      const prompt = `Natija qanday?\n${code(`class Talaba:\n    def __init__(self, ism, yosh):\n        self.ism = ism\n        self.yosh = yosh\n\n    def katta_bo_lish(self, yil):\n        self.yosh += yil\n\nt = Talaba("${ism}", ${yosh})\nt.katta_bo_lish(${k})\nprint(t.ism, t.yosh)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(`${ism} ${yosh + k}`, [`${ism} ${yosh}`, `${ism} ${k}`, `${yosh + k} ${ism}`], () => `${ism} ${yosh + k + 1}`), `Metod self.yosh ni ${k} ga oshiradi: ${yosh} + ${k} = ${yosh + k}.`);
    } else if (kind === 1) {
      const a = rint(rand, 2, 12), b = rint(rand, 2, 12);
      const prompt = `Natija qanday?\n${code(`class Turtburchak:\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n\n    def perimetr(self):\n        return 2 * (self.a + self.b)\n\nr = Turtburchak(${a}, ${b})\nprint(r.perimetr())`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(1, prompt, distinct(String(2 * (a + b)), [String(a * b), String(a + b), String(2 * a + b)], () => String(2 * (a + b) + 2)), `2 × (${a} + ${b}) = ${2 * (a + b)}.`);
    } else {
      const n = rint(rand, 2, 6);
      const prompt = `Natija qanday?\n${code(`class Sanoq:\n    jami = 0\n    def __init__(self):\n        Sanoq.jami += 1\n        self.raqam = Sanoq.jami\n\nobj = [Sanoq() for _ in range(${n})]\nprint(obj[-1].raqam, Sanoq.jami)`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(3, prompt, distinct(`${n} ${n}`, [`1 ${n}`, `${n - 1} ${n}`, `${n} 1`], () => `0 ${n}`), `${n} ta obyekt yaratildi; oxirgisi ${n}-raqamni oladi, umumiy jami ${n}.`);
    }
  }
});

export const methods = topic("py9", "methods", (t, rand) => {
  t.c(1, "Instance metodning birinchi parametri qaysi?", ["self", "cls", "this", "obj"], "self — metod chaqirilgan obyekt.");
  t.c(1, "@classmethod ning birinchi parametri?", ["cls", "self", "klass", "parametr yo'q"], "cls — klassning o'zi (obyekt emas).");
  t.c(1, "@staticmethod qanday parametr oladi?", ["Na self, na cls — oddiy funksiya kabi", "Faqat self", "Faqat cls", "self va cls"], "Statik metod klassga mantiqan bog'liq yordamchi funksiya.");
  t.c(1, "print(obj) chaqirilganda qaysi maxsus metod ishlaydi?", ["__str__", "__init__", "__len__", "__add__"], "__str__ obyektning chiroyli matn ko'rinishini qaytaradi.");
  t.c(1, "len(obj) uchun klassda qaysi metod yozilishi kerak?", ["__len__", "__size__", "__count__", "len"], "len() ichkarida obj.__len__() ni chaqiradi.");
  t.c(2, "a + b (a, b — Vektor obyektlari) ishlashi uchun qaysi metod kerak?", ["__add__", "__plus__", "__sum__", "__init__"], "Operatorlarni qayta yuklash: + → __add__, - → __sub__, == → __eq__.", "Dunder = double underscore: __nom__.");
  t.c(2, "== operatori qaysi maxsus metodni chaqiradi?", ["__eq__", "__equal__", "__cmp__", "__is__"], "__eq__ yozilmasa, == obyektlarni xotiradagi manzili bo'yicha solishtiradi.");
  t.c(2, "__str__ va __repr__ farqi?", ["__str__ — foydalanuvchi uchun chiroyli, __repr__ — dasturchi uchun aniq ko'rinish", "Farqi yo'q", "__repr__ faqat sonlar uchun", "__str__ faqat xatolar uchun"], "print() avval __str__ ni, u bo'lmasa __repr__ ni ishlatadi.");
  t.c(2, "Natija qanday?\n" + code(`class Talaba:\n    def __init__(self, ism):\n        self.ism = ism\n    def __str__(self):\n        return f"Talaba: {self.ism}"\n\nprint(Talaba("Ali"))`), ["Talaba: Ali", "Ali", "<__main__.Talaba object at 0x...>", "Xato"], "print __str__ natijasini chiqaradi.");
  t.c(2, "__str__ yozilmagan obyektni print qilsak nima chiqadi?", ["<__main__.Klass object at 0x...> ko'rinishidagi matn", "Bo'sh qator", "Xato", "Atributlar ro'yxati"], "Standart ko'rinish — klass nomi va xotira manzili.");
  t.c(2, "@classmethod ko'pincha nima uchun ishlatiladi?", ["Muqobil konstruktor yaratish uchun: Sana.matndan(\"2026-12-13\")", "Obyektni o'chirish uchun", "Faqat print uchun", "Xatolarni ushlash uchun"], "cls(...) chaqirib, boshqa formatdagi ma'lumotdan obyekt yasaydi.");
  t.c(3, "Natija qanday?\n" + code(`class Math:\n    @staticmethod\n    def kv(x):\n        return x * x\n\nprint(Math.kv(7))`), ["49", "14", "Xato — obyekt kerak", "7"], "Statik metodni obyekt yaratmasdan klass nomi orqali chaqirish mumkin.");
  t.c(3, "Natija qanday?\n" + code(`class Pul:\n    def __init__(self, s):\n        self.s = s\n    def __add__(self, other):\n        return Pul(self.s + other.s)\n    def __str__(self):\n        return f"{self.s} so'm"\n\nprint(Pul(500) + Pul(300))`), ["800 so'm", "500300 so'm", "Xato", "800"], "+ → __add__ → yangi Pul(800); print → __str__.");
  t.c(3, "Natija qanday?\n" + code(`class Sinf:\n    def __init__(self, oquvchilar):\n        self.oquvchilar = oquvchilar\n    def __len__(self):\n        return len(self.oquvchilar)\n\nprint(len(Sinf(["Ali", "Vali", "Gani"])))`), ["3", "1", "Xato", "0"], "len() → __len__ → ro'yxat uzunligi 3.");
  t.c(3, "Natija qanday?\n" + code(`class Talaba:\n    soni = 0\n    def __init__(self):\n        Talaba.soni += 1\n    @classmethod\n    def jami(cls):\n        return cls.soni\n\nTalaba(); Talaba()\nprint(Talaba.jami())`), ["2", "0", "1", "Xato"], "classmethod cls orqali class atributni o'qiydi.");
  t.c(3, "Natija qanday?\n" + code(`class A:\n    def __init__(self, n):\n        self.n = n\n\nprint(A(5) == A(5))`), ["False", "True", "Xato", "None"], "__eq__ yozilmagan — ikki xil obyekt (xotirada alohida) teng emas.");
  t.c(2, "Metodni obyekt orqali chaqirish: t.salom() — bu aslida nimaga teng?", ["Talaba.salom(t)", "salom(Talaba)", "t.salom(Talaba)", "Talaba(t).salom"], "Python t ni avtomatik self sifatida uzatadi.");
  t.w(1, "print() uchun obyektning matn ko'rinishini qaytaruvchi maxsus metod nomini yozing.", ["__str__"], "__str__ — string.");
  t.w(2, "Klass metodini belgilovchi dekorator nomini yozing (@ bilan yoki @ siz).", ["@classmethod", "classmethod"], "@classmethod — cls oladi.");
  t.w(2, "Statik metod dekoratori nomini yozing.", ["@staticmethod", "staticmethod"], "@staticmethod — self ham, cls ham yo'q.");
  t.w(3, "* operatorini qayta yuklash uchun qaysi maxsus metod yoziladi?", ["__mul__"], "__mul__ — multiply.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 12 && guard++ < 400) {
    const kind = rint(rand, 0, 1);
    if (kind === 0) {
      const a = rint(rand, 1, 9), b = rint(rand, 1, 9), c = rint(rand, 1, 9), d = rint(rand, 1, 9);
      const prompt = `Natija qanday?\n${code(`class Vektor:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n    def __add__(self, o):\n        return Vektor(self.x + o.x, self.y + o.y)\n    def __str__(self):\n        return f"({self.x}, {self.y})"\n\nprint(Vektor(${a}, ${b}) + Vektor(${c}, ${d}))`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(`(${a + c}, ${b + d})`, [`(${a + b}, ${c + d})`, `(${a * c}, ${b * d})`, `(${a}, ${b})`], () => `(${a + c + 1}, ${b + d})`), `__add__ koordinatalarni qo'shadi: (${a} + ${c}, ${b} + ${d}) = (${a + c}, ${b + d}).`);
    } else {
      const s = rint(rand, 10, 50) * 1000, k = rint(rand, 2, 5);
      const prompt = `Natija qanday?\n${code(`class Mahsulot:\n    def __init__(self, narx):\n        self.narx = narx\n    def jami(self, soni):\n        return self.narx * soni\n\nm = Mahsulot(${s})\nprint(m.jami(${k}))`)}`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(1, prompt, distinct(String(s * k), [String(s), String(s + k), String(s * (k + 1))], () => String(s * k + 1000)), `self.narx × soni = ${s} × ${k} = ${s * k}.`);
    }
  }
});

export const encap = topic("py9", "encap", (t, rand) => {
  t.c(1, "Inkapsulyatsiyaning asosiy maqsadi?", ["Obyekt ma'lumotlarini noto'g'ri o'zgartirishdan himoya qilish", "Kodni tezlashtirish", "Klasslar sonini oshirish", "Faylni o'chirish"], "Ma'lumotga faqat tekshiruvchi metodlar orqali kirish beriladi.");
  t.c(1, "Bitta pastki chiziq bilan boshlangan atribut (_balans) nimani bildiradi?", ["Protected — «ichki foydalanish uchun» degan kelishuv", "Butunlay yopiq, kirib bo'lmaydi", "Klass atributi", "Xato"], "_ — kelishuv: «tashqaridan tegmang». Python baribir ruxsat beradi.");
  t.c(1, "Ikki pastki chiziq (__balans) bilan boshlangan atribut?", ["Private — name mangling bilan nomi o'zgartiriladi", "Protected", "Public", "Maxsus metod"], "__balans tashqaridan to'g'ridan-to'g'ri ko'rinmaydi (AttributeError).");
  t.c(1, "Getter metodi nima qiladi?", ["Yopiq atribut qiymatini o'qib beradi", "Atributni o'chiradi", "Klass yaratadi", "Xato chiqaradi"], "get_balans() — balansni qaytaradi.");
  t.c(1, "Setter metodi nima qiladi?", ["Atributga tekshiruv bilan yangi qiymat beradi", "Atributni o'qiydi", "Obyektni o'chiradi", "Klassni nusxalaydi"], "set_yosh(y): if y > 0: self.__yosh = y.");
  t.c(2, "Natija qanday?\n" + code(`class Hisob:\n    def __init__(self):\n        self.__balans = 100\n\nh = Hisob()\nprint(h.__balans)`), ["AttributeError", "100", "0", "None"], "__balans nomi ichkarida _Hisob__balans ga aylangan — h.__balans topilmaydi.");
  t.c(2, "__balans atributi (Hisob klassida) ichkarida qanday nomga aylanadi?", ["_Hisob__balans", "Hisob.balans", "__Hisob_balans", "balans__"], "Name mangling: _KlassNomi__atribut.");
  t.c(2, "@property dekoratori nima beradi?", ["Metodni atribut kabi (qavssiz) o'qish imkonini", "Metodni o'chiradi", "Klassni statik qiladi", "Atributni public qiladi"], "h.balans — aslida metod chaqiriladi, lekin tashqaridan oddiy atributdek ko'rinadi.");
  t.c(2, "@property bilan e'lon qilingan balans uchun setter qanday yoziladi?", ["@balans.setter", "@setter.balans", "@property.setter", "@set_balans"], "@nom.setter — qiymat berilganda ishlaydigan metod.");
  t.c(2, "Nega bank balansini to'g'ridan-to'g'ri h.balans = -500 deb o'zgartirishga ruxsat bermaslik kerak?", ["Noto'g'ri (manfiy) qiymat tekshiruvsiz yozilib qoladi", "Python taqiqlaydi", "Kod sekinlashadi", "Hech qanday sabab yo'q"], "deposit()/withdraw() metodlari summani tekshirib, faqat to'g'ri o'zgarishga ruxsat beradi.");
  t.c(3, "Natija qanday?\n" + code(`class Hisob:\n    def __init__(self):\n        self.__balans = 100\n\nh = Hisob()\nprint(h._Hisob__balans)`), ["100", "AttributeError", "0", "None"], "Name mangling yashiradi, lekin to'liq taqiqlamaydi — _Hisob__balans orqali o'qish mumkin (lekin bunday qilmaslik kerak!).");
  t.c(3, "Natija qanday?\n" + code(`class Talaba:\n    def __init__(self):\n        self._baho = 0\n    @property\n    def baho(self):\n        return self._baho\n    @baho.setter\n    def baho(self, v):\n        if 0 <= v <= 5:\n            self._baho = v\n\nt = Talaba()\nt.baho = 7\nt.baho = 4\nt.baho = -1\nprint(t.baho)`), ["4", "7", "-1", "0"], "Setter faqat 0..5 oralig'ini qabul qiladi: 7 va -1 rad etiladi, 4 saqlanadi.");
  t.c(3, "Natija qanday?\n" + code(`class Doira:\n    def __init__(self, r):\n        self.r = r\n    @property\n    def diametr(self):\n        return self.r * 2\n\nd = Doira(5)\nd.r = 8\nprint(d.diametr)`), ["16", "10", "Xato", "5"], "property har safar hisoblanadi: r = 8 → 16.");
  t.c(3, "Faqat @property (setter yo'q) bo'lgan atributga qiymat bersak nima bo'ladi?", ["AttributeError — faqat o'qish mumkin", "Qiymat saqlanadi", "None bo'ladi", "SyntaxError"], "Setter bo'lmasa, property «read-only» bo'ladi.");
  t.c(2, "Qaysi atribut tashqaridan erkin o'qilishi va o'zgartirilishi mumkin (public)?", ["self.ism", "self._ism (kelishuv bo'yicha ichki)", "self.__ism", "Hech biri"], "Pastki chiziqsiz atributlar public.");
  t.w(1, "Python'da private atribut necha pastki chiziq bilan boshlanadi? (son)", ["2", "ikki"], "__nom — private.");
  t.w(2, "Metodni atribut kabi o'qish imkonini beruvchi dekorator nomini yozing.", ["@property", "property"], "@property.");
  t.w(3, "Klass Bank, atribut __pul. Name mangling'dan keyingi nomini yozing.", ["_Bank__pul"], "_KlassNomi__atribut.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 12 && guard++ < 400) {
    const start = rint(rand, 1, 9) * 100;
    const dep = rint(rand, 1, 9) * 50;
    const w1 = rint(rand, 1, 20) * 50;
    const w2 = rint(rand, 1, 20) * 50;
    let b = start + dep;
    if (w1 <= b) b -= w1;
    if (w2 <= b) b -= w2;
    const prompt = `Natija qanday?\n${code(`class Hisob:\n    def __init__(self, balans):\n        self.__balans = balans\n\n    def deposit(self, s):\n        if s > 0:\n            self.__balans += s\n\n    def withdraw(self, s):\n        if s <= self.__balans:\n            self.__balans -= s\n\n    def balans(self):\n        return self.__balans\n\nh = Hisob(${start})\nh.deposit(${dep})\nh.withdraw(${w1})\nh.withdraw(${w2})\nprint(h.balans())`)}`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    const naive = start + dep - w1 - w2;
    const s1 = start + dep;
    const why = `${start} + ${dep} = ${s1}. withdraw(${w1}): ${w1 <= s1 ? `${w1} ≤ ${s1} — yechiladi → ${s1 - w1}` : `${w1} > ${s1} — rad etiladi`}. withdraw(${w2}): ${(() => { const cur = w1 <= s1 ? s1 - w1 : s1; return w2 <= cur ? `${w2} ≤ ${cur} — yechiladi → ${cur - w2}` : `${w2} > ${cur} — rad etiladi`; })()}. Natija: ${b}.`;
    t.c(3, prompt, distinct(String(b), [String(naive), String(start), String(s1)], () => String(b + 50)), why, "Inkapsulyatsiya: balans faqat tekshiruvli metodlar orqali o'zgaradi.");
  }
});
