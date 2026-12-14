import { topic } from "./helpers";

// 8-sinf · namuna test darajasidagi qo'shimcha 3-daraja savollari: «O'zgaruvchilar» va «Sikllar» mavzularida
// sample-level.ts uzun kodli savollarni chiqargach imtihon darajasidagilar kam qolgan. Uslub — namunadagidek:
// kod ko'pi bilan 2–3 qator, chalg'ituvchi variantlar ham ishonarli.

export const varsSample = topic(
  "cs8",
  "vars",
  (t) => {
    t.c(
      3,
      "a = 5, b = 3. Ketma-ket bajarildi: a = a + b, b = a − b, a = a − b. Endi a va b qiymati?",
      ["a = 3, b = 5", "a = 5, b = 3", "a = 8, b = 5", "a = 3, b = 8"],
      "a = 5 + 3 = 8; b = 8 − 3 = 5; a = 8 − 5 = 3. Uchinchi o'zgaruvchisiz ikki qiymat almashtirildi.",
      "Har qatorda o'zgaruvchining ENG SO'NGGI qiymatini oling."
    );
    t.c(
      3,
      "Natija qanday?\n```\nx = 10\nx = x + 5\nx = x * 2\nOutput x\n```",
      ["30", "25", "20", "15"],
      "x = 10 → 15 → 30. Har bir amal oldingi natija ustida bajariladi."
    );
    t.c(
      3,
      "Sinfdagi o'quvchilar soni va ularning o'rtacha bahosi uchun qaysi turlar mos?",
      ["Integer va Real", "Real va Integer", "String va Integer", "Boolean va Real"],
      "O'quvchilar soni — butun son (Integer), o'rtacha baho kasr bo'lishi mumkin (4.6) — Real."
    );
    t.c(
      3,
      "Flowgorithm'da qaysi o'zgaruvchi nomi NOTO'G'RI?",
      ["2son", "son2", "son_2", "Son"],
      "O'zgaruvchi nomi raqam bilan boshlanmaydi; harf bilan boshlanib, ichida raqam va _ bo'lishi mumkin."
    );
    t.c(
      3,
      "Flowgorithm'da Real turdagi o'rtacha = 7 / 2 bo'lsa, o'rtacha qiymati qancha?",
      ["3.5", "3", "4", "2"],
      "/ — oddiy bo'lish: 7 / 2 = 3.5. Butun qismini olish uchun boshqa amal kerak."
    );
    t.w(3, "Faqat True yoki False qiymat oladigan o'zgaruvchi turi qanday ataladi? (1 so'z)", ["Boolean", "bool", "mantiqiy"], "Boolean — mantiqiy tur: rost yoki yolg'on.");
  },
  "-namuna"
);

export const loopsSample = topic(
  "cs8",
  "loops",
  (t) => {
    t.c(
      3,
      "Quyidagi sikl necha marta bajariladi?\n```\nFor i = 2 to 10 step 2\n    Output i\n```",
      ["5 marta", "4 marta", "10 marta", "6 marta"],
      "i qiymatlari: 2, 4, 6, 8, 10 — jami 5 ta.",
      "step — har qadamda qanchaga oshishi."
    );
    t.c(
      3,
      "Natija qanday?\n```\nFor i = 1 to 4\n    Output i * i\n```",
      ["1 4 9 16", "1 2 3 4", "2 4 6 8", "16"],
      "Har qadamda i ning kvadrati chiqadi: 1, 4, 9, 16."
    );
    t.c(
      3,
      "x = 5. «Do … While x < 3» siklining tanasi necha marta bajariladi?",
      [
        "1 marta — Do shartni tanadan keyin tekshiradi",
        "0 marta — shart boshidanoq yolg'on bo'ladi",
        "3 marta — x 3 ga yetguncha takrorlanadi",
        "Cheksiz — shart hech qachon rost bo'lmaydi",
      ],
      "Do siklida tana avval bajariladi, keyin shart tekshiriladi: 5 < 3 yolg'on — sikl tugaydi. Jami 1 marta."
    );
    t.c(
      3,
      "1 dan 100 gacha bo'lgan juft sonlarni chiqarish uchun qaysi sikl to'g'ri?",
      ["For i = 2 to 100 step 2", "For i = 1 to 100 step 2", "For i = 2 to 100 step 1", "For i = 0 to 50 step 2"],
      "2 dan boshlab 2 tadan oshirsak: 2, 4, …, 100. 1 dan boshlasak toq sonlar chiqadi."
    );
    t.c(
      3,
      "i = 1. «While i < 10» sikli ichida i = i * 2 bajariladi. Sikl tugagach i qiymati?",
      ["16", "8", "10", "32"],
      "i: 1 → 2 → 4 → 8 → 16. 16 < 10 yolg'on — sikl to'xtaydi, i = 16."
    );
    t.w(3, "For i = 5 to 1 step -1 sikli necha marta bajariladi? (son)", ["5"], "i: 5, 4, 3, 2, 1 — 5 marta.");
  },
  "-namuna"
);
