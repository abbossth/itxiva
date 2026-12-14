import { topic } from "./helpers";

// 9-sinf · namuna test darajasidagi qo'shimcha 3-daraja savollari (sample-level.ts uzun kodli savollarni chiqargach,
// «Shartlar» va «Klasslar» mavzularida imtihon darajasidagi savollar kam qolgan). Uslub — maktab namunasidagidek:
// qisqa kod (ko'pi bilan 1–3 qator), tushunchaga asoslangan, chalg'ituvchi variantlar ham ishonarli.

export const ifelseSample = topic(
  "py9",
  "ifelse",
  (t) => {
    t.c(
      3,
      "x = 7 bo'lsa, if x > 5 and x % 2 == 0: sharti qanday natija beradi?",
      [
        "Yolg'on — 7 toq son, ikkinchi shart bajarilmaydi",
        "Rost — 7 soni 5 dan katta, shuning uchun shart bajariladi",
        "Rost — and'da shartlardan bittasi rost bo'lsa yetarli",
        "Xato — and operatori sonlar bilan ishlamaydi",
      ],
      "and — ikkala shart ham rost bo'lsagina rost. 7 > 5 rost, lekin 7 % 2 == 1, ya'ni 7 % 2 == 0 yolg'on."
    );
    t.c(
      3,
      "ball = 85. Shartlar shu tartibda yozilgan: if ball >= 60 → 3, elif ball >= 70 → 4, elif ball >= 85 → 5. Natija to'g'rimi?",
      [
        "Noto'g'ri — 85 uchun birinchi shart rost bo'ladi va 3 chiqadi",
        "To'g'ri — 85 uchun oxirgi shart ishlaydi va 5 chiqadi",
        "To'g'ri — elif'lar har doim eng katta shartdan boshlab tekshiriladi",
        "Xato beradi — bitta if'dan keyin ikkita elif yozib bo'lmaydi",
      ],
      "if/elif yuqoridan pastga tekshiriladi va birinchi rost shart bajariladi. Shuning uchun katta chegaralar (>= 85) birinchi yozilishi kerak.",
      "Chegaralarni kattasidan kichigiga qarab yozing."
    );
    t.c(
      3,
      "Qaysi yozuv sintaktik jihatdan TO'G'RI?",
      ["if x == 5:", "if x = 5:", "if (x == 5)", "if x == 5 then:"],
      "Taqqoslash — ==, qiymat berish — =. Shart oxirida ikki nuqta (:) shart, then kalit so'zi Python'da yo'q."
    );
    t.c(
      3,
      "royxat = [] bo'lsa, if not royxat: sharti qachon rost bo'ladi?",
      [
        "Ro'yxat bo'sh bo'lganda — bo'sh ro'yxat False hisoblanadi",
        "Ro'yxatda kamida bitta element bo'lganda rost bo'ladi",
        "Ro'yxatning birinchi elementi 0 ga teng bo'lganda",
        "Hech qachon — not faqat True va False bilan ishlaydi",
      ],
      "Bo'sh ro'yxat, bo'sh satr, 0 va None shartda False hisoblanadi; not ularni True ga aylantiradi."
    );
    t.c(
      3,
      'yosh = 15 bo\'lsa, print("Kattalar" if yosh >= 18 else "Bolalar") nima chiqaradi?',
      ["Bolalar", "Kattalar", "False", "SyntaxError"],
      "Bir qatorli shart: A if shart else B. 15 >= 18 yolg'on, shuning uchun else qismi — «Bolalar»."
    );
  },
  "-namuna"
);

export const classesSample = topic(
  "py9",
  "classes",
  (t) => {
    t.c(
      3,
      "Klass va obyekt bog'liqligini qaysi misol to'g'ri ko'rsatadi?",
      [
        'Talaba — klass (chizma), ali = Talaba("Ali") — obyekt (nusxa)',
        'ali = Talaba("Ali") — klass, Talaba esa uning obyekti hisoblanadi',
        "Talaba ham, ali ham klass — ular faqat nomi bilan farq qiladi",
        "Talaba — funksiya, ali esa u qaytargan oddiy matn qiymati",
      ],
      "Klass — shablon (chizma), obyekt — shu shablon asosida yaratilgan aniq nusxa."
    );
    t.c(
      3,
      "__init__ metodi qachon ishga tushadi?",
      [
        'Obyekt yaratilayotganda, masalan t = Talaba("Ali") yozilganda',
        "Klass yozilib, dastur ishga tushgan zahoti bir marta",
        "Obyekt print() bilan ekranga chiqarilayotgan paytda",
        "Faqat obyekt xotiradan o'chirilayotgan paytda",
      ],
      "__init__ — konstruktor: har bir yangi obyekt yaratilganda avtomatik chaqiriladi va uning atributlarini o'rnatadi."
    );
    t.c(
      3,
      "Metod ichidagi self.ism yozuvida self nimani bildiradi?",
      [
        "Metod chaqirilgan obyektning o'zini (masalan, ali)",
        "Klassning nomini — u har doim Talaba so'ziga teng",
        "Dasturdagi barcha obyektlarning umumiy ro'yxatini",
        "Python'ning maxsus global o'zgaruvchisini",
      ],
      "self — metod chaqirilgan aniq obyekt. ali.salom() chaqirilsa, metod ichida self — ali."
    );
    t.c(
      3,
      'k1 = Kitob("A") va k2 = Kitob("B") yaratildi. k1.nom = "C" qilinsa, k2.nom nima bo\'ladi?',
      [
        '"B" — har bir obyektning atributi alohida saqlanadi',
        '"C" — bitta klassdagi obyektlar atributni bo\'lishadi',
        '"A" — k2 birinchi obyektning qiymatini oladi',
        "Xato — obyekt atributini keyin o'zgartirib bo'lmaydi",
      ],
      "self.nom — instance atribut: har bir obyektda o'ziniki. Biri o'zgarsa, boshqasiga ta'sir qilmaydi."
    );
    t.c(
      3,
      "Python'da klass nomi qaysi uslubda yoziladi?",
      [
        "PascalCase — har so'z bosh harf bilan: TalabaHisobi",
        "snake_case — kichik harf va pastki chiziq: talaba_hisobi",
        "UPPER_CASE — hammasi katta harf bilan: TALABA_HISOBI",
        "kebab-case — so'zlar chiziqcha bilan: talaba-hisobi",
      ],
      "PEP 8 bo'yicha klass nomlari PascalCase'da, o'zgaruvchi va funksiyalar snake_case'da yoziladi."
    );
  },
  "-namuna"
);

export const functionsSample = topic(
  "py9",
  "functions",
  (t) => {
    t.c(3, "Natija qanday?\n```\ndef f(x): return x * 2\nprint(f(3) + f(4))\n```", ["14", "12", "7", "10"], "f(3) = 6, f(4) = 8; 6 + 8 = 14.");
    t.c(
      3,
      "def salom(ism=\"Do'st\"): … funksiyasi salom() deb (argumentsiz) chaqirilsa, ism qiymati nima bo'ladi?",
      [
        "\"Do'st\" — standart (default) qiymat ishlatiladi",
        "None — argument berilmagani uchun bo'sh qoladi",
        "Xato — majburiy argument berilmagan bo'ladi",
        "Bo'sh satr — ism yozilmagani uchun \"\" bo'ladi",
      ],
      "Parametrga = bilan qiymat berilgan bo'lsa, argument yuborilmaganda shu qiymat olinadi."
    );
    t.c(3, "return yozilmagan funksiya natijasi print() qilinsa nima chiqadi?", ["None", "0", "Xato", "Bo'sh satr"], "return bo'lmasa, funksiya avtomatik None qaytaradi.");
    t.c(
      3,
      "Funksiya ichida yaratilgan o'zgaruvchi haqida qaysi gap to'g'ri?",
      [
        "Lokal — faqat shu funksiya ichida ko'rinadi",
        "Global — dasturning hamma joyida ko'rinadi",
        "Funksiya tugagach ham xotirada qolib ishlaydi",
        "Unga faqat funksiya nomi orqali murojaat qilinadi",
      ],
      "Funksiya ichidagi o'zgaruvchilar lokal: funksiya tugashi bilan yo'qoladi va tashqarida ko'rinmaydi."
    );
  },
  "-namuna"
);

export const encapSample = topic(
  "py9",
  "encap",
  (t) => {
    t.c(
      3,
      "Klass ichida self.__yosh yaratilgan. Tashqaridan t.__yosh deb o'qilsa nima bo'ladi?",
      [
        "AttributeError — atribut nomi ichkarida o'zgartirilgan",
        "Qiymat odatdagidek chiqadi — Python hech narsani cheklamaydi",
        "SyntaxError — ikki pastki chiziqli nom yozish taqiqlangan",
        "None qaytadi — yopiq atribut qiymati yashirib qo'yiladi",
      ],
      "Ikki pastki chiziqli atribut nomi ichkarida _Klass__yosh ga aylanadi (name mangling), shuning uchun t.__yosh topilmaydi."
    );
    t.c(
      3,
      "Setter metodida tekshiruv (if) nima uchun yoziladi?",
      [
        "Noto'g'ri qiymatni (masalan, manfiy yosh) saqlamaslik uchun",
        "Atributni boshqa klasslarga meros qilib berish uchun",
        "Obyekt yaratilishini tezlashtirib, xotirani tejash uchun",
        "Atribut qiymatini ekranga chiroyli chiqarish uchun",
      ],
      "Inkapsulyatsiyaning mohiyati: ma'lumot faqat tekshiruvdan o'tib o'zgaradi."
    );
    t.c(
      3,
      "Inkapsulyatsiyaga eng to'g'ri misol qaysi?",
      [
        "Balans faqat deposit() va withdraw() metodlari orqali o'zgaradi",
        "Barcha atributlar public — istalgan joyda erkin o'zgartiriladi",
        "Har bir obyekt uchun alohida klass yozib chiqiladi",
        "Klass ichida faqat bitta metod bo'lishiga ruxsat beriladi",
      ],
      "Ma'lumot yashiriladi, unga faqat tekshiruvchi metodlar orqali kiriladi."
    );
    t.c(
      3,
      "self._narx (bitta pastki chiziq) haqida qaysi gap to'g'ri?",
      [
        "Kelishuv bo'yicha ichki, lekin Python tashqaridan o'qishga ruxsat beradi",
        "Python uni tashqaridan o'qishni butunlay taqiqlab, xato chiqaradi",
        "Bu klass atributi — barcha obyektlar uchun bitta umumiy qiymat",
        "Bu maxsus metod — obyekt yaratilganda avtomatik chaqiriladi",
      ],
      "Bitta _ — faqat dasturchilar orasidagi kelishuv («ichki, tegmang»), Python cheklamaydi."
    );
  },
  "-namuna"
);

export const oopSample = topic(
  "py9",
  "oop",
  (t) => {
    t.c(3, "Hayvon klassidan meros oluvchi Mushuk klassi qanday yoziladi?", ["class Mushuk(Hayvon):", "class Mushuk extends Hayvon:", "class Hayvon(Mushuk):", "class Mushuk: Hayvon"], "Python'da ota klass qavs ichida yoziladi: class Bola(Ota):");
    t.c(
      3,
      "OOP'ning to'rt asosiy tamoyili qaysi qatorda to'g'ri?",
      [
        "Inkapsulyatsiya, meros, polimorfizm, abstraksiya",
        "Inkapsulyatsiya, meros, kompilyatsiya, iteratsiya",
        "Klass, obyekt, funksiya, o'zgaruvchi va modul",
        "Sikl, shart, ro'yxat va lug'at bilan ishlash",
      ],
      "OOP tamoyillari: inkapsulyatsiya, meros (inheritance), polimorfizm, abstraksiya."
    );
    t.c(
      3,
      "Polimorfizmga qaysi misol mos?",
      [
        "Mushuk va It klasslarida ovoz() metodi har xil natija beradi",
        "Bitta klassdan faqat bitta obyekt yaratish mumkin bo'ladi",
        "Atribut nomi ikki pastki chiziq bilan boshlanib yashiriladi",
        "Klass ichida __init__ metodi albatta yozilishi kerak bo'ladi",
      ],
      "Polimorfizm — bir xil nomli metod turli klasslarda o'zicha ishlaydi."
    );
    t.c(
      3,
      "Merosxo'r klassdagi super().__init__(ism) qatori nima qiladi?",
      [
        "Ota klassning __init__ metodini chaqirib, ism'ni o'rnatadi",
        "Yangi ota klass yaratib, unga ism degan nom beradi",
        "Obyektni o'chirib, uning o'rniga yangisini yaratadi",
        "Ota klassdagi barcha metodlarni bekor qilib qo'yadi",
      ],
      "super() — ota klassga murojaat; uning konstruktorini chaqirib, umumiy atributlarni o'rnatadi."
    );
  },
  "-namuna"
);
