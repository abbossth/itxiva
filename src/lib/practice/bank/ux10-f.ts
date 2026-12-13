import { topic } from "./helpers";

// 10–11-sinf · UI/UX (qo'shimcha, 3): amaliy vaziyatlar — «dizayner sifatida nima qilasiz?» savollari.

export const journeyCases = topic("ux10", "journey", (t) => {
  t.c(1, "User journey qaysi nuqtadan boshlanadi?", ["Foydalanuvchida ehtiyoj paydo bo'lgan paytdan", "Ilova ochilgan paytdan", "To'lov paytidan", "Dizayner chizishni boshlagan paytdan"], "Yo'l ehtiyojdan boshlanadi: «Ovqat buyurtma qilishim kerak».");
  t.c(2, "Journey'da his-tuyg'ular qatori nima uchun kerak?", ["Qaysi bosqichda foydalanuvchi xursand yoki asabiy bo'lishini ko'rish uchun", "Dizaynni chiroyli qilish uchun", "Kod yozish uchun", "Narxni hisoblash uchun"], "Emotsiya pasaygan joy — yaxshilanishi kerak bo'lgan joy.");
  t.c(2, "Kutubxonadan kitob olish yo'lida pain point qaysi?", ["Kitob borligini bilish uchun kutubxonaga borib so'rash kerakligi", "Kitobni o'qish", "Kutubxonaga kirish", "Kitobni qaytarish sanasi yozilgani"], "Ortiqcha yurish — og'riqli nuqta; onlayn katalog — imkoniyat.");
  t.c(3, "Journey'da bitta bosqichda 3 ta pain point topildi. Qaysi birini birinchi hal qilish kerak?", ["Eng ko'p foydalanuvchiga ta'sir qiladigan va maqsadga to'sqinlik qiladiganini", "Eng osonini", "Eng chiroylisini", "Tasodifiy birini"], "Ustuvorlik: ta'sir kuchi × foydalanuvchilar soni.");
  t.c(3, "Journey xaritasi kim uchun foydali?", ["Butun jamoa uchun: dizayner, dasturchi, menejer, marketing", "Faqat dizayner uchun", "Faqat mijoz uchun", "Hech kim uchun"], "Journey jamoaga foydalanuvchini bir xil tushunishga yordam beradi.");
  t.c(2, "Onlayn ro'yxatdan o'tishda SMS kod 5 daqiqa kelmadi. Bu nima?", ["Pain point", "Touchpoint emas", "Imkoniyat", "Maqsad"], "Kutish va noaniqlik — pain point.");
  t.w(3, "Foydalanuvchi brend bilan uchrashadigan joy inglizcha qanday ataladi? (1 so'z)", ["touchpoint", "touch point"], "Touchpoint — aloqa nuqtasi.");
});

export const cjmCases = topic("ux10", "cjm", (t) => {
  t.c(1, "CJM qanday ko'rinishda tuziladi?", ["Jadval yoki vizual xarita: ustunlar — bosqichlar, qatorlar — harakat, his, muammo", "Faqat matnli insho", "Kod fayli", "Bitta rasm"], "CJM — vizual jadval.");
  t.c(2, "CJM'da «Imkoniyatlar» qatori nimaga xizmat qiladi?", ["Topilgan muammolarni hal qilish g'oyalarini yozishga", "Reklama joyini belgilashga", "Narxni ko'rsatishga", "Raqobatchini tanqid qilishga"], "Muammo → imkoniyat: CJM'ning amaliy natijasi.");
  t.c(2, "Sodiqlik bosqichida mijozni ushlab qolish uchun nima qilinadi?", ["Bonus dasturi, shaxsiy takliflar, sifatli qo'llab-quvvatlash", "Narxni oshirish", "Ilovani o'chirish", "Reklamani to'xtatish"], "Sodiq mijoz qaytib keladi va boshqalarga tavsiya qiladi.");
  t.c(3, "CJM tuzishdan oldin nima qilish shart?", ["Mijozlar bilan intervyu va analitika orqali ma'lumot yig'ish", "Logotip chizish", "Kod yozish", "Narx belgilash"], "Ma'lumotsiz CJM — taxmin, real yo'l emas.");
  t.c(3, "Bitta CJM barcha mijozlar uchun yetarlimi?", ["Yo'q — har asosiy persona uchun alohida CJM tuzilishi mumkin", "Ha, doim bitta", "CJM umuman kerak emas", "Faqat direktor uchun bittasi"], "Talaba va ota-onaning yo'li har xil — personaga qarab CJM.");
  t.c(2, "CJM'dagi «Xabardorlik» bosqichida qaysi touchpoint ko'proq uchraydi?", ["Ijtimoiy tarmoqdagi reklama va do'stlar tavsiyasi", "To'lov chekida", "Shaxsiy kabinet sozlamalari", "Qaytarish arizasi"], "Xabardorlik — mijoz brend haqida endi biladi.");
  t.w(2, "CJM'da emotsiyalar odatda qanday ko'rinishda chiziladi? (2 so'z: «… chizig'i»)", ["egri chiziq", "emotsiya egri chizig'i", "egri chizig'i"], "Emotsiya egri chizig'i — ko'tarilish va tushishlar.");
});

export const flowsCases = topic("ux10", "flows", (t) => {
  t.c(1, "User flow nima?", ["Foydalanuvchining kirish nuqtasidan maqsadgacha bo'lgan yo'li, tarmoqlari bilan", "Ilovaning rang palitrasi", "Server arxitekturasi", "Dizayner ish grafigi"], "User flow — qadamlar va qarorlar xaritasi.");
  t.c(2, "Flow chizishning foydasi qaysi?", ["Ortiqcha qadamlar va berk ko'chalarni oldindan ko'rish", "Dizaynni rangli qilish", "Kod yozishni tezlashtirish", "Logotip yaratish"], "Muammo chizmada topilsa, uni tuzatish arzon.");
  t.c(2, "Flow'da «Foydalanuvchi tizimga kirganmi?» qaysi shaklda yoziladi?", ["Romb", "Oval", "To'g'ri to'rtburchak", "Doira"], "Savol/qaror — romb: ha va yo'q tarmoqlari.");
  t.c(3, "Ro'yxatdan o'tish flow'ida «Email allaqachon band» holati unutilgan. Natijada nima bo'lishi mumkin?", ["Dasturchi bu holatni qilmaydi va foydalanuvchi tushunarsiz xatoga duch keladi", "Hech narsa", "Ilova tezlashadi", "Dizayn chiroyliroq bo'ladi"], "Flow'da barcha muqobil va xato yo'llari ko'rsatilishi kerak.");
  t.c(3, "Task flow'ni qachon ishlatish qulay?", ["Bitta aniq vazifaning (masalan, parolni tiklash) qadamlarini ko'rsatishda", "Butun ilovaning barcha yo'llarini ko'rsatishda", "Rang tanlashda", "Logotip chizishda"], "Task flow — chiziqli, bitta vazifa.");
  t.c(1, "Flow diagrammada yo'nalish nima bilan ko'rsatiladi?", ["Strelka", "Romb", "Oval", "Rang"], "Strelka — keyingi qadam.");
  t.w(3, "Foydalanuvchi davom eta olmaydigan ekran inglizcha qanday ataladi? (2 so'z)", ["dead end", "deadend"], "Dead end — berk ko'cha.");
});

export const storiesCases = topic("ux10", "stories", (t) => {
  t.c(1, "User story'da «rol» nima?", ["Kim uchun: o'quvchi, ustoz, ota-ona", "Funksiya narxi", "Dasturlash tili", "Ekran o'lchami"], "Rol — foydalanuvchi turi.");
  t.c(2, "«Men o'quvchi sifatida bahoimni ko'rishni istayman» — bu story'da nima yetishmaydi?", ["Sabab («chunki …»)", "Rol", "Maqsad", "Hech narsa"], "Sabab story'ning qiymatini tushuntiradi va to'g'ri yechim tanlashga yordam beradi.");
  t.c(2, "Qabul qilish mezoni nima uchun kerak?", ["Story qachon to'liq bajarilganini aniq tekshirish uchun", "Story'ni uzunroq qilish uchun", "Dizaynni bezash uchun", "Narxni belgilash uchun"], "Mezonsiz «bajarildi» har kimga har xil tushuniladi.");
  t.c(3, "Qaysi qabul qilish mezoni yaxshi yozilgan?", ["«Parol 8 belgidan kam bo'lsa, maydon tagida qizil xabar chiqadi va tugma faol bo'lmaydi»", "«Parol qismi yaxshi ishlashi kerak»", "«Hammaga yoqishi kerak»", "«Tez bo'lsin»"], "Yaxshi mezon — aniq va tekshiriladigan.");
  t.c(3, "Epic nima?", ["Bir nechta kichik story'larga bo'linadigan katta talab", "Bitta tugma", "Xato turi", "Rang palitrasi"], "Masalan, «Onlayn to'lov» epic'i: karta qo'shish, to'lash, chek olish story'lari.");
  t.c(2, "Senariy user story'dan nimasi bilan farq qiladi?", ["Senariy — kontekst va qadamlar bilan qisqa hikoya; story — qisqa talab formulasi", "Ular bir xil", "Senariy faqat kod", "Story faqat rasm"], "Senariy foydalanuvchi vaziyatini jonli tasvirlaydi.");
  t.w(2, "Bir nechta story'ga bo'linadigan katta talab inglizcha qanday ataladi? (1 so'z)", ["epic"], "Epic — katta talab.");
});

export const ucdCases = topic("ux10", "ucd", (t) => {
  t.c(1, "Design Thinking nechta bosqichdan iborat?", ["5", "3", "7", "10"], "Empathize, Define, Ideate, Prototype, Test.");
  t.c(2, "Ideate bosqichida qaysi qoida muhim?", ["Avval ko'p g'oya, tanqid keyinroq", "Faqat bitta g'oya", "Faqat rahbar fikri", "G'oyalarni yozmaslik"], "Brainstorm'da g'oyalar sifatidan oldin soni muhim.");
  t.c(2, "Define bosqichining natijasi nima?", ["Aniq muammo bayoni (problem statement)", "Tayyor ilova", "Logotip", "Narx ro'yxati"], "Masalan: «O'quvchilar uy vazifasi muddatini unutadi, chunki eslatma yo'q».");
  t.c(3, "Test bosqichida foydalanuvchi qiynalsa, dizayner nima qilmasligi kerak?", ["Darhol yordam berib, qanday bosishni ko'rsatish", "Kuzatib, qayerda to'xtaganini yozish", "«Nima o'ylayapsiz?» deb so'rash", "Sinovni oxirigacha davom ettirish"], "Yordam bersangiz, real muammoni ko'rmaysiz.");
  t.c(3, "Design Thinking chiziqli jarayonmi?", ["Yo'q — istalgan bosqichdan oldingisiga qaytish mumkin", "Ha, faqat oldinga", "Faqat bir marta bajariladi", "Faqat Test bosqichidan iborat"], "Test natijasi Define yoki Ideate'ga qaytarishi mumkin — iteratsiya.");
  t.w(2, "Design Thinking'ning birinchi bosqichi inglizcha (1 so'z).", ["Empathize", "Empathise"], "Empathize — empatiya.");
});

export const prototypeCases = topic("ux10", "prototype", (t) => {
  t.c(1, "Prototipning asosiy maqsadi nima?", ["G'oyani ishlab chiqishdan oldin arzon sinash", "Yakuniy mahsulotni sotish", "Kod yozish", "Reklama qilish"], "Xatoni prototipda topish kodda topishdan ancha arzon.");
  t.c(2, "Qaysi vosita prototiplash uchun ishlatiladi?", ["Figma", "Excel", "Word", "Paint 3D"], "Figma, Adobe XD, ProtoPie, Framer — prototiplash vositalari.");
  t.c(2, "Wireframe'da nega rang ishlatilmaydi?", ["E'tibor tuzilma va joylashuvga qaratilishi uchun", "Rang qimmat bo'lgani uchun", "Figma rangni qo'llamaydi", "Qonun taqiqlaydi"], "Rang muhokamani chalg'itadi; avval tuzilma kelishiladi.");
  t.c(3, "Hi-fi prototipning kamchiligi nima?", ["Yasash ko'p vaqt oladi va foydalanuvchilar mayda vizual detallarni tanqid qilib, asosiy g'oyani o'tkazib yuborishi mumkin", "Umuman bosilmaydi", "Rang yo'q", "Telefonga yuborib bo'lmaydi"], "Shuning uchun boshida lo-fi, oxirida hi-fi.");
  t.c(3, "Prototip sinovidan keyin nima qilinadi?", ["Topilgan muammolar asosida dizayn o'zgartiriladi va qayta sinaladi", "Prototip tashlab yuboriladi va hech narsa o'zgarmaydi", "Darhol mahsulot chiqariladi", "Foydalanuvchi aybdor deb topiladi"], "Prototip → sinov → o'zgartirish → yana sinov.");
  t.w(3, "Statik, lekin real ranglar va rasmlarga ega vizual maket inglizcha nomi (1 so'z).", ["mockup", "mock-up"], "Mockup — statik vizual dizayn.");
});

export const elementsCases = topic("ux10", "elements", (t) => {
  t.c(1, "Secondary tugma qanday vazifaga ega?", ["Qo'shimcha, kam muhim amallar uchun (masalan «Bekor qilish»)", "Sahifadagi eng muhim amal", "Faqat bezak", "Faqat havolalar uchun"], "Primary — asosiy, secondary — ikkinchi darajali.");
  t.c(2, "Ikonka ostida matn (label) nima uchun foydali?", ["Ikonkaning ma'nosi hammaga ham tushunarli bo'lmasligi mumkin", "Joyni egallash uchun", "Rang uchun", "Kerak emas"], "Ikonka + yozuv — tushunarlilik oshadi.");
  t.c(2, "Mobil tab bar'da nechta band bo'lishi tavsiya etiladi?", ["3–5", "1", "8–10", "15"], "Ko'p band — kichik bosish maydoni va chalkashlik.");
  t.c(3, "Hamburger menyuning kamchiligi nima?", ["Bo'limlar yashiringan — foydalanuvchilar ularni kamroq topadi", "Juda ko'p joy egallaydi", "Faqat desktopda ishlaydi", "Bosib bo'lmaydi"], "«Ko'rinmagan narsa — yo'q narsa»: muhim bo'limlarni ko'rinarli qiling.");
  t.c(3, "Disabled tugma bilan bog'liq yaxshi amaliyot?", ["Nega faol emasligini tushuntirish (masalan, «Barcha maydonlarni to'ldiring»)", "Hech narsa demaslik", "Tugmani yashirish", "Tugmani qizil qilish"], "Foydalanuvchi nima qilishi kerakligini bilishi kerak.");
  t.w(2, "Sahifadagi asosiy amal tugmasi qanday ataladi? (inglizcha, 1 so'z)", ["primary"], "Primary button — asosiy tugma.");
});

export const uikitCases = topic("ux10", "uikit", (t) => {
  t.c(1, "Dizayn tizimining asosiy foydasi nima?", ["Butun mahsulot bir xil ko'rinadi va jamoa tezroq ishlaydi", "Har ekran boshqacha bo'ladi", "Dizayner kerak bo'lmaydi", "Rang ishlatilmaydi"], "Izchillik va tezlik — dizayn tizimining ikki asosiy foydasi.");
  t.c(2, "UI kit va dizayn tizimining farqi nima?", ["Dizayn tizimi UI kit'dan tashqari qoidalar, tamoyillar va kodni ham o'z ichiga oladi", "Ular bir xil", "UI kit kattaroq", "Dizayn tizimida komponent bo'lmaydi"], "UI kit — qismlar; dizayn tizimi — qismlar + ularni ishlatish qoidalari.");
  t.c(3, "Komponentni yangilaganda 200 ta ekran avtomatik yangilandi. Bu nimaning afzalligi?", ["Component–Instance bog'lanishining", "Smart animate'ning", "Layout grid'ning", "Pipetkaning"], "Asosiy komponent o'zgarsa, barcha nusxalar ham o'zgaradi.");
  t.c(2, "Style guide'da odatda nima bo'ladi?", ["Ranglar palitrasi, matn uslublari, oraliqlar va ikonkalar", "Faqat kod", "Faqat mijozlar ro'yxati", "Narxlar"], "Style guide — vizual qoidalar qo'llanmasi.");
  t.w(3, "Instance'da asosiy komponentdan farqli o'zgartirilgan xususiyat inglizcha qanday ataladi? (1 so'z)", ["override"], "Override — qayta yozish.");
});

export const researchCases = topic("ux10", "research", (t) => {
  t.c(2, "Usability test paytida foydalanuvchidan nima so'raladi?", ["Fikrini ovoz chiqarib aytishi (think aloud)", "Jim turishi", "Dizaynni baholashi 1–10", "Kod yozishi"], "«Think aloud» — foydalanuvchi o'ylayotganini aytadi, siz sabablarni tushunasiz.");
  t.c(3, "Raqobatchilar tahlilining maqsadi nima?", ["Bozordagi yechimlarning kuchli va zaif tomonlarini o'rganib, o'z imkoniyatlarini topish", "Ularning dizaynini aynan ko'chirish", "Ularni tanqid qilish", "Narxni tushirish"], "Ko'chirish emas — o'rganish va farqlanish.");
  t.c(2, "Intervyuda nechta foydalanuvchi bilan gaplashish odatda yetarli?", ["5–8 kishi (takrorlanuvchi fikrlar chiqquncha)", "1 kishi", "1000 kishi", "Hech kim"], "Sifat tadqiqotda chuqurlik muhim, son emas.");
  t.w(3, "Usability testida foydalanuvchi fikrini ovoz chiqarib aytishi usuli inglizcha nomi (2 so'z).", ["think aloud", "thinkaloud"], "Think aloud — ovoz chiqarib fikrlash.");
});

export const personaCases = topic("ux10", "persona", (t) => {
  t.c(2, "Loyihada nechta persona bo'lishi odatda yetarli?", ["2–4 ta asosiy persona", "Bitta foydalanuvchiga bitta (1000 ta)", "Hech bo'lmasa 50 ta", "Persona kerak emas"], "Ko'p persona jamoani chalg'itadi; asosiy foydalanuvchi guruhlari uchun 2–4 ta.");
  t.c(3, "Persona'dagi iqtibos (quote) nima uchun kerak?", ["Personaning asosiy ehtiyojini bir jumlada jonli eslatish uchun", "Bezak uchun", "Kod uchun", "Narx uchun"], "Masalan: «Menga eng muhimi — telefonda tez ishlashi».");
  t.c(3, "Anti-persona nima?", ["Mahsulot aynan kim uchun EMASligini ko'rsatuvchi obraz", "Eng yaxshi mijoz", "Raqobatchi kompaniya", "Dizayner o'zi"], "Anti-persona ortiqcha funksiyalarni rad etishga yordam beradi.");
  t.w(2, "Empatiya xaritasining «his qiladi» qismi inglizcha (1 so'z).", ["Feels"], "Feels — his-tuyg'ular.");
});

export const strategyCases = topic("ux10", "strategy", (t) => {
  t.c(2, "Retention nima uchun muhim?", ["Yangi mijoz jalb qilish eski mijozni saqlashdan qimmatroq", "Faqat dizayn uchun", "Kodni kamaytiradi", "Ahamiyatsiz"], "Qaytib kelayotgan foydalanuvchi — mahsulot qiymat berayotganining belgisi.");
  t.c(3, "Ilova yuklab olinmoqda, lekin 1 haftadan keyin 90% foydalanuvchi qaytmayapti. Qaysi ko'rsatkich muammoli?", ["Retention", "Konversiya (yuklab olish)", "Bounce rate", "Sahifa tezligi"], "Yuklab olish yaxshi, lekin qolish (retention) past.");
  t.c(3, "Qaysi maqsad o'lchanadigan (SMART) maqsad?", ["«3 oyda ro'yxatdan o'tish konversiyasini 4% dan 6% ga oshirish»", "«Saytni yaxshilash»", "«Foydalanuvchilar xursand bo'lsin»", "«Chiroyli dizayn qilish»"], "Aniq raqam va muddat bo'lsa, natijani tekshirish mumkin.");
  t.w(2, "Saytga 4000 kishi kirdi, 120 tasi xarid qildi. Konversiya necha foiz? (son)", ["3", "3%"], "120 / 4000 × 100 = 3%.");
});

export const principlesCases = topic("ux10", "principles", (t) => {
  t.c(2, "«Eslab qolish emas — tanib olish» tamoyiliga qaysi yechim mos?", ["Ochiluvchi ro'yxatda variantlarni ko'rsatish", "Foydalanuvchidan kodni yoddan yozishni so'rash", "Menyuni yashirish", "Ikonkalardan yozuvlarni olib tashlash"], "Ko'rib tanlash yoddan eslashdan oson.");
  t.c(3, "Forma yuborilgach, hech qanday javob ko'rinmadi va foydalanuvchi tugmani 5 marta bosdi. Qaysi evristika buzilgan?", ["Tizim holati ko'rinishi", "Estetik dizayn", "Yordam va hujjatlar", "Real dunyo tili"], "Yuborilyapti / yuborildi holati ko'rsatilishi kerak edi.");
  t.c(3, "Ekran o'quvchi (screen reader) bilan saytdan foydalanadigan odam uchun eng muhimi?", ["Rasmlarda alt matn va tugmalarda tushunarli nomlar", "Animatsiyalar soni", "Rangli fon", "Katta logotip"], "Ekran o'quvchi alt va label'larni ovoz bilan o'qiydi.");
  t.w(3, "Nielsen evristikalari nechta? (son)", ["10"], "Nielsenning 10 evristikasi.");
});

export const colorCases = topic("ux10", "color", (t) => {
  t.c(2, "Tipografik ierarxiyada eng katta matn qaysi?", ["H1 sarlavha", "Oddiy matn", "Izoh (caption)", "H3 sarlavha"], "H1 > H2 > H3 > matn > izoh.");
  t.c(3, "Qorong'i fonda qaysi matn rangi o'qishga eng qulay?", ["Och kulrang yoki oq", "To'q ko'k", "Qora", "To'q yashil"], "Fon va matn orasida yuqori kontrast bo'lishi kerak.");
  t.c(3, "Xato xabari faqat qizil rangda ko'rsatilgan. Qanday yaxshilash mumkin?", ["Ikonka (⚠) va aniq matn qo'shish", "Rangni to'qroq qizil qilish", "Shriftni kichraytirish", "Xabarni olib tashlash"], "Rang ko'rlikda ham tushunarli bo'lishi uchun belgi va matn kerak.");
});

export const figmaCases = topic("ux10", "figma", (t) => {
  t.c(2, "Figma'da frame va group farqi nima?", ["Frame — mustaqil konteyner (o'lchami, fon, constraints, auto layout); group — oddiy guruhlash", "Ular bir xil", "Group kattaroq", "Frame faqat rasm uchun"], "Ekranlar va komponentlar frame'da quriladi.");
  t.c(3, "Smart animate ishlashi uchun nima shart?", ["Ikki frame'dagi qatlamlar bir xil nomga ega bo'lishi", "Frame'lar har xil rangda bo'lishi", "Faqat matn bo'lishi", "Internet tezligi"], "Smart animate bir xil nomli qatlamlarning farqini animatsiya qiladi.");
  t.w(2, "Figma'da prototipni ko'rish rejimi nomi (inglizcha, 1 so'z; ▶ tugmasi).", ["Present", "present"], "Present — prototipni ishga tushirish.");
});

export const mobileCases = topic("ux10", "mobile", (t) => {
  t.c(2, "Mobil ekranda matn kiritish maydonining yorlig'i (label) qayerda bo'lgani yaxshi?", ["Maydon tepasida doim ko'rinib turishi", "Faqat placeholder ichida (yozganda yo'qoladi)", "Ekran pastida", "Umuman kerak emas"], "Placeholder yozishni boshlaganda yo'qoladi — foydalanuvchi nima yozayotganini unutadi.");
  t.c(3, "iOS'da «orqaga» qaytish odatda qanday amalga oshiriladi?", ["Chap yuqoridagi «‹ Orqaga» tugmasi yoki chap chetdan surish (swipe)", "Faqat tizim tugmasi", "Ilovani yopish", "Telefonni silkitish"], "Android'da tizim «orqaga» tugmasi/ishorasi ham bor; iOS'da ilova o'zi beradi.");
});
