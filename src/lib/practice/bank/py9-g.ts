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
