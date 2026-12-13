import { pairQuestions, topic, type Pair } from "./helpers";
import { out, outW } from "./py-helpers";

// 9-sinf · Python (qo'shimcha, 3): istisnolar va fayllar, OOP, klasslar, metodlar, inkapsulyatsiya. Javoblar Python'da tekshirilgan.

const EXC: Pair[] = [
  { a: "ZeroDivisionError", b: "nolga bo'lish" },
  { a: "ValueError", b: "turi to'g'ri, lekin qiymati yaroqsiz (int(\"abc\"))" },
  { a: "TypeError", b: "mos kelmaydigan turlar ustida amal (\"5\" + 5)" },
  { a: "IndexError", b: "ro'yxatda mavjud bo'lmagan indeks" },
  { a: "KeyError", b: "lug'atda mavjud bo'lmagan kalit" },
  { a: "NameError", b: "e'lon qilinmagan o'zgaruvchi nomi" },
  { a: "FileNotFoundError", b: "ochilayotgan fayl topilmadi" },
  { a: "AttributeError", b: "obyektda bunday atribut yoki metod yo'q" },
];

export const errorsMore = topic("py9", "errors", (t, rand) => {
  pairQuestions(t, rand, EXC, { fwd: (p) => `${p.a} qachon yuz beradi?`, back: (p) => `Qaysi xato yuz beradi: ${p.b}?`, levels: [1, 2], tip: "Xato nomi ko'pincha sababni aytadi: Zero-Division, Index, Key..." });
  const raise: [string, string, string][] = [
    ["print(10 / 0)", "ZeroDivisionError", "Nolga bo'lish mumkin emas."],
    ["print(int(\"12a\"))", "ValueError", "«12a» butun songa aylanmaydi."],
    ["print(\"yosh: \" + 15)", "TypeError", "str va int ni + bilan qo'shib bo'lmaydi — str(15) kerak."],
    ["a = [1, 2, 3]\nprint(a[3])", "IndexError", "Indekslar 0, 1, 2 — 3 yo'q."],
    ["d = {\"a\": 1}\nprint(d[\"b\"])", "KeyError", "«b» kaliti yo'q."],
    ["print(narx)", "NameError", "narx o'zgaruvchisi e'lon qilinmagan."],
    ["s = \"salom\"\ns.push(\"!\")", "AttributeError", "str da push metodi yo'q."],
    ["print(len(5))", "TypeError", "int ning uzunligi yo'q — len() faqat to'plamlar va satrlar uchun."],
    ["x = [1, 2]\nprint(x[\"0\"])", "TypeError", "Ro'yxat indeksi butun son bo'lishi kerak, satr emas."],
    ["print(10 % 0)", "ZeroDivisionError", "% ham bo'lish amali — nolga bo'lib bo'lmaydi."],
  ];
  for (const [src, e, why] of raise) {
    const others = ["ZeroDivisionError", "ValueError", "TypeError", "IndexError", "KeyError", "NameError", "AttributeError"].filter((x) => x !== e);
    t.c(e === "TypeError" || e === "AttributeError" ? 3 : 2, `Qaysi xato yuz beradi?\n\`\`\`\n${src}\n\`\`\``, [e, others[(src.length) % others.length], others[(src.length + 2) % others.length], others[(src.length + 4) % others.length]], why);
  }
  const flows: [string, string, string[], string][] = [
    ["try:\n    x = 10 / 0\n    print(\"A\")\nexcept ZeroDivisionError:\n    print(\"B\")", "B", ["A", "A B", "ZeroDivisionError"], "Xato chiqqan qatordan keyin try ichida qolgan kod bajarilmaydi — darhol except'ga o'tiladi."],
    ["try:\n    x = 10 / 2\n    print(\"A\")\nexcept ZeroDivisionError:\n    print(\"B\")", "A", ["B", "A B", "5.0"], "Xato yo'q — except bajarilmaydi."],
    ["try:\n    print(\"A\", end=\" \")\nexcept:\n    print(\"B\", end=\" \")\nelse:\n    print(\"C\", end=\" \")\nfinally:\n    print(\"D\")", "A C D", ["A D", "A B C D", "A B D"], "Xato yo'q: try → else → finally."],
    ["try:\n    int(\"x\")\nexcept ValueError:\n    print(\"B\", end=\" \")\nelse:\n    print(\"C\", end=\" \")\nfinally:\n    print(\"D\")", "B D", ["B C D", "C D", "D"], "Xato bor: except → finally (else bajarilmaydi)."],
    ["try:\n    a = [1, 2]\n    print(a[5])\nexcept KeyError:\n    print(\"K\")\nexcept IndexError:\n    print(\"I\")", "I", ["K", "K I", "IndexError"], "IndexError yuz berdi — mos keladigan except IndexError bloki ishlaydi."],
    ["try:\n    print(1 / 0)\nexcept Exception as e:\n    print(type(e).__name__)", "ZeroDivisionError", ["Exception", "e", "1"], "Exception barcha oddiy xatolarni ushlaydi; e — xato obyekti, uning turi ZeroDivisionError."],
    ["def f(x):\n    if x < 0:\n        raise ValueError(\"manfiy\")\n    return x\n\ntry:\n    f(-1)\nexcept ValueError as e:\n    print(e)", "manfiy", ["ValueError", "-1", "None"], "raise xato chiqaradi; print(e) xabar matnini chiqaradi."],
    ["s = 0\nfor x in [\"4\", \"a\", \"6\"]:\n    try:\n        s += int(x)\n    except ValueError:\n        pass\nprint(s)", "10", ["46", "ValueError", "0"], "«a» xato beradi va pass bilan o'tkaziladi; 4 + 6 = 10."],
    ["try:\n    print(\"A\", end=\" \")\nfinally:\n    print(\"F\")", "A F", ["A", "F", "F A"], "finally har doim bajariladi."],
  ];
  for (const [src, a, w, why] of flows) out(t, rand, src.includes("finally") || src.includes("raise") ? 3 : 2, src, a, w, why, "try → (xato bo'lsa except | bo'lmasa else) → finally (har doim).");
  const files: Pair[] = [
    { a: "\"r\"", b: "faylni o'qish uchun ochish (standart rejim)" },
    { a: "\"w\"", b: "yozish: fayl bo'lsa ichidagini o'chirib, qaytadan yozadi" },
    { a: "\"a\"", b: "oxiriga qo'shib yozish (append)" },
    { a: "\"x\"", b: "faqat yangi fayl yaratish; fayl bor bo'lsa xato" },
  ];
  pairQuestions(t, rand, files, { fwd: (p) => `open("data.txt", ${p.a}) — ${p.a} rejimi nimani bildiradi?`, back: (p) => `open() ning qaysi rejimi: ${p.b}?`, levels: [2, 3] });
  t.c(2, "with open(\"f.txt\") as f: konstruksiyasining afzalligi nima?", ["Blok tugagach fayl avtomatik yopiladi", "Fayl tezroq o'qiladi", "Fayl shifrlanadi", "Fayl o'chiriladi"], "with — fayl xato bo'lsa ham yopilishini kafolatlaydi (close() ni unutish xavfi yo'q).");
  t.c(2, "f.readlines() nima qaytaradi?", ["Qatorlar ro'yxatini (list)", "Bitta satrni", "Birinchi qatorni", "Fayl hajmini"], "read() — butun matn (str), readline() — bitta qator, readlines() — qatorlar ro'yxati.");
  t.c(3, "Faylga yozishda yangi qatorga o'tish uchun nima qo'shiladi?", ["\"\\n\" belgisi", "\"\\t\" belgisi", "print()", "end=\"\""], "f.write(\"salom\\n\") — \\n yangi qator belgisi; write() o'zi qator qo'shmaydi.");
  t.w(2, "Xato bo'lsa ham bo'lmasa ham doim bajariladigan blok nomi.", ["finally"], "finally — doim.");
  t.w(3, "O'z xatoingizni chiqarish uchun ishlatiladigan kalit so'z.", ["raise"], "raise ValueError(\"...\").");
});

const OOP: Pair[] = [
  { a: "Klass", b: "obyektlar uchun shablon (chizma)" },
  { a: "Obyekt", b: "klass asosida yaratilgan aniq nusxa" },
  { a: "Atribut", b: "obyektning xususiyati (ma'lumoti)" },
  { a: "Metod", b: "klass ichidagi funksiya — obyektning harakati" },
  { a: "Inkapsulyatsiya", b: "ma'lumotni yashirib, unga faqat metodlar orqali kirish" },
  { a: "Meros (inheritance)", b: "yangi klass boshqa klassning xususiyat va metodlarini oladi" },
  { a: "Polimorfizm", b: "bir xil nomli metod turli klasslarda turlicha ishlashi" },
  { a: "Abstraksiya", b: "keraksiz tafsilotlarni yashirib, faqat muhimini ko'rsatish" },
];

export const oopMore = topic("py9", "oop", (t, rand) => {
  pairQuestions(t, rand, OOP, { fwd: (p) => `OOP da «${p.a}» nima?`, back: (p) => `OOP da qaysi tushuncha: ${p.b}?`, levels: [1, 2] });
  const ex: Pair[] = [
    { a: "Avtomobil", b: "Klass", why: "«Avtomobil» — umumiy shablon (klass); «Malika'ning oq Nexia'si» — obyekt." },
    { a: "rang = \"qizil\"", b: "Atribut", why: "Rang — obyektning xususiyati, ya'ni atribut." },
    { a: "yurish()", b: "Metod", why: "Harakat — metod." },
    { a: "Talaba(\"Ali\", 15)", b: "Obyekt", why: "Klass chaqirilib yaratilgan nusxa — obyekt." },
  ];
  pairQuestions(t, rand, ex, { fwd: (p) => `«${p.a}» OOP da nimaga misol?`, levels: [2, 2] });
  const code: [string, string, string[], string][] = [
    ["class Hayvon:\n    def ovoz(self):\n        return \"...\"\n\nclass It(Hayvon):\n    def ovoz(self):\n        return \"Vov\"\n\nprint(It().ovoz())", "Vov", ["...", "None", "AttributeError"], "It klassi ovoz() metodini qayta yozgan (override) — polimorfizm."],
    ["class Hayvon:\n    def ovoz(self):\n        return \"...\"\n\nclass Baliq(Hayvon):\n    pass\n\nprint(Baliq().ovoz())", "...", ["None", "AttributeError", "Baliq"], "Baliq o'z metodiga ega emas — meros orqali Hayvon.ovoz() ishlaydi."],
    ["class A:\n    def nom(self):\n        return \"A\"\n\nclass B(A):\n    def nom(self):\n        return \"B\" + super().nom()\n\nprint(B().nom())", "BA", ["B", "A", "AB"], "super().nom() ota klass metodini chaqiradi: \"B\" + \"A\"."],
    ["class Shakl:\n    def yuza(self):\n        return 0\n\nclass Kvadrat(Shakl):\n    def __init__(self, a):\n        self.a = a\n    def yuza(self):\n        return self.a ** 2\n\nfor s in [Shakl(), Kvadrat(3)]:\n    print(s.yuza(), end=\" \")", "0 9", ["0 0", "9 9", "0 6"], "Har obyekt o'z klassidagi yuza() ni chaqiradi — polimorfizm."],
    ["class A: pass\nclass B(A): pass\n\nprint(isinstance(B(), A))", "True", ["False", "B", "TypeError"], "B — A ning vorisi, shuning uchun B obyekti A turiga ham mansub."],
    ["class A: pass\nclass B(A): pass\n\nprint(issubclass(A, B))", "False", ["True", "A", "TypeError"], "A — ota klass, B — voris; A B ning vorisi emas."],
  ];
  for (const [src, a, w, why] of code) out(t, rand, src.includes("super") || src.includes("issubclass") ? 3 : 2, src, a, w, why);
  t.w(2, "Ota klass metodini chaqiruvchi funksiya nomi.", ["super", "super()"], "super().metod() — ota klassdagi versiya.");
});

export const classesMore = topic("py9", "classes", (t, rand) => {
  const code: [string, string, string[], string][] = [
    ["class Talaba:\n    def __init__(self, ism, ball):\n        self.ism = ism\n        self.ball = ball\n\nt = Talaba(\"Aziz\", 87)\nprint(t.ism, t.ball)", "Aziz 87", ["ism ball", "Talaba 87", "TypeError"], "__init__ obyekt yaratilganda atributlarni o'rnatadi."],
    ["class Talaba:\n    def __init__(self, ism):\n        self.ism = ism\n\nt = Talaba()", "TypeError", ["None", "AttributeError", "NameError"], "__init__ ism argumentini kutadi, lekin u berilmadi — TypeError."],
    ["class Hisob:\n    def __init__(self):\n        self.balans = 0\n    def qosh(self, x):\n        self.balans += x\n\nh = Hisob()\nh.qosh(50)\nh.qosh(30)\nprint(h.balans)", "80", ["30", "50", "0"], "Har chaqiruv balansga qo'shadi: 0 + 50 + 30 = 80."],
    ["class A:\n    soni = 0\n    def __init__(self):\n        A.soni += 1\n\nA(); A(); A()\nprint(A.soni)", "3", ["1", "0", "TypeError"], "soni — klass atributi: barcha obyektlar uchun umumiy, har yaratilishda oshadi."],
    ["class A:\n    x = 1\n\na = A()\nb = A()\na.x = 5\nprint(a.x, b.x)", "5 1", ["5 5", "1 1", "1 5"], "a.x = 5 faqat a obyektiga o'z atributini yaratadi; b klass atributini (1) ko'radi."],
    ["class Nuqta:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\np = Nuqta(2, 3)\np.x = 10\nprint(p.x + p.y)", "13", ["5", "10", "23"], "Atributni o'zgartirish mumkin: 10 + 3 = 13."],
    ["class Kitob:\n    def __init__(self, nom):\n        self.nom = nom\n\nk1 = Kitob(\"A\")\nk2 = k1\nk2.nom = \"B\"\nprint(k1.nom)", "B", ["A", "AB", "None"], "k2 = k1 — bitta obyekt, ikkita nom. k2 orqali o'zgarish k1 da ham ko'rinadi."],
    ["class Kitob:\n    def __init__(self, nom):\n        self.nom = nom\n\nprint(Kitob(\"A\") == Kitob(\"A\"))", "False", ["True", "A", "TypeError"], "__eq__ yozilmagan — ikki alohida obyekt teng emas (har xil xotira manzili)."],
    ["class Mashina:\n    def __init__(self, marka, yil=2020):\n        self.marka = marka\n        self.yil = yil\n\nm = Mashina(\"Cobalt\")\nprint(m.yil)", "2020", ["None", "Cobalt", "TypeError"], "yil berilmadi — standart qiymat 2020."],
    ["class A:\n    def __init__(self):\n        self.r = []\n\na, b = A(), A()\na.r.append(1)\nprint(len(b.r))", "0", ["1", "2", "None"], "Har obyekt __init__ da o'zining alohida ro'yxatini oladi."],
    ["class Kvadrat:\n    def __init__(self, a):\n        self.a = a\n    def perimetr(self):\n        return 4 * self.a\n\nprint(Kvadrat(6).perimetr())", "24", ["36", "6", "12"], "4 × 6 = 24."],
    ["class A:\n    def __init__(self, n):\n        self.n = n\n\nxs = [A(3), A(1), A(2)]\nprint(sum(a.n for a in xs))", "6", ["3", "[3, 1, 2]", "TypeError"], "Obyektlar ro'yxati bo'ylab n atributlari yig'iladi: 3 + 1 + 2."],
  ];
  for (const [src, a, w, why] of code) out(t, rand, src.includes("soni") || src.includes("a.x = 5") || src.includes("k2 = k1") || src.includes("==") ? 3 : 2, src, a, w, why, src.includes("a.x = 5") ? "Obyekt atributi klass atributini «yopib qo'yadi»." : undefined);
  const pairs: Pair[] = [
    { a: "__init__", b: "obyekt yaratilganda avtomatik chaqiriladigan konstruktor" },
    { a: "self", b: "metod ichida joriy obyektga havola" },
    { a: "Klass atributi", b: "barcha obyektlar uchun umumiy o'zgaruvchi" },
    { a: "Obyekt (instance) atributi", b: "self.x orqali har obyektda alohida saqlanadigan qiymat" },
  ];
  pairQuestions(t, rand, pairs, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi tushuncha: ${p.b}?`, levels: [1, 2] });
  t.c(1, "Klass nomini yozishda qaysi uslub tavsiya etiladi?", ["PascalCase: TalabaKarta", "snake_case: talaba_karta", "UPPER: TALABAKARTA", "kebab-case: talaba-karta"], "PEP 8: klasslar PascalCase, funksiya va o'zgaruvchilar snake_case.");
  outW(t, 2, "class Doira:\n    def __init__(self, r):\n        self.r = r\n\nd = Doira(5)\nprint(d.r * 2)", "10", "d.r = 5; 5 × 2 = 10 (diametr).");
});

export const methodsMore = topic("py9", "methods", (t, rand) => {
  const code: [string, string, string[], string][] = [
    ["class Talaba:\n    def __init__(self, ism):\n        self.ism = ism\n    def __str__(self):\n        return f\"Talaba: {self.ism}\"\n\nprint(Talaba(\"Ali\"))", "Talaba: Ali", ["Ali", "<__main__.Talaba object>", "Talaba"], "print(obyekt) __str__ metodini chaqiradi."],
    ["class Savat:\n    def __init__(self):\n        self.items = [\"olma\", \"non\"]\n    def __len__(self):\n        return len(self.items)\n\nprint(len(Savat()))", "2", ["0", "TypeError", "1"], "len(obyekt) __len__ ni chaqiradi."],
    ["class Pul:\n    def __init__(self, s):\n        self.s = s\n    def __add__(self, other):\n        return Pul(self.s + other.s)\n\np = Pul(100) + Pul(50)\nprint(p.s)", "150", ["100", "50", "TypeError"], "+ operatori __add__ ni chaqiradi — operatorni qayta yuklash."],
    ["class Pul:\n    def __init__(self, s):\n        self.s = s\n    def __eq__(self, other):\n        return self.s == other.s\n\nprint(Pul(5) == Pul(5))", "True", ["False", "5", "TypeError"], "__eq__ yozilgan — obyektlar summasi bo'yicha solishtiriladi."],
    ["class Pul:\n    def __init__(self, s):\n        self.s = s\n    def __lt__(self, other):\n        return self.s < other.s\n\nprint(Pul(3) < Pul(8))", "True", ["False", "3", "TypeError"], "< operatori __lt__ ni chaqiradi."],
    ["class Matematika:\n    @staticmethod\n    def kv(x):\n        return x * x\n\nprint(Matematika.kv(9))", "81", ["18", "9", "TypeError"], "@staticmethod — self ham, cls ham olmaydi; klass nomi orqali chaqiriladi."],
    ["class Sana:\n    def __init__(self, y):\n        self.y = y\n    @classmethod\n    def bugun(cls):\n        return cls(2026)\n\nprint(Sana.bugun().y)", "2026", ["None", "Sana", "TypeError"], "@classmethod cls (klassning o'zi) ni oladi va undan yangi obyekt yaratishi mumkin."],
    ["class A:\n    n = 0\n    @classmethod\n    def osh(cls):\n        cls.n += 1\n\nA.osh(); A.osh()\nprint(A.n)", "2", ["1", "0", "TypeError"], "cls.n — klass atributi; har chaqiruvda 1 ga oshadi."],
    ["class Hisob:\n    def __init__(self):\n        self.b = 0\n    def qosh(self, x):\n        self.b += x\n        return self\n\nprint(Hisob().qosh(5).qosh(7).b)", "12", ["7", "5", "AttributeError"], "Metod self qaytaradi — zanjirli chaqiruv mumkin: 5 + 7 = 12."],
    ["class A:\n    def __repr__(self):\n        return \"A()\"\n\nprint([A(), A()])", "[A(), A()]", ["[A, A]", "A() A()", "[<A>, <A>]"], "Ro'yxat ichidagi obyektlar __repr__ orqali ko'rsatiladi."],
    ["class A:\n    def salom(self):\n        return \"salom\"\n\nprint(A.salom())", "TypeError", ["salom", "None", "AttributeError"], "Oddiy (instance) metodni klass orqali self'siz chaqirib bo'lmaydi: A().salom() kerak."],
  ];
  for (const [src, a, w, why] of code) out(t, rand, src.includes("classmethod") || src.includes("__add__") || src.includes("return self") || a === "TypeError" ? 3 : 2, src, a, w, why);
  const pairs: Pair[] = [
    { a: "Instance metod", b: "birinchi parametri self — obyekt bilan ishlaydi" },
    { a: "@classmethod", b: "birinchi parametri cls — klassning o'zi bilan ishlaydi" },
    { a: "@staticmethod", b: "self ham, cls ham olmaydi — oddiy yordamchi funksiya" },
    { a: "__str__", b: "print() va str() uchun odamga tushunarli matn" },
    { a: "__len__", b: "len(obyekt) chaqirilganda ishlaydi" },
    { a: "__add__", b: "+ operatorini obyektlar uchun belgilaydi" },
    { a: "__eq__", b: "== bilan solishtirishni belgilaydi" },
  ];
  pairQuestions(t, rand, pairs, { fwd: (p) => `${p.a} — bu nima?`, back: (p) => `Qaysi metod: ${p.b}?`, levels: [2, 3] });
  t.w(3, "print(obyekt) chaqirilganda ishlaydigan maxsus metod nomi.", ["__str__", "str"], "__str__ — matn ko'rinishi.");
});

export const encapMore = topic("py9", "encap", (t, rand) => {
  const code: [string, string, string[], string][] = [
    ["class Hisob:\n    def __init__(self):\n        self.__balans = 100\n\nh = Hisob()\nprint(h.__balans)", "AttributeError", ["100", "None", "NameError"], "__ (ikki pastki chiziq) — yopiq atribut: tashqaridan h.__balans nomi bilan ko'rinmaydi."],
    ["class Hisob:\n    def __init__(self):\n        self.__balans = 100\n    def balans(self):\n        return self.__balans\n\nprint(Hisob().balans())", "100", ["AttributeError", "None", "0"], "Klass ichidagi metod yopiq atributga kira oladi — bu inkapsulyatsiya."],
    ["class Hisob:\n    def __init__(self):\n        self._limit = 50\n\nprint(Hisob()._limit)", "50", ["AttributeError", "None", "_limit"], "_ (bitta chiziq) — «himoyalangan» kelishuv: Python taqiqlamaydi, lekin tashqaridan ishlatmaslik tavsiya etiladi."],
    ["class Hisob:\n    def __init__(self):\n        self.__b = 7\n\nprint(Hisob()._Hisob__b)", "7", ["AttributeError", "None", "__b"], "Python __b ni _Hisob__b ga o'zgartiradi (name mangling) — bu himoya emas, nom yashirish."],
    ["class Talaba:\n    def __init__(self):\n        self.__ball = 0\n    @property\n    def ball(self):\n        return self.__ball\n    @ball.setter\n    def ball(self, v):\n        if 0 <= v <= 100:\n            self.__ball = v\n\nt = Talaba()\nt.ball = 150\nt.ball = 90\nprint(t.ball)", "90", ["150", "0", "AttributeError"], "Setter 150 ni rad etdi (0–100 oralig'ida emas), 90 ni qabul qildi."],
    ["class Talaba:\n    def __init__(self):\n        self.__ball = 0\n    @property\n    def ball(self):\n        return self.__ball\n\nt = Talaba()\nt.ball = 50", "AttributeError", ["50", "0", "None"], "Setter yozilmagan property faqat o'qish uchun — qiymat berish AttributeError."],
    ["class Harorat:\n    def __init__(self, c):\n        self.c = c\n    @property\n    def f(self):\n        return self.c * 9 / 5 + 32\n\nprint(Harorat(100).f)", "212.0", ["212", "100", "TypeError"], "@property metodni atributdek (qavssiz) o'qish imkonini beradi: 100 × 9 / 5 + 32 = 212.0."],
    ["class Hisob:\n    def __init__(self):\n        self.__b = 0\n    def yech(self, x):\n        if x > self.__b:\n            return \"Mablag' yetarli emas\"\n        self.__b -= x\n        return \"OK\"\n\nprint(Hisob().yech(10))", "Mablag' yetarli emas", ["OK", "-10", "AttributeError"], "Metod balansni tekshiradi — ma'lumot faqat qoidaga muvofiq o'zgaradi."],
  ];
  for (const [src, a, w, why] of code) out(t, rand, src.includes("setter") || src.includes("_Hisob__b") || src.includes("property") ? 3 : 2, src, a, w, why, "Ma'lumotni yopib, unga faqat metodlar (getter/setter) orqali ruxsat bering.");
  const pairs: Pair[] = [
    { a: "public (balans)", b: "hamma joydan erkin foydalaniladi" },
    { a: "protected (_balans)", b: "kelishuv bo'yicha ichki — tashqaridan ishlatmaslik tavsiya etiladi" },
    { a: "private (__balans)", b: "nomi o'zgartiriladi — tashqaridan oddiy nom bilan kirib bo'lmaydi" },
    { a: "getter", b: "yopiq qiymatni o'qib beruvchi metod" },
    { a: "setter", b: "qiymatni tekshirib, keyin o'rnatuvchi metod" },
    { a: "@property", b: "metodni atribut kabi qavssiz ishlatish imkonini beruvchi dekorator" },
  ];
  pairQuestions(t, rand, pairs, { fwd: (p) => `«${p.a}» nimani bildiradi?`, back: (p) => `Qaysi biri: ${p.b}?`, levels: [1, 2] });
  t.c(2, "Inkapsulyatsiyaning asosiy foydasi nima?", ["Ma'lumot noto'g'ri qiymat bilan buzilishidan himoyalanadi", "Kod tezroq ishlaydi", "Klass kerak bo'lmaydi", "Xatolar o'z-o'zidan tuzaladi"], "Masalan, setter manfiy balans yoki 150 ballni qabul qilmaydi.");
  t.c(3, "Bank hisobida balansni to'g'ridan-to'g'ri o'zgartirishni taqiqlash uchun eng to'g'ri yo'l?", ["Balansni __balans qilib, faqat qosh()/yech() metodlari orqali o'zgartirish", "Balansni global o'zgaruvchi qilish", "Balansni str qilish", "Balansni tuple qilish"], "Yopiq atribut + tekshiruvchi metodlar — inkapsulyatsiya.");
  outW(t, 3, "class A:\n    def __init__(self):\n        self.__x = 3\n    def get(self):\n        return self.__x * 2\n\nprint(A().get())", "6", "Metod ichidan yopiq atributga kirish mumkin: 3 × 2 = 6.");
});
