import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// 9-sinf · Advanced Back-end va DevOps (Python) — 1-chorak (36 mashg'ulot), qo'llanmaning dars soatlari jadvali bo'yicha.

const CH1 = "I bob. Python dasturlash tili asoslari";
const CH2 = "II bob. Pythonda obyektga yo'naltirilgan dasturlash";

const PY_DOCS = { title: "Python rasmiy qo'llanmasi (Tutorial)", url: "https://docs.python.org/3/tutorial/" };
const SUBMIT_PY = "dastur kodini (.py fayl yoki matn) va ishlagan natija skrinshotini yuboring.";

const TOPICS: TopicDraft[] = [
  {
    chapter: CH1,
    topic: "Dasturlash va dasturlash tillari tushunchalari",
    practice: ["intro"],
    lessons: [
      {
        title: "Dasturlash va dasturlash tillari",
        goal: "dasturlash nima ekanini, tillar turlarini va kompilyator/interpretator farqini tushunish.",
        points: [
          "Dasturlash — kompyuterga vazifani bajarish uchun buyruqlar yozish. Algoritm — g'oya, dastur — uning biror tilda yozilishi.",
          "Past darajali tillar (mashina kodi, Assembler) protsessorga yaqin; yuqori darajali tillar (Python, Java, JavaScript) odamga yaqin.",
          "Kompilyator butun dasturni oldindan mashina kodiga o'giradi (C, C++, Go); interpretator qatorma-qator bajaradi (Python).",
          "Python — yuqori darajali, interpretatsiyalanuvchi, dinamik tiplashgan til (1991, Guido van Rossum). Back-end, data science, AI, avtomatlashtirishda ishlatiladi.",
          "Asosiy tushunchalar: o'zgaruvchi (qiymat saqlaydi), operator (+, -, ==), ifoda (2 + 3 * x).",
          "Xatolar: sintaksis xatosi — dastur umuman ishlamaydi; mantiqiy xato — ishlaydi, lekin natija noto'g'ri.",
        ],
        terms: ["dastur", "dasturlash tili", "kompilyator", "interpretator", "sintaksis", "mantiqiy xato"],
        links: [PY_DOCS],
        homework: [
          "5 ta dasturlash tilini tanlang va jadval tuzing: daraja (past/yuqori), kompilyatsiya yoki interpretatsiya, qayerda ishlatiladi.",
          "Sintaksis xatosi va mantiqiy xatoga hayotdan (yoki matematikadan) bittadan misol keltiring.",
        ],
        submit: "jadval va misollarni matn ko'rinishida yuboring.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Python: o'rnatish, ilk dasturni yozish, o'zgaruvchilar va ma'lumotlarning sodda toifalari",
    practice: ["basics"],
    lessons: [
      {
        title: "Python'ni o'rnatish va ilk dastur «Hello, World!»",
        goal: "Python va VS Code'ni o'rnatish, birinchi dasturni yozib ishga tushirish.",
        points: [
          "python.org'dan Python 3 yuklab olinadi. O'rnatishda «Add python.exe to PATH» belgisini albatta qo'ying!",
          "Tekshirish: terminalda python --version (macOS/Linux'da python3 --version).",
          "Muhitlar: IDLE (Python bilan birga keladi), VS Code (+ Python kengaytmasi), PyCharm. Onlayn: replit.com, programiz.com.",
          "Fayl kengaytmasi — .py. Ishga tushirish: python fayl.py yoki VS Code'da ▶.",
          "print() — ekranga chiqaradi. Matn qo'shtirnoq ichida yoziladi.",
          "Izoh — # dan keyin yoziladi va bajarilmaydi.",
        ],
        example: `# Mening birinchi dasturim
print("Hello, World!")
print("Salom, men Python o'rganyapman")`,
        terms: ["Python", "IDLE", "VS Code", ".py fayl", "print", "izoh"],
        links: [{ title: "Python yuklab olish", url: "https://www.python.org/downloads/" }, { title: "VS Code yuklab olish", url: "https://code.visualstudio.com/" }],
        homework: [
          "Kompyuteringizga Python va VS Code o'rnating (yoki replit.com'da akkaunt oching).",
          "Ismingiz, maktabingiz va sevimli mashg'ulotingizni 3 qatorda chiqaradigan dastur yozing; har qatorga izoh qo'shing.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "print() imkoniyatlari: sep, end va f-string",
        goal: "natijani chiroyli va tushunarli chiqarishni o'rganish.",
        points: [
          "print bir nechta qiymatni vergul bilan qabul qiladi va ular orasiga bo'sh joy qo'yadi.",
          "sep — ajratuvchi: print(1, 2, 3, sep=\"-\") → 1-2-3.",
          "end — oxirgi belgi (asli yangi qator): print(\"A\", end=\" \") keyingi print shu qatorda davom etadi.",
          "f-string: f\"Salom, {ism}!\" — o'zgaruvchi qiymatini matn ichiga qo'yish. {narx:.2f} — 2 xona aniqlik.",
          "Maxsus belgilar: \\n — yangi qator, \\t — tabulyatsiya.",
        ],
        example: `ism = "Ali"
yosh = 15
print("Ism:", ism, "| Yosh:", yosh)
print(2026, 12, 13, sep=".")
print(f"{ism} {yosh} yoshda")`,
        terms: ["sep", "end", "f-string", "\\n"],
        links: [PY_DOCS],
        homework: [
          "f-string yordamida «vizitka» chiqaring: ism, sinf, telefon (o'ylab topilgan), sevimli fan — har biri alohida qatorda.",
          "sep va end yordamida bitta print'da sanani 13/12/2026 ko'rinishida chiqaring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "O'zgaruvchilar va input()",
        goal: "o'zgaruvchi yaratish, nomlash qoidalari va foydalanuvchidan ma'lumot olish.",
        points: [
          "O'zgaruvchi = qiymat: yosh = 15. Python'da turini oldindan yozish shart emas.",
          "Nom harf yoki _ bilan boshlanadi, bo'sh joy bo'lmaydi, katta-kichik harf farq qiladi (ism ≠ Ism), kalit so'z (if, for, class) bo'lmaydi.",
          "Yaxshi nomlar: talaba_ismi, umumiy_ball (snake_case). Yomon: a1, x, qqq.",
          "input(\"Savol: \") — foydalanuvchi yozgan matnni qaytaradi.",
          "input() har doim str qaytaradi: son kerak bo'lsa int(input()) yoki float(input()).",
          "Bir qatorda bir nechta qiymat: a, b = 3, 5; almashtirish: a, b = b, a.",
        ],
        example: `ism = input("Ismingiz: ")
yil = int(input("Tug'ilgan yilingiz: "))
yosh = 2026 - yil
print(f"{ism}, siz {yosh} yoshdasiz")`,
        terms: ["o'zgaruvchi", "snake_case", "input", "int()", "float()"],
        links: [PY_DOCS],
        homework: [
          "Ikki son kiritilganda ularning yig'indisi, ayirmasi, ko'paytmasi va bo'linmasini chiqaradigan dastur yozing.",
          "Doira radiusi kiritilganda yuzasini (3.14 * r * r) 2 xona aniqlikda chiqaring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Ma'lumot turlari: int, float, str, bool va tur o'girish",
        goal: "asosiy turlarni ajratish va ular orasida o'girishni o'rganish.",
        points: [
          "int — butun son (15, -3), float — kasr son (3.14), str — matn (\"salom\"), bool — True/False.",
          "type(x) — turini ko'rsatadi: type(3.0) → <class 'float'>.",
          "O'girish: int(\"25\") → 25, float(\"2.5\") → 2.5, str(10) → \"10\", int(3.9) → 3 (kesadi, yaxlitlamaydi).",
          "int(\"abc\") — ValueError xatosi beradi.",
          "bool(): 0, \"\", None → False; qolganlari True.",
          "\"2\" + \"3\" = \"23\" (matn qo'shiladi), 2 + 3 = 5; \"2\" + 3 — TypeError.",
        ],
        example: `x = "12"
y = int(x) + 8
print(y, type(y))        # 20 <class 'int'>
print(str(y) + "!")      # 20!
print(round(7 / 3, 2))   # 2.33`,
        terms: ["int", "float", "str", "bool", "type()", "tur o'girish"],
        links: [PY_DOCS],
        homework: [
          "Quyidagilarning natijasi va turini avval daftarda yozing, keyin Python'da tekshiring: int(\"7\") + 3, \"7\" * 3, float(5), int(9.99), bool(\"\"), 10 / 4.",
          "Mahsulot narxi (float) va soni (int) kiritilganda umumiy summani chiqaradigan dastur yozing.",
        ],
        submit: SUBMIT_PY,
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Operatorlar va ifodalar. Tarmoqlanuvchi algoritm (if/else)",
    practice: ["operators"],
    lessons: [
      {
        title: "Arifmetik operatorlar va ifodalar",
        goal: "Python'dagi arifmetik amallarni va ularning bajarilish tartibini bilish.",
        points: [
          "+ − * ; / — oddiy bo'lish (natija doim float: 6 / 2 = 3.0).",
          "// — butun bo'lish (7 // 2 = 3); % — qoldiq (7 % 2 = 1); ** — daraja (2 ** 3 = 8).",
          "Ustunlik: ** → * / // % → + −. Qavs hammasidan kuchli.",
          "Qisqa yozuv: x += 1 (x = x + 1), x -= 2, x *= 3, x //= 2.",
          "Raqamlarni ajratish: son % 10 — oxirgi raqam, son // 10 — oxirgi raqamsiz.",
          "abs(), round(), max(), min() — tayyor funksiyalar.",
        ],
        example: `son = 1234
birlar = son % 10          # 4
onlar = son // 10 % 10     # 3
print(birlar, onlar)
print(2 + 3 * 4 ** 2)      # 50`,
        terms: ["//", "%", "**", "ustunlik", "qisqa yozuv"],
        homework: [
          "3 xonali son kiritilganda uning raqamlari yig'indisini chiqaring (masalan 345 → 12).",
          "Sekundlar kiritilganda ularni soat, daqiqa va sekundga ajrating (3725 → 1 soat 2 daqiqa 5 sekund).",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Taqqoslash va mantiqiy operatorlar",
        goal: "shartlar yozish uchun taqqoslash va and/or/not operatorlarini qo'llash.",
        points: [
          "Taqqoslash natijasi bool: == != > < >= <=.",
          "= — qiymat berish, == — tenglikni tekshirish (eng ko'p uchraydigan xato!).",
          "and — ikkalasi rost bo'lsa True; or — kamida bittasi rost bo'lsa True; not — teskarisi.",
          "Ustunlik: not > and > or. Shubha bo'lsa — qavs qo'ying.",
          "Zanjirli taqqoslash: 1 <= x <= 10.",
          "in: \"a\" in \"salom\" → True.",
        ],
        example: `yosh = 16
bor_guvohnoma = False
print(yosh >= 18 and bor_guvohnoma)   # False
print(yosh >= 14 or bor_guvohnoma)    # True
print(not bor_guvohnoma)              # True
print(10 <= yosh <= 18)               # True`,
        terms: ["==", "!=", "and", "or", "not", "bool"],
        homework: [
          "Avval daftarda hisoblang, keyin tekshiring: 5 > 3 and 2 > 4; not (3 == 3) or 1 < 2; 7 % 2 == 1 and 10 // 3 == 3.",
          "Son kiritilganda «10 dan 99 gacha bo'lgan ikki xonali son»mi — True/False chiqaradigan bitta ifoda yozing.",
        ],
        submit: SUBMIT_PY,
        practice: ["operators"],
      },
      {
        title: "Shartli operator: if, elif, else",
        goal: "dasturni shartga qarab turli yo'llardan yuritish.",
        points: [
          "if shart: — shart rost bo'lsa blok bajariladi. elif — keyingi shart, else — qolgan hamma holat.",
          "Faqat BIRINCHI rost tarmoq bajariladi.",
          "Blok chegarasi — chekinish (4 ta bo'sh joy); ikki nuqta (:) majburiy.",
          "Bo'sh qiymatlar yolg'on: 0, \"\", [], None — if ro'yxat: bo'sh emasligini tekshiradi.",
          "Ternary: holat = \"juft\" if x % 2 == 0 else \"toq\".",
        ],
        example: `ball = int(input("Ball: "))
if ball >= 86:
    print("A'lo")
elif ball >= 71:
    print("Yaxshi")
elif ball >= 56:
    print("Qoniqarli")
else:
    print("Qoniqarsiz")`,
        terms: ["if", "elif", "else", "chekinish", "ternary"],
        homework: [
          "Kiritilgan son juft yoki toq, musbat yoki manfiy ekanini chiqaring.",
          "Harorat kiritilganda: < 0 «Sovuq», 0–15 «Salqin», 16–25 «Iliq», > 25 «Issiq».",
        ],
        submit: SUBMIT_PY,
        practice: ["ifelse"],
      },
      {
        title: "Ichma-ich shartlar va amaliy masalalar",
        goal: "murakkab shartli masalalarni ichma-ich if va mantiqiy operatorlar bilan yechish.",
        points: [
          "Ichma-ich if — if bloki ichida yana if. Chekinish darajasi oshadi.",
          "Ko'p hollarda ichma-ich if o'rniga and bilan bitta shart yozish o'qishni osonlashtiradi.",
          "Avval noto'g'ri ma'lumotni tekshiring (masalan, manfiy yosh), keyin asosiy mantiqni.",
          "Kabisa yil: (yil % 4 == 0 and yil % 100 != 0) or yil % 400 == 0.",
          "Sinov: har bir tarmoqni kamida bitta qiymat bilan tekshiring.",
        ],
        example: `login = input("Login: ")
parol = input("Parol: ")
if login == "admin":
    if parol == "12345":
        print("Xush kelibsiz!")
    else:
        print("Parol noto'g'ri")
else:
    print("Bunday foydalanuvchi yo'q")`,
        terms: ["ichma-ich if", "kabisa yil", "sinov"],
        homework: [
          "Uchburchak tomonlari a, b, c kiritilganda: uchburchak bo'la oladimi? Bo'lsa — teng tomonli, teng yonli yoki turli tomonli ekanini chiqaring.",
          "Yil kiritilganda kabisa yil ekanini aniqlang.",
        ],
        submit: SUBMIT_PY,
        practice: ["ifelse"],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Takrorlanuvchi algoritm, takrorlanish operatorlari (for, while). Tanlash operatori (match/case)",
    practice: ["loops"],
    lessons: [
      {
        title: "for sikli va range()",
        goal: "ma'lum marta takrorlanadigan amallarni for va range bilan yozish.",
        points: [
          "for i in range(5): — 0, 1, 2, 3, 4 (5 kirmaydi).",
          "range(a, b) → a..b-1; range(a, b, qadam): range(10, 0, -2) → 10, 8, 6, 4, 2.",
          "for harf in \"salom\": — matn bo'yicha ham yuradi.",
          "Yig'indi: oldin s = 0, siklda s += i. Ko'paytma: oldin p = 1, siklda p *= i.",
          "Hisoblagich: shart bajarilganda count += 1.",
        ],
        example: `n = int(input("n = "))
s = 0
for i in range(1, n + 1):
    s += i
print("1 dan", n, "gacha yig'indi:", s)`,
        terms: ["for", "range", "yig'indi", "hisoblagich"],
        homework: [
          "Kiritilgan sonning karra jadvalini chiqaring (5 x 1 = 5 ... 5 x 10 = 50).",
          "1 dan 100 gacha bo'lgan, 3 ga ham 5 ga ham bo'linadigan sonlarni chiqaring va sanang.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "while sikli, break va continue",
        goal: "shartga bog'liq takrorlash va sikldan chiqishni boshqarish.",
        points: [
          "while shart: — shart rost bo'lguncha takrorlanadi. Ichida shartni o'zgartiradigan amal bo'lishi kerak.",
          "break — sikldan butunlay chiqish; continue — shu qadamni tashlab, keyingisiga o'tish.",
          "while True: ... break — «to'g'ri qiymat kiritilguncha so'rash» uchun qulay.",
          "for/while ... else — sikl break'siz tugasa else bajariladi.",
          "Cheksiz sikldan chiqish — terminalda Ctrl + C.",
        ],
        example: `while True:
    son = int(input("Musbat son: "))
    if son > 0:
        break
    print("Qaytadan urinib ko'ring")
print("Rahmat!")`,
        terms: ["while", "break", "continue", "cheksiz sikl"],
        homework: [
          "«Sonni top» o'yini: dastur 1–100 oralig'ida son o'ylaydi (import random; random.randint(1, 100)), foydalanuvchi topguncha «katta/kichik» deb yordam beradi va urinishlar sonini chiqaradi.",
          "Foydalanuvchi 0 kiritguncha sonlarni qabul qilib, faqat musbatlarining yig'indisini chiqaring (continue bilan).",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Sikllar bilan hisoblash: raqamlar, ichma-ich sikl",
        goal: "sikllar yordamida klassik hisoblash masalalarini yechish.",
        points: [
          "Sonning raqamlari: while n > 0: raqam = n % 10; n //= 10.",
          "Tub son: 2 dan √n gacha birorta bo'luvchi bo'lmasa — tub.",
          "Ichma-ich sikl — tashqi siklning har qadamida ichki sikl to'liq ishlaydi (jadvallar, shakllar).",
          "Maksimum topish: oldin eng_katta = birinchi qiymat, keyin har biri bilan solishtirish.",
        ],
        example: `for i in range(1, 5):
    print("*" * i)
# *
# **
# ***
# ****`,
        terms: ["ichma-ich sikl", "tub son", "raqamlar yig'indisi", "maksimum"],
        homework: [
          "Kiritilgan son tub yoki tub emasligini aniqlang.",
          "Ichma-ich sikl bilan 1 dan 9 gacha to'liq karra jadvalini chiqaring.",
          "Kiritilgan sonni teskari tartibda chiqaring (1234 → 4321) — faqat % va // bilan.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Tanlash operatori: match/case",
        goal: "ko'p tarmoqli tanlovni match/case bilan qisqa va tushunarli yozish.",
        points: [
          "match qiymat: case 1: ... case 2: ... case _: ... — _ hamma qolgan holatlar (default). Python 3.10+.",
          "Bir nechta qiymat: case \"ha\" | \"yes\" | \"y\":.",
          "Faqat mos kelgan BITTA case bajariladi (break kerak emas).",
          "Menyu dasturlari uchun qulay: while sikl + match tanlov.",
          "Oraliqlar (> 90) uchun if/elif mos; aniq qiymatlar uchun — match.",
        ],
        example: `kun = int(input("Hafta kuni (1-7): "))
match kun:
    case 1 | 2 | 3 | 4 | 5:
        print("Ish kuni")
    case 6 | 7:
        print("Dam olish kuni")
    case _:
        print("Bunday kun yo'q")`,
        terms: ["match", "case", "case _", "menyu"],
        homework: [
          "Kalkulyator: ikki son va amal (+, -, *, /) kiritiladi, match bilan hisoblanadi; nolga bo'lish tekshirilsin.",
          "Kalkulyatorni while siklga oling: «q» kiritilguncha ishlasin.",
        ],
        submit: SUBMIT_PY,
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Pythonda ma'lumotlar tuzilmalari: string, list, tuple, set va dictionary",
    practice: ["strings"],
    lessons: [
      {
        title: "Satrlar (string): indeks va kesim",
        goal: "matndan belgi va qism satrlarni olishni o'rganish.",
        points: [
          "Indeks 0 dan boshlanadi; s[-1] — oxirgi belgi.",
          "Kesim: s[start:stop:step] — stop kirmaydi. s[:3] — dastlabki 3 ta, s[::-1] — teskari.",
          "len(s) — uzunlik. Satr o'zgarmas (immutable): s[0] = \"a\" xato beradi.",
          "+ — birlashtirish, * — takrorlash: \"ha\" * 3 = \"hahaha\".",
          "for belgi in s: — har bir belgi bo'yicha yurish.",
        ],
        example: `s = "Python"
print(s[0], s[-1])     # P n
print(s[1:4])          # yth
print(s[::-1])         # nohtyP
print(len(s))          # 6`,
        terms: ["indeks", "kesim", "len", "immutable"],
        homework: [
          "So'z kiritilganda u palindrom ekanini aniqlang (kiyik, qazaq).",
          "Gapdagi unli harflar sonini sanang.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Satr metodlari",
        goal: "matnni tozalash, qidirish, almashtirish va bo'laklash.",
        points: [
          "upper(), lower(), title(), capitalize() — harflar registri.",
          "strip() — chetdagi bo'sh joylarni olib tashlaydi; replace(a, b) — almashtiradi.",
          "split() — bo'laklarga ajratadi: \"a b c\".split() → [\"a\", \"b\", \"c\"]; \"-\".join([\"a\", \"b\"]) → \"a-b\".",
          "find(x) — birinchi o'rni (yo'q bo'lsa -1); count(x) — nechta; startswith(), endswith().",
          "isdigit(), isalpha() — faqat raqam/harfmi tekshirish.",
          "Metodlar yangi satr qaytaradi — asl satr o'zgarmaydi.",
        ],
        example: `gap = "  salom dunyo  "
toza = gap.strip()
print(toza.title())               # Salom Dunyo
print(toza.replace("dunyo", "Xiva"))
sozlar = toza.split()
print(len(sozlar), "-".join(sozlar))`,
        terms: ["upper", "strip", "replace", "split", "join", "find", "count"],
        homework: [
          "Gap kiritilganda so'zlar sonini va eng uzun so'zni chiqaring.",
          "Ism-familiya kiritilganda (masalan «aLi vALiyev») uni «Ali Valiyev» ko'rinishiga keltiring va bosh harflarni chiqaring (A.V.).",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Ro'yxatlar (list)",
        goal: "list yaratish, o'zgartirish va asosiy metodlardan foydalanish.",
        points: [
          "list — o'zgaruvchan tartiblangan to'plam: baho = [5, 4, 5, 3].",
          "append(x) — oxiriga; insert(i, x) — i-o'ringa; extend(boshqa) — bir nechtasini qo'shish.",
          "pop() — oxirgisini olib qaytaradi; pop(i) — i-sini; remove(x) — birinchi x ni o'chiradi.",
          "sort() — joyida tartiblaydi (None qaytaradi); sorted(l) — yangi list qaytaradi; reverse().",
          "len, sum, min, max, index(x), count(x); kesim satrdagidek ishlaydi.",
        ],
        example: `baholar = [5, 3, 4]
baholar.append(5)
baholar.sort()
print(baholar)                         # [3, 4, 5, 5]
print(sum(baholar) / len(baholar))     # 4.25`,
        terms: ["list", "append", "pop", "remove", "sort", "sorted"],
        homework: [
          "Foydalanuvchidan 5 ta baho kiritib listga yig'ing; o'rtacha, eng yuqori va eng past bahoni chiqaring.",
          "Listdan takrorlanuvchi elementlarni olib tashlang (tartibni saqlab).",
        ],
        submit: SUBMIT_PY,
        practice: ["lists"],
      },
      {
        title: "Tuple va list comprehension",
        goal: "o'zgarmas tuple bilan ishlash va ro'yxatlarni qisqa usulda yaratish.",
        points: [
          "tuple — o'zgarmas to'plam: nuqta = (3, 5). Elementini o'zgartirib bo'lmaydi.",
          "Bitta elementli tuple: (5,) — vergul shart; (5) — bu shunchaki son.",
          "Tuple'ni ochish: x, y = nuqta. Funksiya bir nechta qiymatni tuple qilib qaytaradi.",
          "Qachon tuple: o'zgarmasligi kerak bo'lgan ma'lumot (koordinata, hafta kunlari).",
          "List comprehension: [x * 2 for x in range(5)] → [0, 2, 4, 6, 8]; shart bilan: [x for x in l if x > 0].",
        ],
        example: `kunlar = ("Du", "Se", "Chor", "Pay", "Ju")
print(kunlar[0], len(kunlar))
kvadratlar = [x ** 2 for x in range(1, 6)]
juftlar = [x for x in kvadratlar if x % 2 == 0]
print(kvadratlar, juftlar)`,
        terms: ["tuple", "unpacking", "list comprehension"],
        homework: [
          "1 dan 50 gacha bo'lgan 7 ga bo'linadigan sonlar ro'yxatini list comprehension bilan yarating.",
          "So'zlar ro'yxatidan faqat 4 harfdan uzunlarini katta harfda qaytaradigan comprehension yozing.",
        ],
        submit: SUBMIT_PY,
        practice: ["lists"],
      },
      {
        title: "To'plam (set) va lug'at (dictionary)",
        goal: "takrorlanmas to'plamlar va kalit-qiymat juftliklari bilan ishlash.",
        points: [
          "set — takrorlanmaydigan elementlar, tartibsiz: {1, 2, 3}; bo'sh set — set() ({} — bo'sh dict!).",
          "Set amallari: | birlashma, & kesishma, - ayirma; add(), remove(), discard().",
          "dict — kalit: qiymat: talaba = {\"ism\": \"Ali\", \"yosh\": 15}. Kalitlar takrorlanmaydi.",
          "d[\"kalit\"] — yo'q kalitda KeyError; d.get(\"kalit\", standart) — xatosiz.",
          "keys(), values(), items(); for k, v in d.items(): ...",
          "So'zlarni sanash: son[soz] = son.get(soz, 0) + 1.",
        ],
        example: `telefonlar = {"Ali": "90-123-45-67", "Vali": "91-765-43-21"}
telefonlar["Soli"] = "93-111-22-33"
for ism, tel in telefonlar.items():
    print(ism, "->", tel)
a = {1, 2, 3}; b = {2, 3, 4}
print(a & b, a | b)`,
        terms: ["set", "dict", "kalit", "qiymat", "get", "items"],
        homework: [
          "Telefon kitobchasi: menyu (qo'shish, qidirish, o'chirish, hammasini ko'rish, chiqish) dict va while bilan.",
          "Gapdagi har bir so'z necha marta uchrashini dict bilan sanang.",
        ],
        submit: SUBMIT_PY,
        practice: ["setdict"],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "DRY prinsipi. Pythonda funksiyalar",
    practice: ["functions"],
    lessons: [
      {
        title: "DRY prinsipi va funksiya yaratish",
        goal: "takrorlanuvchi kodni funksiyaga ajratishni o'rganish.",
        points: [
          "DRY — Don't Repeat Yourself: bir xil kodni qayta-qayta yozmang, funksiyaga chiqaring.",
          "def nom(): — funksiya e'loni; nom() — chaqirish. Funksiya chaqirilmaguncha ishlamaydi.",
          "Funksiya nomi — fe'l bilan: salomlash(), hisobla_yuza().",
          "Funksiya kodni qismlarga bo'ladi: o'qish, tuzatish va qayta ishlatish osonlashadi.",
        ],
        example: `def chiziq():
    print("-" * 20)

chiziq()
print("Natijalar")
chiziq()`,
        terms: ["DRY", "def", "funksiya chaqirish"],
        homework: [
          "Oldingi uyga vazifalaringizdan birida takrorlanuvchi qismni toping va funksiyaga ajrating.",
          "salomlash() funksiyasini yozing: u vaqtga qarab (input bilan soat so'rab) «Xayrli tong/kun/kech» deb chiqarsin.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Parametrlar, argumentlar va return",
        goal: "funksiyaga ma'lumot berish va undan natija olish.",
        points: [
          "Parametr — funksiya ta'rifidagi nom; argument — chaqirishda beriladigan qiymat.",
          "return natija — funksiya natijasini qaytaradi va funksiyani tugatadi.",
          "return bo'lmasa funksiya None qaytaradi. print — ekranga chiqaradi, return — qiymat qaytaradi (farqi muhim!).",
          "Bir nechta qiymat qaytarish: return a, b (tuple).",
        ],
        example: `def yuza(a, b):
    return a * b

def perimetr(a, b):
    return 2 * (a + b)

print(yuza(3, 4), perimetr(3, 4))   # 12 14`,
        terms: ["parametr", "argument", "return", "None"],
        homework: [
          "is_tub(n) funksiyasini yozing: True/False qaytarsin. U bilan 1–100 dagi tub sonlarni chiqaring.",
          "min_max(lst) funksiyasi listning eng kichik va eng katta elementini (max/min'siz) qaytarsin.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Default va nomlangan argumentlar, *args, **kwargs, ko'rinish sohasi",
        goal: "moslashuvchan funksiyalar yozish va o'zgaruvchilar ko'rinish sohasini tushunish.",
        points: [
          "Default argument: def salom(ism=\"Mehmon\"). Default'lar oxirida turadi.",
          "Nomlangan argument: f(b=2, a=1) — tartib muhim emas.",
          "*args — istalgancha pozitsion argument (tuple); **kwargs — nomlangan argumentlar (dict).",
          "Lokal o'zgaruvchi faqat funksiya ichida ko'rinadi; global — funksiyadan tashqarida.",
          "global kalit so'zi — global o'zgaruvchini funksiya ichida o'zgartirish (kamroq ishlating).",
        ],
        example: `def yigindi(*sonlar):
    return sum(sonlar)

def profil(ism, **malumot):
    print(ism, malumot)

print(yigindi(1, 2, 3, 4))       # 10
profil("Ali", sinf=9, shahar="Xiva")`,
        terms: ["default", "nomlangan argument", "*args", "**kwargs", "lokal", "global"],
        homework: [
          "o_rtacha(*baholar) funksiyasi istalgancha bahoning o'rtachasini qaytarsin (baho bo'lmasa — 0).",
          "chegirma(narx, foiz=10) funksiyasi chegirmadan keyingi narxni qaytarsin; 2 xil chaqiring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Lambda funksiyalar va modullar",
        goal: "qisqa funksiyalar yozish va kodni modullarga bo'lish.",
        points: [
          "lambda — bir qatorli nomsiz funksiya: kvadrat = lambda x: x ** 2.",
          "sorted(l, key=lambda t: t[1]) — ikkinchi element bo'yicha tartiblash; map, filter bilan ham ishlatiladi.",
          "Modul — .py fayl. import math; math.sqrt(16). from random import randint.",
          "O'z modulingiz: yordamchi.py ichidagi funksiyalar — import yordamchi bilan ishlatiladi.",
          "Kutubxonalar: math, random, datetime — Python bilan birga keladi.",
        ],
        example: `import math
from random import randint

talabalar = [("Ali", 85), ("Vali", 92), ("Soli", 78)]
print(sorted(talabalar, key=lambda t: t[1], reverse=True))
print(math.sqrt(81), randint(1, 6))`,
        terms: ["lambda", "modul", "import", "math", "random"],
        homework: [
          "geometriya.py moduli yarating (doira, kvadrat, uchburchak yuzalari) va uni asosiy faylda import qilib ishlating.",
          "So'zlar ro'yxatini uzunligi bo'yicha lambda bilan tartiblang.",
        ],
        submit: "ikkala .py faylni va natija skrinshotini yuboring.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Istisnoli holatlarni dasturlash (try/except). Fayllar bilan ishlash",
    practice: ["errors"],
    lessons: [
      {
        title: "Istisnolar: try/except",
        goal: "dastur xato tufayli to'xtab qolmasligi uchun istisnolarni ushlash.",
        points: [
          "Istisno (exception) — dastur ishlayotganda yuz bergan xato. Ushlanmasa — dastur to'xtaydi.",
          "Asosiy turlar: ZeroDivisionError, ValueError (int(\"abc\")), TypeError (\"2\" + 2), IndexError, KeyError, NameError.",
          "try: xavfli kod / except XatoTuri: — shu xato yuz bersa bajariladi.",
          "Bir nechta except: har xil xatoga har xil javob. except Exception as e: — umumiy (oxirida).",
          "Hamma xatoni «yutib» yubormang — foydalanuvchiga tushunarli xabar bering.",
        ],
        example: `try:
    a = int(input("a = "))
    b = int(input("b = "))
    print(a / b)
except ValueError:
    print("Faqat son kiriting!")
except ZeroDivisionError:
    print("Nolga bo'lib bo'lmaydi!")`,
        terms: ["istisno", "try", "except", "ValueError", "ZeroDivisionError"],
        homework: [
          "Son kiritilguncha qayta so'raydigan son_ol(savol) funksiyasini try/except va while bilan yozing.",
          "Shu funksiyadan foydalanib xatoga chidamli kalkulyator yozing.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "else, finally va raise",
        goal: "istisnolarni to'liq boshqarish va o'z xatolarimizni chiqarish.",
        points: [
          "else — try ichida xato bo'lmasa bajariladi.",
          "finally — har doim bajariladi (xato bo'lsa ham, bo'lmasa ham): resurslarni yopish uchun.",
          "raise ValueError(\"matn\") — xatoni o'zimiz chiqarish (noto'g'ri ma'lumotda).",
          "Funksiya noto'g'ri argumentda raise qiladi, chaqiruvchi esa try/except bilan ushlaydi.",
        ],
        example: `def yosh_tekshir(yosh):
    if yosh < 0 or yosh > 120:
        raise ValueError("Yosh noto'g'ri")
    return yosh

try:
    y = yosh_tekshir(int(input("Yosh: ")))
except ValueError as e:
    print("Xato:", e)
else:
    print("Qabul qilindi:", y)
finally:
    print("Tekshiruv tugadi")`,
        terms: ["else", "finally", "raise", "as e"],
        homework: [
          "bahola(ball) funksiyasi: ball 0–100 oralig'ida bo'lmasa raise ValueError, aks holda bahoni qaytarsin. Uni try/except/else/finally bilan chaqiring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Fayllar bilan ishlash: open, read, write",
        goal: "matnli fayllarni o'qish va ularga yozish.",
        points: [
          "open(fayl, rejim, encoding=\"utf-8\"): \"r\" — o'qish, \"w\" — yozish (eskisini o'chiradi!), \"a\" — oxiriga qo'shish, \"x\" — faqat yangi fayl.",
          "read() — hammasi, readline() — bitta qator, readlines() — qatorlar ro'yxati.",
          "write(matn) — yozadi; yangi qator uchun \\n o'zingiz qo'shasiz.",
          "Faylni yopish shart: f.close(). Yo'q fayl o'qilsa — FileNotFoundError.",
          "for qator in f: — faylni qatorma-qator o'qishning eng qulay usuli.",
        ],
        example: `f = open("eslatma.txt", "w", encoding="utf-8")
f.write("1-qator\\n")
f.write("2-qator\\n")
f.close()

f = open("eslatma.txt", encoding="utf-8")
print(f.read())
f.close()`,
        terms: ["open", "rejim (r/w/a)", "read", "write", "encoding", "FileNotFoundError"],
        homework: [
          "Foydalanuvchi kiritgan 5 ta xaridni xaridlar.txt fayliga yozing, keyin faylni o'qib, qatorlarni raqamlab chiqaring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "with operatori va fayl bilan amaliy dastur",
        goal: "fayllarni xavfsiz ochish va ma'lumotni faylda saqlaydigan dastur yozish.",
        points: [
          "with open(...) as f: — blokdan chiqqanda fayl avtomatik yopiladi (xato bo'lsa ham).",
          "Qatorni tozalash: qator.strip(); ajratish: qator.split(\";\").",
          "Ma'lumotni saqlash formati: har qatorda bitta yozuv, maydonlar ; bilan (ism;ball).",
          "Fayl yo'q bo'lsa — try/except FileNotFoundError bilan bo'sh ro'yxatdan boshlash.",
        ],
        example: `with open("ballar.txt", "a", encoding="utf-8") as f:
    f.write("Ali;87\\n")

with open("ballar.txt", encoding="utf-8") as f:
    for qator in f:
        ism, ball = qator.strip().split(";")
        print(ism, int(ball))`,
        terms: ["with", "kontekst", "strip", "split", "format"],
        homework: [
          "«Kundalik» dasturi: menyu — yozuv qo'shish (sana va matn faylga qo'shiladi), barcha yozuvlarni ko'rish, chiqish. with va try/except bilan.",
        ],
        submit: SUBMIT_PY,
      },
    ],
  },
  {
    chapter: CH2,
    topic: "OOP ga kirish, asosiy tushunchalar. OOP prinsiplari",
    practice: ["oop"],
    lessons: [
      {
        title: "OOP ga kirish: klass va obyekt",
        goal: "obyektga yo'naltirilgan dasturlash g'oyasini real hayot misollarida tushunish.",
        points: [
          "OOP — dasturni klass va obyektlar orqali tashkil etish. Katta loyihalarni boshqarishni osonlashtiradi.",
          "Klass — chizma (shablon): «Avtomobil». Obyekt — shu chizmadan yaratilgan nusxa: «mening oq Cobalt'im».",
          "Atribut — obyekt xususiyati (rang, tezlik); metod — obyekt bajaradigan amal (yurish, to'xtash).",
          "Python'da hamma narsa obyekt: \"salom\".upper() — str klassining metodi.",
          "Afzalliklari: kodni qayta ishlatish, tartib, haqiqiy dunyoni modellashtirish.",
        ],
        example: `class Mushuk:
    def miyovla(self):
        print("Miyov!")

m = Mushuk()      # obyekt
m.miyovla()`,
        terms: ["OOP", "klass", "obyekt", "atribut", "metod"],
        homework: [
          "3 ta real obyekt (telefon, kitob, talaba) uchun jadval tuzing: klass nomi, 4 ta atribut, 3 ta metod.",
        ],
        submit: "jadvalni matn ko'rinishida yuboring.",
      },
      {
        title: "OOP ning to'rt tamoyili",
        goal: "inkapsulyatsiya, merosxo'rlik, polimorfizm va abstraksiyani farqlash.",
        points: [
          "Inkapsulyatsiya — ma'lumotni yashirish va faqat metodlar orqali o'zgartirish (bank hisobi balansi).",
          "Merosxo'rlik (vorislik) — mavjud klassdan yangi klass hosil qilish: Hayvon → It, Mushuk.",
          "Polimorfizm — bir xil nomli metod turli klasslarda turlicha ishlaydi: ovoz_ber() — it «Vov», mushuk «Miyov».",
          "Abstraksiya — muhimini ko'rsatib, ortiqcha tafsilotni yashirish (mashina haydash uchun dvigatel ichini bilish shart emas).",
        ],
        example: `class Hayvon:
    def ovoz_ber(self):
        print("...")

class It(Hayvon):
    def ovoz_ber(self):
        print("Vov!")

for h in [Hayvon(), It()]:
    h.ovoz_ber()`,
        terms: ["inkapsulyatsiya", "merosxo'rlik", "polimorfizm", "abstraksiya"],
        homework: [
          "Har bir tamoyil uchun hayotdan bittadan o'z misolingizni yozing va qisqa tushuntiring.",
        ],
        submit: "matn ko'rinishida.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Klass va uning atributlari. Obyektlar. Konstruktor (__init__() metodi)",
    practice: ["classes"],
    lessons: [
      {
        title: "Klass yaratish va konstruktor __init__",
        goal: "atributli klass yozish va undan obyektlar yaratish.",
        points: [
          "class Talaba: — klass nomi PascalCase'da.",
          "__init__(self, ...) — konstruktor: obyekt yaratilganda avtomatik chaqiriladi.",
          "self — joriy obyektning o'zi; self.ism = ism — instance atributi.",
          "Obyekt yaratish: t = Talaba(\"Ali\", 9) — self avtomatik uzatiladi.",
          "Atributga murojaat: t.ism; o'zgartirish: t.sinf = 10.",
        ],
        example: `class Talaba:
    def __init__(self, ism, sinf):
        self.ism = ism
        self.sinf = sinf

ali = Talaba("Ali", 9)
vali = Talaba("Vali", 9)
print(ali.ism, vali.sinf)`,
        terms: ["class", "__init__", "self", "instance atributi", "PascalCase"],
        homework: [
          "Kitob klassini yozing (nomi, muallifi, sahifalar soni); 3 ta obyekt yaratib, ma'lumotlarini chiqaring.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Instance va class atributlari",
        goal: "obyektga xos va barcha obyektlar uchun umumiy atributlarni farqlash.",
        points: [
          "Instance atributi — har obyektda o'ziniki (self.ism).",
          "Class atributi — barcha obyektlar uchun umumiy: klass ichida, metoddan tashqarida yoziladi.",
          "Obyektlar sonini sanash: class atributi soni = 0, __init__ ichida Klass.soni += 1.",
          "isinstance(obj, Klass) — obyekt shu klassga tegishlimi; vars(obj) — atributlari lug'ati.",
        ],
        example: `class Talaba:
    maktab = "Al-Xorazmiy maktabi"   # class atributi
    soni = 0

    def __init__(self, ism):
        self.ism = ism                # instance atributi
        Talaba.soni += 1

a = Talaba("Ali"); b = Talaba("Vali")
print(a.maktab, Talaba.soni)          # ... 2`,
        terms: ["class atributi", "instance atributi", "isinstance"],
        homework: [
          "Avtomobil klassi: class atributi g'ildiraklar = 4 va yaratilgan avtomobillar soni; instance atributlar — marka, rang, yil.",
        ],
        submit: SUBMIT_PY,
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Metodlar: instance, static, class va maxsus metodlar",
    practice: ["methods"],
    lessons: [
      {
        title: "Instance metodlar",
        goal: "obyekt ma'lumotlari bilan ishlaydigan metodlar yozish.",
        points: [
          "Instance metod — klass ichidagi funksiya, birinchi parametri self.",
          "Metod obyekt atributlarini o'qiydi va o'zgartiradi: self.balans += summa.",
          "Chaqirish: obyekt.metod(argumentlar).",
          "Metod boshqa metodni ham chaqira oladi: self.boshqa_metod().",
        ],
        example: `class Hisob:
    def __init__(self, egasi, balans=0):
        self.egasi = egasi
        self.balans = balans

    def kiritish(self, summa):
        self.balans += summa

    def korsat(self):
        print(f"{self.egasi}: {self.balans} so'm")

h = Hisob("Ali")
h.kiritish(50000)
h.korsat()`,
        terms: ["instance metod", "self", "metod chaqirish"],
        homework: [
          "To'rtburchak klassi: eni va bo'yi; yuza(), perimetr(), kvadratmi() metodlari.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Class va static metodlar",
        goal: "@classmethod va @staticmethod farqini bilish va qo'llash.",
        points: [
          "@classmethod — birinchi parametri cls (klassning o'zi); class atributlari bilan ishlaydi, muqobil konstruktor sifatida ishlatiladi.",
          "@staticmethod — self ham, cls ham olmaydi; klassga mantiqan bog'liq oddiy funksiya.",
          "Muqobil konstruktor: Talaba.matndan(\"Ali;9\").",
          "Qaysi birini tanlash: obyekt kerak — instance; klass kerak — class; hech biri kerak emas — static.",
        ],
        example: `class Talaba:
    def __init__(self, ism, sinf):
        self.ism, self.sinf = ism, sinf

    @classmethod
    def matndan(cls, matn):
        ism, sinf = matn.split(";")
        return cls(ism, int(sinf))

    @staticmethod
    def otdimi(ball):
        return ball >= 56

t = Talaba.matndan("Ali;9")
print(t.ism, Talaba.otdimi(70))`,
        terms: ["@classmethod", "cls", "@staticmethod", "muqobil konstruktor"],
        homework: [
          "Sana klassi: Sana.matndan(\"13.12.2026\") class metodi va kabisami(yil) static metodi bilan.",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Maxsus metodlar: __str__, __repr__, __len__",
        goal: "obyektlarni print va len kabi funksiyalar bilan ishlaydigan qilish.",
        points: [
          "Maxsus (dunder) metodlar — ikki pastki chiziq bilan: __init__, __str__ ...",
          "__str__ — print(obj) va str(obj) uchun foydalanuvchiga chiroyli matn.",
          "__repr__ — dasturchi uchun aniq ko'rinish (konsolda, ro'yxat ichida).",
          "__len__ — len(obj) uchun son qaytaradi.",
        ],
        example: `class Savat:
    def __init__(self):
        self.mahsulotlar = []

    def qosh(self, nom):
        self.mahsulotlar.append(nom)

    def __len__(self):
        return len(self.mahsulotlar)

    def __str__(self):
        return f"Savatda: {', '.join(self.mahsulotlar)}"

s = Savat(); s.qosh("non"); s.qosh("sut")
print(s, len(s))`,
        terms: ["dunder", "__str__", "__repr__", "__len__"],
        homework: [
          "Kutubxona klassi: kitoblar ro'yxati, qo'shish metodi, __len__ (kitoblar soni) va __str__ (hamma kitoblar nomi).",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Maxsus metodlar: __add__, __eq__ va amaliyot",
        goal: "obyektlar uchun +, == kabi operatorlarni aniqlash.",
        points: [
          "__add__(self, other) — obj1 + obj2 uchun natija qaytaradi.",
          "__eq__(self, other) — obj1 == obj2 qanday tekshirilishini belgilaydi.",
          "__lt__ (<) aniqlansa, obyektlarni sorted() bilan tartiblash mumkin.",
          "Operator qayta yuklash (overloading) — o'z klasslaringizni sonlar kabi ishlatish.",
        ],
        example: `class Vektor:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __add__(self, other):
        return Vektor(self.x + other.x, self.y + other.y)

    def __eq__(self, other):
        return self.x == other.x and self.y == other.y

    def __str__(self):
        return f"({self.x}, {self.y})"

print(Vektor(1, 2) + Vektor(3, 4))      # (4, 6)
print(Vektor(1, 2) == Vektor(1, 2))     # True`,
        terms: ["__add__", "__eq__", "__lt__", "operator overloading"],
        homework: [
          "Pul klassi (so'm): __add__ (ikki summani qo'shish), __eq__, __lt__ va __str__ (\"15 000 so'm\" ko'rinishida). 3 ta obyektni sorted bilan tartiblang.",
        ],
        submit: SUBMIT_PY,
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Inkapsulyatsiya. Oraliq nazorat",
    practice: ["encap"],
    lessons: [
      {
        title: "Inkapsulyatsiya: private, protected, getter/setter, @property",
        goal: "obyekt ma'lumotlarini noto'g'ri o'zgartirishdan himoya qilish.",
        points: [
          "Inkapsulyatsiya — ma'lumotni yashirish va faqat metodlar orqali boshqarish.",
          "_nom — protected (kelishuv: «ichki, tegmang»); __nom — private: _Klass__nom ga aylanadi (name mangling).",
          "Getter — qiymatni o'qish; setter — tekshiruv bilan o'zgartirish.",
          "@property — metodni atribut kabi o'qish; @nom.setter — qiymat berishda tekshiruv.",
          "Balansni to'g'ridan-to'g'ri emas, kiritish()/yechish() orqali o'zgartirish — xatolarning oldini oladi.",
        ],
        example: `class Hisob:
    def __init__(self, balans=0):
        self.__balans = balans

    @property
    def balans(self):
        return self.__balans

    def yechish(self, summa):
        if summa > self.__balans:
            raise ValueError("Mablag' yetarli emas")
        self.__balans -= summa

h = Hisob(100000)
h.yechish(30000)
print(h.balans)        # 70000`,
        terms: ["inkapsulyatsiya", "private", "protected", "getter", "setter", "@property"],
        homework: [
          "Talaba klassi: __baho private atributi; @property baho va setter (faqat 2–5 oralig'ida qabul qilsin, aks holda ValueError).",
        ],
        submit: SUBMIT_PY,
      },
      {
        title: "Oraliq nazorat",
        goal: "chorak davomida o'rganilgan Python va OOP mavzulari bo'yicha bilimni tekshirish.",
        points: [
          "Nazorat qamrovi: turlar, operatorlar, shartlar, sikllar, satr/list/dict, funksiyalar, istisnolar, fayllar, klass va metodlar.",
          "Tayyorlanish: «Testlar» bo'limidagi «Imtihon sinovi»ni ishlang va xatolaringizni takrorlang.",
          "Kod savollarida natijani qadamma-qadam qog'ozda kuzating.",
        ],
        homework: [],
        quizSize: 25,
        practice: ["intro", "basics", "operators", "ifelse", "loops", "strings", "lists", "setdict", "functions", "errors", "oop", "classes", "methods", "encap"],
      },
    ],
  },
];

export const PY9_PLAN = buildPlan("py9", "9-sinf · Python Back-end", TOPICS);
