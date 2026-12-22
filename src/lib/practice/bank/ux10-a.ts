import { distinct, pick, rint, topic } from "./helpers";

// 10/11-sinf · I–II bob: UX/UI konsepsiyasi va UX tadqiqotlari.

/** WCAG nisbiy yorqinlik va kontrast nisbati */
function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export const strategy = topic("ux10", "strategy", (t, rand) => {
  t.c(1, "UX (User Experience) nima?", ["Foydalanuvchining mahsulot bilan ishlashdagi butun tajribasi va taassuroti", "Faqat tugmalar rangi", "Dastur kodi", "Server qurilmasi"], "UX — mahsulotdan foydalanish qanchalik oson, tez va yoqimli ekanligi.", "UX — his qilinadi, UI — ko'rinadi.");
  t.c(1, "UI (User Interface) nima?", ["Foydalanuvchi ko'radigan va bosadigan interfeys: tugmalar, ranglar, shriftlar, ekranlar", "Foydalanuvchining his-tuyg'ulari", "Ma'lumotlar bazasi", "Biznes reja"], "UI — UX ning ko'rinadigan qismi.");
  t.c(1, "UX va UI munosabatini eng to'g'ri ifodalovchi tasdiq?", ["UI — UX ning bir qismi; chiroyli UI yomon UX ni qutqarmaydi", "UX va UI bir xil narsa", "UI muhim, UX ahamiyatsiz", "UX faqat dasturchilar ishi"], "Chiroyli, lekin chalkash ilova — UI yaxshi, UX yomon.");
  t.c(1, "Yaxshi UX biznesga qanday foyda keltiradi?", ["Ko'proq mijoz maqsadli amalni bajaradi, qaytib keladi, qo'llab-quvvatlash xarajati kamayadi", "Hech qanday foyda yo'q", "Faqat dizaynerlar maoshi oshadi", "Sayt sekinlashadi"], "UX — investitsiya: konversiya va sodiqlik oshadi.");
  t.c(1, "Konversiya nima?", ["Tashrif buyuruvchilarning maqsadli amalni (xarid, ro'yxatdan o'tish) bajargan ulushi", "Sayt rangi", "Server tezligi", "Reklama narxi"], "Konversiya = maqsadli amal bajarganlar / barcha tashrif buyuruvchilar × 100%.");
  t.c(2, "KPI nima?", ["Asosiy samaradorlik ko'rsatkichi — maqsadga qanchalik erishilganini o'lchovchi son", "Dizayn dasturi", "Shrift turi", "Rang palitrasi"], "UX KPI misollari: konversiya, retention, vazifani bajarish vaqti, NPS.");
  t.c(2, "Retention (ushlab qolish) ko'rsatkichi nimani o'lchaydi?", ["Foydalanuvchilarning qancha qismi mahsulotga qaytib kelishini", "Sahifa yuklanish tezligini", "Tugmalar sonini", "Reklama ko'rishlar sonini"], "Masalan, 7-kun retention 40% — 100 kishidan 40 tasi bir haftadan keyin ham foydalanmoqda.");
  t.c(2, "A/B test nima?", ["Ikki variantni turli foydalanuvchilar guruhiga ko'rsatib, qaysi biri yaxshiroq ishlashini o'lchash", "Ikki dizaynerning bahsi", "Alfavit bo'yicha saralash", "Faqat ranglarni tanlash"], "Masalan: A — yashil tugma, B — ko'k tugma; qaysi birida konversiya yuqori?");
  t.c(2, "NPS (Net Promoter Score) qaysi savolga asoslanadi?", ["«Bu mahsulotni do'stingizga tavsiya qilish ehtimolingiz qancha (0–10)?»", "«Sayt rangi yoqdimi?»", "«Necha yoshdasiz?»", "«Qaysi brauzerdan foydalanasiz?»"], "NPS = tavsiya qiluvchilar (9–10) % − tanqidchilar (0–6) %.");
  t.c(2, "Onlayn do'kon savatdan to'lovga o'tishda ko'p xaridor chiqib ketmoqda. UX nuqtai nazaridan birinchi qadam?", ["Ma'lumotlarni (analitika, foydalanuvchi intervyusi) o'rganib, aniq sababni topish", "Darhol butun saytni qayta chizish", "Narxlarni oshirish", "Reklamani ko'paytirish"], "UX qarori taxminga emas, ma'lumotga asoslanadi.");
  t.c(3, "A/B testda A variant: 2000 tashrif, 60 xarid; B variant: 1500 tashrif, 60 xarid. Qaysi biri samaraliroq?", ["B (4% > 3%)", "A (60 = 60, lekin tashrif ko'p)", "Bir xil", "Aniqlab bo'lmaydi"], "A: 60/2000 = 3%; B: 60/1500 = 4%. Mutlaq son emas, ulush (konversiya) solishtiriladi.", "Doim foizni solishtiring, xom sonni emas.");
  t.c(3, "Qaysi biri UX qarorining biznes maqsadiga bog'langan to'g'ri misoli?", ["«Ro'yxatdan o'tish formasini 8 maydondan 3 taga qisqartirib, ro'yxatdan o'tishni 20% oshirish»", "«Tugmani chiroyliroq qilish»", "«Saytga ko'proq animatsiya qo'shish»", "«Yangi shrift tanlash, chunki yoqadi»"], "Yaxshi UX maqsadi aniq va o'lchanadigan bo'ladi.");
  t.c(3, "Retention past, lekin yangi foydalanuvchilar ko'p. Bu nimani anglatadi?", ["Odamlar keladi, lekin qiymat topmay ketib qolmoqda — onboarding va asosiy tajribani o'rganish kerak", "Hammasi a'lo", "Reklama yomon", "Server sekin"], "Jalb qilish ishlaydi, ushlab qolish ishlamaydi — muammo mahsulot ichida.");
  t.c(1, "Quyidagilardan qaysi biri UI elementi?", ["Tugma rangi va shakli", "Foydalanuvchining hafsalasi pir bo'lishi", "Biznes daromadi", "Bozor tadqiqoti"], "UI — ko'rinadigan elementlar.");
  t.c(2, "Mahsulotdagi muammo foydalanuvchiga qanchalik ko'p vaqt yo'qotsa, bu qaysi UX KPI da ko'rinadi?", ["Vazifani bajarish vaqti (time on task)", "Logotip o'lchami", "Shriftlar soni", "Ranglar soni"], "Time on task — foydalanuvchi vazifani qancha vaqtda bajarishi.");
  t.w(1, "Foydalanuvchi ko'radigan interfeys qisqacha qanday ataladi? (2 harf)", ["UI"], "UI — User Interface.");
  t.w(2, "Ikki variantni solishtiruvchi test qanday ataladi? (masalan: A/B test)", ["A/B test", "A/B", "AB test", "A/B testing", "ab test"], "A/B test — ikki variant solishtiriladi.");
  t.w(3, "500 tashrifdan 25 tasi xarid qildi. Konversiyani foizda yozing (faqat son).", ["5", "5%"], "25 / 500 × 100 = 5%.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 14 && guard++ < 400) {
    const visits = pick(rand, [200, 400, 500, 800, 1000, 1200, 1600, 2000, 2500, 4000, 5000]);
    const pct = pick(rand, [1, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
    const conv = (visits * pct) / 100;
    if (!Number.isInteger(conv)) continue;
    const kind = rint(rand, 0, 1);
    if (kind === 0) {
      const prompt = `Saytga ${visits} kishi kirdi, ${conv} tasi ro'yxatdan o'tdi. Konversiya necha foiz?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(`${pct}%`, [`${pct / 10}%`, `${conv}%`, `${pct * 2}%`, `${Math.round((visits / conv) * 10) / 10}%`], () => `${pct + 1}%`), `${conv} / ${visits} × 100 = ${pct}%.`, "Konversiya = maqsadli amal / tashriflar × 100.");
    } else {
      const prompt = `Konversiya ${pct}%, tashriflar soni ${visits}. Nechta odam xarid qilgan?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.c(2, prompt, distinct(String(conv), [String(conv * 10), String(visits - conv), String(Math.round(conv / 2))], () => String(conv + 5)), `${visits} × ${pct} / 100 = ${conv}.`);
    }
  }
});

export const ucd = topic("ux10", "ucd", (t) => {
  t.c(1, "UCD (User-Centered Design) nima?", ["Har bosqichda foydalanuvchi ehtiyojini markazga qo'yadigan dizayn jarayoni", "Faqat dizaynerga yoqadigan dizayn", "Faqat dasturchi uchun hujjat", "Rang tanlash usuli"], "UCD — «foydalanuvchiga yo'naltirilgan dizayn».");
  t.c(1, "Design Thinking bosqichlari to'g'ri tartibi?", ["Empathize → Define → Ideate → Prototype → Test", "Test → Prototype → Define → Ideate → Empathize", "Ideate → Test → Empathize → Define → Prototype", "Define → Empathize → Test → Ideate → Prototype"], "Avval tushun (empatiya), keyin muammoni aniqla, g'oya top, prototip yasa, sina.", "E-D-I-P-T: «Empatiyadan Testgacha».");
  t.c(1, "Empathize (empatiya) bosqichida nima qilinadi?", ["Foydalanuvchilarni o'rganish: intervyu, kuzatish", "Kod yozish", "Logotip chizish", "Narx belgilash"], "Foydalanuvchining hayoti, muammolari va his-tuyg'ularini tushunish.");
  t.c(1, "Iteratsiya nima?", ["Sinov natijasiga qarab dizaynni qayta-qayta yaxshilash", "Bir marta chizib tugatish", "Dizaynni o'chirish", "Faqat rang almashtirish"], "UCD — aylanma jarayon: sinash → o'rganish → yaxshilash.");
  t.c(1, "FigJam nima uchun ishlatiladi?", ["Jamoa bilan g'oyalar, diagrammalar va brainstorm uchun onlayn doska", "Kod kompilyatsiyasi uchun", "Video montaj uchun", "Ma'lumotlar bazasi uchun"], "FigJam — Figma'ning onlayn oq doskasi: stikerlar, diagrammalar, ovoz berish.");
  t.c(2, "Define bosqichining natijasi nima?", ["Aniq muammo bayonoti: «Foydalanuvchi ... qila olmayapti, chunki ...»", "Tayyor ilova", "Rang palitrasi", "Reklama"], "Yaxshi aniqlangan muammo — yarim yechim.");
  t.c(2, "Ideate bosqichida eng muhim qoida?", ["Avval ko'p g'oya yig'ish, tanqidni keyinga qoldirish", "Faqat bitta g'oya aytish", "Darhol eng arzonini tanlash", "G'oyalarni yozmaslik"], "Brainstormda miqdor sifatni tug'diradi; baholash keyin.");
  t.c(2, "Nega UCD da prototip foydalanuvchi bilan SINALADI?", ["Dizayner taxmini real foydalanuvchi xatti-harakatidan farq qilishi mumkin", "Dizaynni chiroyli qilish uchun", "Vaqt o'tkazish uchun", "Majburiy emas"], "«Siz foydalanuvchi emassiz» — UX ning asosiy qoidasi.");
  t.c(2, "UCD jarayonining birinchi bosqichi qaysi?", ["Foydalanish kontekstini (kim, qayerda, nima uchun) o'rganish", "Yakuniy dizaynni chizish", "Kodni yozish", "Testlash"], "ISO 9241-210: kontekst → talablar → yechim → baholash.");
  t.c(3, "Jamoa ilova g'oyasini prototipda sinadi: 5 foydalanuvchidan 4 tasi «To'lash» tugmasini topa olmadi. UCD bo'yicha keyingi to'g'ri qadam?", ["Muammoni tahlil qilib, dizaynni o'zgartirish va qayta sinash (iteratsiya)", "Foydalanuvchilar ayblanadi, dizayn qoladi", "Ilovani chiqarib yuborish", "Testni to'xtatish"], "Foydalanuvchi adashsa — dizayn aybdor. Tuzatib, qayta sinaladi.");
  t.c(3, "«Biz o'zimiz ham foydalanuvchimiz, tadqiqot shart emas» degan fikr nega xato?", ["Jamoa a'zolari mahsulotni ichdan biladi va real foydalanuvchilar ehtiyojini aks ettirmaydi", "To'g'ri fikr", "Tadqiqot qimmat bo'lgani uchun", "Faqat katta kompaniyalar uchun xato"], "Dizayner «bilim la'nati»ga uchraydi: unga oddiy ko'ringan narsa boshqalarga murakkab.");
  t.c(3, "Design Thinking jarayoni haqida to'g'ri tasdiq?", ["Bosqichlar chiziqli emas — test natijasiga ko'ra oldingi bosqichlarga qaytish mumkin", "Bosqichlar faqat bir marta, qat'iy tartibda o'tiladi", "Test bosqichi ixtiyoriy", "Empathize bosqichini tashlab ketish mumkin"], "Test yangi muammo ochsa — Define yoki Ideate ga qaytiladi.");
  t.c(2, "Brainstorm sessiyasida FigJam'dagi qaysi vosita ayniqsa foydali?", ["Stikerlar (sticky notes) va ovoz berish", "Layout grid", "Prototype rejimi", "Export PDF"], "Har kim g'oyasini stikerga yozadi, keyin guruhlanadi va eng yaxshilariga ovoz beriladi.");
  t.c(1, "Prototype bosqichida nima yaratiladi?", ["G'oyaning tez va arzon sinab ko'riladigan namunasi", "Yakuniy mahsulot", "Reklama roliki", "Biznes reja"], "Prototip — g'oyani sinash vositasi.");
  t.c(3, "Qaysi muammo bayonoti eng yaxshi yozilgan?", ["«Ishlaydigan ota-onalar farzandlarining baholarini tez ko'rishni xohlaydi, chunki maktabga borishga vaqtlari yo'q»", "«Ilova chiroyli bo'lishi kerak»", "«Bizga yangi sayt kerak»", "«Foydalanuvchilar baxtli bo'lsin»"], "Yaxshi bayonot: kim + nima kerak + nega. Yechimni emas, ehtiyojni bildiradi.");
  t.c(2, "Empatiya bosqichida qaysi xatti-harakat NOTO'G'RI?", ["Foydalanuvchiga o'z yechimimizni maqtab, uni ko'ndirish", "Ochiq savollar berish", "Foydalanuvchini kuzatish", "Eslatmalar yozish"], "Empatiyada biz tinglaymiz va o'rganamiz, sotmaymiz.");
  t.w(1, "Design Thinking ning birinchi bosqichi inglizcha qanday ataladi?", ["Empathize", "Empathise", "empatiya"], "Empathize — foydalanuvchini tushunish.");
  t.w(2, "Dizaynni sinov natijalariga qarab qayta-qayta yaxshilash nima deyiladi? (1 so'z)", ["iteratsiya", "iteration"], "Iteratsiya — takroriy yaxshilash.");
  t.w(2, "Design Thinking da g'oyalar yig'iladigan bosqich inglizcha nomi?", ["Ideate", "ideation"], "Ideate — g'oya yaratish.");
  t.w(3, "Design Thinking ning oxirgi bosqichi inglizcha nomini yozing.", ["Test", "testing"], "Test — foydalanuvchi bilan sinash.");
  t.c(2, "UCD ning asosiy shiori qaysi?", ["«Foydalanuvchi uchun, foydalanuvchi bilan»", "«Dizayner hamma narsani biladi»", "«Avval kod, keyin dizayn»", "«Chiroyli bo'lsa bas»"], "Foydalanuvchilar jarayonning har bosqichida ishtirok etadi.");
  t.c(3, "Bir mahsulot jamoasida Test bosqichi muammo bayonoti noto'g'ri tuzilganini ko'rsatdi. Qaysi bosqichga qaytish kerak?", ["Define (va zarurat bo'lsa Empathize)", "Faqat Prototype", "Hech qayerga, mahsulot chiqariladi", "Ideate dan boshlanmaydi"], "Muammo noto'g'ri bo'lsa, yechimni o'zgartirish yordam bermaydi — muammoni qayta aniqlash kerak.");
});

export const principles = topic("ux10", "principles", (t, rand) => {
  t.c(1, "Usability nima?", ["Foydalanish qulayligi: oson o'rganiladi, tez ishlatiladi, xato kam", "Faqat chiroyli dizayn", "Sayt hajmi", "Rang tanlash"], "Usability = samaradorlik + o'rganish osonligi + xatolar kamligi + qoniqish.");
  t.c(1, "Accessibility (a11y) nima?", ["Mahsulotdan imkoniyati cheklangan odamlar ham foydalana olishi", "Saytga parol qo'yish", "Faqat yoshlar uchun dizayn", "Sayt tezligi"], "Ko'zi ojiz, rang ajrata olmaydigan, qo'li harakatlanishi qiyin odamlar uchun ham.", "a11y: a + 11 ta harf + y.");
  t.c(1, "Simplicity (soddalik) tamoyili nimani talab qiladi?", ["Ortiqchasini olib tashlab, asosiy vazifaga e'tibor qaratish", "Iloji boricha ko'p tugma qo'yish", "Hamma narsani bitta sahifaga sig'dirish", "Matnni kichraytirish"], "«Mukammallik — qo'shadigan narsa qolmaganda emas, olib tashlaydigan narsa qolmaganda».");
  t.c(1, "Rasm uchun alt matn nima uchun kerak?", ["Ekran o'quvchi dasturlar ko'zi ojizlarga rasm mazmunini o'qib berishi uchun", "Rasmni kattalashtirish uchun", "Saytni tezlashtirish uchun", "Rasmni yashirish uchun"], "alt=\"Qizil ko'ylakdagi qiz kitob o'qimoqda\" — accessibility talabi.");
  t.c(2, "WCAG AA bo'yicha oddiy matn uchun minimal kontrast nisbati?", ["4.5:1", "2:1", "1.5:1", "10:1"], "Katta matn (24px yoki 18.7px qalin) uchun — 3:1.", "AA — «4 yarim».");
  t.c(2, "WCAG AA bo'yicha katta matn uchun minimal kontrast?", ["3:1", "4.5:1", "7:1", "1:1"], "Katta matn osonroq o'qiladi, shuning uchun talab yumshoqroq.");
  t.c(2, "Nielsen evristikasi: «Tizim holatining ko'rinishi» nimani anglatadi?", ["Foydalanuvchi har doim nima bo'layotganini bilsin: yuklanish indikatori, «Saqlandi» xabari", "Barcha ma'lumotlar ekranda ko'rinsin", "Tizim kodini ko'rsatish", "Faqat ranglar"], "Masalan, fayl yuklanayotganda progress bar.");
  t.c(2, "«Foydalanuvchi nazorati va erkinligi» evristikasiga misol?", ["«Bekor qilish» (Undo) va «Orqaga» tugmalari", "Majburiy reklama", "Yopib bo'lmaydigan oyna", "Avtomatik to'lov"], "Xato qilgan foydalanuvchi oson chiqib keta olishi kerak.");
  t.c(2, "«Izchillik va standartlar» evristikasi nimani talab qiladi?", ["Bir xil narsalar hamma joyda bir xil ko'rinsin va ishlasin", "Har sahifa boshqacha bo'lsin", "Har tugma har xil rangda", "Standartlarni buzish"], "Masalan, «Saqlash» tugmasi doim bir joyda va bir xil ko'rinishda.");
  t.c(2, "«Eslab qolish emas, tanib olish» evristikasiga misol?", ["Qidiruvda oxirgi so'rovlarni ko'rsatish", "Foydalanuvchidan buyruqlarni yod olishni talab qilish", "Menyuni yashirish", "Faqat klaviatura buyruqlari"], "Ko'rinib turgan variantni tanlash — xotiradan eslashdan oson.");
  t.c(2, "«Xatolarning oldini olish» evristikasiga misol?", ["Faylni o'chirishdan oldin «Ishonchingiz komilmi?» so'rash", "Xato xabarini qizil rangda ko'rsatish", "Xatoni yashirish", "Saytni yopish"], "Eng yaxshi xato xabari — umuman yuz bermagan xato.");
  t.c(3, "Forma xatosi: «Error 4012». Bu qaysi evristikani buzadi?", ["Xatoni tushunish va tuzatishga yordam berish (oddiy tilda tushuntirish)", "Tizim holatining ko'rinishi", "Minimalistik dizayn", "Moslashuvchanlik"], "Yaxshi xabar: «Telefon raqami 9 ta raqamdan iborat bo'lishi kerak».");
  t.c(3, "Xatoni faqat qizil rang bilan ko'rsatish nega accessibility muammosi?", ["Rang ko'rligi bor odamlar qizilni ajrata olmasligi mumkin — belgi yoki matn ham kerak", "Qizil chiroyli emas", "Qizil sekin yuklanadi", "Muammo emas"], "Har 12 erkakdan taxminan 1 tasida rang ko'rligi bor. Rang + ikonka + matn.");
  t.c(3, "Klaviatura bilan boshqarish (Tab tugmasi) nima uchun muhim?", ["Sichqoncha ishlata olmaydigan foydalanuvchilar ham saytdan foydalana olishi uchun", "Saytni chiroyli qilish uchun", "Faqat dasturchilar uchun", "Muhim emas"], "Focus holati aniq ko'rinishi va barcha elementlarga Tab bilan yetish kerak.");
  t.c(1, "Nielsen evristikalari nechta?", ["10 ta", "5 ta", "3 ta", "20 ta"], "Jakob Nielsen 10 ta usability evristikasini taklif qilgan.");
  t.c(2, "Real dunyo tiliga moslik evristikasiga misol?", ["Savat ikonkasi bilan «Savat» so'zini ishlatish", "«Session expired 0x45» deb yozish", "Faqat inglizcha texnik atamalar", "Rasmlarni olib tashlash"], "Foydalanuvchi tilida va tanish tushunchalar bilan gapirish.");
  t.c(3, "Qaysi holat «minimalistik dizayn» evristikasini buzadi?", ["Kirish sahifasida 5 ta reklama banneri, 3 ta pop-up va 40 ta havola", "Bitta aniq forma va bitta «Kirish» tugmasi", "Ko'p bo'sh joy", "Faqat zarur maydonlar"], "Har bir ortiqcha element muhim ma'lumot bilan raqobatlashadi.");
  t.w(1, "Accessibility so'zining qisqa yozilishi qanday? (raqamli qisqartma)", ["a11y"], "a11y — a, 11 ta harf, y.");
  t.w(2, "WCAG AA bo'yicha oddiy matn uchun minimal kontrast nisbatini yozing (masalan 2:1 ko'rinishida).", ["4.5:1", "4,5:1", "4.5"], "WCAG AA: oddiy matn — kamida 4.5:1, katta matn (24px yoki 18.7px qalin) — 3:1. Eng qat'iy daraja AAA esa 7:1.");
  t.w(3, "Foydalanish qulayligi inglizcha qanday ataladi? (1 so'z)", ["usability"], "Usability — foydalanish qulayligi: oson o'rganiladi, tez ishlatiladi, xato kam, yoqimli (use — foydalanish, ability — qobiliyat).");

  // Kontrast nisbati generatori (WCAG formulasi bilan hisoblangan)
  const pairs: [string, string, string][] = [
    ["#FFFFFF", "#000000", "oq fonda qora matn"],
    ["#FFFFFF", "#777777", "oq fonda kulrang (#777) matn"],
    ["#FFFFFF", "#595959", "oq fonda to'q kulrang (#595959) matn"],
    ["#FFFFFF", "#AAAAAA", "oq fonda och kulrang (#AAA) matn"],
    ["#FFFFFF", "#0066CC", "oq fonda ko'k (#0066CC) matn"],
    ["#FFFFFF", "#FF0000", "oq fonda qizil (#FF0000) matn"],
    ["#FFFFFF", "#FFCC00", "oq fonda sariq (#FFCC00) matn"],
    ["#000000", "#FFFF00", "qora fonda sariq matn"],
    ["#1E1E1E", "#FFFFFF", "to'q fonda oq matn"],
    ["#F0F0F0", "#999999", "och kulrang fonda kulrang (#999) matn"],
    ["#FFFFFF", "#008000", "oq fonda yashil (#008000) matn"],
    ["#FFFFFF", "#22C55E", "oq fonda och yashil (#22C55E) matn"],
    ["#2563EB", "#FFFFFF", "ko'k (#2563EB) tugmada oq matn"],
    ["#FACC15", "#FFFFFF", "sariq (#FACC15) tugmada oq matn"],
  ];
  for (const [bg, fg, label] of pairs) {
    const r = contrastRatio(bg, fg);
    const pass = r >= 4.5;
    const big = r >= 3;
    // 1 xonagacha yaxlitlash chegarani kesib o'tsa (#777: 4.48 → «4.5»), 2 xona ko'rsatiladi — aks holda «4.5:1, lekin Yo'q» chalg'itadi
    const r1 = Number(r.toFixed(1));
    const shown = (r1 >= 4.5) !== pass || (r1 >= 3) !== big ? r.toFixed(2) : r.toFixed(1);
    t.c(3, `Kontrast nisbati ≈ ${shown}:1 (${label}). Bu oddiy (kichik) matn uchun WCAG AA talabiga javob beradimi?`, pass ? ["Ha — 4.5:1 dan yuqori", "Yo'q — kamida 7:1 kerak", "Faqat katta matn uchun", "Kontrast ahamiyatsiz"] : [big ? "Yo'q — oddiy matnga 4.5:1 kerak; faqat katta matn (3:1) uchun yetarli" : "Yo'q — hatto katta matn uchun ham 3:1 dan past", "Ha — har qanday kontrast yetadi", "Ha — 2:1 yetarli", "Kontrast ahamiyatsiz"], `Oddiy matn uchun AA chegarasi 4.5:1, katta matn uchun 3:1. ${shown}:1 — ${pass ? "talabga javob beradi" : big ? "faqat katta matn uchun yetarli" : "yetarli emas"}.`, "Kontrastni Figma plaginlari yoki WebAIM Contrast Checker bilan tekshiring.");
  }
  // Tasodifiy: qaysi juftlik eng yuqori kontrastga ega
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 4 && guard++ < 100) {
    const four = [...pairs].sort(() => rand() - 0.5).slice(0, 4);
    const best = [...four].sort((a, b) => contrastRatio(b[0], b[1]) - contrastRatio(a[0], a[1]));
    if (contrastRatio(best[0][0], best[0][1]) - contrastRatio(best[1][0], best[1][1]) < 1) continue;
    const prompt = `Qaysi juftlik eng yaxshi o'qiladi (kontrast eng yuqori)?\n${four.map((p) => `• ${p[2]}`).join("\n")}`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    t.c(2, prompt, [best[0][2], best[1][2], best[2][2], best[3][2]], `Kontrastlar: ${best.map((p) => `${p[2]} ≈ ${contrastRatio(p[0], p[1]).toFixed(1)}:1`).join("; ")}.`);
  }
});

export const journey = topic("ux10", "journey", (t) => {
  t.c(1, "User journey nima?", ["Foydalanuvchi maqsadiga erishguncha bosib o'tadigan bosqichlar ketma-ketligi", "Foydalanuvchining sayohati haqidagi blog", "Saytning xaritasi", "Reklama kampaniyasi"], "Masalan: ilovani topish → o'rnatish → ro'yxatdan o'tish → birinchi buyurtma.");
  t.c(1, "Touchpoint (aloqa nuqtasi) nima?", ["Foydalanuvchi mahsulot yoki brend bilan uchrashadigan har bir joy", "Ekranga tegish nuqtasi", "Wi-Fi nuqtasi", "Tugmaning markazi"], "Reklama, sayt, ilova, SMS, qo'ng'iroq markazi, do'kon — hammasi touchpoint.");
  t.c(1, "Pain point nima?", ["Foydalanuvchi qiynaladigan, asabiylashadigan yoki to'xtab qoladigan joy", "Logotip", "Eng chiroyli ekran", "Tugma rangi"], "Pain point — «og'riqli nuqta»: uzoq forma, tushunarsiz xato, sekin yuklanish.");
  t.c(2, "User journey chizishda odatda nimadan boshlanadi?", ["Persona va uning maqsadidan", "Rang palitrasidan", "Koddan", "Logotipdan"], "Kimning yo'li va u nimaga erishmoqchi — avval shu aniqlanadi.");
  t.c(2, "Taksi ilovasida quyidagilardan qaysi biri touchpoint EMAS?", ["Haydovchi mashinasining dvigatel modeli", "Push-bildirishnoma «Haydovchi yetib keldi»", "Ilovadagi to'lov ekrani", "Qo'llab-quvvatlash chati"], "Foydalanuvchi dvigatel bilan bevosita «uchrashmaydi».");
  t.c(2, "Journey'da his-tuyg'ular nima uchun belgilanadi?", ["Qaysi bosqichda foydalanuvchi xursand yoki xafa bo'lishini ko'rib, muammoli joylarni topish uchun", "Bezak uchun", "Faqat rasm qo'yish uchun", "Ahamiyati yo'q"], "Emotsiya pastga tushgan joy — pain point.");
  t.c(2, "Onlayn do'konda xaridor to'lov sahifasida ro'yxatdan o'tishga majbur bo'lib, ketib qoldi. Bu nima?", ["Pain point", "Touchpoint emas", "Muvaffaqiyatli bosqich", "Persona"], "Majburiy ro'yxatdan o'tish — klassik pain point. Yechim: «mehmon sifatida xarid».");
  t.c(3, "User journey'ni yaxshilashning asosiy maqsadi?", ["Og'riqli nuqtalarni kamaytirib, maqsadga yo'lni qisqa va yoqimli qilish", "Bosqichlar sonini ko'paytirish", "Ko'proq reklama joylash", "Faqat dizaynni o'zgartirish"], "Har bir ortiqcha qadam — foydalanuvchi yo'qotish ehtimoli.");
  t.c(3, "Journey xaritasidagi «imkoniyatlar» (opportunities) qatori nima?", ["Topilgan muammolar asosida yaxshilash g'oyalari", "Kompaniya daromadlari", "Foydalanuvchi ismi", "Ekranlar soni"], "Masalan: pain point «yetkazish vaqti noaniq» → imkoniyat «kuryerni xaritada ko'rsatish».");
  t.c(3, "Qaysi ketma-ketlik oziq-ovqat yetkazib berish ilovasi uchun to'g'ri user journey?", ["Ochlik sezish → ilovani ochish → taom tanlash → to'lash → kutish → qabul qilish → baholash", "To'lash → ochlik sezish → kutish → taom tanlash", "Baholash → ilovani ochish → to'lash", "Qabul qilish → taom tanlash → ochlik sezish"], "Journey ehtiyoj paydo bo'lishidan boshlanib, natija va undan keyingi taassurot bilan tugaydi.");
  t.c(1, "User journey kim nuqtai nazaridan yoziladi?", ["Foydalanuvchi nuqtai nazaridan", "Dasturchi nuqtai nazaridan", "Direktor nuqtai nazaridan", "Server nuqtai nazaridan"], "Journey — foydalanuvchining tajribasi, ichki jarayonlar emas.");
  t.c(2, "Bank ilovasida pul o'tkazish 7 ta ekrandan iborat. Journey tahlili nimani taklif qilishi mumkin?", ["Ortiqcha qadamlarni birlashtirib, ekranlarni qisqartirish", "Yana 3 ta ekran qo'shish", "Ilovani yopish", "Har ekranga reklama qo'yish"], "Kamroq qadam — kamroq chalg'ish va xato.");
  t.c(3, "Journey'da «Ilova yuklab olish» bosqichida foydalanuvchi App Store'da yomon sharhlarni ko'rib qaytdi. Bu qaysi touchpoint?", ["Ilova do'koni sahifasi (sharhlar) — mahsulotdan tashqaridagi touchpoint", "Bu touchpoint emas", "Faqat ilovaning ichki ekrani", "Server"], "Touchpointlar mahsulotdan tashqarida ham bo'ladi: sharhlar, reklama, do'stlar tavsiyasi.");
  t.w(1, "Foydalanuvchi qiynaladigan joy inglizcha qanday ataladi? (2 so'z)", ["pain point", "painpoint", "pain-point"], "Pain point — og'riqli nuqta.");
  t.w(2, "Foydalanuvchi brend bilan uchrashadigan joy inglizcha qanday ataladi? (1 so'z)", ["touchpoint", "touch point"], "Touchpoint — aloqa nuqtasi.");
  t.w(3, "Foydalanuvchining maqsadga erishish yo'li inglizcha qanday ataladi? (2 so'z)", ["user journey", "journey"], "User journey — foydalanuvchining maqsadga yetguncha bosib o'tadigan bosqichlari (user — foydalanuvchi, journey — sayohat, yo'l).");
  t.c(2, "Journey bilan ishlashda qaysi xato ko'p uchraydi?", ["Jamoaning taxminiga tayanib, real foydalanuvchi ma'lumotlarisiz chizish", "Persona bilan boshlash", "His-tuyg'ularni belgilash", "Pain pointlarni topish"], "Journey tadqiqotga asoslanishi kerak.");
  t.c(1, "Quyidagilardan qaysi biri pain point?", ["Parolni tiklash xabari 10 daqiqa kelmaydi", "Ilova 1 soniyada ochiladi", "Chiroyli bosh sahifa", "Tez to'lov"], "Kutish va noaniqlik — og'riqli nuqtalar.");
  t.c(3, "Bir xil mahsulot uchun talaba va pensioner journeylari qanday bo'ladi?", ["Har xil bo'lishi mumkin — har persona uchun alohida journey chiziladi", "Doim bir xil", "Faqat bittasi chiziladi", "Journey personaga bog'liq emas"], "Maqsad, odat va muammolar har xil — yo'l ham har xil.");
  t.c(2, "Mahsulotdan foydalanib bo'lgandan keyingi bosqich (masalan, baholash, qayta xarid) journeyga kiradimi?", ["Ha — sodiqlik va qayta foydalanish ham tajribaning bir qismi", "Yo'q, journey xarid bilan tugaydi", "Faqat reklama uchun", "Faqat B2B da"], "Xariddan keyingi tajriba — mijozni qaytaradigan yoki yo'qotadigan bosqich.");
});

export const research = topic("ux10", "research", (t) => {
  t.c(1, "Sifat (qualitative) tadqiqot qaysi savolga javob beradi?", ["«Nega?» — sabablar, motivlar", "«Qancha?» — sonlar", "«Qachon?» — sana", "«Qayerda?» — manzil"], "Intervyu, kuzatish — sabablarni chuqur tushunish.", "Sifat — Nega, Miqdor — Qancha.");
  t.c(1, "Miqdoriy (quantitative) tadqiqot qaysi savolga javob beradi?", ["«Qancha?» — o'lchanadigan sonlar", "«Nega?»", "«Qanday his qiladi?»", "«Kim?»"], "So'rovnoma, analitika, A/B test — ko'p odam, statistik ma'lumot.");
  t.c(1, "Quyidagilardan qaysi biri sifat usuli?", ["Chuqur intervyu", "Google Analytics", "1000 kishilik so'rovnoma", "A/B test"], "Intervyu — kam odam bilan chuqur suhbat.");
  t.c(1, "Quyidagilardan qaysi biri miqdoriy usul?", ["Onlayn so'rovnoma (500 kishi)", "Chuqur intervyu", "Kuzatish", "Kundalik tadqiqoti"], "So'rovnoma ko'p odamdan sonli ma'lumot beradi.");
  t.c(2, "Intervyuda qaysi savol YAXSHI (ochiq va yo'naltirmaydigan)?", ["«Oxirgi marta onlayn xarid qilganingizni gapirib bering»", "«Bizning ilova qulay, to'g'rimi?»", "«Siz tez yetkazishni yoqtirasiz, shunday emasmi?»", "«Ha yoki yo'q: ilova yoqdimi?»"], "Ochiq savol hikoya qildiradi; yo'naltiruvchi savol javobni oldindan aytadi.");
  t.c(2, "«Bu tugma ancha qulay, shunday emasmi?» — bu qanday savol?", ["Yo'naltiruvchi (leading) — javobni oldindan bildiradi, qochish kerak", "Ideal ochiq savol", "Miqdoriy savol", "Demografik savol"], "Odamlar xushmuomalalik uchun «ha» deyishga moyil.");
  t.c(2, "Kuzatish (observation) usulining afzalligi?", ["Odam nima DEYISHINI emas, nima QILISHINI ko'rish mumkin", "Juda arzon so'rovnoma", "Statistik aniq natija", "Odamlar bilan gaplashmaslik"], "Odamlar o'z xatti-harakatini har doim to'g'ri tasvirlay olmaydi.");
  t.c(2, "Usability test nima?", ["Real foydalanuvchilarga vazifa berib, mahsulotdan qanday foydalanishini kuzatish", "Kod xatolarini tekshirish", "Sayt tezligini o'lchash", "Dizaynerlar ovoz berishi"], "Masalan: «Ushbu ilovada ertangi kunga kinoga chipta oling» — va kuzatiladi.");
  t.c(2, "Nielsen bo'yicha asosiy usability muammolarining ko'pchiligini topish uchun nechta foydalanuvchi bilan test kifoya?", ["5 ta", "1 ta", "100 ta", "1000 ta"], "5 kishi ~85% muammolarni topadi; ko'proq bo'lsa, kichik testlarni takrorlash yaxshi.");
  t.c(2, "Analitika (masalan, Google Analytics) qanday ma'lumot beradi?", ["Foydalanuvchilar nima qilgani: qaysi sahifa, qancha vaqt, qayerda chiqib ketgani", "Foydalanuvchi nega xafa bo'lgani", "Foydalanuvchining shaxsiy fikri", "Dizaynning chiroyliligi"], "Analitika «nima»ni ko'rsatadi, «nega»ni esa intervyu ochadi.");
  t.c(3, "Analitika: 60% foydalanuvchi ro'yxatdan o'tish formasida chiqib ketmoqda. Sababni bilish uchun eng yaxshi keyingi qadam?", ["Bir necha foydalanuvchi bilan usability test/intervyu o'tkazish (sifat usuli)", "Yana analitika ko'rish", "Formani o'chirish", "Reklama qilish"], "Miqdoriy usul muammo QAYERDA ekanini, sifat usuli NEGA ekanini ko'rsatadi.");
  t.c(3, "So'rovnomadagi qaysi savol yomon yozilgan?", ["«Ilova tez va chiroyli ekanini qanday baholaysiz?»", "«Ilovadan haftada necha marta foydalanasiz?»", "«Ilova qanchalik tez ishlaydi (1–5)?»", "«Qaysi funksiyadan ko'p foydalanasiz?»"], "Bitta savolda ikki narsa (tez VA chiroyli) — «qo'sh savol»: javobni tushunib bo'lmaydi.");
  t.c(3, "Usability testda foydalanuvchi qiynalayotganda moderator nima qilishi kerak?", ["Yordam bermasdan kuzatish, «Nima deb o'ylayapsiz?» deb so'rash", "Darhol to'g'ri tugmani ko'rsatish", "Testni to'xtatish", "Foydalanuvchini tanqid qilish"], "Yordam berilsa, muammo yashirinib qoladi. «Ovoz chiqarib o'ylash» (think aloud) usuli qo'llanadi.");
  t.c(1, "Google Forms qaysi tadqiqot usuli uchun qulay?", ["So'rovnoma", "Kuzatish", "Chuqur intervyu", "Prototip"], "Google Forms — tez va bepul onlayn so'rovnoma.");
  t.c(2, "«Think aloud» (ovoz chiqarib o'ylash) usuli nima?", ["Foydalanuvchi vazifani bajarayotib fikrlarini baland ovozda aytadi", "Dizayner o'z fikrini aytadi", "Guruh bo'lib bahslashish", "Ovozli qidiruv"], "Foydalanuvchining nimani kutayotganini va nimaga hayron bo'layotganini eshitamiz.");
  t.c(3, "Tadqiqot uchun respondentlarni tanlashda qaysi yondashuv to'g'ri?", ["Mahsulotning haqiqiy maqsadli auditoriyasiga mos odamlarni tanlash", "Faqat jamoa a'zolarini", "Faqat do'stlarni", "Kim bo'lsa ham"], "Bolalar ilovasini faqat dasturchilar bilan sinash noto'g'ri xulosaga olib keladi.");
  t.c(2, "Intervyu davomida eng muhim ko'nikma?", ["Faol tinglash va «Nega?» deb chuqurroq so'rash", "Ko'p gapirish", "Mahsulotni maqtash", "Tezroq tugatish"], "«Besh marta nega?» usuli asl sababga olib boradi.");
  t.c(3, "Qaysi holatda miqdoriy usul sifat usulidan mosroq?", ["Ikki tugma variantidan qaysi biri ko'proq bosilishini aniqlash", "Foydalanuvchilar nega ilovani tark etishini tushunish", "Yangi g'oya uchun ilhom topish", "Foydalanuvchi his-tuyg'ularini o'rganish"], "Qaysi biri ko'proq — bu sonli savol, A/B test yoki analitika kerak.");
  t.w(1, "«Nega?» savoliga javob beruvchi tadqiqot turi qanday ataladi? (1 so'z)", ["sifat", "qualitative", "sifatli"], "Sifat (qualitative) tadqiqot.");
  t.w(2, "Nielsen bo'yicha usability test uchun tavsiya etilgan foydalanuvchilar soni (son).", ["5"], "5 ta foydalanuvchi.");
  t.w(3, "Foydalanuvchi vazifa bajarayotib fikrini ovoz chiqarib aytadigan usul inglizcha nomi?", ["think aloud", "thinking aloud", "think-aloud"], "Think aloud — «ovoz chiqarib o'ylash»: foydalanuvchi har qadamda nimani o'ylayotganini aytadi, biz esa u qayerda adashganini eshitamiz.");
  t.c(1, "Quyidagilardan qaysi biri foydalanuvchi tadqiqoti EMAS?", ["Dizaynerning o'z didiga ko'ra rang tanlashi", "Intervyu", "So'rovnoma", "Usability test"], "Tadqiqot — foydalanuvchilardan ma'lumot yig'ish.");
});

export const persona = topic("ux10", "persona", (t) => {
  t.c(1, "Persona nima?", ["Tadqiqot asosida yaratilgan umumlashgan foydalanuvchi obrazi", "Haqiqiy mijozning pasporti", "Kompaniya direktori", "Dizaynerning o'zi"], "Persona o'ylab topilgan, lekin real ma'lumotlarga tayanadi.");
  t.c(1, "Persona kartochkasida odatda nima BO'LMAYDI?", ["Uning bank karta raqami", "Ism va rasm", "Maqsadlari", "Muammolari (pain points)"], "Persona — xayoliy obraz; maxfiy shaxsiy ma'lumotlar kerak emas.");
  t.c(1, "Empatiya xaritasi nechta asosiy qismdan iborat?", ["4 ta: Says, Thinks, Does, Feels", "2 ta", "6 ta", "10 ta"], "Aytadi, o'ylaydi, qiladi, his qiladi.", "S-T-D-F: Says, Thinks, Does, Feels.");
  t.c(1, "Empatiya xaritasidagi «Says» qismiga nima yoziladi?", ["Foydalanuvchi intervyuda AYTGAN so'zlari", "U nima his qilishi", "U nima qilishi", "Uning yoshi"], "Says — to'g'ridan-to'g'ri iqtiboslar.");
  t.c(2, "«Does» qismiga qaysi ma'lumot tegishli?", ["«Har kuni ertalab avtobusda telefonda yangiliklar o'qiydi»", "«Ilova menga yoqmaydi» deb aytdi", "«Vaqtim yetmaydi» deb o'ylaydi", "Asabiylashadi"], "Does — kuzatilgan xatti-harakatlar.");
  t.c(2, "«Feels» qismiga qaysi ma'lumot tegishli?", ["To'lov paytida pulim yo'qolib qolmasmikin deb xavotirlanadi", "«Tez yetkazish kerak» dedi", "Ilovani kuniga 3 marta ochadi", "28 yoshda"], "Feels — his-tuyg'ular: xavotir, quvonch, asabiylik.");
  t.c(2, "Empatiya xaritasining qaysi qismlari to'g'ridan-to'g'ri kuzatiladi?", ["Says va Does", "Thinks va Feels", "Faqat Feels", "Hech biri"], "Thinks va Feels — ichki holat, tadqiqotdan xulosa qilinadi.");
  t.c(2, "Persona dizayn jarayonida qanday yordam beradi?", ["Jamoaga «Bu funksiya Dilnozaga kerakmi?» deb aniq foydalanuvchi nomidan qaror qabul qilishga", "Logotip yaratishga", "Kod yozishga", "Narx belgilashga"], "Persona jamoaning umumiy «foydalanuvchi» haqidagi tasavvurini birlashtiradi.");
  t.c(2, "Persona qanday ma'lumotlarga asoslanishi kerak?", ["Intervyu, so'rovnoma va analitika kabi real tadqiqotga", "Dizaynerning xayoliga", "Internetdagi tasodifiy rasmga", "Direktorning fikriga"], "Tadqiqotsiz persona — stereotip.");
  t.c(3, "Bitta mahsulot uchun nechta persona bo'lishi mumkin?", ["Bir nechta (odatda 2–4 ta asosiy), har biri turli foydalanuvchi guruhini ifodalaydi", "Faqat bitta", "Har bir foydalanuvchi uchun bittadan", "Umuman kerak emas"], "Masalan, ta'lim platformasida: o'quvchi, ota-ona, o'qituvchi.");
  t.c(3, "Intervyuda foydalanuvchi «Hammasi zo'r» dedi, lekin ilovani yopishdan oldin 3 marta xatoga yo'liqdi. Empatiya xaritasida qanday aks etadi?", ["Says: «Hammasi zo'r»; Does: 3 marta xato qildi; Feels: ehtimol noqulaylik — Says va Does ziddiyati muhim topilma", "Faqat Says: «Hammasi zo'r»", "Hech narsa yozilmaydi", "Faqat Thinks"], "Aytilgan va qilingan narsa orasidagi farq — eng qimmatli insight.");
  t.c(3, "Qaysi persona tavsifi eng foydali?", ["«Dilnoza, 34, buxgalter, ikki farzand onasi; maqsadi — bolalarining baholarini ish vaqtida tez ko'rish; muammosi — maktab saytida parolni doim unutadi»", "«Ayol, 20–60 yosh, internetdan foydalanadi»", "«Hamma odamlar»", "«Dilnoza — ko'k rangni yaxshi ko'radi»"], "Yaxshi persona aniq maqsad va muammoga ega, dizayn qaroriga ta'sir qiladi.");
  t.c(1, "Persona kartochkasidagi iqtibos (quote) nima uchun kerak?", ["Personani jonli va esda qolarli qilish, uning asosiy kayfiyatini bir jumlada berish", "Bezak uchun", "Mualliflik huquqi uchun", "Kerak emas"], "«Menga eng muhimi — vaqtni tejash».");
  t.c(2, "«Thinks» qismi nimani aks ettiradi?", ["Foydalanuvchining ichki fikrlari va tashvishlarini (ba'zan aytilmaydigan)", "Uning so'zlarini", "Harakatlarini", "Yoshini"], "Masalan: «Bu ilova ma'lumotlarimni sotmasmikin?»");
  t.c(3, "Personaning ismi va rasmi nima uchun qo'shiladi?", ["Jamoa uni real odamdek eslab qolishi va unga hamdardlik bilan qarashi uchun", "Huquqiy talab", "Faqat chiroy uchun", "Kerak emas"], "Abstrakt «foydalanuvchi»dan ko'ra «Sardor» ancha esda qoladi.");
  t.w(1, "Tadqiqot asosidagi umumlashgan foydalanuvchi obrazi qanday ataladi? (1 so'z)", ["persona"], "Persona — tadqiqot asosida yaratilgan xayoliy, lekin real ma'lumotlarga tayangan foydalanuvchi obrazi (ism, maqsad, muammolar).");
  t.w(2, "Empatiya xaritasining «his qiladi» qismi inglizcha nomi?", ["Feels", "feel"], "Feels — his qiladi (xavotir, quvonch, asabiylik). To'rt qism: Says, Thinks, Does, Feels.");
  t.w(2, "Empatiya xaritasining «qiladi» qismi inglizcha nomi?", ["Does", "do"], "Does — qiladi: kuzatilgan xatti-harakatlar. To'rt qism: Says, Thinks, Does, Feels.");
  t.w(3, "Empatiya xaritasining nechta asosiy qismi bor? (son)", ["4"], "Says, Thinks, Does, Feels — 4 ta.");
  t.c(2, "Persona bilan haqiqiy mijozning farqi nimada?", ["Persona — ko'p real foydalanuvchilarning umumlashgan obrazi, bitta aniq odam emas", "Farqi yo'q", "Persona har doim direktor", "Persona — robot"], "Bir nechta intervyu natijalari bitta personaga jamlanadi.");
  t.c(3, "Jamoa yangi funksiya haqida bahslashmoqda. Personadan qanday foydalaniladi?", ["«Bu funksiya personamizning qaysi maqsadi yoki muammosini hal qiladi?» deb tekshiriladi", "Persona e'tiborga olinmaydi", "Eng baland gapirgan odam yutadi", "Funksiya baribir qo'shiladi"], "Persona qarorlarni foydalanuvchi ehtiyojiga bog'laydi.");
});

export const stories = topic("ux10", "stories", (t) => {
  t.c(1, "User story formati qanday?", ["«Men [rol] sifatida, [maqsad]ni istayman, chunki [sabab]»", "«Tizim [funksiya]ni bajaradi»", "«Tugma ko'k bo'lsin»", "«Biz [narsa]ni sotamiz»"], "User story foydalanuvchi tilida yoziladi va qiymatni ko'rsatadi.", "Kim? Nima? Nega?");
  t.c(1, "User storyning «chunki ...» qismi nimani bildiradi?", ["Foydalanuvchi uchun qiymat — nega bu kerakligi", "Texnik yechim", "Narx", "Muddat"], "Sabab jamoaga to'g'ri yechim tanlashga yordam beradi.");
  t.c(1, "Qaysi biri to'g'ri yozilgan user story?", ["«Men o'quvchi sifatida uy vazifalarimni bir joyda ko'rishni istayman, chunki muddatlarni o'tkazib yubormaslik kerak»", "«MongoDB'da yangi jadval yaratish»", "«Tugmani 2 px kattalashtirish»", "«Sayt chiroyli bo'lsin»"], "Rol + maqsad + sabab bor.");
  t.c(2, "Acceptance criteria (qabul qilish mezonlari) nima?", ["User story qachon to'liq bajarilgan hisoblanishini belgilovchi aniq shartlar", "Dizaynerning fikri", "Narx ro'yxati", "Xodimlar ro'yxati"], "Mezonlar sinovdan o'tkazilishi mumkin bo'lishi kerak.");
  t.c(2, "Given — When — Then formatida «When» nimani bildiradi?", ["Foydalanuvchi bajaradigan harakat", "Boshlang'ich holat", "Kutilgan natija", "Sana"], "Given (holat) → When (harakat) → Then (natija).");
  t.c(2, "Qaysi mezon Given-When-Then formatida to'g'ri yozilgan?", ["«Foydalanuvchi tizimga kirgan (Given), u «Chiqish» tugmasini bosadi (When), u kirish sahifasiga qaytariladi (Then)»", "«Chiqish tugmasi chiroyli bo'lsin»", "«Tizim yaxshi ishlasin»", "«Then foydalanuvchi bosadi, Given natija»"], "Holat, harakat va tekshiriladigan natija aniq.");
  t.c(2, "Senariy (scenario) nima?", ["Foydalanuvchi maqsadga qanday erishishi haqidagi qisqa hikoya: kontekst + qadamlar", "Film ssenariysi", "Server sozlamasi", "Ranglar ro'yxati"], "Masalan: «Sardor tanaffusda telefonidan dars jadvalini tezda ko'rmoqchi...»");
  t.c(3, "INVEST mezonidagi «S» (Small) nimani anglatadi?", ["Story bitta iteratsiyada bajariladigan darajada kichik bo'lishi", "Story qisqa so'zlardan iborat bo'lishi", "Faqat kichik ekranlar uchun", "Kichik jamoa uchun"], "Katta story («epik») kichiklarga bo'linadi.");
  t.c(3, "INVEST dagi «T» (Testable) nimani anglatadi?", ["Story bajarilganini aniq tekshirish (sinash) mumkin bo'lishi", "Tez yozilishi", "Matnli bo'lishi", "Texnik bo'lishi"], "Shuning uchun acceptance criteria aniq va o'lchanadigan bo'ladi.");
  t.c(3, "«Men foydalanuvchi sifatida ilova yaxshi bo'lishini istayman» — bu storyning asosiy kamchiligi?", ["Maqsad noaniq va sinab bo'lmaydi — «yaxshi» nimani anglatadi?", "Rol yo'q", "Juda uzun", "Kamchilik yo'q"], "Story aniq, o'lchanadigan maqsadga ega bo'lishi kerak.");
  t.c(1, "User story kimning nuqtai nazaridan yoziladi?", ["Foydalanuvchining", "Dasturchining", "Serverning", "Ma'lumotlar bazasining"], "Story texnik vazifa emas, foydalanuvchi ehtiyoji.");
  t.c(2, "Story'lar keyinchalik nimaga aylantiriladi?", ["Funksional talablar va ishlab chiqish vazifalariga", "Reklama matnlariga", "Logotipga", "Hech narsaga"], "Story → mezonlar → dizayn → ishlab chiqish → test.");
  t.c(2, "Katta, ko'p iteratsiya talab qiladigan story qanday ataladi?", ["Epic (epik)", "Persona", "Wireframe", "Bug"], "Epic kichik story'larga bo'linadi.");
  t.c(3, "«Men xaridor sifatida buyurtmamni kuzatishni istayman, chunki qachon kelishini bilishim kerak.» Qaysi acceptance criteria eng mos?", ["«Buyurtma berilgach, foydalanuvchi buyurtma sahifasida holat (qabul qilindi / yo'lda / yetkazildi) va taxminiy vaqtni ko'radi»", "«Sahifa chiroyli bo'lsin»", "«Kuryer yaxshi odam bo'lsin»", "«Ilova tez ishlasin»"], "Mezon storyning maqsadiga bevosita bog'liq va tekshiriladigan.");
  t.w(1, "User story formati: «Men [rol] sifatida, [maqsad]ni istayman, ... [sabab]». Bo'sh joyga qaysi so'z kiradi?", ["chunki"], "«chunki» — sababni bildiradi.");
  t.w(2, "Given — When — Then formatida natijani bildiruvchi qism?", ["Then"], "Then — kutilgan natija.");
  t.w(3, "Katta, bo'linishi kerak bo'lgan user story inglizcha qanday ataladi? (1 so'z)", ["epic", "epik"], "Epic — bir iteratsiyaga sig'maydigan katta story; u kichik user story'larga bo'linadi.");
  t.c(1, "User story va senariy farqi?", ["Story — qisqa ehtiyoj bayoni; senariy — shu ehtiyoj qanday amalga oshishi haqidagi batafsilroq hikoya", "Farqi yo'q", "Senariy faqat kino uchun", "Story faqat dasturchilar uchun"], "Story — «nima va nega», senariy — «qanday».");
  t.c(2, "Qaysi rol user story uchun EN to'g'ri tanlangan (onlayn kutubxona)?", ["«Men kitobxon sifatida ...»", "«Men MongoDB sifatida ...»", "«Men server sifatida ...»", "«Men tugma sifatida ...»"], "Rol — real foydalanuvchi turi.");
  t.c(3, "INVEST dagi «I» (Independent) nimani anglatadi?", ["Story boshqa story'larga imkon qadar bog'liq bo'lmasligi", "Story faqat bir kishiga tegishli", "Story internetsiz ishlashi", "Story bepul bo'lishi"], "Mustaqil story'larni istalgan tartibda bajarish mumkin.");
});

export const cjm = topic("ux10", "cjm", (t) => {
  t.c(1, "CJM nima?", ["Customer Journey Map — mijoz yo'lining vizual xaritasi", "Kompyuter jamoasi menejeri", "Rang modeli", "Kod muharriri"], "CJM mijozning mahsulot bilan barcha bosqichlardagi tajribasini bitta jadvalda ko'rsatadi.");
  t.c(1, "CJM nimaga asoslanib tuziladi?", ["Real tadqiqot ma'lumotlariga (intervyu, analitika)", "Faqat taxminlarga", "Raqobatchilar logotiplariga", "Tasodifiy fikrlarga"], "Taxminiy CJM ham foydali boshlanish, lekin keyin real ma'lumot bilan tekshiriladi.");
  t.c(1, "CJM ning odatiy birinchi bosqichi?", ["Xabardorlik (awareness) — mijoz mahsulot haqida bilib qoladi", "Qayta xarid", "Sharh yozish", "Shikoyat"], "Xabardorlik → qidiruv/taqqoslash → xarid → foydalanish → sodiqlik.");
  t.c(2, "CJM dagi emotsiya egri chizig'i nima ko'rsatadi?", ["Har bosqichda mijozning kayfiyati qanday o'zgarishini", "Kompaniya daromadini", "Sayt tezligini", "Xodimlar sonini"], "Chiziq pastga tushgan joy — og'riqli nuqta.");
  t.c(2, "CJM qatorlariga odatda qaysilar kiradi?", ["Bosqichlar, harakatlar, touchpointlar, fikrlar, his-tuyg'ular, muammolar, imkoniyatlar", "Faqat ranglar", "Faqat narxlar", "Faqat xodimlar ismlari"], "Ustunlar — bosqichlar, qatorlar — har bosqichning jihatlari.");
  t.c(2, "User journey va CJM farqi?", ["CJM odatda kengroq: mahsulotdan tashqaridagi touchpointlarni ham, biznes imkoniyatlarini ham qamraydi", "Farqi yo'q", "CJM faqat rasm", "User journey faqat do'konlar uchun"], "Ko'pincha so'zlar sinonim sifatida ishlatiladi, lekin CJM butun mijoz munosabatini qamraydi.");
  t.c(3, "CJM da «Yetkazib berish» bosqichida emotsiya keskin tushgan. Birinchi navbatda nima qilinadi?", ["Shu bosqichdagi muammolar va sabablarni o'rganib, imkoniyatlar qatoriga yechim g'oyalarini yozish", "Bosqichni xaritadan o'chirish", "Emotsiya chizig'ini qayta chizish", "Hech narsa"], "CJM ning qiymati — muammolarni ko'rinadigan qilish va yechimga yo'naltirish.");
  t.c(3, "Qaysi ketma-ketlik CJM bosqichlarining to'g'ri tartibi?", ["Xabardorlik → Taqqoslash → Xarid → Foydalanish → Sodiqlik", "Xarid → Xabardorlik → Sodiqlik → Taqqoslash", "Sodiqlik → Xarid → Xabardorlik", "Foydalanish → Xabardorlik → Xarid"], "Mijoz avval biladi, solishtiradi, sotib oladi, foydalanadi, keyin qaytib keladi yoki tavsiya qiladi.");
  t.c(2, "«Sodiqlik» (loyalty) bosqichida mijoz nima qiladi?", ["Qayta xarid qiladi, do'stlariga tavsiya etadi", "Birinchi marta reklama ko'radi", "Narxlarni solishtiradi", "Ro'yxatdan o'tadi"], "Sodiq mijoz — eng qimmatli mijoz.");
  t.c(1, "CJM kim uchun foydali?", ["Butun jamoa uchun: dizayn, marketing, qo'llab-quvvatlash, rahbariyat", "Faqat dasturchilar uchun", "Faqat mijozlar uchun", "Hech kim uchun"], "CJM turli bo'limlarni mijoz tajribasi atrofida birlashtiradi.");
  t.c(2, "CJM dagi «fikrlar» qatoriga nima yoziladi?", ["Mijozning o'sha bosqichdagi savollari va o'ylari: «Bu narx to'g'rimi?»", "Kompaniya rejasi", "Kod qatorlari", "Narx jadvali"], "Real iqtiboslar xaritani jonli qiladi.");
  t.c(3, "Bir maktabning onlayn ro'yxatga olish CJM'ida «Hujjatlarni yuklash» bosqichida ota-onalar ko'p qo'ng'iroq qilishgan. Bu qaysi qatorga yoziladi?", ["Muammolar (pain points) — va touchpoint sifatida qo'ng'iroq markazi", "Sodiqlik", "Xabardorlik", "Hech qaysi"], "Ko'p qo'ng'iroq — ekranda tushunarsizlik borligining belgisi.");
  t.c(3, "CJM tuzishning to'g'ri tartibi?", ["Maqsad va personani tanlash → tadqiqot → bosqichlarni aniqlash → har bosqichni to'ldirish → muammo va imkoniyatlarni topish", "Imkoniyatlarni yozish → persona → tadqiqot", "Faqat emotsiya chizig'ini chizish", "Dizaynni chizib, keyin CJM"], "CJM ham persona va real ma'lumotdan boshlanadi.");
  t.w(1, "Customer Journey Map ning qisqartmasi (3 harf).", ["CJM"], "CJM — Customer Journey Map: mijoz yo'lining bosqichlar, touchpointlar va his-tuyg'ular bilan chizilgan xaritasi.");
  t.w(2, "CJM da mijoz qayta xarid qilib, tavsiya qiladigan oxirgi bosqich qanday ataladi? (1 so'z)", ["sodiqlik", "loyalty", "loyallik"], "Sodiqlik (loyalty).");
  t.w(3, "CJM da kayfiyat o'zgarishini ko'rsatuvchi chiziq qanday ataladi? (2 so'z)", ["emotsiya egri chizig'i", "emotsiya chizig'i", "emotsiya egri chizigi", "emotional curve", "emotsiya egri", "emotsiyalar chizig'i"], "Emotsiya egri chizig'i.");
  t.c(2, "CJM tayyor bo'lgach, uni qanday ishlatish kerak?", ["Muammoli bosqichlarga yechimlar ustuvorligini belgilash va yangilab turish", "Devorga osib unutish", "Faqat taqdimotda ko'rsatish", "O'chirib tashlash"], "CJM — tirik hujjat: mahsulot o'zgarsa, xarita ham yangilanadi.");
  t.c(1, "CJM da ustunlar odatda nimani bildiradi?", ["Mijoz yo'lining bosqichlarini", "Kompaniya bo'limlarini", "Haftaning kunlarini", "Ranglarni"], "Chapdan o'ngga — vaqt bo'yicha bosqichlar.");
  t.c(3, "Taqqoslash bosqichida mijozlar raqobatchi saytiga o'tib ketmoqda. CJM imkoniyatlar qatoriga qaysi g'oya mos?", ["Mahsulot sahifasida aniq narx, sharhlar va taqqoslash jadvalini ko'rsatish", "Raqobatchi haqida yomon gaplar yozish", "Narxlarni yashirish", "Sahifani o'chirish"], "Mijozga qaror qabul qilish uchun kerakli ma'lumotni berish.");
  t.c(2, "Qaysi biri CJM touchpointiga misol?", ["Instagram reklamasi", "Mijozning tug'ilgan kuni", "Server operatsion tizimi", "Kod repozitoriysi"], "Reklama — xabardorlik bosqichidagi touchpoint.");
});
