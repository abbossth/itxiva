import { topic } from "./helpers";

// 10/11-sinf · qo'shimcha savollar (har mavzu uchun boshlang'ich va imtihon darajasini to'ldirish).

export const strategyMore = topic("ux10", "strategy", (t) => {
  t.c(1, "Qaysi biri UX ga tegishli savol?", ["«Foydalanuvchi buyurtmani necha qadamda bera oladi?»", "«Tugma qaysi rangda?»", "«Logotip qaysi shriftda?»", "«Serverda qancha RAM bor?»"], "UX — jarayon va tajriba; UI — vizual ko'rinish.");
  t.c(1, "Mahsulot «foydali» (useful) bo'lishi nimani anglatadi?", ["U foydalanuvchining real muammosini hal qiladi", "U chiroyli", "U qimmat", "U ko'p tugmali"], "Chiroyli, lekin keraksiz mahsulot — muvaffaqiyatsiz.");
  t.c(1, "Biznes maqsadiga misol?", ["Oylik obunachilar sonini 20% oshirish", "Tugmani yumaloq qilish", "Ko'k rang tanlash", "Shriftni almashtirish"], "Biznes maqsadi o'lchanadigan natija.");
  t.c(3, "Qaysi holatda UX va biznes maqsadi to'qnashadi?", ["Obunani bekor qilish tugmasini ataylab yashirish — qisqa muddatda daromad, lekin ishonch yo'qoladi", "Formani qisqartirish", "Sayt tezligini oshirish", "Xato xabarlarini tushunarli qilish"], "«Qorong'i patternlar» (dark patterns) — foydalanuvchini aldash; uzoq muddatda biznesga ham zarar.");
  t.c(3, "«Dark pattern» nima?", ["Foydalanuvchini o'z manfaatiga zid harakatga majburlaydigan yoki aldaydigan dizayn hiylasi", "Qora rangli dizayn", "Tungi rejim", "Kod xatosi"], "Masalan, yashirin to'lovlar yoki «Yo'q, men pul tejashni yoqtirmayman» kabi uyaltiruvchi tugmalar.");
  t.w(1, "User Experience qisqartmasi (2 harf).", ["UX"], "UX — User Experience (foydalanuvchi tajribasi). UI — User Interface (interfeys). UX his qilinadi, UI ko'rinadi.");
});

export const ucdMore = topic("ux10", "ucd", (t) => {
  t.c(1, "UCD jarayonining markazida kim turadi?", ["Foydalanuvchi", "Dizayner", "Direktor", "Dasturchi"], "User-Centered — foydalanuvchiga yo'naltirilgan.");
  t.c(1, "Design Thinking nechta bosqichdan iborat?", ["5 ta", "3 ta", "7 ta", "10 ta"], "Empathize, Define, Ideate, Prototype, Test.");
  t.c(1, "Test bosqichida nima qilinadi?", ["Prototip real foydalanuvchilar bilan sinab ko'riladi", "Kod yoziladi", "Narx belgilanadi", "Logotip chiziladi"], "Test — taxminlarni tekshirish.");
  t.c(2, "«Qanday qilib biz ...?» (How might we...?) savollari qaysi bosqichda ishlatiladi?", ["Define va Ideate oralig'ida — muammoni g'oya yaratishga aylantirish uchun", "Faqat Test da", "Faqat kod yozishda", "Hech qachon"], "«Qanday qilib biz ota-onalarga baholarni tez ko'rsatishimiz mumkin?»");
  t.c(3, "Design Thinking qaysi turdagi muammolar uchun ayniqsa foydali?", ["Noaniq, odamlar xatti-harakatiga bog'liq murakkab muammolar", "Oddiy arifmetik masalalar", "Faqat texnik server muammolari", "Allaqachon yechimi aniq masalalar"], "Yechim noma'lum bo'lsa — empatiya va sinov orqali izlanadi.");
});

export const principlesMore = topic("ux10", "principles", (t) => {
  t.c(1, "Qaysi biri accessibility (a11y) ga misol?", ["Rasmlarga alt matn yozish", "Saytga reklama qo'shish", "Shriftni kichraytirish", "Kontrastni pasaytirish"], "Alt matn ko'zi ojizlarga yordam beradi.");
  t.c(1, "Usability yaxshi bo'lgan mahsulotda foydalanuvchi...", ["Vazifani tez, oson va kam xato bilan bajaradi", "Ko'p yordam so'raydi", "Doim adashadi", "Qo'llanma o'qishi shart"], "Yaxshi interfeys o'zini o'zi tushuntiradi.");
  t.c(1, "WCAG nima?", ["Veb kontent accessibility bo'yicha xalqaro qo'llanma (standart)", "Grafik dastur", "Shrift nomi", "Brauzer"], "Web Content Accessibility Guidelines.");
  t.c(1, "Simplicity tamoyiliga misol?", ["Kirish sahifasida faqat login, parol va «Kirish» tugmasi", "Kirish sahifasida 20 ta havola", "Har joyda animatsiya", "Uchta turli menyu"], "Kerakli narsa — ko'p, ortiqcha — yo'q.");
  t.c(2, "«Moslashuvchanlik va samaradorlik» evristikasiga misol?", ["Tajribali foydalanuvchilar uchun tezkor tugmalar (Ctrl + S)", "Barcha funksiyalarni yashirish", "Faqat bitta yo'l", "Har safar qo'llanma ko'rsatish"], "Yangi boshlovchiga oson, tajribaliga tez.");
  t.c(3, "Video darsda subtitrlar bo'lishi qaysi tamoyilga xizmat qiladi?", ["Accessibility — eshitishida muammosi borlar va shovqinli joydagilar uchun", "Faqat estetika", "8-pt grid", "Konversiya"], "Accessibility ko'pincha hammaga foydali bo'ladi («curb cut effect»).");
});

export const journeyMore = topic("ux10", "journey", (t) => {
  t.c(1, "Qaysi biri touchpoint'ga misol?", ["Ilovadan kelgan SMS-xabar", "Foydalanuvchining tushligi", "Ob-havo", "Kompaniya ofisi rangi"], "SMS — brend bilan aloqa nuqtasi.");
  t.c(1, "User journey nima uchun chiziladi?", ["Foydalanuvchi tajribasini bosqichma-bosqich ko'rib, muammolarni topish uchun", "Ofisni bezash uchun", "Kod yozish uchun", "Narx belgilash uchun"], "Ko'rinmagan muammoni tuzatib bo'lmaydi.");
  t.c(1, "Pain point topilganda nima qilinadi?", ["Uni hal qiluvchi yechim g'oyalari izlanadi", "E'tiborsiz qoldiriladi", "Foydalanuvchi ayblanadi", "Journey o'chiriladi"], "Pain point — yaxshilash imkoniyati.");
  t.c(2, "Qaysi touchpoint mahsulotdan TASHQARIDA?", ["Do'stning og'zaki tavsiyasi", "Ilova bosh sahifasi", "Savat ekrani", "To'lov formasi"], "Journey mahsulotdan oldin va keyin ham davom etadi.");
  t.c(3, "Kinoteatr chipta ilovasida eng katta pain point «chipta QR kodini zalga kirishda topa olmaslik» ekan. Yaxshi yechim?", ["Seans vaqti yaqinlashganda QR kodni bosh ekranda va bildirishnomada ko'rsatish", "Chiptani faqat emailga yuborish", "QR kodni sozlamalar ichiga yashirish", "Ilovani yopish"], "Kerakli narsani kerakli vaqtda ko'rsatish.");
});

export const researchMore = topic("ux10", "research", (t) => {
  t.c(1, "Intervyu qaysi turdagi tadqiqot?", ["Sifat (qualitative)", "Miqdoriy", "Moliyaviy", "Texnik"], "Kam odam, chuqur ma'lumot.");
  t.c(1, "So'rovnoma (survey) qaysi turdagi tadqiqot?", ["Ko'pincha miqdoriy (quantitative)", "Faqat sifat", "Kuzatish", "Prototip"], "Ko'p odamdan sonli javoblar.");
  t.c(1, "Respondent kim?", ["Tadqiqotda savollarga javob beruvchi ishtirokchi", "Dizayner", "Dasturchi", "Investor"], "Respondent — javob beruvchi.");
  t.c(2, "Usability test natijasida odatda nima olinadi?", ["Topilgan muammolar ro'yxati va ularning jiddiyligi", "Tayyor kod", "Yangi logotip", "Reklama"], "Har muammo: qayerda, nechta odamda, qanchalik jiddiy.");
  t.c(3, "Bir xil muammo 5 test ishtirokchisidan 4 tasida uchradi. Bu muammo...", ["Jiddiy va ustuvor — birinchi navbatda tuzatilishi kerak", "Tasodifiy, e'tiborsiz qoldiriladi", "Foydalanuvchilar aybdor", "Faqat bitta odamning fikri"], "Ko'pchilikda takrorlanadigan muammo — tizimli muammo.");
});

export const personaMore = topic("ux10", "persona", (t) => {
  t.c(1, "Persona kartochkasida «Maqsadlar» qismida nima yoziladi?", ["Foydalanuvchi nimaga erishmoqchi ekanligi", "Uning parolidagi belgilar", "Ilova kodi", "Kompaniya daromadi"], "Masalan: «Kechqurun 10 daqiqada ovqat buyurtma qilish».");
  t.c(1, "Empatiya xaritasining «Thinks» qismi nimani bildiradi?", ["O'ylaydi", "Aytadi", "Qiladi", "His qiladi"], "Thinks — o'ylaydi.");
  t.c(2, "Personaning «texnologiya bilan munosabati» nima uchun muhim?", ["Interfeys murakkabligini foydalanuvchi tajribasiga moslash uchun", "Shrift tanlash uchun", "Narx uchun", "Ahamiyatsiz"], "Pensioner va dasturchi uchun bir xil interfeys bir xil qulay emas.");
  t.c(3, "Qaysi holat «yomon persona» belgisi?", ["Persona tadqiqotsiz, jamoaning stereotiplari asosida yozilgan", "Personada aniq maqsad bor", "Persona intervyular asosida", "Personada iqtibos bor"], "Stereotip persona noto'g'ri qarorlarga olib boradi.");
  t.w(1, "Empatiya xaritasining «aytadi» qismi inglizcha nomi?", ["Says", "say"], "Says — aytadi: intervyudagi to'g'ridan-to'g'ri iqtiboslar. To'rt qism: Says, Thinks, Does, Feels.");
});

export const storiesMore = topic("ux10", "stories", (t) => {
  t.c(1, "User story qaysi uch qismdan iborat?", ["Rol, maqsad, sabab", "Rang, shrift, o'lcham", "Kod, test, server", "Ism, yosh, manzil"], "Kim — nima — nega.");
  t.c(1, "User story'ni kim tushunishi kerak?", ["Butun jamoa: dizayner, dasturchi, menejer", "Faqat dasturchi", "Faqat mijoz", "Hech kim"], "Oddiy tilda yoziladi.");
  t.c(1, "Given — When — Then formatida «Given» nimani bildiradi?", ["Boshlang'ich holat (shart)", "Harakat", "Natija", "Muddat"], "Given — berilgan holat.");
  t.c(2, "«Men ota-ona sifatida farzandim davomatini ko'rishni istayman, chunki u darsga borganiga ishonch hosil qilmoqchiman.» Bu yerda rol qaysi?", ["Ota-ona", "Farzand", "Davomat", "Dars"], "Rol — «Men ... sifatida».");
  t.c(3, "INVEST dagi «V» (Valuable) nimani anglatadi?", ["Story foydalanuvchi yoki biznes uchun qiymat yaratishi", "Story vizual bo'lishi", "Story video bo'lishi", "Story tez yozilishi"], "Qiymatsiz story — keraksiz ish.");
});

export const cjmMore = topic("ux10", "cjm", (t) => {
  t.c(1, "CJM qanday ko'rinishda bo'ladi?", ["Bosqichlar ustunlarda, jihatlar qatorlarda joylashgan jadval/vizual xarita", "Faqat matn", "Faqat kod", "Faqat rasm"], "Jadval + emotsiya chizig'i.");
  t.c(1, "CJM da «Xarid» bosqichidan keyin odatda qaysi bosqich keladi?", ["Foydalanish", "Xabardorlik", "Taqqoslash", "Reklama"], "Xariddan keyin mahsulotdan foydalaniladi.");
  t.c(2, "CJM uchun ma'lumot manbai bo'la OLMAYDI?", ["Dizaynerning «menimcha shunday» degan taxmini (tekshirilmagan)", "Mijozlar bilan intervyu", "Qo'llab-quvvatlash xizmatiga kelgan murojaatlar", "Sayt analitikasi"], "CJM real ma'lumotga tayanishi kerak.");
  t.c(3, "Emotsiya chizig'i «Foydalanish» bosqichida eng yuqori, «Ro'yxatdan o'tish»da eng past. Xulosa?", ["Mahsulot yoqadi, lekin ro'yxatdan o'tish qiyin — avval onboardingni soddalashtirish kerak", "Mahsulot yomon", "Hech narsa o'zgartirilmaydi", "Reklamani ko'paytirish kerak"], "Eng past nuqta — eng katta imkoniyat.");
});

export const colorMore = topic("ux10", "color", (t) => {
  t.c(1, "RGB qisqartmasi nimani bildiradi?", ["Red, Green, Blue (qizil, yashil, ko'k)", "Red, Gray, Black", "Rang, Grafik, Belgi", "Right, Good, Big"], "Ekran ranglari uch nur aralashmasidan hosil bo'ladi.");
  t.c(1, "Sans-serif shriftga misol?", ["Arial", "Times New Roman", "Georgia", "Garamond"], "Arial, Inter, Roboto — sans-serif.");
  t.c(1, "Serif shriftga misol?", ["Times New Roman", "Arial", "Roboto", "Inter"], "Times New Roman — klassik serif.");
  t.c(2, "HEX kodida «FF» qaysi songa teng?", ["255", "100", "16", "99"], "F = 15; FF = 15 × 16 + 15 = 255.");
  t.c(2, "Qaysi HEX kod sof qizil?", ["#FF0000", "#00FF00", "#0000FF", "#FFFF00"], "#RRGGBB: faqat R maksimal.");
  t.c(3, "Bir sahifada 4 xil urg'u rangi ishlatilgan va hamma tugmalar yorqin. Muammo?", ["Urg'u hamma joyda — hech narsa ajralib turmaydi; 60-30-10 qoidasi buzilgan", "Muammo yo'q", "Ranglar juda kam", "Faqat shrift muammosi"], "Urg'u rangi kam ishlatilsa kuchli bo'ladi.");
});

export const gridMore = topic("ux10", "grid", (t) => {
  t.c(1, "8-pt tizimida eng kichik yordamchi qadam odatda necha px?", ["4", "1", "3", "10"], "Mayda joylarda (ikonka va matn orasi) 4px ishlatiladi.");
  t.c(2, "Planshet uchun odatiy grid necha ustunli?", ["8", "2", "16", "24"], "Desktop 12, planshet 8, mobil 4.");
  t.c(2, "Responsive gridda ekran torayganda nima bo'ladi?", ["Ustunlar soni kamayadi (12 → 8 → 4), elementlar qayta joylashadi", "Hamma narsa kichrayib, bir xil qoladi", "Sahifa yopiladi", "Gorizontal scroll paydo bo'ladi"], "Breakpoint'larda maket moslashadi.");
  t.c(3, "Kontrast orqali ierarxiya yaratishga misol?", ["Asosiy tugma to'q ko'k, qolganlari kulrang konturli", "Hamma tugma bir xil rangda", "Hamma matn bir xil o'lchamda", "Rangsiz sahifa"], "Eng muhim element eng kontrastli.");
});

export const elementsMore = topic("ux10", "elements", (t) => {
  t.c(1, "Default holat nima?", ["Elementning odatiy, hech qanday harakat qilinmagan holati", "Bosilgan holat", "Faol emas holat", "Xato holati"], "Default — boshlang'ich ko'rinish.");
  t.c(1, "Tab bar odatda qayerda joylashadi?", ["Mobil ekranning pastida", "Ekran o'rtasida", "Faqat desktop yuqorisida", "Sahifa oxirida (footer'da)"], "Bosh barmoq oson yetadi.");
  t.c(2, "Disabled tugma qachon ishlatiladi?", ["Amalni hali bajarib bo'lmaganda (masalan, majburiy maydonlar to'ldirilmagan)", "Har doim", "Tugma chiroyli bo'lishi uchun", "Hech qachon"], "Lekin foydalanuvchiga NEGA faol emasligini ham tushuntirish kerak.");
  t.c(3, "Ikonkasiz, faqat belgidan iborat (masalan, ⚙) tugma uchun accessibility nuqtai nazaridan nima qo'shiladi?", ["Matnli yorliq yoki aria-label (ekran o'quvchi uchun nom)", "Ko'proq rang", "Animatsiya", "Hech narsa"], "Ekran o'quvchi «tugma» deb emas, «Sozlamalar» deb o'qishi kerak.");
});

export const uikitMore = topic("ux10", "uikit", (t) => {
  t.c(1, "Qaysi biri UI kit komponenti?", ["Tugma (Button)", "Server", "Ma'lumotlar bazasi", "Router"], "Tugma, input, checkbox, kartochka — komponentlar.");
  t.c(1, "Figma'da komponentning nusxasi qaysi belgi bilan ko'rsatiladi?", ["Bo'sh romb (◇) ikonka", "Yulduzcha", "Qulf", "Doira"], "Asosiy komponent — to'rtta romb, instance — bitta bo'sh romb.");
  t.c(2, "Auto layout'da «padding» nimani boshqaradi?", ["Konteyner cheti bilan ichidagi kontent orasidagi masofani", "Elementlar orasidagi masofani", "Rangni", "Shriftni"], "Padding — ichki chekinish.");
  t.c(3, "Komponent bilan ishlashda qaysi xato ko'p uchraydi?", ["Instance'ni Detach qilib, asosiy komponent bilan aloqani uzib qo'yish", "Variants yaratish", "Auto layout ishlatish", "Tokenlardan foydalanish"], "Detach qilingan nusxa keyingi yangilanishlarni olmaydi.");
});

export const prototypeMore = topic("ux10", "prototype", (t) => {
  t.c(1, "Lo-fi nimaning qisqartmasi?", ["Low-fidelity — past aniqlik", "Long-file", "Low-filter", "Local-file"], "Fidelity — aniqlik, haqiqatga o'xshashlik.");
  t.c(1, "Sketch (eskiz) qanday yaratiladi?", ["Qo'lda, qog'ozga tez chizib", "Faqat 3D dasturda", "Kod bilan", "Fotoapparat bilan"], "Eskiz — g'oyaning eng tezkor shakli.");
  t.c(2, "Prototipni sinashda nima kuzatiladi?", ["Foydalanuvchi vazifani bajara oladimi, qayerda adashadi", "Faqat rang yoqdimi", "Kod sifati", "Server tezligi"], "Prototip testi — usability test.");
  t.c(3, "Mid-fidelity prototip nima?", ["Lo-fi va hi-fi oralig'i: tuzilma aniq, oddiy interaktivlik bor, lekin yakuniy vizual dizayn yo'q", "Qog'oz eskiz", "Tayyor ilova", "Video"], "Ko'pincha kulrang, lekin bosiladigan wireframe'lar.");
});

export const flowsMore = topic("ux10", "flows", (t) => {
  t.c(1, "User flow qayerdan boshlanadi?", ["Kirish nuqtasidan (entry point): reklama, push, bosh sahifa", "Faqat to'lovdan", "Oxirgi ekrandan", "Serverdan"], "Foydalanuvchi turli joylardan kirishi mumkin.");
  t.c(1, "Flow diagrammasi qaysi vositada chizish qulay?", ["FigJam (yoki Miro)", "Excel", "Paint", "Kalkulyator"], "FigJam'da tayyor shakllar va connectorlar bor.");
  t.c(2, "Task flow'ga misol?", ["«Parolni o'zgartirish»: Sozlamalar → Xavfsizlik → Eski parol → Yangi parol → Saqlash", "Butun ilova xaritasi", "Logotip variantlari", "Rang palitrasi"], "Bitta vazifa, chiziqli qadamlar.");
  t.c(2, "Flowda ikki tarmoq qayta bitta ekranga qo'shilishi mumkinmi?", ["Ha — masalan, login yoki ro'yxatdan o'tishdan keyin ikkalasi ham bosh sahifaga olib boradi", "Yo'q, taqiqlangan", "Faqat kodda", "Faqat qog'ozda"], "Tarmoqlar ajralib, keyin qo'shilishi odatiy hol.");
  t.c(3, "Qaysi flow muammosi «dead end» hisoblanadi?", ["«Buyurtma bekor qilindi» ekranida hech qanday tugma yoki havola yo'q", "Login ekranida ikki tugma bor", "To'lovdan keyin «Bosh sahifaga» tugmasi", "Xato xabarida «Qayta urinish» tugmasi"], "Har ekrandan keyingi yo'l bo'lishi kerak.");
});

export const figmaMore = topic("ux10", "figma", (t) => {
  t.c(1, "Figma'da Ctrl + Z nima qiladi?", ["Oxirgi amalni bekor qiladi (Undo)", "Saqlaydi", "Nusxalaydi", "Yopadi"], "Ctrl + Shift + Z — qaytarish (Redo).");
  t.c(1, "Figma'da ellips (doira) chizish tugmasi?", ["O", "E", "C", "D"], "O — Ellipse; Shift bilan tekis doira.");
  t.c(1, "Figma faylini boshqalar bilan ulashish tugmasi?", ["Share", "Export", "Present", "Delete"], "Share — havola yoki email orqali taklif qilish.");
  t.c(2, "Figma'da «Comment» rejimi nima uchun?", ["Dizayn ustiga izoh qoldirib, jamoa bilan muhokama qilish", "Kod yozish", "Rang tanlash", "Faylni o'chirish"], "C tugmasi — izoh rejimi.");
  t.c(2, "Elementni frame'ning pastki o'ng burchagiga «yopishtirib» qo'yish uchun qaysi constraints tanlanadi?", ["Right va Bottom", "Left va Top", "Center va Center", "Scale"], "Frame kattalashsa ham element o'ng-pastda qoladi.");
  t.c(3, "Interactive component nima?", ["Variants orasidagi o'tishlar komponentning o'zida belgilanadi — har nusxada avtomatik ishlaydi (masalan, toggle)", "Video komponent", "Faqat statik rasm", "Kod komponenti"], "Bir marta sozlang — hamma instance'da ishlaydi.");
});

export const mobileMore = topic("ux10", "mobile", (t) => {
  t.c(1, "iOS'da o'lchov birligi qanday ataladi?", ["pt (point)", "dp", "cm", "em"], "Android — dp, iOS — pt.");
  t.c(1, "Mobil ilovada eng muhim amalni qayerga joylash kerak?", ["Bosh barmoq oson yetadigan pastki qismga", "Yuqori chap burchakka", "Yashirin menyuga", "Sozlamalar ichiga"], "Thumb zone — bosh barmoq oson yetadigan pastki qism: asosiy amallar shu yerga joylashtiriladi.");
  t.c(2, "Splash screen nima?", ["Ilova ochilayotganda qisqa vaqt ko'rinadigan boshlang'ich ekran (logotip)", "Xato ekrani", "To'lov ekrani", "Sozlamalar"], "Splash yuklanish vaqtini «yashiradi»; juda uzun bo'lmasligi kerak.");
  t.c(2, "Onboarding nima?", ["Yangi foydalanuvchiga ilovaning asosiy imkoniyatlarini qisqacha tanishtiradigan ekranlar", "Ilovani o'chirish", "To'lov", "Server sozlash"], "Yaxshi onboarding — qisqa va o'tkazib yuborish mumkin.");
  t.c(3, "Mobil ilovada gesture (masalan, chapga surish — o'chirish) ishlatilganda nima qo'shilishi kerak?", ["Ko'rinadigan muqobil yo'l (tugma) va bekor qilish (Undo) imkoniyati", "Hech narsa — gesture yetarli", "Faqat animatsiya", "Ogohlantirishsiz o'chirish"], "Yashirin gesture'larni hamma ham bilmaydi.");
});

// ---------- «Vaziyat → tushuncha» moslashtirish savollari ----------
type Pair = readonly [string, string];
function matching(t: { c: (l: 1 | 2 | 3, p: string, o: [string, string, string, string], e: string, tip?: string) => void }, rand: () => number, level: 1 | 2 | 3, ask: (s: string) => string, pairs: readonly Pair[], why: (s: string, a: string) => string) {
  const labels = [...new Set(pairs.map((p) => p[1]))];
  for (const [situation, answer] of pairs) {
    const others = labels.filter((l) => l !== answer).sort(() => rand() - 0.5).slice(0, 3);
    t.c(level, ask(situation), [answer, others[0], others[1], others[2]], why(situation, answer));
  }
}

export const principlesMatch = topic("ux10", "principles", (t, rand) => {
  matching(t, rand, 3, (s) => `Qaysi Nielsen evristikasiga misol: ${s}`, [
    ["fayl yuklanayotganda foizli progress bar ko'rsatiladi.", "Tizim holatining ko'rinishi"],
    ["xabar yuborilgach 5 soniya davomida «Bekor qilish» tugmasi turadi.", "Foydalanuvchi nazorati va erkinligi"],
    ["barcha sahifalarda «Saqlash» tugmasi bir xil joyda va rangda.", "Izchillik va standartlar"],
    ["sana maydonida qo'lda yozish o'rniga kalendar tanlagich beriladi.", "Xatolarning oldini olish"],
    ["qidiruv maydoni ostida oxirgi qidiruvlar ko'rsatiladi.", "Eslab qolish emas, tanib olish"],
    ["tajribali foydalanuvchilar uchun Ctrl + K tezkor buyruq paneli bor.", "Moslashuvchanlik va samaradorlik"],
    ["bosh sahifada faqat zarur ma'lumot, ortiqcha bannerlar yo'q.", "Minimalistik dizayn"],
    ["«Karta raqami 16 ta raqamdan iborat bo'lishi kerak» degan xato xabari.", "Xatoni tushunish va tuzatishga yordam"],
    ["savat ikonkasi va «Savat» so'zi ishlatiladi, texnik atamalar emas.", "Real dunyo bilan moslik"],
    ["har bir sahifada «?» tugmasi qisqa yo'riqnomani ochadi.", "Yordam va hujjatlar"],
  ], (s, a) => `«${a}» — ${s.replace(/\.$/, "")}. Nielsen evristikalarini misollar orqali yodlash eng samarali usul.`);
});

export const ucdMatch = topic("ux10", "ucd", (t, rand) => {
  matching(t, rand, 2, (s) => `Design Thinking ning qaysi bosqichi: ${s}`, [
    ["jamoa o'quvchilar bilan suhbatlashib, ularning kundalik muammolarini yozib olmoqda.", "Empathize"],
    ["yig'ilgan ma'lumotlardan «O'quvchilar uy vazifasi muddatini unutadi» degan muammo bayonoti tuzildi.", "Define"],
    ["30 daqiqada stikerlarga 40 ta yechim g'oyasi yozildi.", "Ideate"],
    ["eng yaxshi g'oya qog'ozda bosiladigan ekranlar ko'rinishida yasaldi.", "Prototype"],
    ["5 ta o'quvchi qog'oz prototipda vazifa bajardi, jamoa kuzatdi.", "Test"],
    ["jamoa foydalanuvchilarning bir kunini kuzatib, kundalik yozdi.", "Empathize"],
    ["«Qanday qilib biz ...?» savollari asosida brainstorm o'tkazildi.", "Ideate"],
    ["Figma'da bosiladigan wireframe tayyorlandi.", "Prototype"],
  ], (_s, a) => `Bu ${a} bosqichi. Tartib: Empathize → Define → Ideate → Prototype → Test.`);
});

export const personaMatch = topic("ux10", "persona", (t, rand) => {
  matching(t, rand, 2, (s) => `Empatiya xaritasining qaysi qismiga yoziladi: ${s}`, [
    ["«Menga eng muhimi — tez yetkazib berish», dedi.", "Says (aytadi)"],
    ["Buyurtma berishdan oldin narxlarni 3 ta ilovada solishtiradi.", "Does (qiladi)"],
    ["To'lov paytida kartam ma'lumotlari o'g'irlanmasmikin deb xavotirlanadi.", "Feels (his qiladi)"],
    ["«Bu ilova menga kerakmi o'zi?» degan fikr ichida aylanadi.", "Thinks (o'ylaydi)"],
    ["Ilovani kuniga 2 marta, tushlikda va kechqurun ochadi.", "Does (qiladi)"],
    ["«Interfeys juda chalkash», deb shikoyat qildi.", "Says (aytadi)"],
    ["Buyurtma kechikkanda asabiylashadi.", "Feels (his qiladi)"],
    ["«Balki boshqa ilova arzonroqdir» deb o'ylaydi, lekin aytmaydi.", "Thinks (o'ylaydi)"],
  ], (_s, a) => `${a}. Says/Does — kuzatiladi; Thinks/Feels — xulosa qilinadi.`);
});

export const researchMatch = topic("ux10", "research", (t, rand) => {
  matching(t, rand, 3, (s) => `Qaysi tadqiqot usuli eng mos: ${s}`, [
    ["foydalanuvchilar nega obunani bekor qilayotganini chuqur tushunish kerak.", "Intervyu"],
    ["1000 ta mijozning qoniqish darajasini tez bilish kerak.", "So'rovnoma"],
    ["ikki xil «Sotib olish» tugmasidan qaysi biri ko'proq bosilishini aniqlash kerak.", "A/B test"],
    ["foydalanuvchilar ilovada qaysi ekranda ko'proq chiqib ketishini ko'rish kerak.", "Analitika"],
    ["yangi prototipda odamlar vazifani bajara olishini tekshirish kerak.", "Usability test"],
    ["kassirlar real ish joyida tizim bilan qanday ishlashini ko'rish kerak.", "Kuzatish"],
  ], (_s, a) => `${a}. Sifat usullari «nega?», miqdoriy usullar «qancha?» savoliga javob beradi.`);
});

export const prototypeMatch = topic("ux10", "prototype", (t, rand) => {
  matching(t, rand, 2, (s) => `Bu nima: ${s}`, [
    ["qog'ozga qalam bilan 2 daqiqada chizilgan ekran g'oyasi.", "Sketch (eskiz)"],
    ["kulrang bloklardan iborat, ranglarsiz ekran tuzilmasi.", "Wireframe"],
    ["real ranglar, shriftlar va rasmlar bilan, lekin bosilmaydigan dizayn.", "Mockup"],
    ["ekranlari bog'langan, tugmalari bosiladigan namuna.", "Prototip"],
  ], (_s, a) => `${a}. Tartib: Sketch → Wireframe → Mockup → Prototip.`);
});
