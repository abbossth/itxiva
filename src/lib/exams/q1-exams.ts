// 1-chorak imtihonlari (har sinf uchun): namuna (mashq) testlari darajasida, lekin boshqa savollar.
// 25 ta test × 3 ball + 5 ta yozma topshiriq × 5 ball = 100 ball; 60 va undan yuqori — o'tdi.
// Variantlar o'quvchiga aralashtirib ko'rsatiladi; yozma javoblarni namunaviy javob va mezon bo'yicha AI tekshiradi.

/** [savol, to'g'ri javob, ...noto'g'ri variantlar] */
export type ExamChoiceItem = readonly [prompt: string, correct: string, ...wrong: string[]];

export interface ExamTaskItem {
  prompt: string;
  code?: string;
  /** Namunaviy javob (AI tekshiruvi uchun) */
  answer: string;
  /** Baholash mezoni: [band, ball] — jami 5 */
  rubric: readonly (readonly [string, number])[];
}

export interface Q1ExamDef {
  grade: number;
  subject: string;
  choice: readonly ExamChoiceItem[];
  tasks: readonly ExamTaskItem[];
}

export const Q1_EXAM_CHOICE_POINTS = 3;
export const Q1_EXAM_TASK_POINTS = 5;
export const Q1_EXAM_PASS = 60;
/** Namuna bo'yicha: nazariy qism 50 daqiqa + amaliy qism 40 daqiqa */
export const Q1_EXAM_MINUTES = 90;

const G8: Q1ExamDef = {
  grade: 8,
  subject: "Computer Science Foundation",
  choice: [
    ["Brauzerga sayt nomini yozganda DNS nima qiladi?", "Sayt nomiga mos IP manzilni topib beradi", "Sayt sahifalarini kompyuterga saqlab qo'yadi", "Internet trafigini shifrlab, himoya qiladi", "Brauzerni yangi versiyaga yangilab beradi"],
    ["Quyidagilardan qaysi biri IPv4 manzilga misol?", "192.168.1.10", "www.itxiva.uz", "ali@mail.uz", "C:\\Users\\Ali"],
    ["Quyidagilardan qaysi biri operatsion tizim?", "Windows 11", "Google Chrome", "Microsoft Word", "Telegram"],
    ["Quyidagi qurilmalardan qaysi biri chiqarish (output) qurilmasi?", "Printer", "Sichqoncha", "Mikrofon", "Skaner"],
    ["Quyidagilardan qaysi biri kiritish (input) qurilmasi?", "Mikrofon", "Karnay (dinamik)", "Monitor", "Proyektor"],
    ["1 bayt necha bitdan iborat?", "8 bit", "10 bit", "16 bit", "1024 bit"],
    ["2 MB necha KB ga teng?", "2048 KB", "2000 KB", "1024 KB", "4096 KB"],
    ["«Choy damlash» algoritmi uchun qadamlarning qaysi tartibi to'g'ri?", "Suv qaynatish → choy solish → qaynoq suv quyish", "Qaynoq suv quyish → suv qaynatish → choy solish", "Choy solish → qaynoq suv quyish → suv qaynatish", "Suv quyish → choy solish → keyin suv qaynatish"],
    ["Algoritmning «natijalilik» xususiyati nimani anglatadi?", "Chekli qadamdan so'ng aniq natijaga olib keladi", "Har safar ishga tushganda turli natija beradi", "Qadamlari hech qachon tugamay takrorlanaveradi", "Faqat uni yozgan odamgina tushuna oladi"],
    ["a = 4 bo'lsa, (a > 2) AND (a > 5) ifodasining qiymati qanday?", "Yolg'on (false)", "Rost (true)", "Noma'lum", "Xatolik beradi"],
    ["a = 7 bo'lsa, (a < 5) OR (a == 7) ifodasining qiymati qanday?", "Rost (true)", "Yolg'on (false)", "Noma'lum", "Xatolik beradi"],
    ["NOT (5 > 3) ifodasining qiymati qanday?", "Yolg'on (false)", "Rost (true)", "Noma'lum", "Xatolik beradi"],
    ["Flowchartda oval (ellips) belgisi nimani bildiradi?", "Algoritmning boshlanishi yoki tugashini", "Shartni tekshirish (qaror) bosqichini", "Hisob-kitob yoki amal bajarishni", "Ma'lumotni kiritish yoki chiqarishni"],
    ["Flowchartda parallelogramm belgisi nimani bildiradi?", "Ma'lumotni kiritish yoki chiqarishni", "Algoritmning boshlanishi yoki tugashini", "Shartni tekshirish (qaror) bosqichini", "Sikl necha marta takrorlanishini"],
    ["Boshida s = 0. Sikl 4 marta takrorlanib, har safar s = s + 2 bajarilsa, oxirida s nechaga teng?", "8", "6", "4", "10"],
    ["«ball ≥ 60 bo'lsa — «o'tdi», aks holda — «o'tmadi»» algoritmida ball = 55 bo'lsa nima chiqadi?", "«o'tmadi»", "«o'tdi»", "Hech narsa chiqmaydi", "Xatolik beradi"],
    ["Algoritmdagi «x = x + 1» amali nimani bildiradi?", "x ning qiymatini 1 ga oshiradi", "x ning qiymatini 1 ga kamaytiradi", "x 1 ga tengmi, deb tekshiradi", "x o'zgaruvchisini o'chirib yuboradi"],
    ["Qaysi parol eng kuchli hisoblanadi?", "T7#qLm!2vR9z", "12345678abc", "ali2010ali", "qwerty12345"],
    ["Ikki bosqichli autentifikatsiya (2FA) nima beradi?", "Paroldan tashqari qo'shimcha tasdiq bilan himoyalaydi", "Parolni eslab qolishni osonlashtirib, qisqartiradi", "Internet tezligini ikki barobar oshirib beradi", "Hisobga parolsiz, bir bosishda kirishga imkon beradi"],
    ["«Hisobingiz bloklandi, darhol havolaga kirib parolni yozing» degan xabar keldi. Bu nima bo'lishi mumkin?", "Fishing — aldab parol olishga urinish", "Tizimning rasmiy xavfsizlik xabari", "Antivirus dasturining yangilanishi", "Provayderning tezlik haqidagi xabari"],
    ["Ijtimoiy tarmoqda qaysi ma'lumotni ochiq joylash xavfsizroq?", "Sevimli kitobingiz nomi", "Uy manzilingiz va telefoningiz", "Bank kartangiz raqami", "Hisobingiz paroli"],
    ["Kompyuter o'chirilganda qaysi xotiradagi ma'lumot o'chib ketadi?", "Operativ xotira (RAM)", "Qattiq disk (HDD)", "SSD disk", "Fleshka (USB xotira)"],
    ["«hisobot.docx» faylining kengaytmasi qaysi turdagi faylni bildiradi?", "Matnli hujjat (Word)", "Rasm fayli", "Video fayli", "Dastur (bajariladigan) fayli"],
    ["Qidiruv tizimida aniq ibora bo'yicha qidirish uchun so'zlar qanday yoziladi?", "Qo'shtirnoq ichida", "Qavs ichida", "Katta harflar bilan", "Vergul bilan ajratib"],
    ["Bulutdagi hujjatni sinfdoshga faqat o'qish uchun ulashmoqchisiz. Qaysi ruxsat to'g'ri?", "«Ko'ruvchi» (faqat o'qish) ruxsati", "«Tahrirlovchi» (o'zgartirish) ruxsati", "«Egasi» ruxsatini berib yuborish", "Hisobingiz parolini yuborish"],
  ],
  tasks: [
    {
      prompt: "Uchta son kiritilib, ularning eng kattasini chiqaradigan algoritmni qadamlar (pseudokod) ko'rinishida yozing.",
      answer: "1. a, b, c sonlarini kiritish. 2. max = a. 3. Agar b > max bo'lsa, max = b. 4. Agar c > max bo'lsa, max = c. 5. max ni chiqarish. 6. Tugash.",
      rubric: [["Sonlarni kiritish", 1], ["Solishtirish shartlari to'g'ri", 2], ["Natijani chiqarish", 1], ["Qadamlar tartibli", 1]],
    },
    {
      prompt: "3 GB hajmli video 512 MB lik qismlarga bo'linsa, nechta qism hosil bo'ladi? Hisoblashni yozing (1 GB = 1024 MB).",
      answer: "3 × 1024 = 3072 MB. 3072 : 512 = 6. Javob: 6 ta qism.",
      rubric: [["GB → MB: 3 × 1024 = 3072", 2], ["Bo'lish: 3072 : 512", 2], ["Javob: 6 ta qism", 1]],
    },
    {
      prompt: "n = 15 bo'lsa, «n 3 ga ham, 5 ga ham bo'linadimi?» shartini qoldiq amali bilan tekshiring va xulosani yozing.",
      answer: "n % 3 = 0 va n % 5 = 0. Shart: (n % 3 == 0) AND (n % 5 == 0) — rost. Xulosa: 15 ham 3 ga, ham 5 ga bo'linadi.",
      rubric: [["n % 3 == 0 tekshirildi", 2], ["n % 5 == 0 tekshirildi (AND bilan)", 2], ["Xulosa: bo'linadi", 1]],
    },
    {
      prompt: "Fishing (aldov) xabarining kamida 3 ta belgisini yozing va bunday xabar kelganda nima qilish kerakligini tushuntiring.",
      answer: "Belgilar: shoshiltiradi («darhol», «bloklanadi»), parol yoki karta raqamini so'raydi, havola manzili rasmiy saytga o'xshamaydi, imloviy xatolar, noma'lum jo'natuvchi. Nima qilish kerak: havolani ochmaslik, parol kiritmaslik, rasmiy sayt yoki kattalar orqali tekshirish, xabarni o'chirish/shikoyat qilish.",
      rubric: [["Kamida 3 ta to'g'ri belgi", 3], ["To'g'ri harakat (ochmaslik, tekshirish)", 2]],
    },
    {
      prompt: "1 dan 20 gacha bo'lgan juft sonlarni chiqaradigan algoritmni sikl va shart bilan tasvirlang (boshlanish, shart, takrorlash, tugash).",
      answer: "1. i = 1. 2. Toki i ≤ 20: agar i % 2 == 0 bo'lsa, i ni chiqarish; i = i + 1. 3. Tugash. Natija: 2, 4, 6, …, 20.",
      rubric: [["Boshlanish va sikl chegarasi", 1], ["Juftlik sharti i % 2 == 0", 2], ["Takrorlash (i = i + 1) va chiqarish", 1], ["Tugash", 1]],
    },
  ],
};

const G9: Q1ExamDef = {
  grade: 9,
  subject: "Advanced Back-end va DevOps",
  choice: [
    ["print(3 + 4 * 2) natijasi nima?", "11", "14", "9", "24"],
    ["type(3.0) qaysi turni qaytaradi?", "float", "int", "str", "bool"],
    ["input() funksiyasi qaytargan qiymat qaysi turda bo'ladi?", "str (matn)", "int (butun son)", "float (kasr son)", "bool (mantiqiy)"],
    ["int('25') + 5 ifodasining natijasi nima?", "30", "'255'", "'25 5'", "TypeError xatoligi"],
    ["'5' + '5' ifodasining natijasi nima?", "'55'", "10", "'10'", "TypeError xatoligi"],
    ["17 // 5 ifodasining natijasi nechaga teng?", "3", "2", "3.4", "4"],
    ["len([1, 2, 3, 4]) natijasi nechaga teng?", "4", "3", "5", "10"],
    ["s = 'Python' bo'lsa, s[0] nimani beradi?", "'P'", "'n'", "'y'", "'Python'"],
    ["list(range(0, 10, 3)) natijasi qaysi?", "[0, 3, 6, 9]", "[3, 6, 9]", "[0, 10, 3]", "[1, 4, 7, 10]"],
    ["a = [5, 8, 2]; a.append(7) dan keyin a qanday bo'ladi?", "[5, 8, 2, 7]", "[7, 5, 8, 2]", "[5, 8, 2]", "[5, 8, 7]"],
    ["d = {'ism': 'Ali', 'yosh': 15} bo'lsa, d['yosh'] nimani qaytaradi?", "15", "'Ali'", "'yosh'", "KeyError xatoligi"],
    ["x = 7 bo'lsa, quyidagi kod nima chiqaradi?\n\nif x % 2 == 0:\n    print('juft')\nelse:\n    print('toq')", "toq", "juft", "7", "Hech narsa chiqmaydi"],
    ["for i in range(3): print(i) qaysi sonlarni chiqaradi?", "0, 1, 2", "1, 2, 3", "0, 1, 2, 3", "3"],
    ["while siklining sharti hech qachon yolg'on bo'lmasa nima bo'ladi?", "Sikl cheksiz davom etadi", "Sikl bir marta bajariladi", "Dastur darhol tugaydi", "Sikl umuman bajarilmaydi"],
    ["break operatori sikl ichida nima qiladi?", "Siklni darhol to'xtatib, undan chiqadi", "Joriy qadamni o'tkazib, keyingisiga o'tadi", "Siklni boshidan qayta ishga tushiradi", "Dasturni butunlay yopib qo'yadi"],
    ["int('salom') bajarilganda qaysi xatolik yuz beradi?", "ValueError", "ZeroDivisionError", "NameError", "IndexError"],
    ["def kv(x): return x * x — kv(4) natijasi nima?", "16", "8", "4", "None"],
    ["Funksiyada return yozilmasa, u nimani qaytaradi?", "None", "0", "Bo'sh satr ''", "False"],
    ["x = 10 dan keyin x += 5 bajarilsa, x nechaga teng?", "15", "5", "10", "105"],
    ["Tuple (kortej) qaysi yozuvda to'g'ri berilgan?", "(1, 2, 3)", "[1, 2, 3]", "{1, 2, 3}", "<1, 2, 3>"],
    ["set([1, 2, 2, 3, 3]) natijasida nechta element bo'ladi?", "3", "5", "2", "4"],
    ["Python'da qator boshidagi chekinish (bo'sh joy) nima uchun muhim?", "if, for kabi bloklarning ichini belgilaydi", "Faqat kodni chiroyli ko'rsatish uchun kerak", "Dasturning tezroq ishlashini ta'minlaydi", "Izohlarni koddan ajratib ko'rsatadi"],
    ["open('ball.txt', 'w') faylni qaysi rejimda ochadi?", "Yozish uchun (eski matn o'chadi)", "Faqat o'qish uchun", "Oxiriga qo'shib yozish uchun", "Faylni o'chirish uchun"],
    ["Bir xil 5 qatorli kod dasturda 3 joyda takrorlanmoqda. DRY bo'yicha nima qilish kerak?", "Uni funksiyaga ajratib, 3 joyda chaqirish", "Har joyda nusxasini o'zgarishsiz qoldirish", "Takrorlarni izohga aylantirib qo'yish", "Takrorlarni boshqa faylga ko'chirish"],
    ["Git'da o'zgarishlarni tarixga saqlash buyrug'i qaysi?", "git commit", "git clone", "git status", "git init"],
  ],
  tasks: [
    {
      prompt: "Kod xato beradi. Xato sababini yozing, kodni tuzating va 14 kiritilganda natija nima bo'lishini ko'rsating.",
      code: 'yosh = input("Yoshingiz: ")\nprint(yosh + 1)',
      answer: "Sabab: input() matn (str) qaytaradi, str + int qo'shib bo'lmaydi (TypeError). Tuzatish: yosh = int(input(\"Yoshingiz: \")); print(yosh + 1). 14 kiritilsa natija: 15.",
      rubric: [["Sabab: str + int", 2], ["int() bilan tuzatildi", 2], ["Natija 15", 1]],
    },
    {
      prompt: "Kodda sintaksis xato bor. Uni toping, tuzatilgan kodni yozing va natijani ko'rsating.",
      code: "sonlar = [3, 7, 1, 9]\neng_katta = 0\nfor s in sonlar\n    if s > eng_katta:\n        eng_katta = s\nprint(eng_katta)",
      answer: "Xato: for qatori oxirida ikki nuqta (:) yo'q. Tuzatish: for s in sonlar: … Natija: 9.",
      rubric: [["Xato topildi (ikki nuqta)", 2], ["Tuzatilgan kod", 2], ["Natija 9", 1]],
    },
    {
      prompt: "Baholar ro'yxati [5, 4, 3, 5, 4] ning o'rtachasini hisoblaydigan Python kodini yozing va natijani ko'rsating.",
      answer: "baholar = [5, 4, 3, 5, 4]\nortacha = sum(baholar) / len(baholar)\nprint(ortacha)  # 4.2",
      rubric: [["Yig'indi (sum yoki sikl)", 2], ["Soniga bo'lish (len)", 2], ["Natija 4.2", 1]],
    },
    {
      prompt: "Foydalanuvchidan ball (0–100) olib: 86 va undan yuqori — «a'lo», 60–85 — «yaxshi», aks holda — «qoniqarsiz» chiqaradigan kod yozing (if/elif/else).",
      answer: "ball = int(input(\"Ball: \"))\nif ball >= 86:\n    print(\"a'lo\")\nelif ball >= 60:\n    print(\"yaxshi\")\nelse:\n    print(\"qoniqarsiz\")",
      rubric: [["int(input()) bilan son olish", 1], ["if / elif / else tuzilmasi", 3], ["Chegaralar to'g'ri (86 va 60)", 1]],
    },
    {
      prompt: "3 ta o'quvchi ismi va balidan iborat lug'at (dict) yarating. Sikl bilan har birini «Ism: ball» ko'rinishida chiqaring.",
      answer: "ballar = {\"Ali\": 85, \"Vali\": 72, \"Soli\": 90}\nfor ism, ball in ballar.items():\n    print(f\"{ism}: {ball}\")",
      rubric: [["Lug'at to'g'ri tuzilgan", 2], ["items() bilan sikl", 2], ["«Ism: ball» ko'rinishida chiqarish", 1]],
    },
  ],
};

const G10: Q1ExamDef = {
  grade: 10,
  subject: "Advanced UX/UI dizayn va Advanced Front-end",
  choice: [
    ["Mobile-first yondashuvida dizayn qaysi ekrandan boshlanadi?", "Eng kichik — telefon ekranidan", "Eng katta — kompyuter ekranidan", "Planshetning o'rtacha ekranidan", "Televizor ekranidan"],
    ["@media (max-width: 600px) { … } qoidasi qachon ishlaydi?", "Ekran kengligi 600px yoki undan kichik bo'lsa", "Ekran kengligi 600px dan katta bo'lsa", "Faqat ekran aynan 600px bo'lganda", "Sahifa 600 marta ochilgandan keyin"],
    ["Sahifaning asosiy, takrorlanmas kontenti uchun qaysi semantik teg mos?", "<main>", "<div>", "<span>", "<aside>"],
    ["Navigatsiya havolalari to'plami uchun qaysi teg to'g'ri?", "<nav>", "<footer>", "<section>", "<b>"],
    ["Faqat bezak uchun qo'yilgan rasmga alt qanday yoziladi?", "Bo'sh qoldiriladi: alt=\"\"", "Fayl nomi yoziladi: alt=\"img_01\"", "Doim alt=\"rasm\" deb yoziladi", "Uzun tavsif: alt=\"chiroyli bezak\""],
    ["«Sotib olish» tugmasini ikki rangda sinab, qaysi biri ko'proq bosilishini aniqlash qanday ataladi?", "A/B sinovi", "Kartalarni saralash", "Empathy map", "Wireframing"],
    ["Foydalanuvchiga yo'naltirilgan dizayn (UCD) jarayoni nimadan boshlanadi?", "Foydalanuvchi va ehtiyojini o'rganishdan", "Yakuniy ranglar palitrasini tanlashdan", "Darhol sahifa kodini yozishdan", "Logotip va shriftni chizishdan"],
    ["Empathy map'ning «Says» (aytadi) bo'limiga nima yoziladi?", "Foydalanuvchi intervyuda aytgan so'zlari", "Foydalanuvchining ichki his-tuyg'ulari", "Dizaynerning o'z g'oyalari va takliflari", "Mahsulot narxi va xarajatlari"],
    ["Qaysi biri to'g'ri tuzilgan user story?", "O'quvchi sifatida vazifa eslatmasini olishni xohlayman, toki muddatni o'tkazmay", "Tizim har kuni soat 9:00 da barcha foydalanuvchilarga eslatma yuborib turadi", "Eslatmalar tugmasini ko'k rangda va katta shriftda qilish kerak, chiroyli bo'lsin", "Server eslatmalarni bazaga yozadi, keyin esa ularni avtomatik o'chiradi"],
    ["Vizual ierarxiya qaysi vositalar bilan yaratiladi?", "O'lcham, rang kontrasti va joylashuv", "Faqat sahifaning yuklanish tezligi", "Faylning nomi va kengaytmasi", "Server joylashgan mamlakat"],
    ["Wireframe bilan mockup o'rtasidagi asosiy farq nima?", "Wireframe — tuzilma, mockup — ranglar bilan yakuniy ko'rinish", "Wireframe — yakuniy ko'rinish, mockup — oddiy tuzilma chizmasi", "Ikkalasi ham ishlaydigan dastur kodining nomlari", "Mockup faqat qog'ozda, wireframe faqat kodda yaratiladi"],
    ["Interaktiv (bosiladigan) prototip nima uchun kerak?", "Kod yozmasdan foydalanuvchi oqimini sinash uchun", "Sahifani serverga joylab, internetga chiqarish uchun", "Ranglar palitrasini avtomatik yaratib berish uchun", "Ma'lumotlar bazasini loyihalab, jadval tuzish uchun"],
    ["display: flex; justify-content: center; qoidasi nima qiladi?", "Elementlarni asosiy o'q bo'yicha markazga joylaydi", "Elementlarni vertikal ravishda yashirib qo'yadi", "Matnni qalin shriftga o'zgartirib beradi", "Elementlar orasidagi chegarani olib tashlaydi"],
    ["grid-template-columns: 1fr 1fr 1fr; nimani hosil qiladi?", "Teng kenglikdagi 3 ta ustun", "Teng balandlikdagi 3 ta qator", "1 ta ustun va 3 ta qator", "Har biri 1px lik 3 ta ustun"],
    ["Bitta sahifada nechta <h1> sarlavha bo'lishi tavsiya etiladi?", "Bitta — sahifaning asosiy sarlavhasi", "Har bir bo'limda bittadan", "Kamida beshta, qancha ko'p shuncha yaxshi", "Umuman bo'lmasligi kerak"],
    ["Oq fonda och-kulrang matn qanday muammo tug'diradi?", "Kontrast past — matn qiyin o'qiladi", "Sahifa sekinroq yuklanadi", "Matn ekrandan chiqib ketadi", "Havolalar ishlamay qoladi"],
    ["Klaviatura bilan saytdan foydalanuvchi uchun nima muhim?", "Tab bilan barcha elementlarga o'tish mumkinligi", "Sahifada imkon qadar ko'p animatsiya bo'lishi", "Tugmalar faqat sichqoncha bilan bosilishi", "Sahifa fonining qora rangda bo'lishi"],
    ["Usability testida foydalanuvchiga qanday topshiriq beriladi?", "Aniq vazifa: «Uy vazifasini topshirib ko'ring»", "«Dizayn sizga yoqdimi?» degan savol", "Ranglarni o'zi tanlab berish taklifi", "Sahifa kodini o'qib chiqish topshirig'i"],
    ["Quyidagi intervyu savollaridan qaysi biri yetaklovchi EMAS (neytral)?", "«Bu vazifani odatda qanday bajarasiz?»", "«Bu tugma juda qulay, to'g'rimi?»", "«Yangi dizayn eskisidan yaxshi-a?»", "«Sizga ham bu rang yoqadi, shundaymi?»"],
    ["Persona qaysi ma'lumotlar asosida tuziladi?", "Haqiqiy foydalanuvchilar tadqiqoti natijalari", "Dizaynerning shaxsiy taxminlari va didi", "Raqobatchi saytning ranglari va logotipi", "Tasodifiy tanlangan ism va rasm"],
    ["UI dizaynerning asosiy vazifasi qaysi?", "Interfeys elementlarining ko'rinishi va uslubini yaratish", "Serverni sozlash va ma'lumotlar bazasini boshqarish", "Kompaniyaning moliyaviy hisobotlarini yuritish", "Tarmoq xavfsizligini va parollarni tekshirish"],
    ["Gestalt «yaqinlik» tamoyili nimani bildiradi?", "Bir-biriga yaqin elementlar guruh deb qabul qilinadi", "Bir xil rangdagi elementlar alohida ko'rinadi", "Katta elementlar har doim birinchi o'qiladi", "Uzoqdagi elementlar bitta guruh hisoblanadi"],
    ["CSS'da rem birligi nimaga nisbatan hisoblanadi?", "Ildiz (html) elementining shrift o'lchamiga", "Ota (parent) elementning shrift o'lchamiga", "Ekran (viewport) balandligining foiziga", "Monitorning piksel zichligi qiymatiga"],
    ["Mobil ekrandagi bosiladigan tugma o'lchami uchun qaysi tavsiya to'g'ri?", "Kamida 44×44 px atrofida bo'lishi", "Imkon qadar kichik — 10×10 px", "Faqat kichik matnli havola bo'lishi", "Ekranning yarmini egallashi"],
    ["Card sorting (kartalarni saralash) usuli nimaga yordam beradi?", "Menyu tuzilmasini foydalanuvchi mantiqiga moslashga", "Ranglar palitrasini avtomatik tarzda yaratishga", "Sahifaning yuklanish tezligini aniq o'lchashga", "Serverdagi xatolarni topib, tuzatib chiqishga"],
  ],
  tasks: [
    {
      prompt: "Quyidagi HTML'ni semantik teglar (header, nav, main, footer) bilan qayta yozing.",
      code: '<div class="top">Logo</div>\n<div class="menu"><a href="/">Bosh sahifa</a></div>\n<div class="content">Maqola</div>\n<div class="bottom">© 2026</div>',
      answer: '<header>Logo</header>\n<nav><a href="/">Bosh sahifa</a></nav>\n<main>Maqola</main>\n<footer>© 2026</footer>',
      rubric: [["<header>", 1], ["<nav>", 1], ["<main>", 2], ["<footer>", 1]],
    },
    {
      prompt: "Kartalar ro'yxati (.cards) telefonda 1 ustun, 768px va undan keng ekranda 3 ustun bo'lishi uchun CSS yozing (grid + media query).",
      answer: ".cards { display: grid; grid-template-columns: 1fr; gap: 16px; }\n@media (min-width: 768px) { .cards { grid-template-columns: repeat(3, 1fr); } }",
      rubric: [["display: grid", 1], ["Telefonda 1 ustun", 1], ["Media query (min-width: 768px)", 2], ["Keng ekranda 3 ustun", 1]],
    },
    {
      prompt: "Maktab kutubxonasi ilovasi uchun persona tuzing: ism va yosh, maqsadi, 2 ta muammosi (og'riq nuqtasi).",
      answer: "Persona: Madina, 15 yosh, 9-sinf o'quvchisi. Maqsadi: kerakli kitobni tez topib, band qilish. Muammolari: 1) kitob bor-yo'qligini bilish uchun kutubxonaga borishga majbur; 2) qaytarish muddatini unutib qo'yadi.",
      rubric: [["Ism, yosh va qisqa tavsif", 1], ["Aniq maqsad", 2], ["2 ta real muammo", 2]],
    },
    {
      prompt: "Quyidagi kodda 3 ta qulaylik (accessibility) xatosini toping va tuzatilgan variantini yozing.",
      code: '<input type="text" placeholder="Ism">\n<img src="logo.png">\n<div onclick="send()">Yuborish</div>',
      answer: '1) Maydonda label yo\'q: <label for="ism">Ism</label><input id="ism" type="text">. 2) Rasmda alt yo\'q: <img src="logo.png" alt="Maktab logotipi">. 3) div tugma emas (klaviatura bilan bosilmaydi): <button type="button" onclick="send()">Yuborish</button>.',
      rubric: [["label qo'shildi", 2], ["alt qo'shildi", 1], ["div o'rniga <button>", 2]],
    },
    {
      prompt: "Onlayn do'kon ilovasidagi «savatga qo'shish» funksiyasi uchun user story va 2 ta qabul mezonini yozing.",
      answer: "User story: Xaridor sifatida mahsulotni savatga qo'shmoqchiman, toki keyin hammasini birga sotib olay. Qabul mezonlari: 1) «Savatga qo'shish» bosilganda savatdagi son 1 ga oshadi. 2) Mahsulot omborda bo'lmasa, tugma faol emas va «Qolmagan» yozuvi ko'rinadi.",
      rubric: [["User story shakli (kim, nima, nima uchun)", 2], ["2 ta qabul mezoni", 2], ["Mezonlar aniq va tekshiriladigan", 1]],
    },
  ],
};

const G11: Q1ExamDef = {
  grade: 11,
  subject: "Professional IT Development",
  choice: [
    ["SDLC'da «talablarni aniqlash» bosqichidan keyin odatda qaysi bosqich keladi?", "Loyihalash (dizayn va arxitektura)", "Qo'llab-quvvatlash va texnik xizmat", "Foydalanuvchiga topshirish va o'qitish", "Loyihani yopish va arxivlash"],
    ["Code review'da sharh yozishning to'g'ri usuli qaysi?", "Kod haqida aniq, asosli va hurmat bilan fikr bildirish", "Muallifning shaxsiga oid tanqidiy gaplar yozish", "Xatolarni aytmasdan, darhol tasdiqlab yuborish", "Faqat «yomon» deb yozib, sababini aytmaslik"],
    ["git status buyrug'i nimani ko'rsatadi?", "O'zgargan, qo'shilgan va kuzatilmagan fayllarni", "Repository'ning to'liq commit tarixini", "Masofaviy serverdagi barcha branchlarni", "Kompyuterga o'rnatilgan Git versiyasini"],
    ["Yangi branch yaratib, darhol unga o'tish buyrug'i qaysi?", "git checkout -b feature", "git commit -m feature", "git push origin feature", "git log --all feature"],
    ["Merge conflict qachon yuzaga keladi?", "Ikki branchda bir qator turlicha o'zgartirilganda", "Repository'ga yangi fayl qo'shilgan har safar", "Commit xabari juda qisqa yozilganda", "Internet ulanishi vaqtincha uzilib qolganda"],
    ["Yaxshi commit xabariga misol qaysi?", "«Login formasiga parol tekshiruvini qo'shish»", "«Turli fayllarda har xil narsalar o'zgardi»", "«Ishladi, endi hammasi yaxshi shekilli»", "«Kecha qilingan ishlarning hammasi»"],
    ["JSON'da qaysi qiymat to'g'ri yozilgan?", "{\"ism\": \"Ali\", \"yosh\": 17}", "{ism: 'Ali', yosh: 17}", "{\"ism\" = \"Ali\", \"yosh\" = 17}", "[\"ism\": \"Ali\", \"yosh\": 17]"],
    ["JSON'da mantiqiy (boolean) qiymat qanday yoziladi?", "true yoki false", "\"true\" yoki \"false\"", "True yoki False", "'yes' yoki 'no'"],
    ["REST API'da mavjud resursni o'chirish uchun qaysi HTTP metodi ishlatiladi?", "DELETE", "GET", "POST", "PATCH"],
    ["Resursning bir qismini (masalan, faqat nomini) yangilash uchun qaysi metod mos?", "PATCH", "GET", "DELETE", "HEAD"],
    ["HTTP 404 status kodi nimani bildiradi?", "So'ralgan resurs topilmadi", "So'rov muvaffaqiyatli bajarildi", "Serverda ichki xatolik yuz berdi", "Yangi resurs muvaffaqiyatli yaratildi"],
    ["HTTP 500 status kodi nimani bildiradi?", "Serverning ichki xatosini", "Mijozning noto'g'ri so'rovini", "Resursga ruxsat yo'qligini", "Resurs boshqa joyga ko'chganini"],
    ["HTTP 401 status kodi qachon qaytadi?", "Foydalanuvchi autentifikatsiyadan o'tmaganda", "Resurs muvaffaqiyatli yaratilganda", "Server vaqtincha ishlamay qolganda", "So'rov juda tez bajarilganda"],
    ["GET /api/books?author=navoiy so'rovida «author=navoiy» nima?", "Filtrlash uchun query parametri", "So'rovning HTTP metodi", "Javobning status kodi", "Serverning port raqami"],
    ["Open/Closed tamoyili nimani talab qiladi?", "Kod kengaytirishga ochiq, o'zgartirishga yopiq bo'lsin", "Kod o'zgartirishga ochiq, kengaytirishga yopiq bo'lsin", "Barcha klasslar faqat ochiq (public) bo'lsin", "Fayllar faqat o'qish uchun ochilib, yopilsin"],
    ["Liskov tamoyili (LSP) nimani anglatadi?", "Voris klass ota klass o'rnida muammosiz ishlashi kerak", "Ota klass voris klassdan oldin yaratilishi kerak", "Har bir klassda faqat bitta metod bo'lishi kerak", "Klasslar bir-biridan umuman meros olmasligi kerak"],
    ["Clean Code bo'yicha qaysi o'zgaruvchi nomi eng yaxshi?", "total_price", "tp_value_2", "xx_data", "temp_var_1"],
    ["Funksiya 200 qatordan iborat va 5 xil ish bajaradi. Clean Code bo'yicha nima qilish kerak?", "Har biri bitta ish qiladigan kichik funksiyalarga bo'lish", "Izohlarni ko'paytirib, funksiyani shu holicha qoldirish", "Hamma ishni yanada uzunroq bitta faylga ko'chirish", "Nomlarni qisqartirib, qatorlar sonini kamaytirish"],
    ["Singleton pattern'ning maqsadi nima?", "Klassning faqat bitta nusxasi bo'lishini ta'minlash", "Har chaqiruvda klassning yangi nusxasini yaratish", "Holat o'zgarganda obunachilarga xabar berish", "Obyekt yaratishni maxsus metodga topshirish"],
    ["Kanalga obuna bo'lganlar yangi video chiqqanda xabar oladi. Bu qaysi pattern'ga o'xshaydi?", "Observer", "Singleton", "Factory", "Adapter"],
    ["Qabul mezoni (acceptance criteria) qanday bo'lishi kerak?", "Aniq va tekshirib bo'ladigan shartlar ro'yxati", "Umumiy va noaniq tilaklar to'plami", "Faqat dasturchi tushunadigan kod parchasi", "Loyihaga ajratilgan byudjet miqdori"],
    ["Scrum'da sprint nima?", "Belgilangan qisqa ish davri (1–4 hafta)", "Loyihaning yakuniy topshirish kuni", "Kod xatolarini qidiruvchi dastur", "Jamoaning yillik hisobot yig'ilishi"],
    ["Daily stand-up yig'ilishida jamoa a'zosi nimani aytadi?", "Kecha nima qildi, bugun reja va to'siqlari", "Loyihaning to'liq texnik arxitekturasini", "Boshqa a'zolarning xatolarini birma-bir", "Maosh va mukofotlar haqidagi so'rovlarini"],
    ["MVP'ni foydalanuvchilarga erta chiqarishdan maqsad nima?", "G'oyani tez sinab, fikr-mulohaza yig'ish", "Barcha funksiyalarni bir vaqtda sotish", "Raqobatchilardan kodni yashirib qo'yish", "Dizayn bosqichini butunlay o'tkazib yuborish"],
    ["Ish taxminiga «buffer» (zaxira vaqt) qo'shish nima uchun kerak?", "Kutilmagan muammolarni hisobga olish uchun", "Ishni ataylab sekinroq bajarishga imkon berish uchun", "Mijozdan ko'proq pul olish uchun", "Jamoa yig'ilishlarini ko'paytirish uchun"],
  ],
  tasks: [
    {
      prompt: "«Kitoblar» (books) resursi uchun to'liq CRUD endpointlarini yozing: HTTP metod + URL + qisqa izoh.",
      answer: "GET /books/ — ro'yxat; GET /books/{id}/ — bitta kitob; POST /books/ — yangi kitob; PUT yoki PATCH /books/{id}/ — yangilash; DELETE /books/{id}/ — o'chirish.",
      rubric: [["GET ro'yxat va GET bitta", 2], ["POST /books/", 1], ["PUT/PATCH /books/{id}/", 1], ["DELETE /books/{id}/", 1]],
    },
    {
      prompt: "O'quvchi ma'lumotini JSON ko'rinishida yozing: id (son), ism (matn), fanlar (matnlar ro'yxati), faol (true/false).",
      answer: '{"id": 7, "ism": "Ali", "fanlar": ["Matematika", "Informatika"], "faol": true}',
      rubric: [["To'g'ri { } va qo'shtirnoqli kalitlar", 2], ["fanlar — [ ] ro'yxat", 2], ["Son va boolean tiplari to'g'ri", 1]],
    },
    {
      prompt: "Quyidagi funksiyani Single Responsibility tamoyiliga moslab qayta tuzing: qaysi funksiyalarga bo'lasiz va nega?",
      code: "def process(order):\n    # narxni hisoblash\n    total = sum(i['price'] * i['qty'] for i in order['items'])\n    # bazaga saqlash\n    db.save(order, total)\n    # email yuborish\n    send_email(order['email'], total)",
      answer: "3 ta funksiya: calculate_total(order) — narxni hisoblaydi; save_order(order, total) — bazaga saqlaydi; notify_customer(email, total) — xat yuboradi. process(order) faqat ularni ketma-ket chaqiradi. Sabab: har funksiyaning o'zgarishiga bitta sabab bo'ladi, sinash va qayta ishlatish oson.",
      rubric: [["3 ta alohida funksiyaga ajratish", 3], ["Nega (bitta vazifa) tushuntirilgan", 1], ["Nomlar ma'noli", 1]],
    },
    {
      prompt: "Jamoada Git bilan ishlash ketma-ketligini yozing: yangi funksiya uchun branch ochishdan main'ga qo'shilguncha (kamida 5 qadam, buyruqlari bilan).",
      answer: "1) git checkout -b feature/login; 2) kod yozish, git add .; 3) git commit -m \"Login formasini qo'shish\"; 4) git push origin feature/login; 5) Pull request ochish va code review; 6) izohlarni tuzatish va main'ga merge qilish.",
      rubric: [["Branch yaratish", 1], ["add / commit", 1], ["push", 1], ["Pull request va review", 1], ["merge", 1]],
    },
    {
      prompt: "«Login sahifasi» vazifasini 3–5 ta kichik vazifaga bo'ling, har biriga soatlarda taxmin bering va umumiy vaqtni hisoblang.",
      answer: "1) Forma maketi (HTML/CSS) — 2 soat; 2) Maydonlarni tekshirish (validatsiya) — 2 soat; 3) API'ga ulash — 3 soat; 4) Xato xabarlari va test — 2 soat. Jami: 9 soat + 20% zaxira ≈ 11 soat.",
      rubric: [["3–5 ta mantiqiy kichik vazifa", 2], ["Har biriga taxmin", 1], ["Umumiy vaqt to'g'ri hisoblangan", 1], ["Zaxira/xavf hisobga olingan", 1]],
    },
  ],
};

export const Q1_EXAMS: readonly Q1ExamDef[] = [G8, G9, G10, G11];

export const q1ExamTitle = (d: Pick<Q1ExamDef, "grade" | "subject">) => `1-chorak imtihoni — ${d.grade}-sinf (${d.subject})`;
