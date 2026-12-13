import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// 8-sinf · Computer Science Foundation — 1-chorak (36 mashg'ulot), qo'llanmaning "O'quv mavzu rejasi" bo'yicha.

const CH1 = "I bob. Kompyuter savodxonligi va arxitekturasi";
const CH2 = "II bob. Zamonaviy IT yo'nalishlari va raqamli infratuzilma";
const CH3 = "III bob. Algoritmlash, Flowgorithm va dasturlash asoslari";

const FLOWGORITHM = { title: "Flowgorithm — rasmiy sayt (yuklab olish)", url: "http://www.flowgorithm.org/download/" };

const TOPICS: TopicDraft[] = [
  // ─── I bob ───
  {
    chapter: CH1,
    topic: "Zamonaviy kompyuterlar va ularning arxitekturasi",
    practice: ["hardware"],
    lessons: [
      {
        title: "Zamonaviy kompyuterlar va ularning arxitekturasi",
        goal: "kompyuter turlarini, asosiy qismlarini va kompyuter qanday ishlashini tushunish.",
        points: [
          "Kompyuter turlari: stol kompyuteri (PC), noutbuk, planshet, smartfon, server, superkompyuter. Hammasi bir tamoyilda ishlaydi.",
          "Kompyuter ishlash tamoyili: kiritish → qayta ishlash (CPU) → saqlash → chiqarish.",
          "Protsessor (CPU) — kompyuterning «miyasi»: hisoblash va boshqarish amallarini bajaradi. Tezligi GHz da, yadrolar soni (4, 8, 16) bilan o'lchanadi.",
          "Tezkor xotira (RAM) — ishlayotgan dasturlar turadigan vaqtinchalik xotira. Kompyuter o'chsa, RAM tozalanadi. Hajmi GB da (8 GB, 16 GB).",
          "Doimiy xotira — HDD (aylanadigan disk, arzon, sekin) va SSD (mikrosxema, tez, chidamli). Fayllar o'chirilgandan keyin ham saqlanadi.",
          "Ona plata (motherboard) barcha qismlarni ulaydi; quvvat bloki (PSU) ularni tok bilan ta'minlaydi; videokarta (GPU) tasvirni chizadi.",
          "Texnik ko'rsatkichlar: CPU chastotasi va yadrolari, RAM hajmi, disk turi va hajmi, GPU. Kompyuter tanlashda shularga qaraladi.",
        ],
        terms: ["CPU", "RAM", "HDD", "SSD", "ona plata", "GPU", "GHz"],
        homework: [
          "Uydagi (yoki maktabdagi) kompyuterning xususiyatlarini toping: Windows'da «Sozlamalar → Tizim → Haqida» (About) bo'limini oching.",
          "Protsessor nomi va chastotasi, RAM hajmi, disk turi (HDD yoki SSD) va hajmini jadvalga yozing.",
          "Shu kompyuter o'qish, o'yin va video montaj uchun yetarlimi? 3–4 gap bilan asoslab yozing.",
        ],
        submit: "jadval va javobni matn ko'rinishida yoki «Haqida» oynasining skrinshoti bilan yuboring.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Operatsion tizimlar va Windows muhitida ishlash",
    practice: ["os"],
    lessons: [
      {
        title: "Operatsion tizimlar va Windows muhitida ishlash",
        goal: "operatsion tizim nima ekanini bilish va Windows'da erkin ishlashni o'rganish.",
        points: [
          "Operatsion tizim (OT) — kompyuter qurilmalarini va boshqa dasturlarni boshqaradigan asosiy dastur. OTsiz kompyuterdan foydalanib bo'lmaydi.",
          "Kompyuter OTlari: Windows, macOS, Linux. Mobil OTlar: Android, iOS. Linux — ochiq kodli va bepul, serverlarda eng ko'p ishlatiladi.",
          "Windows ish stoli: belgilar (ikonkalar), Vazifalar paneli (Taskbar), Start menyusi, bildirishnomalar maydoni.",
          "Oynalar bilan ishlash: yig'ish (_), kattalashtirish (□), yopish (✕); Win + ←/→ — oynani ekranning yarmiga joylash; Alt + Tab — oynalar orasida o'tish.",
          "Sozlamalar (Win + I): ekran, tovush, Wi-Fi, foydalanuvchilar, yangilanishlar. Boshqaruv paneli — eski, lekin hali ishlatiladigan sozlamalar oynasi.",
          "Dastur o'rnatish — rasmiy saytdan yoki Microsoft Store'dan; o'chirish — «Sozlamalar → Ilovalar».",
          "Vazifalar dispetcheri (Ctrl + Shift + Esc) — osilib qolgan dasturni yopish va CPU/RAM yuklamasini ko'rish.",
        ],
        terms: ["operatsion tizim", "Windows", "Linux", "Android", "Taskbar", "Task Manager"],
        homework: [
          "Windows'da Vazifalar dispetcherini oching. Eng ko'p RAM ishlatayotgan 3 ta dasturni yozing.",
          "Sozlamalarda ekran fonini va mavzusini (yorug'/qorong'i) o'zgartiring.",
          "Windows, macOS va Linux'ni taqqoslang: kim ishlab chiqargan, pullik yoki bepul, qayerda ko'proq ishlatiladi (jadval).",
        ],
        submit: "jadval va Vazifalar dispetcheri skrinshotini yuboring.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Axborot o'lchov birliklari va fayl turlari. Fayl va papkalar, tezkor tugmalar",
    practice: ["files"],
    lessons: [
      {
        title: "Axborot o'lchov birliklari, fayl turlari va tezkor tugmalar",
        goal: "axborot birliklarini o'girish, fayl turlarini ajratish va fayllar bilan tezkor tugmalarda ishlash.",
        points: [
          "Eng kichik birlik — bit (0 yoki 1). 1 bayt = 8 bit.",
          "1 KB = 1024 bayt, 1 MB = 1024 KB, 1 GB = 1024 MB, 1 TB = 1024 GB. Kattadan kichikka — ×1024, kichikdan kattaga — ÷1024.",
          "Fayl — nomlangan ma'lumot to'plami. Kengaytma turini bildiradi: .docx, .xlsx, .pptx, .pdf, .txt, .jpg/.png, .mp3, .mp4, .exe, .zip.",
          "Papka (yig'ma jild) fayllarni tartiblaydi. Yaratish: o'ng tugma → Yaratish → Papka yoki Ctrl + Shift + N.",
          "Nusxalash Ctrl + C, kesish Ctrl + X, qo'yish Ctrl + V, bekor qilish Ctrl + Z, hammasini belgilash Ctrl + A.",
          "F2 — nomini o'zgartirish; Delete — Korzinaga; Shift + Delete — butunlay o'chirish. Korzinadan «Qayta tiklash» (Restore) bilan qaytariladi.",
        ],
        example: "3 GB = 3 × 1024 = 3072 MB\n2048 KB = 2048 ÷ 1024 = 2 MB\n4 bayt = 4 × 8 = 32 bit",
        terms: ["bit", "bayt", "KB", "MB", "GB", "TB", "kengaytma", "papka"],
        homework: [
          "O'giring: 5 GB → MB; 4096 MB → GB; 3 bayt → bit; 2 TB → GB.",
          "Ish stolida «Maktab» papkasini, ichida «Matematika», «Ona tili», «Informatika» papkalarini yarating — faqat tezkor tugmalar bilan.",
          "Har bir papkaga bitta fayl joylang va kengaytmasini yozing (.docx, .jpg, .pdf ...).",
        ],
        submit: "hisob-kitoblar va papkalar tuzilmasining skrinshoti.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Kompyuterning asosiy va qo'shimcha qurilmalari",
    practice: ["hardware"],
    lessons: [
      {
        title: "Kompyuterning asosiy va qo'shimcha qurilmalari",
        goal: "kiritish, chiqarish va saqlash qurilmalarini ajratish va ularni xavfsiz ulash.",
        points: [
          "Asosiy qurilmalar: tizim bloki, monitor, klaviatura, sichqoncha. Noutbukda ular bitta korpusda.",
          "Tizim bloki ichida: protsessor, RAM, ona plata, HDD/SSD, quvvat bloki, sovutgich (kuler).",
          "Kiritish qurilmalari: klaviatura, sichqoncha, skaner, mikrofon, veb-kamera, sensorli ekran.",
          "Chiqarish qurilmalari: monitor, printer, kolonka, quloqchin, proyektor.",
          "Saqlash qurilmalari: HDD, SSD, fleshka, xotira kartasi, tashqi disk.",
          "Ulash portlari: USB (USB-C), HDMI (monitor/proyektor), audio 3.5 mm, Ethernet (tarmoq).",
          "Xavfsizlik: fleshkani «Xavfsiz chiqarish» bilan uzish, nam qo'l bilan tegmaslik, tizim blokini changdan tozalash.",
        ],
        terms: ["kiritish qurilmasi", "chiqarish qurilmasi", "USB", "HDMI", "port"],
        homework: [
          "Uydagi barcha raqamli qurilmalarni (kamida 8 ta) uch guruhga ajrating: kiritish, chiqarish, saqlash. Ham kiritish, ham chiqarish qiladigan qurilma bormi?",
          "Kompyuter yoki noutbukdagi portlarni sanang va har birining nomini yozing.",
        ],
        submit: "jadvalni matn yoki rasm ko'rinishida yuboring.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Internet, brauzerlar va elektron pochta bilan ishlash",
    practice: ["internet"],
    lessons: [
      {
        title: "Internet, brauzerlar va elektron pochta",
        goal: "brauzer va qidiruv tizimidan samarali foydalanish, elektron xat yozish va fayl biriktirish.",
        points: [
          "Internet — butun dunyo kompyuter tarmoqlarining tarmog'i. Xizmatlari: veb-saytlar, pochta, messenjerlar, bulut, video.",
          "Brauzer — saytlarni ochadigan dastur: Chrome, Edge, Firefox, Safari. Qidiruv tizimi — sayt: Google, Yandex, Bing.",
          "Qidiruv sirlari: \"qo'shtirnoq\" — aniq ibora; minus (-) — so'zni chiqarib tashlash; site:uz — faqat .uz saytlardan; filetype:pdf — faqat PDF.",
          "Pochta manzili: login@domen (ali@gmail.com). @ — «at».",
          "Xat qismlari: Kimga (To), Nusxa (CC), Yashirin nusxa (BCC), Mavzu, Matn, Ilova (fayl).",
          "Xavfsizlik: notanish xatdagi havola va ilovalarni ochmang; manzil to'g'riligini va https qulfini tekshiring.",
        ],
        terms: ["brauzer", "qidiruv tizimi", "URL", "e-mail", "CC", "BCC", "ilova"],
        homework: [
          "Qidiruv operatorlaridan foydalanib 3 ta so'rov yozing va natijasini tekshiring (masalan: \"Muhammad al-Xorazmiy\" site:uz).",
          "Mentorga yoki o'zingizga elektron xat yozing: mavzu, salomlashuv, 3–4 gap matn va biriktirilgan rasm bilan.",
        ],
        submit: "so'rovlar ro'yxati va yuborilgan xat skrinshoti.",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Kompyuter xavfsizligi va antivirus dasturlari",
    practice: ["malware"],
    lessons: [
      {
        title: "Kompyuter xavfsizligi va antivirus dasturlari",
        goal: "zararli dastur turlarini bilish va kompyuterni ulardan himoya qilish.",
        points: [
          "Virus — boshqa fayllarga yopishib, o'zidan nusxa ko'paytiradi. Chuvalchang (worm) — tarmoq orqali o'zi tarqaladi.",
          "Troyan — foydali dastur qiyofasidagi zararli dastur. Spyware — josuslik qiladi. Ransomware — fayllarni shifrlab, pul talab qiladi.",
          "Antivirus — zararli dasturlarni aniqlaydi, karantinga oladi va o'chiradi. Bazasi muntazam yangilanishi shart.",
          "Misollar: Microsoft Defender (Windows ichida bepul), Kaspersky, ESET NOD32, Avast.",
          "Kuchli parol va 2FA akkauntni o'g'irlanishdan saqlaydi.",
          "Qoidalar: dasturni faqat rasmiy saytdan yuklang; fleshkani tekshiring; OT va dasturlarni yangilab turing; muhim fayllarning zaxira nusxasini oling.",
        ],
        terms: ["virus", "troyan", "spyware", "ransomware", "antivirus", "karantin", "2FA"],
        homework: [
          "Microsoft Defender'da (Windows xavfsizligi) «Tezkor tekshiruv»ni ishga tushiring va natijani yozing.",
          "Zararli dasturlarning 4 turi uchun jadval tuzing: nima qiladi, qanday tarqaladi, qanday himoyalanish mumkin.",
        ],
        submit: "jadval va tekshiruv natijasi skrinshoti.",
      },
    ],
  },
  // ─── II bob ───
  {
    chapter: CH2,
    topic: "Klaviaturada tez va to'g'ri yozish ko'nikmalari",
    practice: ["typing"],
    lessons: [
      {
        title: "Klaviaturada tez va to'g'ri yozish",
        goal: "10 barmoq usulini (touch typing) o'rganish va yozish tezligini o'lchash.",
        points: [
          "Klaviatura guruhlari: harf-raqam, funksional (F1–F12), boshqaruv (Ctrl, Alt, Shift, Win), yo'nalish (strelkalar), raqamli blok (Numpad).",
          "To'g'ri o'tirish: orqa tik, ko'zdan ekrangacha 50–70 sm, bilaklar osilmagan, oyoqlar polda.",
          "Asosiy qator (home row): chap qo'l A S D F, o'ng qo'l J K L ; — F va J dagi bo'rtiq barmoqni qaytaradi.",
          "Har bir barmoq o'z tugmalariga javob beradi; bosh barmoqlar — Probel (Space).",
          "Tezlik WPM (daqiqasiga so'z) bilan o'lchanadi. Avval aniqlik, keyin tezlik!",
          "Tezkor tuzatish: Backspace — chapdagi belgi, Delete — o'ngdagi belgi, Ctrl + Backspace — butun so'z.",
        ],
        terms: ["touch typing", "home row", "WPM", "aniqlik"],
        links: [
          { title: "Monkeytype — yozish tezligini o'lchash", url: "https://monkeytype.com" },
          { title: "Keybr — barmoqlarni mashq qildirish", url: "https://www.keybr.com" },
        ],
        homework: [
          "Har kuni kamida 15 daqiqa keybr.com yoki monkeytype.com'da mashq qiling (5 kun).",
          "Birinchi va beshinchi kungi tezlik (WPM) va aniqlik (%) natijalarini yozing.",
        ],
        submit: "1- va 5-kun natijalari skrinshotlari.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Raqamli savodxonlik va raqamli madaniyat",
    practice: ["digital"],
    lessons: [
      {
        title: "Raqamli savodxonlik va raqamli madaniyat",
        goal: "internetda mas'uliyatli, odobli va xavfsiz harakat qilishni o'rganish.",
        points: [
          "Raqamli savodxonlik — raqamli texnologiyalardan to'g'ri, samarali va xavfsiz foydalana olish.",
          "Raqamli iz — internetda qoldirgan barcha izlaringiz (post, izoh, rasm, qidiruv). U uzoq saqlanadi va o'chirish qiyin.",
          "Netiket — internetdagi muloqot odobi: hurmat, KATTA HARF bilan «baqirmaslik», spam va haqoratdan saqlanish.",
          "Shaxsiy ma'lumot: manzil, telefon, pasport, karta raqami — ularni ochiq joylamang.",
          "Feykni aniqlash: manba kim? sana qachon? boshqa ishonchli saytlarda ham bormi? sarlavha haddan tashqari shov-shuvlimi?",
          "Raqamli texnologiyalar ta'limda (onlayn kurslar), ishda (masofaviy ish) va hayotda (davlat xizmatlari) vaqt tejaydi.",
        ],
        terms: ["raqamli iz", "netiket", "feyk", "shaxsiy ma'lumot"],
        homework: [
          "Internetdan bitta shubhali yangilikni toping va uni 4 savol bo'yicha tekshiring (manba, sana, boshqa saytlar, sarlavha).",
          "O'zingiz uchun «Internetdagi 5 qoidam» ro'yxatini yozing.",
        ],
        submit: "tekshiruv natijasi va qoidalaringiz.",
        // Shaxsiy ma'lumot va onlayn xavfsizlik savollari ham shu darsga tegishli
        practice: ["digital", "cyber"],
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Raqamli transformatsiya tushunchasi",
    practice: ["digital"],
    lessons: [
      {
        title: "Raqamli transformatsiya",
        goal: "raqamli transformatsiya nima ekanini va uning ta'lim, biznes, davlat xizmatlaridagi o'rnini tushunish.",
        points: [
          "Raqamli transformatsiya — ish jarayonlarini raqamli texnologiyalar asosida qayta qurish (faqat kompyuter sotib olish emas!).",
          "Davlat xizmatlari: my.gov.uz (ariza, ma'lumotnoma), elektron navbat, onlayn to'lovlar.",
          "Ta'lim: elektron kundalik, onlayn darslar, platformalar (masalan, ITXiva).",
          "Biznes: onlayn do'kon, yetkazib berish ilovalari, avtomatlashtirilgan hisobot.",
          "Elektron hujjat aylanishi — qog'ozsiz, elektron imzo bilan tasdiqlanadigan hujjatlar.",
          "Afzalliklari: tezkorlik, qulaylik, samaradorlik, shaffoflik. Xavflari: kiberhujumlar, ma'lumot sizishi — shuning uchun xavfsizlik muhim.",
        ],
        terms: ["raqamli transformatsiya", "my.gov.uz", "elektron imzo", "avtomatlashtirish"],
        homework: [
          "Oilangiz yoki mahallangizdagi bitta jarayonni tanlang (masalan, kommunal to'lov). Oldin qanday edi va hozir raqamli usulda qanday?",
          "Maktabingizda yana nimani raqamlashtirish mumkin? 3 ta g'oya yozing.",
        ],
        submit: "matn ko'rinishida.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Internet qanday ishlaydi? IP, hosting, domen, DNS, brauzer, HTTP/HTTPS",
    practice: ["web"],
    lessons: [
      {
        title: "Internet qanday ishlaydi: IP, domen, DNS, hosting, HTTP/HTTPS",
        goal: "sayt ochilganda «ichkarida» nima bo'lishini bosqichma-bosqich tushunish.",
        points: [
          "IP-manzil — tarmoqdagi qurilmaning raqamli manzili. IPv4: 4 ta 0–255 oralig'idagi son (192.168.1.1).",
          "Domen — saytning odam eslab qoladigan nomi (itxiva.uz). .uz — O'zbekiston milliy domeni; .com, .org — xalqaro.",
          "DNS — domenni IP-manzilga aylantiradi («internetning telefon kitobi»).",
          "Hosting — sayt fayllari saqlanadigan va doim ishlab turadigan server xizmati.",
          "HTTP — sahifa uzatish protokoli; HTTPS — shifrlangan, xavfsiz varianti (manzil qatorida qulf belgisi).",
          "Sahifa ochilishi: URL yoziladi → DNS so'rov → IP topiladi → serverga HTTP(S) so'rov → javob (HTML, CSS, rasm) → brauzer chizadi.",
        ],
        example: "https://www.itxiva.uz/lessons\nhttps — protokol · www.itxiva.uz — domen · /lessons — sahifa yo'li",
        terms: ["IP", "domen", "DNS", "hosting", "server", "HTTP", "HTTPS", "URL"],
        homework: [
          "Buyruq satrida (Win + R → cmd) «ping google.com» buyrug'ini bajaring va javob bergan IP-manzilni yozing.",
          "3 ta sayt manzilini qismlarga ajrating: protokol, domen, sahifa yo'li.",
          "Sayt ochilish bosqichlarini o'z so'zlaringiz bilan rasm yoki sxema qilib chizing.",
        ],
        submit: "skrinshot va sxema rasmi.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Bulutli xizmatlar va onlayn hamkorlik vositalari",
    practice: ["cloud"],
    lessons: [
      {
        title: "Bulutli xizmatlar: Google Drive, OneDrive, Dropbox",
        goal: "bulutli saqlash nima ekanini bilish va fayllarni bulutga yuklab, ulashishni o'rganish.",
        points: [
          "Bulutli xizmat — fayl va dasturlar internetdagi serverlarda saqlanadi va istalgan qurilmadan ochiladi.",
          "Bulutli saqlash: Google Drive (15 GB bepul), OneDrive (Microsoft), Dropbox.",
          "Afzalliklari: fayl yo'qolmaydi, telefon va kompyuterda bir xil, avtomatik saqlash va zaxira.",
          "Fayl yuklash: «Yangi → Fayl yuklash» yoki faylni brauzer oynasiga sudrab tashlash.",
          "Ulashish huquqlari: Ko'ruvchi (Viewer), Izoh qoldiruvchi (Commenter), Muharrir (Editor). «Havolaga ega hamma» — ehtiyot bo'ling!",
        ],
        terms: ["bulut", "Google Drive", "OneDrive", "ulashish", "ruxsat"],
        links: [{ title: "Google Drive", url: "https://drive.google.com" }],
        homework: [
          "Google Drive'da «Informatika 8» papkasini yarating va unga 3 ta fayl yuklang.",
          "Papkani mentorga «Ko'ruvchi» huquqi bilan ulashing.",
        ],
        submit: "papka havolasi.",
      },
      {
        title: "Onlayn hujjatlar: Google Docs, Sheets, Slides va Microsoft 365",
        goal: "onlayn hujjat, jadval va taqdimot yaratish hamda ularda birga ishlash.",
        points: [
          "Google Docs — matn, Google Sheets — jadval, Google Slides — taqdimot. Microsoft 365'da — Word, Excel, PowerPoint online.",
          "Hujjat avtomatik saqlanadi — «Saqlash» tugmasi kerak emas.",
          "Bir vaqtda bir nechta odam ishlay oladi: har kimning kursori o'z rangida ko'rinadi.",
          "Izoh (Comment) qoldirish: matnni belgilab → Ctrl + Alt + M. Taklif rejimi (Suggesting) — o'zgarishlar tasdiqlanguncha alohida ko'rinadi.",
          "Versiyalar tarixi (Fayl → Versiyalar tarixi) — avvalgi holatga qaytish mumkin.",
          "Eksport: Fayl → Yuklab olish → .docx, .pdf, .xlsx, .pptx.",
        ],
        terms: ["Google Docs", "Sheets", "Slides", "izoh", "versiyalar tarixi"],
        homework: [
          "Google Sheets'da haftalik dars jadvalingizni tuzing (kunlar ustunda, darslar qatorda).",
          "Google Slides'da «Mening sevimli kasbim» mavzusida 4–5 slayd taqdimot tayyorlang.",
        ],
        submit: "ikkala faylning havolasi (ko'rish ruxsati bilan).",
      },
      {
        title: "Onlayn hamkorlik va vazifalarni boshqarish: Trello, Google Tasks, Microsoft To Do",
        goal: "jamoaviy loyihada vazifalarni taqsimlash va kuzatib borishni o'rganish.",
        points: [
          "Vazifalarni boshqarish vositalari: Trello (kanban doska), Google Tasks, Microsoft To Do.",
          "Kanban doska ustunlari: «Qilinadi» (To Do) → «Jarayonda» (Doing) → «Tayyor» (Done). Kartochka — bitta vazifa.",
          "Kartochkaga: mas'ul shaxs, muddat, belgi (label), ichki ro'yxat (checklist) qo'shiladi.",
          "Jamoada ishlash: vazifani aniq yozing, muddatni belgilang, holatni o'z vaqtida yangilang.",
          "Hamkorlik = bulutli hujjat + vazifalar doskasi + muloqot (chat).",
        ],
        terms: ["kanban", "Trello", "vazifa", "muddat", "jamoa"],
        links: [{ title: "Trello", url: "https://trello.com" }],
        homework: [
          "3–4 kishilik jamoa bo'lib, Trello'da «Sinf tadbiri» doskasini yarating: kamida 8 ta kartochka, har biriga mas'ul va muddat.",
          "Har kim kamida bitta kartochkani «Tayyor» ustuniga o'tkazsin.",
        ],
        submit: "doska skrinshoti (jamoa a'zolari ismi bilan).",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Git va GitHub bilan tanishuv",
    practice: ["git"],
    lessons: [
      {
        title: "Git va GitHub: versiyalarni boshqarish tizimi",
        goal: "versiyalarni boshqarish nima uchun kerakligini tushunish, Git va GitHub farqini bilish.",
        points: [
          "Version Control (VCS) — fayl o'zgarishlari tarixini saqlaydigan tizim: istalgan vaqtda avvalgi holatga qaytish mumkin.",
          "Git — eng mashhur VCS, kompyuterda ishlaydi. GitHub — Git loyihalarini internetda saqlash va hamkorlik qilish sayti.",
          "Repository (repo) — loyiha papkasi va uning butun tarixi.",
          "Commit — loyihaning «saqlash nuqtasi» (izoh bilan: nima o'zgardi).",
          "Branch (tarmoq) — asosiy koddan ajralgan alohida ish yo'nalishi; asosiy tarmoq — main.",
          "README.md — loyiha haqida tavsif fayli (Markdown).",
        ],
        terms: ["VCS", "Git", "GitHub", "repository", "commit", "branch", "README"],
        links: [
          { title: "GitHub", url: "https://github.com" },
          { title: "Git — rasmiy sayt (yuklab olish)", url: "https://git-scm.com/downloads" },
        ],
        homework: [
          "GitHub'da akkaunt yarating (maktab yoki shaxsiy pochta bilan, kuchli parol + 2FA).",
          "Profilingizga ism, rasm va qisqa bio qo'shing.",
        ],
        submit: "GitHub profilingiz havolasi.",
      },
      {
        title: "GitHub'da repository va README bilan ishlash",
        goal: "GitHub'da repository yaratish, fayl yuklash va README yozish.",
        points: [
          "Yangi repo: «New repository» → nom → Public/Private → «Add a README file».",
          "Fayl yuklash: «Add file → Upload files» → fayllarni tashlash → commit xabarini yozish.",
          "README.md'da Markdown: # Sarlavha, ## Kichik sarlavha, **qalin**, - ro'yxat, [havola](url).",
          "Har bir o'zgarish commit sifatida tarixda qoladi: «Commits» bo'limida kim, qachon, nima o'zgartirgani ko'rinadi.",
          "Public repo'ni hamma ko'radi — parol va shaxsiy ma'lumotni yuklamang!",
        ],
        example: "# Mening loyiham\n\nBu repo'da 8-sinf informatika ishlarim saqlanadi.\n\n## Tarkibi\n- Algoritmlar\n- Taqdimotlar",
        terms: ["New repository", "Upload", "Markdown", "commit tarixi"],
        homework: [
          "«informatika-8» nomli public repo yarating, README.md'ga o'zingiz va loyiha haqida kamida 5 qator yozing.",
          "Repo'ga 2 ta fayl yuklang (masalan, oldingi uyga vazifalaringiz).",
        ],
        submit: "repo havolasi.",
      },
      {
        title: "Git asosiy buyruqlari: init, add, commit, status, log",
        goal: "kompyuterda Git bilan loyiha tarixini yuritish.",
        points: [
          "Birinchi sozlash: git config --global user.name \"Ism\" va git config --global user.email \"pochta\".",
          "git init — papkada yangi repo yaratadi (yashirin .git papka paydo bo'ladi).",
          "git status — qaysi fayllar o'zgargan, qaysilari commitga tayyor.",
          "git add fayl (yoki git add .) — o'zgarishni commitga tayyorlash (staging).",
          "git commit -m \"izoh\" — saqlash nuqtasi yaratish.",
          "git log (yoki git log --oneline) — commitlar tarixi.",
        ],
        example: "mkdir loyiha\ncd loyiha\ngit init\necho \"Salom\" > salom.txt\ngit status\ngit add .\ngit commit -m \"Birinchi commit\"\ngit log --oneline",
        terms: ["git init", "git add", "git commit", "git status", "git log", "staging"],
        homework: [
          "Kompyuterga Git o'rnating va user.name/user.email sozlang.",
          "Yangi papkada repo yarating, fayl qo'shib, kamida 3 ta commit qiling (har birida fayl o'zgarsin).",
        ],
        submit: "«git log --oneline» natijasining skrinshoti.",
      },
      {
        title: "Git buyruqlari: clone, push, pull — loyihani GitHub'ga joylash",
        goal: "kompyuterdagi repo'ni GitHub bilan bog'lash va o'zgarishlarni almashish.",
        points: [
          "git clone URL — GitHub'dagi repo'dan kompyuterga nusxa olish.",
          "git remote add origin URL — mahalliy repo'ni GitHub'dagi repo bilan bog'lash.",
          "git push — commitlarni GitHub'ga yuborish (birinchi marta: git push -u origin main).",
          "git pull — GitHub'dagi yangi o'zgarishlarni kompyuterga olish.",
          "Ish tartibi: pull → o'zgartirish → add → commit → push.",
          "Branch: git branch yangi, git switch yangi — alohida tarmoqda ishlash.",
        ],
        example: "git clone https://github.com/login/informatika-8.git\ncd informatika-8\n# fayl o'zgartiriladi\ngit add .\ngit commit -m \"README yangilandi\"\ngit push",
        terms: ["git clone", "git push", "git pull", "remote", "origin"],
        homework: [
          "O'z «informatika-8» repo'ingizni clone qiling, README'ga yangi bo'lim qo'shib push qiling.",
          "GitHub sahifasida yangi commit paydo bo'lganini tekshiring.",
        ],
        submit: "repo havolasi va push qilingan commit nomi.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Zamonaviy IT yo'nalishlari: Web, Mobile, Data Science, AI, DevOps, Cybersecurity",
    practice: ["itfields"],
    lessons: [
      {
        title: "Zamonaviy IT yo'nalishlari",
        goal: "IT sohasidagi asosiy kasblar bilan tanishish va o'zingizga mos yo'nalishni tanlash.",
        points: [
          "Web: Frontend (ko'rinadigan qism — HTML, CSS, JavaScript) va Backend (server, ma'lumotlar bazasi — Python, Node.js, PHP).",
          "Mobile: Android (Kotlin), iOS (Swift); Flutter va React Native — ikkalasiga bitta kod.",
          "Data Science — ma'lumotlarni tahlil qilish va xulosa chiqarish (Python, statistika, grafiklar).",
          "AI va Machine Learning — kompyuter ma'lumotlardan o'rganadi: tasvirni tanish, tarjima, chat-botlar.",
          "DevOps — dasturni avtomatik yig'ish, serverga joylash va kuzatish (Docker, CI/CD, bulut).",
          "Cybersecurity — tizimlar va ma'lumotlarni hujumlardan himoya qilish.",
          "UI/UX dizayn — ilovaning qulayligi va ko'rinishini loyihalash (Figma).",
        ],
        terms: ["frontend", "backend", "mobile", "data science", "AI", "DevOps", "cybersecurity"],
        homework: [
          "O'zingizga eng qiziq IT yo'nalishini tanlang. U haqida 3–4 slaydli taqdimot tayyorlang: nima qiladi, qaysi dasturlar/tillar, qayerda ishlaydi, nimadan boshlash kerak.",
        ],
        submit: "taqdimot havolasi yoki fayli.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Kiberxavfsizlik va shaxsiy ma'lumotlarni himoya qilish asoslari",
    practice: ["cyber"],
    lessons: [
      {
        title: "Kiberxavfsizlik va shaxsiy ma'lumotlarni himoya qilish",
        goal: "akkauntlarni himoya qilish va firibgarlik usullarini tanib olishni o'rganish.",
        points: [
          "Kuchli parol: kamida 12 belgi, katta va kichik harf, raqam, maxsus belgi; har akkauntga alohida parol. Parol menejeri yordam beradi.",
          "2FA (ikki bosqichli autentifikatsiya) — paroldan tashqari ikkinchi tasdiq: SMS kod, ilova kodi yoki kalit.",
          "Phishing — soxta sayt yoki xat orqali parol va karta ma'lumotlarini o'g'irlash. Manzilni harfma-harf tekshiring (g00gle.com ≠ google.com).",
          "Ijtimoiy muhandislik — odamni aldab maxfiy ma'lumot oldirish («bankdan qo'ng'iroq qilyapmiz, kodni ayting»).",
          "SMS kodni va parolni hech kimga aytmang — bank xodimi ham so'ramaydi.",
          "Ochiq Wi-Fi da muhim akkauntlarga kirmang; qurilma va dasturlarni yangilab turing; ekranni parol bilan qulflang.",
        ],
        terms: ["kuchli parol", "2FA", "phishing", "ijtimoiy muhandislik", "parol menejeri"],
        homework: [
          "Asosiy akkauntlaringizdan birida (Google, Telegram, Instagram) 2FA'ni yoqing.",
          "Oilangiz uchun «Firibgarlardan saqlanish — 5 qoida» eslatmasini tayyorlang va uyda tushuntiring.",
        ],
        submit: "eslatma matni (parol va kodlarni yubormang!).",
      },
    ],
  },
  // ─── III bob ───
  {
    chapter: CH3,
    topic: "Algoritm tushunchasi va algoritmik fikrlash",
    practice: ["algo"],
    lessons: [
      {
        title: "Algoritm tushunchasi va algoritmik fikrlash",
        goal: "algoritm nima ekanini, uning xossalari va turlarini bilish; masalani qadamlarga ajratish.",
        points: [
          "Algoritm — maqsadga erishish uchun bajariladigan amallarning aniq va tartibli ketma-ketligi.",
          "Kundalik misollar: choy damlash, retsept, yo'l ko'rsatish, telefon qulfini ochish.",
          "Xossalari: aniqlik (har qadam tushunarli), diskretlik (qadamlarga bo'lingan), natijaviylik (natijaga olib keladi), ommaviylik (turli ma'lumotlar uchun ishlaydi).",
          "Ifodalash usullari: so'z bilan, blok-sxema, psevdokod, dastur kodi.",
          "Turlari: chiziqli (ketma-ket), tarmoqlanuvchi (shartli), takrorlanuvchi (sikl).",
          "Algoritmik fikrlash — katta masalani kichik qadamlarga bo'lish (dekompozitsiya).",
        ],
        example: "Choy damlash algoritmi:\n1. Choynakka suv quy.\n2. Suvni qaynat.\n3. Choynakka choy sol.\n4. Qaynagan suvni quy.\n5. 5 daqiqa kut.\n6. Piyolaga quy.",
        terms: ["algoritm", "aniqlik", "diskretlik", "natijaviylik", "dekompozitsiya"],
        homework: [
          "3 ta kundalik ish uchun so'z bilan algoritm yozing (har biri kamida 6 qadam): maktabga tayyorlanish, telefon zaryadlash, tuxum qovurish.",
          "Har bir algoritmda qaysi qadamda shart (agar ... bo'lsa) yoki takrorlash borligini belgilang.",
        ],
        submit: "matn ko'rinishida.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithm interfeysi va blok-sxema elementlari bilan ishlash",
    practice: ["flow"],
    lessons: [
      {
        title: "Flowgorithm interfeysi va blok-sxema elementlari",
        goal: "Flowgorithm dasturini o'rnatish, bloklarni tanish va birinchi blok-sxemani ishga tushirish.",
        points: [
          "Flowgorithm — algoritmni blok-sxema ko'rinishida tuzib, darhol ishga tushiradigan bepul dastur.",
          "Oval — Boshlanish (Main) va Tugash (End).",
          "Parallelogramm — Input (kiritish) va Output (chiqarish).",
          "To'g'ri to'rtburchak — Assign (hisoblash, qiymat berish); Declare — o'zgaruvchini e'lon qilish.",
          "Romb — If (shart): «True» va «False» tarmoqlari. Sikl bloklari: While, For, Do.",
          "Blok qo'shish: strelka ustiga bosish → blok tanlash. Ishga tushirish — F5 yoki ▶ tugmasi; natija «Console» oynasida.",
          "Xatoni topish: qadam-baqadam ishga tushirish (F6) va «Variable Watch» oynasi.",
        ],
        example: "Main\n  Output \"Salom, dunyo!\"\nEnd",
        terms: ["blok-sxema", "Main/End", "Input", "Output", "Assign", "Declare", "If"],
        links: [FLOWGORITHM],
        homework: [
          "Flowgorithm'ni uyingizdagi kompyuterga o'rnating.",
          "Ekranga ismingiz, sinfingiz va sevimli faningizni 3 ta alohida Output bloki bilan chiqaradigan blok-sxema tuzing.",
        ],
        submit: ".fprg fayli yoki ekran skrinshoti.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithm orqali dasturlash tushunchalari: dastur, buyruq, kod va mantiq",
    practice: ["flow"],
    lessons: [
      {
        title: "Dastur, buyruq, kod va mantiq",
        goal: "dastur qanday tuzilishini va «kiritish → qayta ishlash → natija» mantiqini tushunish.",
        points: [
          "Dastur — kompyuter bajaradigan buyruqlar ketma-ketligi (algoritmning kompyuter tushunadigan ko'rinishi).",
          "Buyruq — bitta amal (chiqar, kirit, hisobla). Kod — buyruqlarning dasturlash tilida yozilishi.",
          "Dastur mantiqi: kiritish (Input) → qayta ishlash (Assign) → natijani chiqarish (Output).",
          "Flowgorithm blok-sxemani kodga o'gira oladi: «Tools → Source Code Viewer» — Python, C++, Java ko'rinishi.",
          "Bir xil algoritmni turli tillarda yozish mumkin — mantiq bir xil qoladi.",
        ],
        example: "Blok-sxema:          Python kodi:\nInput ism             ism = input()\nOutput \"Salom, \" & ism   print(\"Salom, \" + ism)",
        terms: ["dastur", "buyruq", "kod", "mantiq", "Source Code Viewer"],
        links: [FLOWGORITHM],
        homework: [
          "Foydalanuvchidan ismini va tug'ilgan yilini so'rab, «Salom, Ali! Siz 2012-yilda tug'ilgansiz» kabi xabar chiqaradigan blok-sxema tuzing.",
          "Source Code Viewer'da uning Python kodini ko'rib, daftarga ko'chirib yozing.",
        ],
        submit: ".fprg fayli va Python kodi.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda o'zgaruvchilar va ma'lumot turlari bilan ishlash",
    practice: ["vars"],
    lessons: [
      {
        title: "O'zgaruvchilar va ma'lumot turlari",
        goal: "o'zgaruvchi e'lon qilish, unga qiymat berish va to'g'ri turni tanlash.",
        points: [
          "O'zgaruvchi — nomlangan «quti»: unda qiymat saqlanadi va o'zgarishi mumkin.",
          "Turlari: Integer (butun son: 5, -12), Real (haqiqiy son: 3.14), String (matn: \"Ali\"), Boolean (true/false).",
          "Avval Declare bilan e'lon qilinadi, keyin Assign yoki Input bilan qiymat beriladi.",
          "Yangi qiymat berilsa, eskisi o'chadi: x = 5, keyin x = 8 → x endi 8.",
          "Nom qoidalari: harf bilan boshlanadi, bo'sh joysiz: yosh, umumiyBall, son1.",
          "Matnlarni & bilan qo'shish: \"Salom, \" & ism. Sonni matnga qo'shganda ham & ishlatiladi.",
        ],
        example: "Declare Integer a, b\nDeclare Integer yigindi\nInput a\nInput b\nAssign yigindi = a + b\nOutput \"Yig'indi: \" & yigindi",
        terms: ["o'zgaruvchi", "Declare", "Integer", "Real", "String", "Boolean"],
        links: [FLOWGORITHM],
        homework: [
          "Foydalanuvchidan ism (String), yosh (Integer), bo'y (Real) kiritib, hammasini bitta gapda chiqaradigan dastur tuzing.",
          "Quyidagilar qaysi turga mos: 25, 3.5, \"Toshkent\", true, -7, \"12\"? Javobni yozing.",
        ],
        submit: ".fprg fayli va javoblar.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda chiziqli algoritmlar yaratish",
    practice: ["linear"],
    lessons: [
      {
        title: "Chiziqli algoritmlar",
        goal: "formulalar asosida hisoblaydigan chiziqli algoritmlar tuzish.",
        points: [
          "Chiziqli algoritm — buyruqlar yuqoridan pastga bittadan, shartsiz va takrorlanmasdan bajariladi.",
          "Arifmetika: + − * / ; butun bo'linma qoldig'i — mod; daraja — ^.",
          "Amallar tartibi: avval qavs, keyin ^, keyin * / mod, keyin + −.",
          "To'g'ri to'rtburchak: yuza S = a * b, perimetr P = 2 * (a + b).",
          "O'rtacha qiymat = (a + b + c) / 3; foiz: son * p / 100.",
          "Ikki o'zgaruvchini almashtirish uchun yordamchi o'zgaruvchi: t = a, a = b, b = t.",
        ],
        example: "Declare Real a, b, s, p\nInput a\nInput b\nAssign s = a * b\nAssign p = 2 * (a + b)\nOutput \"Yuza: \" & s\nOutput \"Perimetr: \" & p",
        terms: ["chiziqli algoritm", "formula", "mod", "amallar tartibi"],
        links: [FLOWGORITHM],
        homework: [
          "Uchta baho kiritilganda o'rtacha bahoni hisoblaydigan dastur tuzing.",
          "Narx va chegirma foizi kiritilganda chegirmadan keyingi narxni chiqaradigan dastur tuzing.",
          "Har birini 2 xil qiymat bilan sinab, natijani yozing.",
        ],
        submit: "2 ta .fprg fayl va sinov natijalari.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda tarmoqlanuvchi algoritmlar va shartlar bilan ishlash",
    practice: ["branch"],
    lessons: [
      {
        title: "Tarmoqlanuvchi algoritmlar: If/Else va taqqoslash",
        goal: "shartga qarab turli yo'llardan birini tanlaydigan algoritm tuzish.",
        points: [
          "Tarmoqlanuvchi algoritm — shart rost (True) yoki yolg'on (False) bo'lishiga qarab turli amallar bajariladi.",
          "Flowgorithmda If bloki (romb): chapda False, o'ngda True tarmog'i.",
          "Taqqoslash: > < >= <= == (teng) != (teng emas).",
          "Juft son: son mod 2 == 0. Musbat son: son > 0.",
          "Chegaralarni tekshiring: «>= 18» va «> 18» natijasi 18 da farq qiladi.",
        ],
        example: "Input son\nIf son mod 2 == 0\n  True:  Output \"Juft\"\n  False: Output \"Toq\"",
        terms: ["If", "True/False", "taqqoslash operatori", "juft/toq"],
        links: [FLOWGORITHM],
        homework: [
          "Kiritilgan son musbat, manfiy yoki nol ekanini aniqlaydigan dastur tuzing.",
          "Ikki sondan kattasini chiqaradigan dastur tuzing. Sonlar teng bo'lsa — «Teng» deb chiqsin.",
        ],
        submit: "2 ta .fprg fayl.",
      },
      {
        title: "Murakkab shartlar: AND, OR, NOT va ichma-ich If",
        goal: "bir nechta shartni birlashtirish va bahoni aniqlash kabi masalalarni yechish.",
        points: [
          "AND (va) — ikkala shart ham rost bo'lsa rost. OR (yoki) — kamida bittasi rost bo'lsa rost. NOT — teskarisi.",
          "Oraliqni tekshirish: ball >= 0 AND ball <= 100.",
          "Ichma-ich shart — False tarmog'i ichida yana If: 5/4/3/2 baholarini ajratish.",
          "Shartlarni kattadan kichikka qarab tekshirish qulay: >= 86 → 5, >= 71 → 4, >= 56 → 3, aks holda 2.",
          "Noto'g'ri qiymatni (masalan, 120 ball) birinchi bo'lib tekshiring.",
        ],
        example: "Input ball\nIf ball < 0 OR ball > 100 → Output \"Noto'g'ri ball\"\nElse If ball >= 86 → \"5 (a'lo)\"\nElse If ball >= 71 → \"4 (yaxshi)\"\nElse If ball >= 56 → \"3 (qoniqarli)\"\nElse → \"2 (qoniqarsiz)\"",
        terms: ["AND", "OR", "NOT", "ichma-ich If", "oraliq"],
        links: [FLOWGORITHM],
        homework: [
          "Yil kiritilganda kabisa yil ekanini aniqlang: (yil mod 4 == 0 AND yil mod 100 != 0) OR yil mod 400 == 0.",
          "Yosh kiritilganda: 0–6 «bog'cha», 7–17 «maktab», 18–60 «kattalar», 60 dan katta «nafaqa» deb chiqaradigan dastur tuzing.",
        ],
        submit: "2 ta .fprg fayl.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda takrorlanuvchi algoritmlar va sikllar bilan ishlash",
    practice: ["loops"],
    lessons: [
      {
        title: "Takrorlanuvchi algoritmlar: For sikli",
        goal: "necha marta takrorlanishi ma'lum bo'lgan masalalarni For sikli bilan yechish.",
        points: [
          "Sikl — bir xil amallarni bir necha marta takrorlash.",
          "For — takrorlanish soni oldindan ma'lum: i = 1 dan N gacha (qadam 1 yoki boshqa).",
          "Yig'indi: oldin sum = 0, siklda sum = sum + i. Ko'paytma: oldin p = 1, siklda p = p * i.",
          "Hisoblagich: count = count + 1 (shart bajarilganda).",
          "Sikl ichidagi Output har aylanishda bajariladi; yakuniy natija sikldan keyin chiqariladi.",
        ],
        example: "Input n\nAssign sum = 0\nFor i = 1 to n\n  Assign sum = sum + i\nEnd For\nOutput \"Yig'indi: \" & sum",
        terms: ["sikl", "For", "hisoblagich", "yig'indi", "ko'paytma"],
        links: [FLOWGORITHM],
        homework: [
          "1 dan N gacha bo'lgan juft sonlarni chiqaradigan dastur tuzing.",
          "Kiritilgan sonning karra jadvalini (×1 dan ×10 gacha) chiqaring.",
          "N! (faktorial) ni hisoblang: 5! = 120.",
        ],
        submit: "3 ta .fprg fayl.",
      },
      {
        title: "While va Do sikllari, xatolarni tekshirish",
        goal: "shart asosida takrorlanadigan sikllar bilan ishlash va cheksiz sikldan saqlanish.",
        points: [
          "While — shart rost bo'lguncha takrorlanadi; shart avval tekshiriladi (bir marta ham bajarilmasligi mumkin).",
          "Do — tana avval bajariladi, keyin shart tekshiriladi (kamida 1 marta ishlaydi).",
          "Cheksiz sikl — shart hech qachon yolg'on bo'lmasa (masalan, hisoblagich o'zgarmasa). Flowgorithm'da to'xtatish — Stop tugmasi.",
          "Kiritishni tekshirish: noto'g'ri qiymat kiritilsa, qayta so'rash (While yoki Do bilan).",
          "Sikl tanlash: soni ma'lum — For; shartga bog'liq — While/Do.",
        ],
        example: "Input son\nWhile son <= 0\n  Output \"Musbat son kiriting!\"\n  Input son\nEnd While\nOutput \"Rahmat: \" & son",
        terms: ["While", "Do", "cheksiz sikl", "kiritishni tekshirish"],
        links: [FLOWGORITHM],
        homework: [
          "«Sonni top» o'yini: kompyuter sonni biladi (masalan, 37), foydalanuvchi topguncha so'raydi va «katta»/«kichik» deb yordam beradi.",
          "Foydalanuvchi 0 kiritguncha sonlarni qabul qilib, ularning yig'indisini chiqaring.",
        ],
        submit: "2 ta .fprg fayl.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda «Kalkulyator» loyihasini yaratish",
    practice: ["projects", "branch"],
    lessons: [
      {
        title: "«Kalkulyator» loyihasi: rejalashtirish va amallar",
        goal: "kalkulyator mantig'ini rejalashtirish va to'rt amalni bajaradigan dastur tuzish.",
        points: [
          "Loyiha bosqichlari: maqsad → kiritiladigan ma'lumotlar → amallar → natija → sinov.",
          "Kiritiladi: son1 (Real), amal (String: \"+\", \"-\", \"*\", \"/\"), son2 (Real).",
          "If zanjiri bilan amal tanlanadi: amal == \"+\" → natija = son1 + son2 va hokazo.",
          "Noma'lum amal kiritilsa — «Bunday amal yo'q» xabari.",
          "Avval blok-sxemani qog'ozda chizib, keyin Flowgorithm'da yig'ish qulay.",
        ],
        terms: ["loyiha", "rejalashtirish", "If zanjiri", "String taqqoslash"],
        links: [FLOWGORITHM],
        homework: [
          "Kalkulyatorning blok-sxemasini Flowgorithm'da to'liq yig'ing (4 ta amal + noma'lum amal xabari).",
        ],
        submit: ".fprg fayl.",
      },
      {
        title: "«Kalkulyator» loyihasi: nolga bo'lish va sinov",
        goal: "kalkulyatorni xatolarga chidamli qilish va to'liq sinovdan o'tkazish.",
        points: [
          "Nolga bo'lish mumkin emas: amal == \"/\" AND son2 == 0 bo'lsa — «Nolga bo'lib bo'lmaydi!» xabari.",
          "Qo'shimcha amallar: daraja (^), qoldiq (mod), foiz.",
          "Do sikli bilan kalkulyatorni qayta-qayta ishlatish: «Yana hisoblaysizmi? (ha/yo'q)».",
          "Sinov jadvali: kiritilgan qiymatlar → kutilgan natija → haqiqiy natija → to'g'rimi?",
          "Chegaraviy holatlar: 0, manfiy son, kasr son, juda katta son.",
        ],
        terms: ["nolga bo'lish", "sinov (test)", "chegaraviy holat", "Do sikli"],
        links: [FLOWGORITHM],
        homework: [
          "Kalkulyatoringizga nolga bo'lish tekshiruvi va «Yana hisoblaysizmi?» siklini qo'shing.",
          "Kamida 6 qatorli sinov jadvalini to'ldiring.",
        ],
        submit: ".fprg fayl va sinov jadvali.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda «Talaba baholash tizimi» loyihasini yaratish",
    practice: ["projects", "branch"],
    lessons: [
      {
        title: "«Talaba baholash tizimi»: ballarni hisoblash",
        goal: "davomat, uyga vazifa, amaliy ish va test ballaridan umumiy natijani hisoblash.",
        points: [
          "Mezonlar: davomat (max 10), uyga vazifa (max 20), amaliy ish (max 30), test (max 40) — jami 100.",
          "Har bir ball kiritiladi va yig'iladi: jami = davomat + vazifa + amaliy + test.",
          "Foiz = jami / maxJami * 100 (maxJami boshqacha bo'lsa ham to'g'ri ishlaydi).",
          "O'zgaruvchilarga tushunarli nom bering: davomat, uyVazifa, amaliyIsh, testBall.",
        ],
        example: "Assign jami = davomat + uyVazifa + amaliyIsh + testBall\nAssign foiz = jami / 100 * 100\nOutput \"Umumiy ball: \" & jami & \" (\" & foiz & \"%)\"",
        terms: ["mezon", "umumiy ball", "foiz"],
        links: [FLOWGORITHM],
        homework: [
          "Talaba ismi va 4 ta ballni kiritib, umumiy ball va foizni chiqaradigan dastur tuzing.",
        ],
        submit: ".fprg fayl.",
      },
      {
        title: "«Talaba baholash tizimi»: baho va tekshiruvlar",
        goal: "If zanjiri bilan bahoni aniqlash va noto'g'ri ball kiritilishining oldini olish.",
        points: [
          "Baho: 86–100 «a'lo», 71–85 «yaxshi», 56–70 «qoniqarli», 0–55 «qoniqarsiz».",
          "Har bir ball o'z chegarasida bo'lishi kerak: davomat 0–10 va hokazo. Noto'g'ri bo'lsa — qayta so'rash (While).",
          "Kengaytirish: bir nechta talaba uchun For sikli va guruhning o'rtacha bali.",
          "Sinov: 100, 86, 85, 56, 55, 0 va noto'g'ri qiymatlar (−5, 120).",
        ],
        terms: ["If zanjiri", "chegaralar", "validatsiya", "o'rtacha"],
        links: [FLOWGORITHM],
        homework: [
          "Dasturingizga baho chiqarish va har bir ball uchun chegarani tekshirishni qo'shing.",
          "Qo'shimcha (ixtiyoriy): 3 ta talabani For siklida kiritib, eng yuqori ball olganini chiqaring.",
        ],
        submit: ".fprg fayl.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda «Mini bankomat tizimi» loyihasini yaratish",
    practice: ["projects", "loops"],
    lessons: [
      {
        title: "«Mini bankomat»: menyu va balans",
        goal: "balans bilan ishlaydigan menyuli dasturni rejalashtirish va tuzish.",
        points: [
          "O'zgaruvchilar: balans (Real, boshlang'ich qiymat, masalan 500000), tanlov (Integer), summa (Real).",
          "Menyu: 1 — balansni ko'rish, 2 — pul yechish, 3 — pul kiritish, 0 — chiqish.",
          "Tanlov If zanjiri bilan tekshiriladi; har bir tarmoq o'z ishini bajaradi.",
          "Pul kiritish: balans = balans + summa. Pul yechish: balans = balans − summa.",
        ],
        example: "Output \"1 - Balans | 2 - Yechish | 3 - Kiritish | 0 - Chiqish\"\nInput tanlov\nIf tanlov == 1 → Output \"Balans: \" & balans",
        terms: ["menyu", "balans", "tanlov"],
        links: [FLOWGORITHM],
        homework: ["Bankomat menyusini va 3 ta amalni (siklsiz, bitta tanlov uchun) yig'ing."],
        submit: ".fprg fayl.",
      },
      {
        title: "«Mini bankomat»: sikl va xatolarni tekshirish",
        goal: "menyuni sikl bilan qayta ko'rsatish va yetarli balansni tekshirish.",
        points: [
          "Menyu Do (yoki While) siklida: tanlov != 0 bo'lguncha qayta ko'rsatiladi.",
          "Yechishdan oldin: summa <= balans bo'lmasa — «Mablag' yetarli emas».",
          "Summa musbat bo'lishi shart: summa <= 0 bo'lsa — «Noto'g'ri summa».",
          "Menyuda yo'q raqam kiritilsa — «Bunday bo'lim yo'q».",
          "Sinov: balansdan ko'p yechish, manfiy summa, 0 va noma'lum tanlov.",
        ],
        terms: ["Do sikli", "yetarli balans", "xatolarni tekshirish"],
        links: [FLOWGORITHM],
        homework: [
          "Bankomatni sikl bilan to'liq ishlaydigan qiling va barcha tekshiruvlarni qo'shing.",
          "Kamida 5 ta sinov holatini yozing.",
        ],
        submit: ".fprg fayl va sinovlar.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Flowgorithmda «Login va parol tekshirish tizimi» loyihasini yaratish",
    practice: ["projects", "loops"],
    lessons: [
      {
        title: "«Login va parol tekshirish tizimi»",
        goal: "login-parolni tekshiradigan va urinishlarni sanaydigan tizim yaratish.",
        points: [
          "Oldindan belgilangan login va parol o'zgaruvchilarda saqlanadi.",
          "Kiritilganlar solishtiriladi: kiritilganLogin == login AND kiritilganParol == parol.",
          "Urinishlar hisoblagichi: har xato kiritishda urinish = urinish + 1.",
          "3 marta xato bo'lsa — «Akkaunt bloklandi»; to'g'ri bo'lsa — «Xush kelibsiz!».",
          "Sikl sharti: kirilmagan VA urinish < 3.",
        ],
        example: "Assign urinish = 0\nAssign kirdi = false\nWhile NOT kirdi AND urinish < 3\n  Input l\n  Input p\n  If l == login AND p == parol → kirdi = true\n  Else → urinish = urinish + 1\nEnd While",
        terms: ["login", "parol", "urinishlar hisoblagichi", "Boolean bayroq"],
        links: [FLOWGORITHM],
        homework: [
          "Login tizimini to'liq yig'ing: 3 urinish, qolgan urinishlar sonini ko'rsatish, bloklash xabari.",
          "Kirgandan keyin foydalanuvchiga ismi bilan salom bering.",
        ],
        submit: ".fprg fayl.",
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Yakuniy nazorat ishi",
    practice: ["hardware", "os", "files", "internet", "malware", "typing", "digital", "web", "cloud", "git", "itfields", "cyber", "algo", "flow", "vars", "linear", "branch", "loops", "projects"],
    lessons: [
      {
        title: "1-chorak yakuniy nazorat ishi",
        goal: "chorak davomida o'rganilgan barcha mavzular bo'yicha bilimni tekshirish.",
        points: [
          "Nazorat barcha boblarni qamrab oladi: kompyuter qurilmalari, OT, fayllar, internet, xavfsizlik, Git, algoritmlar va Flowgorithm.",
          "Tayyorlanish: «Testlar» bo'limidagi «Imtihon sinovi»ni bir necha marta ishlang.",
          "Savolni diqqat bilan o'qing; ishonchingiz komil bo'lmasa, avval boshqa savollarga o'ting.",
          "Algoritm savollarida qiymatlarni qadamma-qadam qog'ozda kuzatib chiqing.",
        ],
        homework: [],
        quizSize: 25,
      },
    ],
  },
];

export const CS8_PLAN = buildPlan("cs8", "8-sinf · Computer Science Foundation", TOPICS);
