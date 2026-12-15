// 1-chorak namuna (mashq) testlari — maktab bergan PDF'lardan aynan ko'chirilgan (content/samples/*.pdf).
// Har biri: 25 ta nazariy test (3 balldan) + 5 ta amaliy topshiriq (5 balldan, baholash mezoni bilan) = 100 ball.
// Javoblar faqat serverda ishlatiladi: o'quvchiga `sampleView` (javobsiz) yuboriladi.

export type SampleId = "s8-cs" | "s9-backend" | "s10-uxui" | "s11-pro";
export type SampleLevel = "easy" | "medium" | "medium_plus";

export interface SampleChoice {
  prompt: string;
  /** A, B, C, D — PDF'dagi tartibda */
  options: [string, string, string, string];
  /** To'g'ri variant raqami (0 — A) */
  answer: number;
  level: SampleLevel;
}

export interface SampleTask {
  prompt: string;
  /** Topshiriqdagi kod (bo'lsa) — alohida blokda ko'rsatiladi */
  code?: string;
  /** Baholash mezoni: har band va uning bali (jami 5) */
  rubric: { text: string; points: number }[];
}

export interface SampleTest {
  id: SampleId;
  grade: number;
  /** Shu namunani yana qaysi sinflar yechadi (11-sinf 10-sinf UX/UI dasturi asosida o'qiydi) */
  extraGrades?: number[];
  quarter: number;
  subject: string;
  emoji: string;
  choice: SampleChoice[];
  tasks: SampleTask[];
}

export const SAMPLE_CHOICE_POINTS = 3;
export const SAMPLE_TASK_POINTS = 5;
export const SAMPLE_PASS = 60;
/** PDF bo'yicha: nazariy qism 50 daqiqa, amaliy qism 40 daqiqa */
export const SAMPLE_MINUTES = { choice: 50, tasks: 40 };

type Row = [prompt: string, a: string, b: string, c: string, d: string, key: "A" | "B" | "C" | "D", level: SampleLevel];
const rows = (list: Row[]): SampleChoice[] =>
  list.map(([prompt, a, b, c, d, key, level]) => ({ prompt, options: [a, b, c, d], answer: "ABCD".indexOf(key), level }));
const task = (prompt: string, rubric: [string, number][], code?: string): SampleTask => ({
  prompt,
  ...(code ? { code } : {}),
  rubric: rubric.map(([text, points]) => ({ text, points })),
});

const S8: SampleTest = {
  id: "s8-cs",
  grade: 8,
  quarter: 1,
  subject: "Computer Science Foundation",
  emoji: "🖥️",
  choice: rows([
    ["DNS qanday vazifani bajaradi?", "Internet ulanish tezligini sezilarli darajada oshirib beradigan tizim", "Domen nomini IP manzilga aylantiradi", "Internet tezligini oshiradi", "Faylni shifrlaydi", "B", "easy"],
    ["IP manzil nima uchun kerak?", "Musiqa tinglash uchun", "Fayllarni shifrlab, ruxsatsiz kirishdan himoya qilish uchun kerak", "Tarmoqdagi qurilmani aniqlash uchun", "Faylni o‘chirish uchun", "C", "easy"],
    ["Operatsion tizim nima qiladi?", "Faqat o‘yin o‘ynaydi", "Qurilma resurslari va dasturlarni boshqaradi", "Faqat internetga ulanish va brauzerni ishga tushirish uchun xizmat qiladi", "Faqat internetga ulaydi", "B", "easy"],
    ["Klaviatura qanday turdagi qurilma?", "Ma'lumotni doimiy saqlab turadigan ichki xotira qurilmasi", "Chiqarish qurilmasi", "Kiritish (input) qurilmasi", "Tarmoq qurilmasi", "C", "medium"],
    ["Monitor qanday turdagi qurilma?", "Kiritish qurilmasi", "Chiqarish (output) qurilmasi", "Xotira qurilmasi", "Foydalanuvchidan ma'lumot qabul qiluvchi kiritish qurilmasi", "B", "medium"],
    ["1 kilobayt (KB) necha baytga teng?", "1000 bit", "1024 bayt", "100 bayt", "1024 KB", "B", "medium"],
    ["Algoritm nima?", "Masalani yechishning aniq, tartibli qadamlari", "Dasturning qanday nomlanishini bildiruvchi maxsus texnik atama", "Tasodifiy harakatlar to‘plami", "Dasturning nomi", "A", "medium"],
    ["Algoritm qanday xususiyatga ega bo‘lishi kerak?", "Aniq, tushunarli va natijali", "Cheksiz davom etadigan", "Noaniq va chalkash", "Faqat bir odamga ma’lum", "A", "medium"],
    ["x = 8 bo‘lsa, (x > 5) AND (x < 10) ifodasining qiymati qanday?", "Rost (true)", "Noma’lum", "Yolg‘on (false)", "Xato", "A", "medium_plus"],
    ["x = 3 bo‘lsa, (x > 5) OR (x == 3) ifodasining qiymati qanday?", "Yolg‘on (false)", "Noma’lum", "Rost (true)", "Xato", "C", "medium_plus"],
    ["Flowchartda to‘rtburchak (process) belgisi nimani bildiradi?", "Shart (qaror) bosqichini", "Boshlanish yoki tugashni", "Amal yoki hisob-kitob bosqichini", "Dastur boshlanishi yoki tugashini bildiruvchi maxsus belgi", "C", "medium"],
    ["Flowchartda romb (diamond) belgisi nimani bildiradi?", "Dastur boshlanishini", "Natija chiqarishni", "Oddiy amalni", "Shart (qaror) bosqichini", "D", "medium"],
    ["Sikl (loop) nima uchun ishlatiladi?", "Amalni bir necha marta takrorlash uchun", "Dasturni butunlay to'xtatib qo'yish uchun ishlatiladigan amal", "Dasturni to‘xtatish uchun", "Faylni ochish uchun", "A", "medium"],
    ["1 dan 5 gacha bo‘lgan sonlar yig‘indisi nechaga teng?", "20", "10", "12", "15", "D", "medium"],
    ["Shart operatori (if) nima qiladi?", "Har qanday holatda ham doimo bir xil amalni bajaraveradi", "Faylni o‘chiradi", "Shartga qarab turli yo‘lni tanlaydi", "Doim bir xil ishni bajaradi", "C", "medium"],
    ["O‘zgaruvchi (variable) nima?", "O‘zgarmas doimiy son", "Dasturning nomi", "Qiymat saqlanadigan nomlangan joy", "Qiymati hech qachon o'zgarmaydigan doimiy son yoki konstanta", "C", "medium"],
    ["Kuchli parol qanday bo‘lishi kerak?", "Uzun, harf, raqam va belgilardan iborat", "Imkon qadar qisqa va tez eslab qolishga oson bo'lishi kerak", "Faqat ismdan iborat", "Tug‘ilgan sana", "A", "easy"],
    ["Nega har bir sayt uchun alohida parol kerak?", "Internet tezlashishi uchun", "Parollarni tezroq eslab qolish va kiritishni osonlashtirish uchun", "Parol tez yodlanishi uchun", "Bir parol sizsa, boshqa hisoblar himoyalanadi", "D", "medium"],
    ["Fishing (phishing) nima?", "Aldab, maxfiy ma’lumot olishga urinish", "Dasturni yangilash", "Fayllarning zaxira nusxasini xavfsiz joyda saqlash jarayoni", "Internetni tezlashtirish", "A", "medium"],
    ["Raqamli iz (digital footprint) nima?", "Internet tezligi", "Qurilmaning texnik modeli va ichki xotira hajmi haqidagi ma'lumot", "Faylning hajmi", "Internetda qoldirgan ma’lumotlaringiz izi", "D", "medium"],
    ["Shubhali havola kelsa nima qilish to‘g‘ri?", "Ochmaslik va manbani tekshirish", "Do‘stga yuborish", "Darhol ochib, parolingizni kiritib, havolani tekshirib ko'rish", "Parol kiritib ko‘rish", "A", "medium"],
    ["RAM (operativ xotira) nima qiladi?", "Fayllarni doimiy ravishda diskda saqlab turadigan asosiy qism", "Ishlayotgan dastur ma’lumotini vaqtincha saqlaydi", "Fayllarni doimiy saqlaydi", "Ekranga tasvir chiqaradi", "B", "medium"],
    ["Fayl kengaytmasi (.jpg, .txt) nimani bildiradi?", "Faylning hajmini", "Faylning rangini", "Yaratilgan sanani", "Faylning turini", "D", "medium"],
    ["Brauzer nima uchun ishlatiladi?", "Faylni o‘chirish uchun", "Internet saytlarini ochish uchun", "Hisob-kitob qilish uchun", "Hujjatlarda hisob-kitob va jadval tuzish uchun ishlatiladi", "B", "easy"],
    ["Hujjatni boshqalarga ulashganda xavfsizlik uchun nima yaxshi?", "Hammaga tahrir ruxsatini berish", "Havolani hamma odamga ochiq tarqatib, to'liq tahrir ruxsatini berish", "Parolni ham birga yuborish", "Faqat kerakli odamlarga, minimal ruxsat berish", "D", "medium_plus"],
  ]),
  tasks: [
    task("Ikki sonni kiritib, yig‘indisini chiqaradigan algoritmni oddiy pseudokod (yoki qadamlar) ko‘rinishida yozing.", [["Sonlarni kiritish", 1], ["Qo‘shish amali", 2], ["Natijani chiqarish", 1], ["Qadamlar tartibli", 1]]),
    task("2.5 GB xotirani MB ga o‘tkazing (1 GB = 1024 MB). Hisoblashni va natijani yozing.", [["Hisob 2.5 × 1024", 2], ["Natija 2560 MB", 2], ["Birlik ko‘rsatilgan", 1]]),
    task("n = 6 bo‘lsa, «n juft sonmi?» shartini tekshiring: qoldiq amalini (n % 2) va natijani yozing.", [["n % 2 ishlatildi", 2], ["Qoldiq 0", 1], ["Xulosa: juft", 2]]),
    task("O‘qituvchiga yuboriladigan rasmiy email matnini yozing: mavzu qatori, salomlashuv, 2 jumla asosiy matn va imzo.", [["Mavzu qatori", 1], ["Salomlashuv", 1], ["Aniq 2 jumla matn", 2], ["Imzo", 1]]),
    task("1 dan 10 gacha sonlarni ketma-ket chiqaradigan sikl algoritmini qadamlar bilan tasvirlang: boshlanish, shart, takrorlash, tugash.", [["Boshlanish", 1], ["Shart", 1], ["Takrorlanuvchi qism", 2], ["Tugash", 1]]),
  ],
};

const S9: SampleTest = {
  id: "s9-backend",
  grade: 9,
  quarter: 1,
  subject: "Advanced Back-end va DevOps",
  emoji: "🐍",
  choice: rows([
    ["Python’da ekranga natija chiqarish funksiyasi qaysi?", "write()", "echo()", "input()", "print()", "D", "easy"],
    ["Python’da foydalanuvchidan ma’lumot olish funksiyasi qaysi?", "scan()", "get()", "input()", "read()", "C", "easy"],
    ["Butun son uchun Python ma’lumot turi qaysi?", "bool", "int", "float", "str", "B", "easy"],
    ["Kasrli (haqiqiy) son uchun Python turi qaysi?", "float", "list", "str", "int", "A", "easy"],
    ["Matn qiymati Python’da qaysi turda saqlanadi?", "int", "char", "str", "text", "C", "easy"],
    ["Python’da bir qatorlik izoh qaysi belgi bilan boshlanadi?", "-- belgisi", "/* belgisi", "// belgisi", "# belgisi", "D", "medium"],
    ["len('salom') ifodasining natijasi nechaga teng?", "1", "5", "4", "6", "B", "medium"],
    ["2 ** 3 ifodasining natijasi nechaga teng?", "8", "9", "6", "5", "A", "medium"],
    ["10 % 3 ifodasining natijasi nechaga teng?", "1", "0", "3", "7", "A", "medium"],
    ["range(1, 5) qaysi qiymatlarni beradi?", "0, 1, 2, 3, 4", "1, 2, 3, 4, 5", "1 va 5", "1, 2, 3, 4", "D", "medium"],
    ["Python’da ro‘yxat (list) qaysi qavs bilan yoziladi?", "{ } figurali qavs", "( ) dumaloq qavs", "< > burchakli qavs", "[ ] kvadrat qavs", "D", "medium"],
    ["Dictionary ma’lumotni qanday saqlaydi?", "Faqat sonlar ro‘yxatida", "Faqat matn qatorida", "Kalit-qiymat juftligida", "Takrorsiz to‘plamda", "C", "medium"],
    ["if operatori nimaga asoslanib ishlaydi?", "Internet tezligiga", "Shartning rost yoki yolg‘onligiga", "Satrning uzunligiga", "Faylning hajmi va satrlar uzunligiga qarab avtomatik ishlaydi", "B", "medium"],
    ["for sikli nima uchun ishlatiladi?", "Shartni bir marta tekshirish uchun", "Ketma-ketlik bo‘ylab takrorlash uchun", "Faylni ochish uchun", "Funksiya yaratish uchun", "B", "medium"],
    ["while sikli qachon davom etadi?", "Shart rost bo‘lib turgan vaqt", "Faqat bir martagina", "Ketma-ketlik to'liq tugaguncha, cheksiz ravishda takrorlanadi", "Faqat xato chiqqanda", "A", "medium"],
    ["try/except nima uchun kerak?", "Sikllarni tezlashtirish uchun", "Xatolarni ushlab, dastur ishini davom ettirish uchun", "Barcha sikllarni bir necha barobar tezlashtirish uchun ishlatiladi", "O‘zgaruvchi e’lon qilish uchun", "B", "medium_plus"],
    ["Funksiya qaysi kalit so‘z bilan e’lon qilinadi?", "func", "fun", "def", "function", "C", "medium"],
    ["== operatori nimani tekshiradi?", "Qiymat berishni", "Ikki qiymatning tengligini", "Darajani", "Faqat butun sonlardan iborat qiymatlarni tartib bilan saqlaydi", "B", "medium"],
    ["= operatori nima qiladi?", "Qoldiq topadi", "Tenglikni tekshiradi", "O‘zgaruvchiga qiymat beradi", "Qo‘shish amalini bajaradi", "C", "medium"],
    ["Tuple list’dan nimasi bilan farq qiladi?", "Faqat son saqlashi bilan", "Doim tezroq ishlashi bilan", "Kalit va qiymat juftliklari ko'rinishida ma'lumotni saqlaydi", "O‘zgarmas (immutable) bo‘lishi bilan", "D", "medium_plus"],
    ["Set (to‘plam) qanday xususiyatga ega?", "Kalit-qiymatda saqlaydi", "Faqat kalit-qiymat juftliklarini tartibsiz holda saqlaydi", "Takrorlanmas elementlarni saqlaydi", "Tartibli indeksga ega", "C", "medium"],
    ["Interpreter kodni qanday bajaradi?", "Buyruqlarni qator-ma-qator talqin qilib", "Avval to‘liq mashina tiliga aylantirib", "Faqat tekshirib, bajarmasdan", "O‘zi avtomatik yozib", "A", "medium"],
    ["open() funksiyasi nima uchun ishlatiladi?", "Veb-sahifa ochish uchun", "Dasturni ishga tushirish uchun", "Yangi oyna ochish uchun", "Faylni ochish uchun", "D", "medium"],
    ["DRY prinsipi nimani tavsiya qiladi?", "Izoh yozmaslikni", "O‘zgaruvchilarni o‘chirishni", "Bir xil kodni takrorlamaslikni", "Kodni ko‘p takrorlashni", "C", "medium"],
    ["Git asosan nima uchun ishlatiladi?", "Kod versiyalarini boshqarish uchun", "Internet tezlashtirish uchun", "Rasm tahrirlash uchun", "Rasmlarni tahrirlab, chiroyli ko'rinishga keltirish uchun kerak", "A", "medium_plus"],
  ]),
  tasks: [
    task("Kod xato beradi (matn va son qo‘shilyapti). Tuzatilgan kodni va natijani yozing.", [["Xato: str + int", 2], ["Tuzatish: str(5) yoki vergul bilan print", 2], ["Natija", 1]], 'print("Ball: " + 5)'),
    task("Kod xato beradi — s o‘zgaruvchisi sikldan oldin aniqlanmagan. Tuzatilgan kodni va natijani yozing.", [["Sikldan oldin s = 0 qo‘shildi", 3], ["Natija 10", 1], ["Izoh", 1]], "for i in range(5):\n    s = s + i\nprint(s)"),
    task("[2, 4, 6] ro‘yxatidagi sonlar yig‘indisini hisoblaydigan Python kodini yozing va natijani ko‘rsating.", [["sum() yoki sikl bilan yig‘indi", 3], ["Natija 12", 2]]),
    task("n = 8 bo‘lsa, n % 2 orqali juft/toqlikni aniqlaydigan Python kodini (if/else) yozing va natijani ko‘rsating.", [["if n % 2 == 0", 2], ["else — toq", 1], ["Kod to‘g‘ri", 1], ["Natija «juft»", 1]]),
    task("Foydalanuvchidan son olib, 100 ni shu songa bo‘ladigan kod yozing. Nolga bo‘linishni try/except bilan ushlang.", [["input va int", 1], ["Bo‘lish", 1], ["try/except", 2], ["Xabar", 1]]),
  ],
};

const S10: SampleTest = {
  id: "s10-uxui",
  grade: 10,
  extraGrades: [11],
  quarter: 1,
  subject: "Advanced UX/UI dizayn va Advanced Front-end",
  emoji: "🎨",
  choice: rows([
    ["Responsiv dizayn asosan nimani ta’minlaydi?", "Faqat sahifadagi ranglar va shriftlarning yorqinligini belgilovchi omil", "Interfeys turli ekran o‘lchamida qulay ko‘rinishini", "Server ishlash tezligini", "Faqat rang yorqinligini", "B", "easy"],
    ["CSS’da media query nima qiladi?", "Serverga ma'lumot so'rovi yuborib, javobni qaytarib beradigan vosita", "Serverga so‘rov yuboradi", "Ekran xususiyatiga qarab stil qoidasini qo‘llaydi", "Ma’lumotni bazaga saqlaydi", "C", "medium"],
    ["Semantik HTML tegi (masalan <nav>) nimaga yordam beradi?", "Sahifani tezlashtiradi", "Kontent vazifasini brauzer va yordamchi texnologiyaga bildiradi", "Sahifaning yuklanish tezligini bir necha barobar oshirishga xizmat qiladi", "Faylni kichraytiradi", "B", "medium"],
    ["Rasm uchun alt atributi nima uchun kerak?", "Rangni o‘zgartirish uchun", "Rasmni kattalashtirish uchun", "Rasm mazmunini matn bilan ifodalash uchun", "Rasmni kattalashtirib, chiroyli ko'rinishga keltirish uchun kerak", "C", "easy"],
    ["A/B sinovida nima taqqoslanadi?", "Bir vaqtning o'zida ikki xil serverning ishlashini taqqoslash", "Bir vazifada ikki dizayn variantining natijasi", "Ikki dasturlash tili", "Ikki fayl formati", "B", "medium_plus"],
    ["UCD (foydalanuvchiga yo‘naltirilgan dizayn) markazida nima turadi?", "Dizaynerning shaxsiy didi va kompaniya logotipi talablari", "Foydalanuvchi ehtiyoji va vazifalari", "Serverning imkoniyati", "Kompaniya logotipi", "B", "medium"],
    ["Empathy map nimani jamlaydi?", "Foydalanuvchi o‘ylashi, his qilishi, aytishi va qilishini", "Fayllar ro‘yxatini", "Server loglarini", "Serverning ichki loglari va texnik ko'rsatkichlarini jamlaydi", "A", "medium"],
    ["User story odatiy shakli qanday?", "«Foydalanuvchi sifatida ... uchun ... qilmoqchiman»", "«Server ... bajaradi»", "«Fayl ... saqlanadi»", "«Server avtomatik ravishda kerakli amalni bajaradi» ko'rinishida", "A", "medium"],
    ["Vizual ierarxiya nimaga yordam beradi?", "Muhim axborot va keyingi amalni tez ilg‘ashga", "Serverni tezlashtirishga", "Faylni shifrlashga", "Faylning umumiy hajmini kichraytirib, tez yuklashga yordam beradi", "A", "medium_plus"],
    ["Wireframe nimani ko‘rsatadi?", "Yakuniy ranglarni", "Sahifaning yakuniy ranglari va bezaklarini batafsil ko'rsatadi", "Sahifa tuzilishi va elementlar joylashuvini", "Foydalanuvchilar sonini", "C", "easy"],
    ["Low-fidelity prototip odatda qanday bo‘ladi?", "To‘liq rangli yakuniy dizayn", "Ishlaydigan tayyor dastur", "Tez tayyorlanadigan, batafsil bezaksiz tuzilma", "To'liq rangli, batafsil bezatilgan va ishga tayyor yakuniy dizayn", "C", "medium"],
    ["CSS grid qaysi vazifaga mos?", "Ma'lumotlarni serverda saqlash va shifrlashga mo'ljallangan", "Rasmni shifrlashga", "Ma’lumotni saqlashga", "Elementlarni qator va ustunlarda joylashtirishga", "D", "medium"],
    ["Sarlavha h1 dan to‘g‘ridan h3 ga sakrasa qanday xavf bor?", "Kontent ierarxiyasi va yordamchi texnologiyada chalkashlik", "Fayl kattalashadi", "Sahifa umuman ochilmaydi", "Sahifaning umuman ochilmay qolishiga va yuklanmasligiga olib keladi", "A", "medium_plus"],
    ["Matn va fon kontrasti nima uchun tekshiriladi?", "Ranglar soni uchun", "Faylning umumiy hajmi va server tezligini tekshirish uchun", "Server tezligi uchun", "Matn turli sharoitda o‘qilishi uchun", "D", "medium"],
    ["Accessibility (qulaylik) nimani ko‘zlaydi?", "Faqat katta shriftni", "Faqat tez serverni", "Turli ehtiyojli odamlar ham foydalana olishini", "Faqat eng ko'p rang va animatsiya ishlatilishini nazarda tutadi", "C", "easy"],
    ["Usability (foydalanish qulayligi) nimani anglatadi?", "Xususiyatlar sonini", "Ranglarning yorqinligini", "Vazifani oson va samarali bajarish imkonini", "Mahsulotda imkon qadar ko'p xususiyat bo'lishini anglatadi", "C", "medium"],
    ["Intervyuda «Bu qulay, to‘g‘rimi?» deyish nega nomaqbul?", "Savol javobni ma’lum tomonga yetaklaydi", "Juda uzun bo‘lgani uchun", "Savol juda uzun va texnik atamalarga boy bo'lgani uchun nomaqbul", "Rasmiy bo‘lgani uchun", "A", "medium_plus"],
    ["Foydalanuvchi intervyusida qaysi savol foydaliroq?", "«Buni tavsiya qilasizmi?»", "«Bizning yangi dizaynimiz sizga yoqadimi?» degan yetaklovchi savol", "«Bizning dizayn yoqadimi?»", "«Oxirgi marta bu vazifani qanday bajargansiz?»", "D", "medium"],
    ["Persona nima uchun yaratiladi?", "Tadqiqotga tayangan namunaviy foydalanuvchini aks ettirish uchun", "Narx belgilash uchun", "Logotip chizish uchun", "Loyihada ishlatiladigan ranglar palitrasini belgilab berish uchun kerak", "A", "easy"],
    ["UX va UI o‘rtasidagi farq qanday?", "UX — server, UI — fayl", "UX — interfeys ranglari, UI — serverning ishlash tezligi demak", "Ikkisi mutlaqo bir xil", "UX — foydalanish tajribasi, UI — interfeys ko‘rinishi", "D", "medium"],
    ["Mobil ekranda keng jadval kesilib ketsa, qaysi yechim ma’qul?", "Ustunlarni qayta joylash yoki boshqariladigan ko‘rinish", "Shriftni kattalashtirish", "Jadvalni butunlay o‘chirish", "Jadvalni butunlay o'chirib, o'rniga oddiy rasm qo'yib qo'yish", "A", "medium_plus"],
    ["Dizayn qarorini himoya qilishda qaysi dalil kuchliroq?", "Eng ko‘p rang", "Tadqiqot, vazifa natijalari va mos metrikalar", "Dizaynerning shaxsiy didi va eng ko'p yoqqan rang varianti", "Raqobatchining nusxasi", "B", "medium_plus"],
    ["Tugma faqat rang bilan ajratilgan bo‘lsa, qaysi yaxshilanish mos?", "Yana bitta rang qo‘shish", "Shriftni kichraytirish", "Tugmaga yana bitta yorqinroq rang qo'shib, ajratib ko'rsatish", "Aniq matnli yorliq va ko‘rinadigan fokus holati", "D", "medium_plus"],
    ["Prototipni foydalanuvchida sinashning foydasi nima?", "Narxni oshirish", "Muammolarni erta va arzon aniqlash", "Serverning ishlash tezligini sezilarli oshirib beradi", "Serverni tezlashtirish", "B", "medium"],
    ["Dizayn tizimi (design system) nima beradi?", "Bir martalik rasm", "Bir martalik ishlatiladigan, o'zgarmas tayyor dizayn fayli", "Internet tezligi", "Yagona, qayta ishlatiladigan qoidalar va komponentlar", "D", "easy"],
  ]),
  tasks: [
    task("Noto‘g‘ri yondashuv quyida. Buni qulayroq, semantik elementga aylantirib yozing va nega shunday qilganingizni izohlang.", [["<button> ishlatildi", 3], ["Sabab: klaviatura / qulaylik / accessibility", 2]], '<div onclick="yubor()">Yuborish</div>'),
    task("Media query yozing: ekran kengligi 600px dan kichik bo‘lsa, .menu elementi display:block bo‘lsin. CSS kodini yozing.", [["@media (max-width:600px)", 2], [".menu{display:block}", 2], ["Sintaksis to‘g‘ri", 1]]),
    task("«Vazifalar ilovasi» uchun 1 ta user story (foydalanuvchi sifatida ... uchun ... qilmoqchiman) va 1 ta qabul mezoni (acceptance criteria) yozing.", [["To‘g‘ri user story shakli", 3], ["Mantiqiy qabul mezoni", 2]]),
    task("Sahifada 3 rasm bor: logotip, mahsulot surati, bezak chizig‘i. Har biriga mos alt matni bo‘yicha qaror yozing (bezak uchun bo‘sh alt).", [["Logotip alt", 1], ["Mahsulot surati — mazmunli alt", 2], ["Bezak — bo‘sh alt=\"\"", 2]]),
    task("Mahsulotlar ro‘yxati sahifasi uchun 5 elementli wireframe’ni ASCII belgilarda chizing (sarlavha, filtr, mahsulot kartasi, sahifalash, savat tugmasi).", [["5 element", 3], ["Mantiqiy joylashuv", 1], ["Belgilangan", 1]]),
  ],
};

const S11: SampleTest = {
  id: "s11-pro",
  grade: 11,
  quarter: 1,
  subject: "Professional IT Development",
  emoji: "🚀",
  choice: rows([
    ["SDLC nimani anglatadi?", "Fayl formati", "Dasturiy ta’minotning rejalashdan qo‘llab-quvvatlashgacha hayot sikli", "Serverdagi mavjud ma'lumotni o'zgartirmasdan olib, ekranda ko'rsatish uchun", "Bitta dasturlash tili", "B", "easy"],
    ["Code review nima?", "Kodni butunlay o'chirib tashlab, serverni qaytadan sozlab chiqish jarayoni", "Kodni o‘chirish", "Kod o‘zgarishini boshqalar ko‘rib, sifat va xatoni tekshirishi", "Serverni sozlash", "C", "easy"],
    ["Git’ning asosiy vazifasi qaysi?", "Fayllarni shifrlab, serverga xavfsiz yuklab qo'yish jarayoni", "Fayllardagi o‘zgarishlar tarixini versiyalash", "Internetga ulash", "Faylni shifrlash", "B", "medium"],
    ["Branch nima uchun ishlatiladi?", "Server har bir so'rovni eslab, kontekstni o'zida saqlab qoladi", "Faylni o‘chirish uchun", "Asosiy koddan ajralib o‘zgarish ishlab chiqish uchun", "Serverni o‘chirish uchun", "C", "easy"],
    ["Pull request’ning odatiy maqsadi nima?", "Faylni o‘chirish", "O‘zgarishni ko‘rib chiqib boshqa branchga qo‘shish", "Internetni tezlashtirish", "Bitta modul imkon qadar ko'p vazifani bajarishi kerakligini", "B", "medium"],
    ["git commit nimani ifodalaydi?", "Internet tezligini", "Repository tarixidagi nomlangan o‘zgarishlar to‘plamini", "Server IP manzilini", "Qisqa, noaniq nomlar va juda uzun funksiyalar ishlatishni", "B", "medium"],
    ["JSON object qanday tuziladi?", "Kalit-qiymat juftlari jingalak qavs { } ichida", "Kodni butunlay o'chirib, serverni qaytadan sozlash jarayoni", "Kvadrat qavs ichida", "Dumaloq qavs ichida", "A", "medium"],
    ["JSON array qanday yoziladi?", "Kvadrat qavs [ ] ichida tartiblangan qiymatlar", "Jingalak qavs ichida", "Dumaloq qavs ichida", "Internet tezligi, fayl hajmi va ranglar sonini qiyinlashtiradi", "A", "medium"],
    ["JSON matn qiymati ichidagi qo‘shtirnoq qanday yoziladi?", "Teskari qiya chiziq bilan escape qilinadi", "Ikki marta yoziladi", "O‘chirib tashlanadi", "Loyiha uchun serverlar va ranglar palitrasini tanlash", "A", "medium_plus"],
    ["REST API’da resurs odatda qanday manzillanadi?", "Qo'shtirnoq butunlay olib tashlanadi yoki umuman yozilmaydi", "Port orqali", "URL orqali, masalan /tasks/", "Fayl hajmi orqali", "C", "medium"],
    ["HTTP GET odatda qaysi ishga mos?", "Resursni o‘chirish", "Serverni o‘chirish", "Resursni olish", "Rang tanlash", "C", "easy"],
    ["HTTP POST odatda nima uchun ishlatiladi?", "Serverni o‘chirish", "Faylni shifrlash", "Mavjud resursni serverdan olib, faqat ekranga ko'rsatib berish", "Ma’lumot yuborib yangi resurs yoki amal yaratish", "D", "medium"],
    ["HTTP 201 status kodi odatda nimani bildiradi?", "So‘rov natijasida yangi resurs yaratildi", "Ruxsat berilmadi", "So'ralgan resurs serverda topilmaganini bildiruvchi javob", "Serverning ichki xatosi", "A", "medium_plus"],
    ["REST’ning stateless yondashuvi nimani anglatadi?", "Server har bir so'rovni va undan oldingi butun kontekstni eslab qoladi", "Server har so‘rovni eslab qoladi", "So‘rovlar o‘zaro bog‘liq", "Har so‘rov o‘zini tushunish uchun zarur kontekstni olib keladi", "D", "medium_plus"],
    ["Single Responsibility tamoyili nimani tavsiya qiladi?", "Bitta modul imkon qadar ko'p vazifani bajarishi kerakligini", "Nomlar qisqa bo‘lishini", "Modulning o‘zgarishiga bitta asosiy sabab bo‘lishini", "Hamma ishni bitta funksiya qilishini", "C", "medium"],
    ["Dependency Inversion tamoyilining mohiyati qaysi?", "Hamma modul bir-biriga qattiq bog‘lanishi", "Abstraksiya umuman ishlatilmasligi", "Modullar aniq abstraksiyalarga tayanishi kerak", "Kod ko‘p takrorlanishi", "C", "medium_plus"],
    ["Clean Code’ning yaxshi amaliyoti qaysi?", "Ma’noli nomlar va tushunarli kichik funksiyalar", "Barcha modullar bir-biriga qattiq bog'lanib turishi kerakligini", "Juda uzun funksiyalar", "Izohsiz murakkab kod", "A", "medium"],
    ["Observer pattern’ning asosiy g‘oyasi qaysi?", "Bitta nusxa yaratib, uni butunlay yashirib qo'yish g'oyasi", "Faqat bitta nusxa yaratish", "Obyektni butunlay yashirish", "Holat o‘zgarganda obunachilarga xabar berish", "D", "medium"],
    ["Factory pattern qachon foydali?", "Obyekt yaratish tafsilotini chaqiruvchi koddan ajratishda", "Internetga ulashda", "Faylni o‘chirishda", "Obyektni butunlay yashirib, faylni o'chirish uchun qo'llaniladi", "A", "medium"],
    ["Talablarni aniqlash bosqichida nima muhim?", "Kodni yozib bo‘lish", "Faqat ranglarni tanlab, serverni sotib olishga qaratiladi", "Server sotib olish", "Foydalanuvchi ehtiyojlari va qabul mezonlarini kelishish", "D", "medium"],
    ["PR’da katta, aloqasiz o‘zgarishlar jamlansa nima qiyinlashadi?", "Review qilish, sababni tushunish va xatoni ajratish", "Internet tezligi, fayl hajmi va ranglar sonini oshirib yuboradi", "Internet tezligi", "Ranglar soni", "A", "medium_plus"],
    ["Vaqt taxminidagi noaniqlikni qanday kamaytirish mumkin?", "Taxminni atayin bir necha barobar oshirib belgilab qo'yish", "Ishni kichik vazifalarga ajratib taxminlash", "Taxminni atayin oshirib yuborish", "Bitta katta vazifa qoldirish", "B", "medium"],
    ["MVP uchun qaysi yondashuv mos?", "Hamma funksiyani birdaniga qilish", "Barcha funksiyalarni birdaniga, to'liq ishlab chiqishni talab qiladi", "Hech narsa chiqarmaslik", "Asosiy qiymatni sinaydigan minimal funksiyalarni chiqarish", "D", "medium_plus"],
    ["Sprint davomida talab keskin o‘zgarsa, jamoa nima qilgani ma’qul?", "O‘zicha hal qilib yuborish", "Ta’sir va ustuvorlikni manfaatdor tomon bilan kelishish", "Barcha ishni to‘xtatish", "Jamoa o'zicha, hech kim bilan kelishmasdan hal qilib yuborishi", "B", "medium_plus"],
    ["REST endpoint /users/17/tasks/ nimani anglatishi ehtimol?", "17 ta alohida serverni va ularning IP manzillarini bildiradi", "17-port raqamini", "17 rangli faylni", "17-ID li foydalanuvchiga tegishli tasklar to‘plamini", "D", "medium_plus"],
  ]),
  tasks: [
    task("SDLC’ning 5 asosiy bosqichini tartib bilan yozing va har biriga 2–3 so‘zli vazifa yozing.", [["Bosqichlar ketma-ketligi to‘g‘ri", 2], ["Har bosqich vazifasi", 2], ["Qo‘llab-quvvatlash qayd etilgan", 1]]),
    task("Bitta vazifa (task) uchun JSON object yozing: id (son), sarlavha (matn), bajarildi (true/false).", [["To‘g‘ri { } va kalitlar", 3], ["Qiymat tiplari mos", 2]]),
    task("«Buyurtmalar» (orders) resursi uchun REST endpointlar yozing: ro‘yxatni olish, bitta buyurtmani olish, yangi yaratish (metod + URL).", [["GET /orders/", 1], ["GET /orders/{id}/", 2], ["POST /orders/", 2]]),
    task("Quyidagi funksiyani Clean Code bo‘yicha yaxshilang: 2 ta yaxshilanish taklif qiling va nega.", [["Ma’noli funksiya nomi", 2], ["Ma’noli argument nomlari", 2], ["Qisqa izoh / tip", 1]], "def f(a, b): return a + b"),
    task("4 soatlik deb baholangan vazifa 2 kun kechikdi. (a) Nega bo‘lishi mumkin, (b) kelgusida qanday aniqroq taxminlaysiz — har biriga 1–2 jumla.", [["Mumkin bo‘lgan sabab", 2], ["Kichik vazifalarga bo‘lish", 2], ["Xavfni hisobga olish", 1]]),
  ],
};

export const SAMPLE_TESTS: SampleTest[] = [S8, S9, S10, S11];

const BY_ID = new Map(SAMPLE_TESTS.map((s) => [s.id, s]));

export const isSampleId = (id: unknown): id is SampleId => typeof id === "string" && BY_ID.has(id as SampleId);
export const getSample = (id: SampleId): SampleTest => BY_ID.get(id)!;
/** Sinf yechadigan namunalar: avval o'z sinfiniki, keyin qo'shimchalari (11-sinf: Professional IT + UX/UI) */
export const samplesForGrade = (grade: number | null | undefined): SampleTest[] =>
  typeof grade !== "number" ? [] : [...SAMPLE_TESTS.filter((s) => s.grade === grade), ...SAMPLE_TESTS.filter((s) => s.extraGrades?.includes(grade))];
/** Sinfning asosiy namunasi */
export const sampleForGrade = (grade: number | null | undefined): SampleTest | null => samplesForGrade(grade)[0] ?? null;

export const sampleTitle = (s: SampleTest) => `${s.grade}-sinf · ${s.subject}`;
export const sampleMaxScore = (s: SampleTest) => s.choice.length * SAMPLE_CHOICE_POINTS + s.tasks.length * SAMPLE_TASK_POINTS;

/** O'quvchiga yuboriladigan ko'rinish — javoblarsiz, baholash mezoni ham yashirin (yakunlangach ochiladi) */
export interface SampleView {
  id: SampleId;
  grade: number;
  quarter: number;
  subject: string;
  emoji: string;
  choice: { prompt: string; options: string[]; level: SampleLevel }[];
  tasks: { prompt: string; code?: string; points: number }[];
}

export function sampleView(s: SampleTest): SampleView {
  return {
    id: s.id,
    grade: s.grade,
    quarter: s.quarter,
    subject: s.subject,
    emoji: s.emoji,
    choice: s.choice.map((q) => ({ prompt: q.prompt, options: [...q.options], level: q.level })),
    tasks: s.tasks.map((t) => ({ prompt: t.prompt, ...(t.code ? { code: t.code } : {}), points: t.rubric.reduce((n, r) => n + r.points, 0) })),
  };
}

/** Nazariy qism bali: har to'g'ri javob — 3 ball */
export function gradeChoices(s: SampleTest, picks: (number | null)[]): { correct: boolean[]; score: number } {
  const correct = s.choice.map((q, i) => picks[i] === q.answer);
  return { correct, score: correct.filter(Boolean).length * SAMPLE_CHOICE_POINTS };
}

/** Amaliy qism: o'quvchi har topshiriq mezonlarini o'zi belgilaydi — belgilangan bandlar bali yig'iladi */
export function gradeTasks(s: SampleTest, checks: boolean[][]): { perTask: number[]; score: number } {
  const perTask = s.tasks.map((t, i) => t.rubric.reduce((n, r, j) => n + (checks[i]?.[j] ? r.points : 0), 0));
  return { perTask, score: perTask.reduce((a, b) => a + b, 0) };
}

/** PDF havolasi (ustozga — kalit bilan, o'quvchiga — kalitsiz; server o'zi tanlaydi) */
export const samplePdfUrl = (id: SampleId, download = false) => `/api/samples?id=${id}${download ? "&download=1" : ""}`;
