// "Yangilik" e'lonlari: platformaga o'zgarish kelganda tegishli foydalanuvchilarga kirishda bir marta modal oynada
// slaydlar bilan tushuntiriladi. QOIDA: o'quvchilarga tegishli har bir o'zgarish — audience "student" yozuvi,
// mentorga tegishlisi — audience "mentor" yozuvi; ikkalasiga tegishli bo'lsa — ikkita yozuv (har biri o'z tilida).
// Yangi yozuv ro'yxatning BOSHIGA qo'shiladi (id — o'zgarmas).
// Ko'rilganlari `User.seenNews` da saqlanadi. Slayd rasmi `art` bo'yicha komponentda chiziladi.
// Bu fayl brauzer va server uchun umumiy.

export type NewsArt = "character-hello" | "character-levels" | "character-shop" | "character-games" | "character-prizes" | "emotes" | "xp-penalty" | "boosters" | "games" | "skins" | "emoji";

export interface NewsSlide {
  title: string;
  text: string;
  art: NewsArt;
  /** art = "emoji" bo'lsa */
  emoji?: string;
}

export interface NewsItem {
  id: string;
  /** Chiqqan sana (YYYY-MM-DD): undan keyin ro'yxatdan o'tganlarga ham ko'rsatiladi */
  date: string;
  /** Kimga: o'quvchilar yoki mentorlar */
  audience: "student" | "mentor";
  badge: string;
  title: string;
  slides: NewsSlide[];
  cta?: { label: string; href: string };
}

export const NEWS: NewsItem[] = [
  {
    id: "chat-open-unread-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Chat",
    title: "Chat o'qilmagan xabardan davom etadi 💬",
    slides: [
      {
        art: "emoji",
        emoji: "💬",
        title: "«Yangi xabarlar» joyida ochiladi",
        text: "Suhbatni ochganingizda chat birinchi o'qilmagan xabardan («Yangi xabarlar» chizig'idan) boshlanadi. Rasm, stiker yoki video keyin yuklanganda ham ko'rinish o'qilgan xabarlarga siljib ketmaydi. Yangi xabar bo'lmasa, eng oxirgi xabar ko'rinadi.",
      },
    ],
    cta: { label: "Chatga o'tish", href: "/chat" },
  },
  {
    id: "exam-prompt-width-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Imtihonlar",
    title: "Imtihon va test savollari endi to'liq kenglikda 📐",
    slides: [
      {
        art: "emoji",
        emoji: "📐",
        title: "Savol matni siqilmaydi",
        text: "Imtihon, imtihon natijasi va dars testlarida savol matni chap tomonda tor ustunga siqilib qolardi. Endi u kartaning butun kengligida, o'qishga qulay bo'lib chiqadi.",
      },
    ],
  },
  {
    id: "mentor-q1-exams-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Imtihonlar",
    title: "1-chorak imtihonlari har sinf uchun tayyor 📝",
    slides: [
      {
        art: "emoji",
        emoji: "📝",
        title: "8, 9, 10 va 11-sinf imtihonlari",
        text: "«Imtihonlar» sahifasidagi kartada har sinf uchun 1-chorak imtihoni bor. Savollar namuna (mashq) testlari darajasida, lekin boshqa: 25 ta test 3 balldan va 5 ta yozma topshiriq 5 balldan, jami 100 ball. 60 ball va undan yuqori olgan o'quvchi imtihondan o'tadi. Vaqt — 90 daqiqa, 1 urinish. Test variantlari har o'quvchiga aralash tartibda chiqadi. Yozma javoblarni namunaviy javob va baholash mezoni bo'yicha AI tekshiradi, bahoni o'zingiz o'zgartira olasiz.",
      },
      {
        art: "emoji",
        emoji: "🗓️",
        title: "Qoralama — sanani siz tasdiqlaysiz",
        text: "«Ko'rib chiqish» bosilganda qaysi guruhlarga nima yaratilishi ko'rinadi. Imtihonlar qoralama bo'lib yaratiladi, taklif etilgan vaqt 29-dekabr 08:30 dan 30-dekabr 18:00 gacha. Sana va vaqtni tekshirib, imtihonni o'zingiz e'lon qilasiz.",
      },
    ],
    cta: { label: "Imtihonlarga o'tish", href: "/mentor/exams" },
  },
  {
    id: "ready-bonus-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Testlar",
    title: "Imtihonga 100% tayyormisiz? +250 coin va +100 XP 🎯",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "100% tayyorlik — mukofot",
        text: "«Testlar» bo'limida 1-chorak imtihoniga tayyorligingiz 100% bo'lsa, bir marta +250 coin va +100 XP olasiz. Allaqachon 100% bo'lganlar ham oladi: «Testlar»ni ochishingiz kifoya. Hali yetmagan bo'lsa, barcha mavzular bo'yicha mashq qiling — har mavzuda kamida 10 ta savolga to'g'ri javob kerak.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "mentor-ready-bonus-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Testlar",
    title: "100% tayyor o'quvchilarga +250 coin va +100 XP",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "Tayyorlik bonusi",
        text: "1-chorak imtihoniga 100% tayyor o'quvchi bir marta +250 coin va +100 XP oladi: «Testlar»ni ochganda yoki mashqni yakunlaganda o'zi beriladi. «Testlar statistikasi» sahifasidagi kartada kim 100% ekanini ko'rasiz va hammasiga hoziroq berishingiz mumkin. Dars testlarida esa endi har to'g'ri javobga coin berilmaydi: test yakunlanganda natijaga qarab coin va XP (100% uchun 10, sozlamalarda o'zgartiriladi).",
      },
    ],
    cta: { label: "Testlar statistikasi", href: "/mentor/practice" },
  },
  {
    id: "quiz-finish-reward-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Testlar",
    title: "Test mukofoti endi oxirida: natijangizga qarab coin va XP 🎯",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "Testni oxirigacha yeching",
        text: "Dars testlarida endi har to'g'ri javob uchun alohida coin va XP berilmaydi. Mukofot test yakunlanganda bir marta beriladi va natijangizga bog'liq: hammasi to'g'ri bo'lsa — to'liq mukofot, 7/10 bo'lsa — uning 70%i. «Testlar» bo'limida esa avvalgidek bosqich tugaganda yulduzlar uchun coin va XP olasiz.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/lessons" },
  },
  {
    id: "mentor-quarter2-prepare-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Darslar",
    title: "2-chorak darslari tayyor: bir bosishda barcha guruhlarga 📘",
    slides: [
      {
        art: "emoji",
        emoji: "📘",
        title: "Qo'llanma bo'yicha 2-chorak",
        text: "Har yo'nalish uchun 21 tadan dars qo'shildi: 8-sinfda Web Full-stack (HTML va CSS), 9-sinfda Python (meros, polimorfizm, Telegram bot, Linux, PostgreSQL), 10–11-sinfda Front-end (accessibility, responsiv dizayn, JavaScript). Har darsda konspekt, uyga vazifa va test bor. «Darslar» sahifasidagi «2-chorakni tayyorlash» kartasi avval guruhlar bo'yicha nima qo'shilishini ko'rsatadi, keyin hammasini bir bosishda qo'shadi. «Qo'llanma bo'yicha» sahifasida endi chorak tanlanadi.",
      },
      {
        art: "emoji",
        emoji: "🔒",
        title: "Faol chorak hozircha 1-chorak",
        text: "2-chorak darslari qoralama bo'lib turadi: test va vazifalar yopiq, o'quvchilar ularni ko'rmaydi. Testlar, jonli o'yinlar va imtihonga tayyorgarlik faqat faol chorakgacha bo'lgan darslardan olinadi. Sozlamalarda chorak 2-chorakka o'tkazilgach, har dars o'z kunida, dars boshlanishida avtomatik ochiladi.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/mentor/lessons" },
  },
  {
    id: "mentor-lesson-reorder-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Darslar",
    title: "Darslarni qo'llanma bo'yicha tartiblash va yangi vazifa muddatlari 🔢",
    slides: [
      {
        art: "emoji",
        emoji: "🔢",
        title: "«Darslar» sahifasida bir bosishda",
        text: "«Darslarni qo'llanma bo'yicha tartiblash» kartasidagi «Ko'rib chiqish» tugmasi avval har bir guruh bo'yicha nima o'zgarishini ko'rsatadi. Tasdiqlansa: 1-chorak darslari qo'llanma tartibida 1, 2, 3… raqamlanadi. Qo'llanmadan tashqari darslar yashiriladi va oxiriga qo'yiladi, ular o'chirilmaydi. Dars sanalari jadval bo'yicha ketma-ket qo'yiladi. Oldindagi vazifalarning muddati eng yaqin yarmi 29-dekabr, qolgani 10-yanvar (23:59) bo'ladi. O'quvchilarga e'lon chiqadi. Amal bir marta bajariladi.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/mentor/lessons" },
  },
  {
    id: "student-gifts-premium-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Yangi",
    title: "Yangi sovg'alar: Yangi yil, tug'ilgan kun va Shaxmat toji ♔",
    slides: [
      {
        art: "emoji",
        emoji: "🎄",
        title: "Yangi yil to'plami",
        text: "Bayram mushagi, ichida qor yog'adigan Sehrli qor shari va Oltin sovg'a qutisi qo'shildi. Yana atigi 27 ta chiqariladigan raqamlangan 2027 yulduzi bor. Qimmat sovg'alar porlab, yaltirab turadi.",
      },
      {
        art: "emoji",
        emoji: "🎂",
        title: "Tug'ilgan kun uchun",
        text: "Sharlar to'plami, shamlari yonib turgan Uch qavatli tort va Tug'ilgan kun toji qo'shildi. Do'stingizning tug'ilgan kunida tilagingiz bilan yuboring.",
      },
      {
        art: "emoji",
        emoji: "♔",
        title: "Shaxmat ishqibozlari uchun",
        text: "Oltin ot, Farzin va atigi 50 ta chiqariladigan Shaxmat toji qo'shildi. Shaxmat toji olgan o'quvchi profilida yaltiroq «♔ Shaxmat qiroli» unvoni chiqadi, Farzin esa «♛ Shaxmat ustasi» unvonini beradi. Sovg'ani o'zingizga sotib olishingiz yoki do'stingizga hadya qilishingiz mumkin. Profilda yashirsangiz, unvon ham yashiriladi.",
      },
    ],
  },
  {
    id: "mentor-gifts-premium-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Yangi",
    title: "Sovg'alar: Yangi yil, tug'ilgan kun, shaxmat to'plamlari va unvonlar",
    slides: [
      {
        art: "emoji",
        emoji: "♔",
        title: "Nima qo'shildi",
        text: "Sovg'alarga maxsus chizilgan qimmat sovg'alar qo'shildi. Ular nodirlik darajasiga qarab porlaydi: nodir, epik va afsonaviy. Uch to'plam bor: Yangi yil (2027 yulduzi — 27 ta, 2027 coin), Tug'ilgan kun va Shaxmat (Shaxmat toji — 50 ta, 1500 coin). Unvonli sovg'alar profilda yaltiroq unvon beradi: «♔ Shaxmat qiroli», «♛ Shaxmat ustasi», «🎉 Kun qahramoni», «🎁 Saxiy Qorbobo», «🌟 2027 yulduzi». Tanlash oynasida to'plamlar bo'yicha bo'limlar bor.",
      },
    ],
  },
  {
    id: "mentor-stories-watch-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Nazorat",
    title: "«Kuzatuv»da barcha storis va instantlar 👁",
    slides: [
      {
        art: "emoji",
        emoji: "👁",
        title: "Nazorat uchun",
        text: "Chatdagi «Kuzatuv» filtrini tanlasangiz, storislar qatorida sizga qo'yilmagan storis va instantlar ham chiqadi. Bularga faqat tanlanganlar yoki obunachilar uchun qo'yilganlar, sizdan yashirilganlar kiradi. Ular 👁 belgisi bilan ajralib turadi. Ularni ko'rganingiz «Ko'rganlar» ro'yxatiga yozilmaydi va o'quvchi bilmaydi. Oddiy rejimda faqat sizga tegishlilari ko'rinadi: hammaga, guruhga yoki aynan sizga qo'yilganlar.",
      },
    ],
    cta: { label: "Chatga o'tish", href: "/chat" },
  },
  {
    id: "student-stories-fast-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Yaxshilandi",
    title: "Storislar tez ochiladi, belgilash va instant reaksiyalari 🔥",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Tez ochiladi",
        text: "Storis ochilganda avval xira oldindan ko'rinish chiqadi, rasm esa to'liq yuklangach paydo bo'ladi. Vaqt rasm ko'ringandan keyin sanala boshlaydi. Keyingi storislar oldindan yuklab qo'yiladi. Katta videolar joylashda avtomatik siqiladi, shuning uchun hamma uchun bir necha barobar tez ochiladi.",
      },
      {
        art: "emoji",
        emoji: "👆",
        title: "Bosib turing — to'xtaydi",
        text: "Storisni bosib tursangiz to'xtaydi, qo'yib yuborsangiz davom etadi. Chap chetga qisqa bossangiz oldingi, o'ng tomonga bossangiz keyingi storis ochiladi.",
      },
      {
        art: "emoji",
        emoji: "🏷️",
        title: "@ Belgilash va tezkor reaksiya",
        text: "Storis yoki instant joylayotganda «@ Belgilash» orqali 10 tagacha do'stingizni belgilashingiz mumkin. Ularga xabar boradi va ular albatta ko'radi. Instant kvadratchasi ostida 5 ta tezkor reaksiya va «+» tugmasi bor. Reaksiya instant egasiga shaxsiy xabar bo'lib boradi.",
      },
    ],
    cta: { label: "Chatga o'tish", href: "/chat" },
  },
  {
    id: "mentor-stories-fast-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Yaxshilandi",
    title: "Storislar: tez ochilish, @belgilash, instant reaksiyalari",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Nima o'zgardi",
        text: "Har bir storisga 1 KB'lik xira oldindan ko'rinish saqlanadi va u media yuklanguncha chiqadi. Vaqt media yuklangach sanaladi. Katta videolar joylashda brauzerning o'zida 720p MP4'ga siqiladi. Bosib turish storisni to'xtatadi, chetga bosish o'tkazadi. «@ Belgilash»: belgilanganlarga shaxsiy xabar boradi va ular auditoriyadan qat'i nazar ko'radi. Instant ostidagi tezkor reaksiya egasiga shaxsiy xabar bo'lib boradi va «Ko'rganlar» ro'yxatida ko'rinadi.",
      },
    ],
  },
  {
    id: "student-instant-ptr-2026-12-17",
    date: "2026-12-17",
    audience: "student",
    badge: "Yangi",
    title: "Instant endi alohida, ilovada esa tortib yangilash ⚡",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Instant — o'ng o'rtada",
        text: "Instantlar storislar qatoridan chiqarildi. Ular endi ekranning o'ng o'rtasida, yarmi chetdan chiqib turgan kichik kvadratda ko'rinadi. Video instant ovozsiz, bumerang kabi oldinga-orqaga aylanadi. Bossangiz to'liq ochiladi. Boshqalarning instantini to'liq faqat bir marta ko'ra olasiz.",
      },
      {
        art: "emoji",
        emoji: "🔄",
        title: "Tepadan torting — yangilanadi",
        text: "ITXiva'ni telefonga ilova qilib o'rnatgan bo'lsangiz, sahifa eng tepasida turganda barmoq bilan pastga torting. Chat, storislar va sahifa yangilanadi. Saytning yangi versiyasi chiqqan bo'lsa, u ham shu yo'l bilan yuklanadi. Oyna ochiq bo'lsa, matn yozayotganingizda, testda yoki jonli o'yinda tortib yangilash ishlamaydi.",
      },
      {
        art: "emoji",
        emoji: "🚀",
        title: "Storislar tezroq ochiladi",
        text: "Storis va instantlar endi ombordan to'g'ridan-to'g'ri yuklanadi, keyingi rasm esa oldindan tayyorlab qo'yiladi. Bir marta ko'rganingizdan keyin qayta ochganda telefoningiz xotirasidan darhol chiqadi.",
      },
    ],
    cta: { label: "Chatga o'tish", href: "/chat" },
  },
  {
    id: "mentor-instant-ptr-2026-12-17",
    date: "2026-12-17",
    audience: "mentor",
    badge: "Yangi",
    title: "Instant alohida, storislar tezroq, ilovada tortib yangilash",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Nima o'zgardi",
        text: "Instantlar storislar qatoridan chiqarildi. Ular endi o'ng o'rtada, yarmi chetdan chiqib turgan kichik kvadrat (video — ovozsiz bumerang). O'quvchi boshqalarning instantini to'liq faqat bir marta ochadi, ustozlar esa hammasini ko'radi. Media ombordan to'g'ridan-to'g'ri yuklanadi va brauzer keshida qoladi. Ko'rish va ❤️ tasma keshini tozalamaydi, shuning uchun serverga ham, bazaga ham yuk deyarli tushmaydi. Ilova (PWA) rejimida sahifa tepadan tortilsa, chat, storislar va sahifa yangilanadi. Yangi versiya chiqqan bo'lsa, u ham yuklanadi.",
      },
    ],
  },
  {
    id: "student-answer-case-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Tuzatildi",
    title: "Yozma javoblarda katta-kichik harf endi ahamiyatsiz ✍️",
    slides: [
      {
        art: "emoji",
        emoji: "✍️",
        title: "«editor» = «Editor»",
        text: "Testlardagi yozma javoblarda katta-kichik harf hisobga olinmaydi. Telefon klaviaturasi qo'shadigan ko'rinmas belgilar va kirillcha o'xshash harflar ham endi xato sanalmaydi. Faqat dasturlash atamalarida harf muhim: True, False, None, print(), SyntaxError kabi. Ular kodda ham aynan shunday yoziladi.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "mentor-answer-case-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Tuzatildi",
    title: "Yozma javoblar: katta-kichik harf ahamiyatsiz (kod atamalaridan tashqari)",
    slides: [
      {
        art: "emoji",
        emoji: "✍️",
        title: "Qanday solishtiriladi",
        text: "Amaliyot testlari va dars testlaridagi qisqa javoblarda katta-kichik harf, ko'rinmas belgilar (telefon klaviaturasi) va kirillcha o'xshash harflar hisobga olinmaydi. Dasturlash atamalarida harf muhim: True, False, None, funksiya chaqiruvi (print()), __init__, qo'shtirnoqdagi qiymat va camelCase nomlar (getElementById, SyntaxError). Tugmalar (Ctrl+V), kengaytmalar (.xlsx) va manzillarda harf ahamiyatsiz.",
      },
    ],
  },
  {
    id: "student-social-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Obuna, video storis, dumaloq video va yangi profil 🎬",
    slides: [
      {
        art: "emoji",
        emoji: "📸",
        title: "Storislar — Instagramdagidek",
        text: "Storis ostida javob yozing: u egasining shaxsiy chatiga boradi. ❤️ bosing va izoh qoldiring. Egasi kim ko'rganini va kim ❤️ bosganini ko'radi. Premium egalari endi video ham qo'yadi: storis 20 soniyagacha, instant 10 soniyagacha. Kuniga 5 ta storis va 10 ta instant. Kimga ko'rinishini tanlang: hammaga (sukut bo'yicha), obunachilarga, guruhga yoki tanlangan odamlarga. Kimdandir yashirish ham mumkin. ⚡ Instantlar endi ekranning o'ng tomonida chiqadi va bir marta ko'riladi.",
      },
      {
        art: "emoji",
        emoji: "👥",
        title: "Obuna va yangi profil",
        text: "Profilda «Obuna bo'lish» tugmasi paydo bo'ldi: obunachilar va obunalar soni ko'rinadi. Profil yangilandi: daraja, sovg'alar, nishonlar aniq ko'rinadi. Tepadagi qidiruvdan endi o'quvchilarni ham ismi bo'yicha topish mumkin.",
      },
      {
        art: "emoji",
        emoji: "🎁",
        title: "Sovg'alar: anonim va tilak bilan",
        text: "Sovg'aga 150 belgigacha tilak yozing yoki «Anonim yuborish»ni tanlang. Ismingiz bilan yuborsangiz, oluvchining chatiga sizdan «Sovg'a yubordim» xabari boradi. Profildagi sovg'alar bo'limi kattalashdi: har bir sovg'a kimdan kelgani bilan ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "📹",
        title: "Dumaloq video xabar va himoya",
        text: "Chatda mikrofon yonidagi 📹 tugma Telegramdagidek dumaloq video xabar yozadi (1 daqiqagacha). Chat sozlamalarida (⚙️) «Skrinshotdan himoya»ni yoqsangiz, rasm, video va storislaringizni boshqalar saqlay olmaydi. Skrinshot olishga urinilsa, ular qoraytiriladi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-social-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "Storis javob/izoh/video, obuna, dumaloq video, Telegram'ga yangiliklar",
    slides: [
      {
        art: "emoji",
        emoji: "🎬",
        title: "Nima qo'shildi",
        text: "Storis: javob shaxsiy chatga boradi, ❤️ va izohlar bor, video qo'yish mumkin (storis 20 s, instant 10 s). Kunlik limit: 5 ta storis va 10 ta instant. Auditoriya: hammaga, obunachilarga, guruhga, tanlanganlarga, yashirish ham bor. Ustoz hammasini ko'radi, ko'rganlarni ko'radi va o'chira oladi. Ustoz ham storis qo'ya oladi. O'quvchilar bir-biriga obuna bo'ladi va qidiruvdan bir-birini topadi (faqat ism va guruh). Chatga dumaloq video xabar qo'shildi: fayl serverdan o'tmaydi, to'g'ridan-to'g'ri omborga yuklanadi. Sovg'ani anonim yuborish mumkin, uning ismini faqat ustoz ko'radi. Ixtiyoriy «Skrinshotdan himoya» bor. Saytga yangilik kiritilsa, Telegram botga ham bitta xabar boradi: bu «Sayt yangiliklari» bildirishnomasi bo'lib, o'chirsa bo'ladi.",
      },
    ],
  },
  {
    id: "student-gifts-telegram-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Sovg'alar — Telegramdagidek: o'zingizga ham, sanoqlilari ham 🦄",
    slides: [
      {
        art: "emoji",
        emoji: "🦄",
        title: "Sanoqli Yangi yil sovg'alari",
        text: "Sovg'a coin evaziga sotib olinadi, u coin emas: uni coinga qaytarib bo'lmaydi. Endi o'zingizga ham sovg'a sotib olib, profilingizda ko'rsatishingiz mumkin. Yangi sanoqli sovg'alar: 🎄 Yangi yil archasi (300 dona), ☃️ Qorbobo do'sti (100 dona) va 🦄 Yagona shox (30 dona). Har biri raqamlanadi, masalan #7 / 30, tugasa boshqa sotilmaydi. Profilingizdagi sovg'ani 👁 tugmasi bilan yashirish ham mumkin.",
      },
    ],
    cta: { label: "Reytingni ochish", href: "/leaderboard" },
  },
  {
    id: "mentor-gifts-telegram-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "Sovg'alar: o'ziga sotib olish, sanoqli sovg'alar, yashirish 🦄",
    slides: [
      {
        art: "emoji",
        emoji: "🦄",
        title: "Telegramdagidek sovg'alar",
        text: "O'quvchi sovg'ani o'ziga ham sotib oladi. 3 ta sanoqli Yangi yil sovg'asi (300, 100 va 30 dona) raqamlanadi va tugaydi. Oluvchi sovg'ani profilida yashira oladi. Sovg'a coinga aylanmaydi, shuning uchun coinni bir-biriga o'tkazib bo'lmaydi.",
      },
    ],
  },
  {
    id: "student-stories-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Premium",
    title: "Premium: Storis va Instant 📸",
    slides: [
      {
        art: "emoji",
        emoji: "📸",
        title: "Rasmli storislar — chat tepasida",
        text: "IT Xiva Premium egalari chat ro'yxati tepasidagi «+» tugmasi orqali storis (galereyadan rasm va izoh) yoki ⚡ instant (kameradan tezkor rasm) joylaydi. Storis 24 soat turadi, instantni har kim faqat bir marta ko'radi. Kim ko'rganini o'zingiz ko'rasiz. Hozircha faqat rasm.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-stories-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Premium",
    title: "Storis va Instant (Premium, faqat rasm) 📸",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Ustoz nazorati",
        text: "Premium o'quvchilar chat tepasida 24 soatlik rasmli storis va bir martalik instant joylaydi (kuniga 10 tagacha). Ustozlar barcha storislarni, jumladan ko'rilgan instantlarni ham ko'radi, kim ko'rganini biladi va istalganini o'chira oladi (o'chirish amallar tarixida qayd qilinadi). Ustozlar ham joylay oladi.",
      },
    ],
  },
  {
    id: "student-gifts-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Do'stlaringizga coin evaziga sovg'a yuboring 🎁",
    slides: [
      {
        art: "emoji",
        emoji: "🎁",
        title: "Profilda — «Sovg'a yuborish»",
        text: "O'quvchining ismini bosib profilini oching va «Sovg'a yuborish»ni tanlang: 🌹 Atirgul (15 coin) dan 👑 Toj (1000 coin) gacha 10 xil sovg'a bor. Qisqa tilak ham yozish mumkin, uni faqat oluvchi ko'radi. Olingan sovg'alar profilda ko'rinadi. Coin sizning balansingizdan yechiladi, kuniga ko'pi bilan 20 ta sovg'a yuborish mumkin.",
      },
    ],
    cta: { label: "Reytingdan do'stingizni toping", href: "/leaderboard" },
  },
  {
    id: "mentor-gifts-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilar bir-biriga sovg'a yubora oladi 🎁",
    slides: [
      {
        art: "emoji",
        emoji: "🎁",
        title: "Coin evaziga sovg'alar",
        text: "O'quvchi profil sahifasidan boshqa o'quvchiga yoki ustozga sovg'a yuboradi (15–1000 coin). Coin faqat yuboruvchidan yechiladi, oluvchiga coin o'tmaydi, reyting (jami coin) o'zgarmaydi. Kuniga 20 tadan ko'p yuborib bo'lmaydi. Tilaklarni oluvchi va ustozlar ko'radi.",
      },
    ],
  },
  {
    id: "student-public-profile-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Endi bir-biringizning profilingizni ko'ring 👤",
    slides: [
      {
        art: "emoji",
        emoji: "👤",
        title: "Ismni bosing — profil ochiladi",
        text: "Chatda, a'zolar ro'yxatida yoki reytingda o'quvchining ismini bosing. Profilida rasmi, guruhi, darajasi, personaji, nishonlari va unvonlari ko'rinadi, u yerdan unga xabar ham yozish mumkin. Login, coin balansi, baholar va shaxsiy ma'lumotlar boshqalarga ko'rinmaydi.",
      },
    ],
    cta: { label: "Reytingni ochish", href: "/leaderboard" },
  },
  {
    id: "mentor-public-profile-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilarning ommaviy profili 👤",
    slides: [
      {
        art: "emoji",
        emoji: "👤",
        title: "Faqat kerakli ma'lumotlar",
        text: "O'quvchilar bir-birining profilini ko'radi (/u/…): rasm, guruh, daraja, personaj, nishonlar va unvonlar. Login, coin, baholar, davomat va shaxsiy ma'lumotlar ko'rsatilmaydi. Ustoz uchun profilda «To'liq profil» havolasi bor.",
      },
    ],
  },
  {
    id: "student-chat-settings-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Chat sozlamalari kengaydi ⚙️",
    slides: [
      {
        art: "emoji",
        emoji: "⚙️",
        title: "Chatni o'zingizga moslang",
        text: "Chat sarlavhasidagi ⚙️ tugma orqali: kim sizga shaxsiy yoza olishi va kim sizni guruhga qo'sha olishini tanlang (hamma, guruhdoshlar yoki hech kim), bloklanganlarni boshqaring, Enter bilan yuborish, ikki marta bosib ❤️ va xabar matni o'lchamini sozlang.",
      },
      {
        art: "emoji",
        emoji: "🙈",
        title: "Premium: to'liq maxfiylik",
        text: "Premium egalari o'qiganini (guruhlarda), onlayn ekanini va «yozmoqda…»ni yashira oladi. Ustozlar baribir hammasini ko'radi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-settings-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "Chat sozlamalari: o'quvchilar maxfiyligini o'zi boshqaradi ⚙️",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Ustozga ta'sir qilmaydi",
        text: "O'quvchi kim unga shaxsiy yoza olishi va kim uni guruhga qo'sha olishini tanlaydi. Premium egalari o'qiganini, onlaynligini va «yozmoqda»ni yashira oladi. Ustozlar har doim yoza oladi, guruhga qo'sha oladi va o'qigani, onlaynligi, «yozmoqda»ni ko'radi.",
      },
    ],
  },
  {
    id: "student-titles-rich-xp-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Millioner, Boy va XP lideri unvonlari 💎",
    slides: [
      {
        art: "emoji",
        emoji: "💎",
        title: "Eng boylar va eng tajribali — ism yonida",
        text: "Coin balansi eng ko'p o'quvchining ismi yonida «💎 Millioner», 2- va 3-o'rindagilarda «💰 Boy», eng ko'p XP to'plaganida esa «⚡ XP lideri» yozuvi chiqadi. Ular chatda, a'zolar ro'yxatida (u yerda boshida, rangli halqa bilan) va reytingda ko'rinadi. Unvon balansga qarab har daqiqada yangilanadi.",
      },
    ],
    cta: { label: "Reytingni ko'rish", href: "/leaderboard" },
  },
  {
    id: "mentor-titles-rich-xp-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilarga faxriy unvonlar: Millioner, Boy, XP lideri 💎",
    slides: [
      {
        art: "emoji",
        emoji: "💎",
        title: "Unvonlar avtomatik beriladi",
        text: "Coin balansi bo'yicha 1-o'rin «Millioner», 2–3-o'rinlar «Boy», eng ko'p XP «XP lideri» bo'ladi. Unvonlar chatda, a'zolar ro'yxatida va reytingda ko'rinadi. Reytingdan yashirilgan o'quvchilar va ustozlar hisobga olinmaydi.",
      },
    ],
  },
  {
    id: "mentor-exam-prep-open-all-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "Imtihonga tayyorgarlik: hamma vazifa va testlarni bir bosishda ochish 📚",
    slides: [
      {
        art: "emoji",
        emoji: "📚",
        title: "«Darslar» sahifasida yangi karta",
        text: "«Hammasini ochish» tugmasi barcha faol guruhlarning nashr qilingan darslarida quyidagilarni bajaradi: vazifa yozilmagan darslarga vazifa qo'shadi (1-chorakka — qo'llanma rejasidan, qolganlariga — mavzuni takrorlash vazifasi), barcha vazifalarni ochib, muddatini 28-dekabr 23:59 qiladi, yopiq testlarni ochadi va o'quvchilarga e'lon chiqaradi. Oldin nima o'zgarishi soni bilan ko'rsatiladi.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/mentor/lessons" },
  },
  {
    id: "student-chat-hide-reads-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Premium",
    title: "Premium: guruhlarda o'qiganingizni yashiring 🙈",
    slides: [
      {
        art: "emoji",
        emoji: "🙈",
        title: "O'qisangiz ham — o'qilmagandek",
        text: "IT Xiva Premium egalari chat sozlamalarida (Chat sarlavhasidagi ⚙️ tugma) «O'qiganimni yashirish»ni yoqishi mumkin. Shunda guruh chatlarida ✓✓ belgisida va «Kim o'qidi» ro'yxatida chiqmaysiz. Shaxsiy suhbatlarda o'qigani avvalgidek ko'rinadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-hide-reads-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Premium",
    title: "Chat: Premium egalari o'qiganini yashira oladi 🙈",
    slides: [
      {
        art: "emoji",
        emoji: "🙈",
        title: "Yangi Premium sozlamasi",
        text: "Chat sarlavhasidagi ⚙️ «Chat sozlamalari»da Premium egalari «O'qiganimni yashirish»ni yoqadi: guruh chatlarida ular ✓✓ va «Kim o'qidi»da ko'rinmaydi. Shaxsiy suhbatlarda o'qigani ko'rinadi. Premium tugasa sozlama o'z-o'zidan ishlamay qoladi. Ustozlar ham bu sozlamadan foydalana oladi.",
      },
    ],
  },
  {
    id: "student-chat-who-reacted-2026-12-16",
    date: "2026-12-16",
    audience: "student",
    badge: "Yangi",
    title: "Chatda kim reaksiya qilganini ko'ring 👀",
    slides: [
      {
        art: "emoji",
        emoji: "👀",
        title: "Reaksiya qo'yganlar ro'yxati",
        text: "Xabar ostidagi reaksiyani uzoq bosing (kompyuterda o'ng tugma) yoki xabar menyusida «Kim reaksiya qildi» ni tanlang. Kim qaysi reaksiyani qo'ygani ism bilan ko'rinadi, reaksiyalar bo'yicha ajratib ko'rish ham mumkin.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-who-reacted-2026-12-16",
    date: "2026-12-16",
    audience: "mentor",
    badge: "Yangi",
    title: "Chat: kim reaksiya qilgani ko'rinadi 👀",
    slides: [
      {
        art: "emoji",
        emoji: "👀",
        title: "Reaksiya qo'yganlar ro'yxati",
        text: "Xabar menyusidagi «Kim reaksiya qildi» bandi yoki reaksiyani uzoq bosish (o'ng tugma) qaysi o'quvchi qanday reaksiya qo'yganini ism bilan ko'rsatadi. Bu ro'yxatni xabarni o'qiy oladigan har kim ko'radi.",
      },
    ],
  },
  {
    id: "student-sample-uxui-11-2026-12-15",
    date: "2026-12-15",
    audience: "student",
    badge: "Yangi",
    title: "11-sinf: UX/UI bo'yicha namuna test qo'shildi 🎨",
    slides: [
      {
        art: "emoji",
        emoji: "🎨",
        title: "Endi 11-sinfda ikkita namuna bor",
        text: "«Professional IT Development» namunasiga qo'shimcha ravishda «Advanced UX/UI dizayn va Front-end» namunasi ham ochildi. Unda 25 ta test va 5 ta amaliy topshiriq bor, jami 100 ball. Testlar darhol tekshiriladi, amaliy qismni baholash mezoni bo'yicha o'zingiz baholaysiz. PDF'ini «Darslar» bo'limida ham ko'rish mumkin.",
      },
    ],
    cta: { label: "Namunani yechish", href: "/practice/namuna?id=s10-uxui" },
  },
  {
    id: "mentor-sample-uxui-11-2026-12-15",
    date: "2026-12-15",
    audience: "mentor",
    badge: "Yangi",
    title: "11-sinfga UX/UI namuna testi ochildi 🎨",
    slides: [
      {
        art: "emoji",
        emoji: "🎨",
        title: "Bir sinfda ikkita namuna",
        text: "11-sinf o'quvchilari endi o'z namunasidan («Professional IT Development») tashqari 10-sinfning UX/UI namunasini ham yechadi. Bu namuna 10-sinf bilan bir xil, PDF va javob kaliti ham bir xil. «Testlar statistikasi» sahifasida 11-sinf guruhlari uchun ikkala namunaning natijalari alohida jadvalda ko'rinadi.",
      },
    ],
    cta: { label: "Natijalarni ko'rish", href: "/mentor/practice#namuna" },
  },
  {
    id: "student-quarter-project-10-2026-12-15",
    date: "2026-12-15",
    audience: "student",
    badge: "Muhim",
    title: "10-sinf: tayyor choraklik loyiha — yuklab oling va yuboring 📦",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "«XivaGid» — UX va prototip",
        text: "10-sinf uchun choraklik loyiha tayyor. Bu Xiva bo'yicha turistik gid ilovasi uchun UX loyiha: tadqiqot, persona, CJM, user flow, UI kit va 9 ta ekranli bosiladigan prototip. «Choraklik loyiha» sahifasidan ZIP faylni yuklab oling. Keyin «al-xorazmiy.uz» → «Loyihalar» → «Yangi loyiha qo'shish»ni ochib, ZIP faylni tanlang. «Choraklik loyiha sifatida belgilash» katakchasini albatta belgilang — busiz imtihonga kira olmaysiz.",
      },
    ],
    cta: { label: "Faylni yuklab olish", href: "/practice/loyiha" },
  },
  {
    id: "mentor-quarter-project-10-2026-12-15",
    date: "2026-12-15",
    audience: "mentor",
    badge: "Yangi",
    title: "10-sinfga ham choraklik loyiha qo'shildi 📦",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "XivaGid_UX.zip — 10-sinfga ham",
        text: "10-sinf ham UX/UI dasturi bo'yicha o'qigani uchun unga 11-sinfdagi tayyor XivaGid loyihasi berildi (fayl bir xil). Endi 8, 9, 10 va 11-sinflarning hammasida tayyor loyiha bor.",
      },
    ],
    cta: { label: "Sahifani ko'rish", href: "/practice/loyiha" },
  },
  {
    id: "student-quarter-project-ready-2026-12-15",
    date: "2026-12-15",
    audience: "student",
    badge: "Muhim",
    title: "9- va 11-sinflar: tayyor choraklik loyiha — yuklab oling va yuboring 📦",
    slides: [
      {
        art: "emoji",
        emoji: "🏦",
        title: "9-sinf: «MiniBank»",
        text: "Python'da OOP bilan yozilgan konsol bankomati tayyor. Unda hisob ochish, PIN bilan kirish, pul qo'yish, yechish, o'tkazma, tarix va JSON faylga saqlash bor. «Qo'shimcha xizmatlar» menyusida 15 ta individual variant. «tekshir.py» natijasi — 6/6, README va skrinshotlar ham bor.",
      },
      {
        art: "emoji",
        emoji: "📱",
        title: "11-sinf: «XivaGid» — UX va prototip",
        text: "Xiva bo'yicha turistik gid ilovasi uchun to'liq UX loyiha tayyor. Unda tadqiqot, persona, CJM, user flow, UI kit, usability test va 9 ta ekranli bosiladigan prototip bor. Barcha ekranlarning rasmlari ham ichida.",
      },
      {
        art: "emoji",
        emoji: "☑️",
        title: "Qanday yuborish kerak",
        text: "ITXiva'dagi «Choraklik loyiha» sahifasidan ZIP faylni yuklab oling. Keyin «al-xorazmiy.uz» → «Loyihalar» → «Yangi loyiha qo'shish»ni oching, nomi va tavsifni kiriting (tavsifni sahifadagi «Nusxalash» tugmasi bilan oling) va ZIP faylni tanlang. «Choraklik loyiha sifatida belgilash» katakchasini albatta belgilang — busiz imtihonga kira olmaysiz.",
      },
    ],
    cta: { label: "Faylni yuklab olish", href: "/practice/loyiha" },
  },
  {
    id: "mentor-quarter-project-ready-2026-12-15",
    date: "2026-12-15",
    audience: "mentor",
    badge: "Muhim",
    title: "9- va 11-sinflarga tayyor choraklik loyihalar joylandi 📦",
    slides: [
      {
        art: "emoji",
        emoji: "🏦",
        title: "9-sinf: MiniBank.zip",
        text: "Topshiriq skeleti to'liq bajarildi: barcha # TODO o'rniga kod yozildi va tekshir.py 6/6 natija beradi. 15 ta individual variantning hammasi «Qo'shimcha xizmatlar» menyusida. README to'ldirildi, ichida 4 ta skrinshot bor. Hajmi 0,8 MB.",
      },
      {
        art: "emoji",
        emoji: "📱",
        title: "11-sinf: XivaGid_UX.zip",
        text: "13-variant (Xiva bo'yicha turistik gid) bo'yicha 8 ta hujjat to'ldirildi va 9 ta ekranli bosiladigan HTML prototip (prototip/index.html) qilindi. Persona, CJM, UI kit, user flow va wireframe rasmlari exports/ papkasida. Figma fayli yo'q — prototip brauzerda ochiladi. Hajmi 1 MB.",
      },
      {
        art: "emoji",
        emoji: "ℹ️",
        title: "Hamma o'quvchida bir xil",
        text: "O'quvchilar ZIP'ni o'zgartirmasdan al-xorazmiy.uz ga yuklaydi. Barcha ishlar bir xil bo'ladi — baholashda shuni hisobga oling. 10-sinf uchun loyiha hali yo'q.",
      },
    ],
    cta: { label: "Sahifani ko'rish", href: "/practice/loyiha" },
  },
  {
    id: "student-quarter-project-9-11-2026-12-15",
    date: "2026-12-15",
    audience: "student",
    badge: "Muhim",
    title: "9- va 11-sinflar: choraklik loyiha 📦",
    slides: [
      {
        art: "emoji",
        emoji: "📦",
        title: "Tayyor loyiha fayllari joylandi",
        text: "9-sinf «MiniBank» (Python OOP) va 11-sinf «XivaGid» (UX va prototip) loyihalarining tayyor ZIP fayllari «Choraklik loyiha» sahifasida. ZIP'ni yuklab oling va «al-xorazmiy.uz» → «Loyihalar» bo'limiga yuboring. «Choraklik loyiha sifatida belgilash» katakchasini albatta belgilang.",
      },
    ],
    cta: { label: "Faylni yuklab olish", href: "/practice/loyiha" },
  },
  {
    id: "student-quarter-project-2026-12-15",
    date: "2026-12-15",
    audience: "student",
    badge: "Muhim",
    title: "Choraklik loyihani yuklang 📦",
    slides: [
      {
        art: "emoji",
        emoji: "📦",
        title: "Imtihonga kirish sharti",
        text: "Har bir o'quvchi choraklik loyihasini «al-xorazmiy.uz» saytidagi «Loyihalar» bo'limiga yuklashi shart. Loyiha yuklanmasa va ustoz unga ball qo'ymasa, yakuniy imtihonni boshlay olmaysiz. Imtihondan oldin, imkon qadar bugunoq yuklang!",
      },
      {
        art: "emoji",
        emoji: "🏧",
        title: "8-sinflar: «Mini Bankomat»",
        text: "8-sinf o'quvchilari «Mini Bankomat» loyihasini yuklaydi. Faylni ITXiva'dagi «Choraklik loyiha» sahifasidan yuklab oling (MiniBankomat.zip). Boshqa sinflarning loyiha fayllari ham tez orada shu sahifaga qo'yiladi.",
      },
      {
        art: "emoji",
        emoji: "☑️",
        title: "Katakchani belgilashni unutmang!",
        text: "al-xorazmiy.uz → «Loyihalar» → «Yangi loyiha qo'shish» tugmasini bosing. Loyiha nomini yozing, turini tanlang va «ZIP tanlash» orqali faylni yuklang. Eng muhimi — «Choraklik loyiha sifatida belgilash» katakchasini belgilang, aks holda loyiha choraklik hisoblanmaydi. Keyin «Yuborish»ni bosing.",
      },
    ],
    cta: { label: "Yo'riqnoma va fayl", href: "/practice/loyiha" },
  },
  {
    id: "mentor-quarter-project-2026-12-15",
    date: "2026-12-15",
    audience: "mentor",
    badge: "Muhim",
    title: "Choraklik loyiha: o'quvchilarga e'lon berildi 📦",
    slides: [
      {
        art: "emoji",
        emoji: "📦",
        title: "«Choraklik loyiha» sahifasi",
        text: "O'quvchilarga al-xorazmiy.uz → «Loyihalar» bo'limiga choraklik loyiha yuklash haqida e'lon berildi, u umumiy chatga ham joylandi. ITXiva'da qadamma-qadam yo'riqnoma sahifasi ochildi: ZIP faylni yuklab olish, «Nimalar qildingiz?» uchun tayyor matn va «Choraklik loyiha sifatida belgilash» katakchasi haqida ogohlantirish.",
      },
      {
        art: "emoji",
        emoji: "🏧",
        title: "Hozircha — 8-sinf «Mini Bankomat»",
        text: "MiniBankomat.zip faylini faqat 8-sinf o'quvchilari (va ustozlar) yuklab oladi; boshqa sinflarga «tez orada» yozuvi chiqadi. 8-sinf o'quvchilarining «Testlar» sahifasida ham loyiha kartasi turibdi. Boshqa sinflar fayllarini bersangiz, qo'shib qo'yaman.",
      },
    ],
    cta: { label: "Sahifani ko'rish", href: "/practice/loyiha" },
  },
  {
    id: "student-exam-warning-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Muhim",
    title: "Diqqat: yakuniy nazorat 20-dekabrda ⚠️",
    slides: [
      {
        art: "emoji",
        emoji: "⚠️",
        title: "Imtihonga 6 kun qoldi",
        text: "1-chorak yakuniy nazorati 20-dekabr kuni bo'lib o'tadi. Bu oddiy test emas — natijangiz keyingi o'qishingizni hal qiladi. Imtihondan yaxshi o'tolmagan o'quvchilar «kontrakt» asosida o'qishga o'tkazilishi yoki o'qishdan chetlashtirilishi mumkin.",
      },
      {
        art: "emoji",
        emoji: "💪",
        title: "Kurashing — hali vaqt bor!",
        text: "Qolgan har bir kun muhim. Har kuni «Testlar» bo'limidagi «Bugungi reja»ni bajaring: xatolarni takrorlang, yangi mavzularni o'ting va bitta «Imtihon sinovi» yeching. Imtihongacha sayt har kuni sizga nechta kun qolganini eslatib turadi.",
      },
    ],
    cta: { label: "Tayyorlanishni boshlash", href: "/practice" },
  },
  {
    id: "mentor-exam-reminder-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Muhim",
    title: "O'quvchilarga kunlik imtihon eslatmasi ⚠️",
    slides: [
      {
        art: "emoji",
        emoji: "⏰",
        title: "Har kuni bir marta eslatma",
        text: "Yakuniy nazoratgacha 14 kun qolganidan boshlab o'quvchilarga har kuni bir marta eslatma oynasi chiqadi. Unda nechta kun qolgani va qattiq mehnat qilish kerakligi aytiladi. Natija past bo'lsa, kontrakt asosida o'qishga o'tkazish yoki chetlashtirish mumkinligi ham ogohlantiriladi. Oynada kunlik maslahat va «Bugungi reja»ga tugma bor; imtihon kuni esa omad tilovchi oyna chiqadi.",
      },
      {
        art: "emoji",
        emoji: "📣",
        title: "E'lon chatda ham",
        text: "Bu haqdagi e'lon barcha o'quvchilarga yangilik sifatida chiqdi va umumiy chatga joylandi. Imtihon sanasi «Testlar statistikasi» → «Sozlamalar»dan o'zgartiriladi; sanani o'chirsangiz, eslatma ham to'xtaydi.",
      },
    ],
    cta: { label: "Sozlamalar", href: "/mentor/practice" },
  },
  {
    id: "student-practice-exam-countdown-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Muhim",
    title: "Imtihonga 6 kun qoldi ⏳",
    slides: [
      {
        art: "emoji",
        emoji: "⏳",
        title: "Yakuniy nazorat — 20-dekabr",
        text: "1-chorak yakuniy nazoratiga atigi 6 kun qoldi. «Testlar» sahifasidagi reja endi shu sanaga moslangan: tepada «N kun qoldi» sanog'i, pastda esa har kuni nima qilish kerakligi ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🧗",
        title: "Har kuni 3 qadam",
        text: "Birinchi qadam — xatolaringizni takrorlash. Ikkinchisi — hali ishlamagan mavzulardan bugungi ulushingiz: ular qolgan kunlarga teng bo'lingan, shunda imtihongacha hammasi ko'rib chiqiladi. Uchinchisi — har kuni bitta «Imtihon sinovi». Oxirgi 3 kunda reja namuna testni qayta yechishni ham eslatadi.",
      },
      {
        art: "emoji",
        emoji: "🍀",
        title: "Imtihon kuni",
        text: "Imtihon kuni yangi mavzu o'rganmang: konspektlarga ko'z yugurtiring, xatolaringizni bir marta takrorlang va xotirjam boring. Omad!",
      },
    ],
    cta: { label: "Bugungi rejani ochish", href: "/practice" },
  },
  {
    id: "mentor-practice-exam-date-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Testlar",
    title: "Imtihon sanasi va jadal reja ⏳",
    slides: [
      {
        art: "emoji",
        emoji: "⏳",
        title: "O'quvchilar rejasi 20-dekabrga moslandi",
        text: "Yakuniy nazorat sanasi 20-dekabr deb belgilandi. Barcha o'quvchilarda «Imtihonga N kun qoldi» sanog'i chiqadi va «Bugungi reja» jadal rejimga o'tdi. Har kuni xatolar takrorlanadi, ishlanmagan mavzular qolgan kunlarga teng bo'linadi va bitta imtihon sinovi yechiladi. Oxirgi 3 kunda namuna testni qayta yechish eslatiladi.",
      },
      {
        art: "emoji",
        emoji: "⚙️",
        title: "Sanani o'zgartirish",
        text: "Sana boshqacha bo'lsa, «Testlar statistikasi» → «Sozlamalar»dagi «Yakuniy nazorat (imtihon) sanasi» maydonidan o'zgartiring. Maydonni bo'sh qoldirsangiz, sanoq o'chadi. Shuningdek, 8-sinf «Sikllar» va «O'zgaruvchilar», 9-sinf «Funksiyalar», «Inkapsulyatsiya» va «OOP» mavzulariga namuna uslubidagi 24 ta yangi imtihon darajasidagi savol qo'shildi.",
      },
    ],
    cta: { label: "Sozlamalarni ochish", href: "/mentor/practice" },
  },
  {
    id: "mentor-practice-attention-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Testlar",
    title: "Kimga e'tibor berish kerak — bir qarashda 👀",
    slides: [
      {
        art: "emoji",
        emoji: "👀",
        title: "«E'tibor talab qiladi»",
        text: "«Testlar statistikasi» sahifasida yangi karta bor. Unda o'quvchilar to'rt guruhga ajratilgan: hali boshlamaganlar, 7 kundan beri mashq qilmaganlar, imtihon sinovidan o'tolmaganlar (60 balldan past) va aniqligi past bo'lganlar. Ismni bossangiz o'quvchining batafsil sahifasi ochiladi.",
      },
      {
        art: "emoji",
        emoji: "🏅",
        title: "Maqtash uchun ham",
        text: "Haftaning eng faol 3 o'quvchisi alohida ko'rsatiladi — darsda maqtab qo'ying. «Ro'yxatni nusxalash» tugmasi butun ro'yxatni matn qilib nusxalaydi: ota-onalar yoki guruh chatiga darhol yuborishingiz mumkin. Jadvalni endi imtihon sinovi natijasi bo'yicha ham saralash mumkin.",
      },
    ],
    cta: { label: "Statistikani ochish", href: "/mentor/practice" },
  },
  {
    id: "student-practice-today-plan-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "Har kuni tayyor reja 🗓️",
    slides: [
      {
        art: "emoji",
        emoji: "🗓️",
        title: "«Bugungi reja»",
        text: "«Testlar» sahifasida endi har kuni shaxsiy reja chiqadi. Unda xatolaringizni takrorlash, keyingi bosqichni o'tish, zaif mavzularni mustahkamlash va haftada bir marta imtihon sinovi bor. Qadamni bosing — mashq darhol boshlanadi; bajarilgan qadam ✓ bilan belgilanadi.",
      },
      {
        art: "emoji",
        emoji: "📈",
        title: "Qancha qoldi?",
        text: "Reja ostida bashorat bor: kuniga 20 ta savol ishlasangiz, bankdagi qolgan savollarni necha kunda ko'rib chiqishingiz ko'rinadi. Har kuni oz-ozdan — imtihonga to'liq tayyor bo'lasiz.",
      },
    ],
    cta: { label: "Rejani ko'rish", href: "/practice" },
  },
  {
    id: "student-news-redesign-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Yangilandi",
    title: "Yangiliklar oynasi yangilandi ✨",
    slides: [
      {
        art: "emoji",
        emoji: "📰",
        title: "Yangiliklar endi chiroyliroq",
        text: "Sayt yangilanganda chiqadigan shu oyna qayta chizildi. Har bir yangilik o'z bo'limi rangida chiqadi: «Testlar» — ko'k, «Chat» — binafsha, «Premium» — oltin, o'yinlar — pushti. Tepada slaydlar chizig'i va yangilik sanasi ko'rinadi, matn esa asosiy fikr va qisqa bandlarga bo'lingan.",
      },
      {
        art: "emoji",
        emoji: "👆",
        title: "Surib varaqlang",
        text: "Telefonda oyna pastdan chiqadi. Slaydlarni barmoq bilan chapga yoki o'ngga surib varaqlash mumkin. Kompyuterda ← va → tugmalari ishlaydi, oxirgi slayddan keyin → keyingi yangilikka o'tadi.",
      },
    ],
  },
  {
    id: "mentor-news-redesign-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Yangiliklar oynasi yangilandi ✨",
    slides: [
      {
        art: "emoji",
        emoji: "📰",
        title: "Yangiliklar endi chiroyliroq",
        text: "Sayt yangilanganda chiqadigan shu oyna qayta chizildi. Har bir yangilik o'z bo'limi rangida chiqadi: «Testlar» — ko'k, «Chat» — binafsha, «Premium» — oltin, o'yinlar — pushti. Tepada slaydlar chizig'i va yangilik sanasi ko'rinadi, matn esa asosiy fikr va qisqa bandlarga bo'lingan.",
      },
      {
        art: "emoji",
        emoji: "👆",
        title: "Surib varaqlang",
        text: "Telefonda oyna pastdan chiqadi. Slaydlarni barmoq bilan chapga yoki o'ngga surib varaqlash mumkin. Kompyuterda ← va → tugmalari ishlaydi, oxirgi slayddan keyin → keyingi yangilikka o'tadi.",
      },
    ],
  },
  {
    id: "student-practice-design-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "«Testlar» bo'limi ixcham va qulay 📚",
    slides: [
      {
        art: "emoji",
        emoji: "📂",
        title: "Boblar yig'iladi",
        text: "Endi «Testlar» sahifasida faqat hozir o'qiyotgan bobingiz ochiq turadi, qolganlari ixcham ro'yxat bo'lib yig'iladi — har mavzuning foizi bir qarashda ko'rinadi. Bob sarlavhasini bossangiz ochiladi yoki yopiladi, tanlovingiz eslab qolinadi. Telefonda sahifa ikki baravar qisqardi.",
      },
      {
        art: "emoji",
        emoji: "🗺️",
        title: "Natijada savollar xaritasi",
        text: "Mashq natijasida tepada raqamli kataklar: yashil — to'g'ri, qizil — xato. Katakni bossangiz shu savolga o'tadi. Imtihon sinovida avval xatolaringiz chiqadi, to'g'ri javoblar esa bir qatorga yig'ilgan — kerak bo'lsa bosib ochasiz.",
      },
      {
        art: "emoji",
        emoji: "📈",
        title: "Imtihon grafigi",
        text: "«Imtihon sinovlari» grafigida o'tish bali chizig'i, oxirgi natija, eng yaxshi natija va o'tishgacha qancha ball qolgani ko'rinadi.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "student-sample-task-colors-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "Amaliy topshiriqlar natijasi rangda 🟢🔴",
    slides: [
      {
        art: "emoji",
        emoji: "🟢",
        title: "Yashil — to'liq, sariq — qisman, qizil — 0 ball",
        text: "Namuna test natijasida 5 ballik amaliy topshiriqlar endi olingan ballga qarab rangda ko'rinadi: to'liq bajarilgan topshiriq yashil, qisman bajarilgani sariq, umuman bajarilmagani qizil. Bajarilmagan mezon bandlari ham ✗ belgisi bilan qizil chiqadi — qayerda xato qilganingiz darhol ko'rinadi.",
      },
    ],
    cta: { label: "Namuna testga o'tish", href: "/practice/namuna" },
  },
  {
    id: "student-practice-difficulty-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "Savollar imtihon darajasida 📏",
    slides: [
      {
        art: "emoji",
        emoji: "📏",
        title: "Qiyinlik — xuddi namuna testdagidek",
        text: "«Testlar» bo'limidagi savollar maktab bergan 1-chorak namuna testi darajasiga moslandi. Namunada bo'lmagan juda uzun kodni kuzatish savollari (5 qatordan ortiq) va grid o'lchamini formula bilan hisoblash savollari olib tashlandi. Endi mashq qiladigan savollaringiz imtihonda keladigan savollar bilan bir xil saviyada: oson, o'rta va o'rta+ darajalar namunadagidek taqsimlangan.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "mentor-practice-difficulty-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Testlar",
    title: "Testlar qiyinligi namunaga moslandi 📏",
    slides: [
      {
        art: "emoji",
        emoji: "📏",
        title: "Namuna darajasidan yuqori savollar olib tashlandi",
        text: "Namunada kodli savollar bir qatorli (len('salom'), 2 ** 3), amaliy topshiriqlarda kod ko'pi bilan 3 qator. Shunga ko'ra 4 qatordan uzun kodni kuzatish savollari (8-sinf 102, 9-sinf 221 — klass va maxsus metodlar, ichma-ich sikllar) va grid ustun kengligini hisoblash savollari (17) faol bankdan chiqarildi; 9-sinf «Shartlar» va «Klasslar» mavzulariga namuna uslubidagi 10 ta imtihon darajasidagi savol qo'shildi. Savollar soni: 924 / 806 / 987; darajalar taqsimoti namunaga yaqin. Boshlangan urinishlar buzilmaydi; siz tahrirlagan savollarga tegilmadi.",
      },
    ],
    cta: { label: "Testlar statistikasi", href: "/mentor/practice" },
  },
  {
    id: "student-practice-level-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "Testlar namuna darajasida 🎯",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "To'g'ri javobni uzunligidan topib bo'lmaydi",
        text: "«Testlar» bo'limidagi savollar maktab bergan namuna test darajasiga keltirildi: 450 ga yaqin savolda chalg'ituvchi variantlar ham to'g'ri javobdek uzun va ishonarli qilib qayta yozildi. Endi eng uzun variantni tanlab topib bo'lmaydi — savolni o'qib, o'ylab yechasiz, xuddi haqiqiy imtihondagidek. Ko'p savollarga to'rtinchi variant ham qo'shildi.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "mentor-practice-level-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Testlar",
    title: "Testlar banki namuna darajasiga keltirildi 🎯",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "To'g'ri javob uzunligidan bilinmaydi",
        text: "To'g'ri javobi boshqa variantlardan sezilarli uzun bo'lgan savollarda (8-sinf 106, 9-sinf 48, 10–11-sinf 248) bitta chalg'ituvchi variant namunadagidek uzun va ishonarli qilib qayta yozildi; 3 variantli tasniflash savollariga to'rtinchi variant qo'shildi. «To'g'ri javob eng uzun» holati 27% / 15% / 41% dan 16% / 10% / 17% ga tushdi (namunada 0–24%). Siz tahrirlagan savollarga tegilmadi.",
      },
    ],
    cta: { label: "Testlar statistikasi", href: "/mentor/practice" },
  },
  {
    id: "student-sample-retake-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "Namuna testni qayta ishlang 🔁",
    slides: [
      {
        art: "emoji",
        emoji: "🔁",
        title: "Qayta yechish va xatolar ustida ishlash",
        text: "1-chorak namuna testini istalgancha qayta yechishingiz mumkin, eng yaxshi natijangiz saqlanib qoladi. Natija sahifasidagi «Xatolarni qayta ishlash» tugmasi xato qilgan savollaringizni javobsiz qayta beradi: tanlaganingizdan keyin to'g'ri javob ochiladi.",
      },
    ],
    cta: { label: "Namunani yechish", href: "/practice/namuna" },
  },
  {
    id: "student-practice-samples-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Testlar",
    title: "1-chorak namuna mashq testi 📝",
    slides: [
      {
        art: "emoji",
        emoji: "📝",
        title: "Rasmiy namuna testi — o'z sinfingiz uchun",
        text: "«Testlar» bo'limining eng tepasida maktab bergan 1-chorak namuna mashq testi paydo bo'ldi: 8, 9, 10 va 11-sinflar uchun alohida. 25 ta test (3 balldan) va 5 ta amaliy topshiriq (5 balldan) — jami 100 ball, o'tish bali 60. Platformada yeching: testlar darhol tekshiriladi, amaliy topshiriqlarni baholash mezoni bo'yicha o'zingiz baholaysiz. PDF varianti «Darslar» bo'limining tepasida ham bor. Haqiqiy imtihon savollari boshqacha bo'ladi, lekin format aynan shunday.",
      },
    ],
    cta: { label: "Namunani yechish", href: "/practice/namuna" },
  },
  {
    id: "mentor-practice-samples-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Testlar",
    title: "Namuna mashq testlari va natijalari 📝",
    slides: [
      {
        art: "emoji",
        emoji: "📝",
        title: "1-chorak namunalari: PDF va o'quvchilar natijasi",
        text: "8-sinf (CS Foundation), 9-sinf (Back-end va DevOps), 10-sinf (UX/UI va Front-end) va 11-sinf (Professional IT Development) namuna testlari qo'shildi. «Darslar» sahifasining tepasida to'rttala PDF javob kaliti bilan turibdi; o'quvchilar o'z sinfinikini kalitsiz ko'radi va «Testlar» bo'limida yechadi. «Testlar statistikasi» sahifasida guruh bo'yicha natijalar: eng yaxshi va oxirgi ball, urinishlar soni. Amaliy qismni o'quvchi mezon bo'yicha o'zi baholaydi.",
      },
    ],
    cta: { label: "Natijalar", href: "/mentor/practice#namuna" },
  },
  {
    id: "student-premium-reactions-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Premium",
    title: "Premium reaksiyalar ✨",
    slides: [
      {
        art: "emoji",
        emoji: "✨",
        title: "Animatsiyali reaksiyalar va 3 tagacha reaksiya",
        text: "IT Xiva Premium egalari endi xabarlarga 16 ta animatsiyali reaksiya qo'ya oladi (🔥 ❤️ 🥳 🚀 🏆 va boshqalar), ular chipda harakatlanib, rangli hoshiya bilan ko'rinadi. Premium bilan bitta xabarga 3 tagacha reaksiya qo'yasiz, 4-sini qo'ysangiz eng eskisi almashadi. Reaksiya menyusida «+» tugmasini bosing. Premium narxi endi 1 oyga 450 coin.",
      },
    ],
    cta: { label: "Premium sahifasi", href: "/premium" },
  },
  {
    id: "mentor-premium-reactions-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Premium",
    title: "Premium narxini o'zingiz belgilaysiz",
    slides: [
      {
        art: "emoji",
        emoji: "👑",
        title: "Do'kon → «IT Xiva Premium narxi»",
        text: "Premium narxi endi 1 oyga 450 coin. Uni «Do'kon mahsulotlari» sahifasidagi kartada o'zgartirasiz (10 dan 100 000 coingacha). Yangi narx keyingi xaridlardan amal qiladi, o'zgarish audit jurnaliga yoziladi. Premium egalari chatda 16 ta animatsiyali reaksiya va bitta xabarga 3 tagacha reaksiya qo'ya oladi. Ustozlar bu imkoniyatlardan doim foydalanadi.",
      },
    ],
    cta: { label: "Narxni o'zgartirish", href: "/mentor/shop" },
  },
  {
    id: "student-mobile-polish-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Telefon",
    title: "Telefonda qulayroq 📱",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "Hamma narsa ekranga sig'adi",
        text: "Telefonda «Testlar» bo'limidagi kartalar endi ekrandan chiqib ketmaydi, mavzu filtrlari surilishini ko'rsatadi. «Xabarlar» tugmasi kichraydi va pastga aylantirganingizda yashirinadi — savol va tugmalarni yopmaydi. Imtihon paytida u umuman ko'rinmaydi.",
      },
    ],
    cta: { label: "Testlarni ochish", href: "/practice" },
  },
  {
    id: "mentor-mobile-polish-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Telefon",
    title: "Telefonda ustoz sahifalari tuzatildi",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "Testlar statistikasi va guruhlar",
        text: "«Testlar statistikasi»da mavzu nomlari telefonda to'liq ko'rinadi (chiziq va o'quvchilar soni ikkinchi qatorda), o'quvchi sahifasi va jadvallar ekrandan chiqib ketmaydi. Guruhdagi o'quvchi kartasida Coin / Parol / Ko'chirish / O'chirish tugmalari sig'adi. Barcha sahifalar 375px ekranda tekshirildi. «Xabarlar» tugmasi telefonda kichik va aylantirganda yashirinadi.",
      },
    ],
    cta: { label: "Testlar statistikasi", href: "/mentor/practice" },
  },
  {
    id: "student-chat-reactions-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Chat",
    title: "Reaksiyalar yangilandi 🎉",
    slides: [
      {
        art: "emoji",
        emoji: "🎉",
        title: "Ko'proq va kattaroq emoji",
        text: "Endi 8 ta tezkor reaksiya va «+» tugmasi ostida yana 36 ta emoji bor. Reaksiya qo'yganingizda emojilar xabar ustidan uchib chiqadi. Kompyuterda xabar yonidagi 🙂 tugmasi bilan menyusiz ham reaksiya qo'yasiz, telefonda esa xabarni bosib turing. Yangi xabarlar ham endi silliq paydo bo'ladi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-reactions-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Chat",
    title: "Chat reaksiyalari kengaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🎉",
        title: "44 ta reaksiya, animatsiya bilan",
        text: "8 ta tezkor reaksiya (👍 ❤️ 😂 😮 😢 🔥 🎉 👏) va «+» ostida yana 36 ta: ✅ ❌ 💯 🏆 💡 📚 va boshqalar — vazifani tekshirib belgilash uchun qulay. Reaksiya qo'yilganda animatsiya chiqadi, xabar yonidagi 🙂 tugmasi bilan tezroq qo'yiladi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-chat-forward-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Chat",
    title: "Xabarlarni uzatish mumkin ↪️",
    slides: [
      {
        art: "emoji",
        emoji: "↪️",
        title: "O'ng tugma → «Uzatish»",
        text: "Xabar ustida sichqonchaning o'ng tugmasini bosing (telefonda — bosib turing) va «Uzatish»ni tanlang. 5 tagacha suhbatni belgilab yuboring: matn, rasm, ovozli xabar, stiker va GIF uzatiladi. Uzatilgan xabarda «Uzatildi: muallif» yozuvi turadi. 100 belgidan uzun matnni uzatib bo'lmaydi — nusxalash qoidasi kabi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-forward-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Chat",
    title: "Chatda xabarni uzatish",
    slides: [
      {
        art: "emoji",
        emoji: "↪️",
        title: "Xabar menyusida «Uzatish»",
        text: "Xabar ustida o'ng tugma → «Uzatish»: 5 tagacha suhbatga nusxa ketadi, ustida «Uzatildi: asl muallif» turadi (qayta uzatilganda ham birinchi muallif ko'rinadi). Faqat o'zingiz ko'ra oladigan xabarni va yoza oladigan suhbatga uzatish mumkin. O'quvchilar 100 belgidan uzun matnni uzata olmaydi (nusxalash qoidasi bilan bir xil), siz esa uzun e'lonlarni ham uzata olasiz. Yangiliklar va xizmat yozuvlari uzatilmaydi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-chat-menu-2026-12-14",
    date: "2026-12-14",
    audience: "student",
    badge: "Chat",
    title: "Chatda yangi qulayliklar 📌",
    slides: [
      {
        art: "emoji",
        emoji: "🖱️",
        title: "Suhbat menyusi",
        text: "Ro'yxatdagi suhbat ustida sichqonchaning o'ng tugmasini bosing (telefonda — barmoqni bosib turing). Menyudan suhbatni ochish, o'qilgan deb belgilash, tepaga mahkamlash, ovozsiz qilish, tarixni tozalash yoki o'chirish mumkin.",
      },
      {
        art: "emoji",
        emoji: "📌",
        title: "Muhim suhbatlar tepada",
        text: "5 tagacha suhbatni ro'yxat tepasiga mahkamlang — ular doim birinchi turadi. Mahkamlash faqat sizning ro'yxatingizga ta'sir qiladi.",
      },
      {
        art: "emoji",
        emoji: "✍️",
        title: "Qoralama, «Yangi xabarlar» va «pastga» tugmasi",
        text: "Yozib, yubormay chiqib ketgan matningiz saqlanib qoladi va ro'yxatda «Qoralama» bo'lib ko'rinadi. Suhbat ochilganda o'qilmagan xabarlar «Yangi xabarlar» chizig'idan boshlanadi. Tepaga aylantirsangiz, o'ng pastda «pastga» tugmasi va shu orada kelgan xabarlar soni chiqadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-menu-2026-12-14",
    date: "2026-12-14",
    audience: "mentor",
    badge: "Chat",
    title: "Chat: o'ng tugma menyusi, mahkamlash va qoralama",
    slides: [
      {
        art: "emoji",
        emoji: "🖱️",
        title: "Suhbat ustida o'ng tugma",
        text: "Ro'yxatdagi suhbat ustida o'ng tugma (telefonda — bosib turish) menyu ochadi: ochish, o'qilgan deb belgilash, tepaga mahkamlash (5 tagacha), ovozsiz qilish, tarixni tozalash va o'chirish. Kuzatuvdagi suhbatlarda faqat «Ochish» bor. Qo'shimcha: yuborilmagan matn qoralama bo'lib saqlanadi, o'qilmaganlar «Yangi xabarlar» chizig'i bilan ajratiladi, tepaga aylantirilganda «pastga» tugmasi yangi xabarlar sonini ko'rsatadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-chat-month-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Chat",
    title: "Chat xabarlari endi 1 oy saqlanadi 💬",
    slides: [
      {
        art: "emoji",
        emoji: "🗓️",
        title: "7 kun emas — 30 kun",
        text: "Chatdagi xabarlar, rasmlar va ovozli xabarlar endi 1 oy (30 kun) saqlanadi, keyin avtomatik o'chadi. Avval ular 7 kunda o'chib ketardi.",
      },
      {
        art: "emoji",
        emoji: "⬆️",
        title: "Xabarlar birin-ketin ochiladi",
        text: "Suhbat ochilganda butun tarix birdaniga yuklanmaydi: oxirgi xabarlar pastdan tepaga birin-ketin paydo bo'ladi. Eskiroq xabarlarni ko'rish uchun tepaga aylantiring — ular ham qismma-qism yuklanadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-month-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Chat",
    title: "Chat 1 oy saqlanadi, xabarlar qismma-qism ochiladi",
    slides: [
      {
        art: "emoji",
        emoji: "🗓️",
        title: "Saqlash muddati — 30 kun",
        text: "Chat xabarlari (rasm va ovozli xabarlar bilan) endi 7 kun emas, 30 kun saqlanadi. Muddat bazada avtomatik yangilanadi; hozir bazada turgan xabarlar ham 30 kungacha qoladi. Suhbat ochilganda oxirgi 30 ta xabar birin-ketin paydo bo'ladi, eskilari tepaga aylantirganda 30 tadan yuklanadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-ux-options-review-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Testlar",
    title: "UI/UX savollarining variantlari qo'lda tekshirildi",
    slides: [
      {
        art: "emoji",
        emoji: "🔍",
        title: "387 ta UI/UX savoli qayta ko'rib chiqildi",
        text: "Yangi yozilgan UI/UX variantlari birma-bir tekshirildi. 11 ta savolda variant tuzatildi: ba'zi noto'g'ri variantlar qisman to'g'ri deb ham tushunilishi mumkin edi (masalan, «kutubxonada ro'yxatdan o'tish» pain point sifatida, usability testda «dizaynni 1–10 baholash», brend rangi uchun «Component va Instance»), bittasida kichik harf javobni bildirib qo'yardi, bittasida grammatik xato bor edi. Endi har savolda faqat bitta aniq to'g'ri javob bor va to'g'ri javob uzunligidan bilinmaydi.",
      },
    ],
  },
  {
    id: "student-tests-fair-options-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Testlar",
    title: "Testlarda javobni uzunligidan topib bo'lmaydi 🧠",
    slides: [
      {
        art: "emoji",
        emoji: "🧠",
        title: "Variantlar endi teng",
        text: "Ba'zi savollarda to'g'ri javob boshqa variantlardan ancha uzun edi, shuning uchun uni o'qimasdan ham topish mumkin edi. «Testlar» bo'limidagi 700 dan ortiq savolning noto'g'ri variantlari qayta yozildi: endi ular ham to'liq va ishonarli. To'g'ri javobni topish uchun savolni tushunish kerak bo'ladi. Oldingi natijalaringiz va yulduzlaringiz saqlanib qoladi.",
      },
    ],
    cta: { label: "Testlarga o'tish", href: "/practice" },
  },
  {
    id: "mentor-tests-fair-options-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Testlar",
    title: "Bank savollarida to'g'ri javob endi uzunligidan bilinmaydi",
    slides: [
      {
        art: "emoji",
        emoji: "⚖️",
        title: "707 ta savolning variantlari tenglashtirildi",
        text: "«Testlar» bankida to'g'ri javobi boshqa variantlardan ancha uzun bo'lgan 707 ta savol bor edi (CS 8 — 234, Python 9 — 86, UI/UX — 387). Ularning noto'g'ri variantlari qayta yozildi va endi bankda bunday savol qolmadi. Savollar matni va o'quvchilar statistikasi o'zgarmadi; o'zingiz tahrirlagan savollarga tegilmadi. «Qo'llanma bo'yicha» bilan qo'shiladigan dars testlari ham shu savollardan tuziladi. Avval qo'shilgan dars testlari o'zgarmaydi, ulardagi muammoli savollarni «Darslar» sahifasidagi sifat kartasi ko'rsatib turadi.",
      },
    ],
  },
  {
    id: "mentor-lesson-plan-q1-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Darslar",
    title: "Qo'llanma bo'yicha 1-chorak darslari — bir bosishda",
    slides: [
      {
        art: "emoji",
        emoji: "📚",
        title: "Yetishmagan darslar konspekt, vazifa va test bilan",
        text: "«Darslar» sahifasida «Qo'llanma bo'yicha» tugmasi paydo bo'ldi. U guruh darslarini o'quv dasturidagi 1-chorak rejasi (8-sinf CS, 9-sinf Python, 10/11-sinf UI/UX — har biri 36 mashg'ulot) bilan solishtiradi: qaysi dars bor, qaysi biri yo'q va qaysisida konspekt, uyga vazifa yoki test yetishmaydi. Kerakli darslarni belgilab «Bajarish»ni bossangiz, ular tayyor konspekt, uyga vazifa va 10 savollik test bilan reja tartibida qo'shiladi. Mavjud darslaringizdagi narsalar o'zgarmaydi — faqat bo'sh joylari to'ldiriladi. Vazifalar muddatsiz qo'shiladi (jarima tushmaydi), testlar «Testlar» bo'limi savollaridan tuziladi va keyin tahrirlanishi mumkin.",
      },
    ],
    cta: { label: "Ochish", href: "/mentor/lessons/plan" },
  },
  {
    id: "student-chat-online-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Chat",
    title: "Chatda kim onlayn — endi ko'rinadi 🟢",
    slides: [
      {
        art: "emoji",
        emoji: "🟢",
        title: "Onlayn va oxirgi faollik",
        text: "Shaxsiy suhbatlarda do'stingiz onlayn bo'lsa, rasmida yashil nuqta chiqadi. Aks holda «5 daqiqa oldin faol edi» yoki «kecha 21:40 da faol edi» deb yoziladi. Guruh chatlarida sarlavha ostida «16 a'zo · 4 onlayn» ko'rinadi. Shu yozuvni bossangiz, a'zolar ro'yxati ochiladi: kim onlayn, kim oxirgi marta qachon kirgan.",
      },
      {
        art: "emoji",
        emoji: "🗑️",
        title: "Suhbatni o'chirish",
        text: "Suhbat ichidagi «⋮» menyusidan: «Tarixni tozalash» — xabarlar faqat sizda yo'qoladi. Shaxsiy chatni «faqat o'zimdan» yoki «ikkalamizdan ham» o'chirish mumkin. O'zingiz yaratgan guruhni barcha a'zolardan butunlay o'chira olasiz. Boshqa guruhdan esa shunchaki chiqib ketasiz.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-practice-ui-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Testlar",
    title: "Testlar bo'limi qulayroq bo'ldi ✨",
    slides: [
      {
        art: "emoji",
        emoji: "✨",
        title: "Tezroq topish, qulayroq ishlash",
        text: "Mavzularni qidirish va «Davom etilmoqda / Takrorlash kerak / Yangi / Tugallangan» filtrlari qo'shildi. Har bobda yig'ilgan yulduzlar ko'rinadi, har mavzuda «Boshlash/Davom» tugmasi bor. Imtihon sinovida savolni «keyinroq qaytaman» deb belgilash va «javobsiz savolga o'tish» mumkin. Kompyuterda 1–4 tugmalari bilan javob berasiz. Natijada esa «Xatolar ustida ishlash» tugmasi bor.",
      },
    ],
    cta: { label: "Testlarni ochish", href: "/practice" },
  },
  {
    id: "mentor-chat-online-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Chat",
    title: "Chat: onlayn holat va suhbatni o'chirish",
    slides: [
      {
        art: "emoji",
        emoji: "🟢",
        title: "Kim onlayn — guruhlarda ham",
        text: "Chatda onlayn o'quvchilar yashil nuqta bilan belgilanadi. Guruh sarlavhasida «N a'zo · M onlayn» yoziladi, uni bossangiz a'zolar ro'yxati va har birining oxirgi faolligi chiqadi. Umumiy chatda — hozir onlayn bo'lganlar. O'quvchilar shaxsiy chatni o'zidan yoki ikkala tomondan, o'zi yaratgan guruhni esa hammadan o'chira oladi. Shaxsiy chatni ikkala tomondan o'chirish xavfsizlik jurnaliga (kim, qachon, qaysi suhbat) yoziladi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-practice-ui-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Testlar",
    title: "Testlar: o'quvchilar uchun qulayroq dizayn",
    slides: [
      {
        art: "emoji",
        emoji: "✨",
        title: "Telefon va kompyuterda qulayroq",
        text: "O'quvchilarning «Testlar» sahifasiga mavzu qidiruvi, filtrlar va bob progressi qo'shildi. Imtihon sinovida savolni belgilab, keyin qaytish mumkin, sahifani tasodifan yopishdan ogohlantiriladi. Kompyuterda klaviatura bilan javob beriladi. Natija sahifasida ball halqasi va «Xatolar ustida ishlash» tugmasi bor.",
      },
    ],
  },
  {
    id: "student-practice-1000-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Testlar",
    title: "Testlarda endi 1000+ savol 🚀",
    slides: [
      {
        art: "emoji",
        emoji: "🚀",
        title: "Savollar ikki baravar ko'paydi",
        text: "«Testlar» bo'limida har sinf uchun endi 1000 dan ortiq savol bor. Yangi savollarning ko'pi hayotiy vaziyatlar haqida: «Dastur nimani chiqaradi?», «Bu qaysi tamoyil?», «Qaysi xato yuz beradi?». Bosqichlar, imtihon sinovi va aralash mashqlarda savollar endi kamroq takrorlanadi. Har savolda izoh va «Eslab qol» maslahati bor.",
      },
    ],
    cta: { label: "Testlarni ochish", href: "/practice" },
  },
  {
    id: "mentor-practice-1000-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Testlar",
    title: "Testlar banki: har sinfga 1000+ savol 📚",
    slides: [
      {
        art: "emoji",
        emoji: "📚",
        title: "Savollar banki kengaytirildi",
        text: "8-sinf (CS), 9-sinf (Python) va 10–11-sinf (UI/UX) uchun savollar soni 1000 dan oshdi. Qo'shilganlar: kod natijasini topish (Python savollarining javoblari Python'da ishga tushirib tekshirilgan), vaziyatli savollar, birlik va grid hisoblari. O'quvchilarning avvalgi natijalari va siz tahrirlagan savollar saqlanib qoladi. Yangi savollarni «Testlar → Savollar banki» da ko'rish va tahrirlash mumkin.",
      },
    ],
    cta: { label: "Savollar banki", href: "/mentor/practice/questions" },
  },
  {
    id: "student-practice-tests-2026-12-13",
    date: "2026-12-13",
    audience: "student",
    badge: "Testlar",
    title: "Yangi bo'lim: Testlar — imtihonga tayyorgarlik 🎯",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "500+ savol, bosqichma-bosqich",
        text: "Menyuda yangi «Testlar» bo'limi paydo bo'ldi. Sinfingizning 1-chorak mavzulari bo'yicha 500 dan ortiq savol: A/B/C/D testlar va javobni o'zingiz yozadigan savollar. Har mavzuda 3 daraja bor: tanishuv → mustahkamlash → imtihon darajasi. Keyingi daraja 1 yulduz olganda ochiladi.",
      },
      {
        art: "emoji",
        emoji: "🧠",
        title: "Xato qilsangiz — izoh va eslab qolish usuli",
        text: "Har bir javobdan keyin nega to'g'ri yoki xato ekanini ko'rasiz. Xato qilgan savollaringiz «Xatolar ustida ishlash» ro'yxatiga tushadi va bir necha kundan keyin yana so'raladi — shunda yaxshi eslab qolasiz. Har mavzuning konspekti ham bor.",
      },
      {
        art: "emoji",
        emoji: "🎓",
        title: "Imtihon sinovi va AI murabbiy",
        text: "«Imtihon sinovi» — haqiqiy formatda: 25 ta test + 5 ta yozma savol, 45 daqiqa, 100 ball. Testdan keyin AI qaysi mavzularni o'qish kerakligini aytib beradi. Yangi yulduzlar va imtihon sinovidan o'tish uchun coin ham beriladi!",
      },
    ],
    cta: { label: "Testlarni ochish", href: "/practice" },
  },
  {
    id: "mentor-practice-tests-2026-12-13",
    date: "2026-12-13",
    audience: "mentor",
    badge: "Testlar",
    title: "Yangi bo'lim: Testlar — o'quvchilar imtihonga tayyorlanadi 📊",
    slides: [
      {
        art: "emoji",
        emoji: "🎯",
        title: "Har sinf uchun 500+ tayyor savol",
        text: "O'quvchilar uchun «Testlar» bo'limi ochildi: 8-sinf (Computer Science), 9-sinf (Python) va 10–11-sinf (UI/UX) uchun 1-chorak mavzulari bo'yicha 500 dan ortiq savol. Mavzular 3 darajali bosqichlar, xatolarni takrorlash va 45 daqiqalik imtihon sinovi (25 test + 5 yozma, 100 ball).",
      },
      {
        art: "emoji",
        emoji: "📊",
        title: "Kim nima qilyapti — hammasi ko'rinadi",
        text: "«Testlar → Statistika» sahifasida guruh tanlang: har o'quvchining tayyorligi, ishlagan savollari, aniqligi, haftalik faolligi va imtihon sinovi ballari, o'quvchi × mavzu jadvali va eng ko'p xato qilinayotgan savollar. O'quvchini bosib, uning har bir testini savolma-savol ko'rish mumkin. «AI xulosa» tugmasi guruh qaysi mavzularda qiynalayotganini tahlil qiladi.",
      },
      {
        art: "emoji",
        emoji: "✏️",
        title: "Savollarni o'zingiz tahrirlang",
        text: "«Testlar → Savollar banki» da istalgan savolni tahrirlash, o'chirish (yashirish) yoki yangisini qo'shish mumkin. Siz tahrirlagan savol bank yangilanganda ustidan yozilmaydi. Statistika sahifasi pastida bo'limni yopish va coin mukofotlarini sozlash mumkin.",
      },
    ],
    cta: { label: "Statistikani ochish", href: "/mentor/practice" },
  },
  {
    id: "mentor-attendance-window-2026-12-12",
    date: "2026-12-12",
    audience: "mentor",
    badge: "Davomat",
    title: "Davomatni 20 daqiqa oldin va keyin ochish mumkin ⏰",
    slides: [
      {
        art: "emoji",
        emoji: "⏰",
        title: "Davomat oynasi kengaydi",
        text: "Davomat sessiyasini endi dars boshlanishidan 20 daqiqa oldin ochsa bo'ladi, dars tugaganidan keyin ham 20 daqiqagacha. «Davomatni boshlash» tugmasi sahifani yangilamasangiz ham o'z vaqtida yoqiladi.",
      },
    ],
  },
  {
    id: "student-team-adventure-result-2026-12-12",
    date: "2026-12-12",
    audience: "student",
    badge: "Jonli o'yin",
    title: "Jamoaviy o'yin natijasi endi tushunarli 🏆",
    slides: [
      {
        art: "emoji",
        emoji: "⚽",
        title: "G'olib nimaga qarab aniqlanadi — ko'rinib turadi",
        text: "Arqon tortish, Qal'a qamali, Penalti va Orol xazinasida g'olib o'yin maqsadi bo'yicha aniqlanadi (g'alabalar, qal'a HP, gollar, marraga yetish). Avval natijada ochko ko'rsatilgani uchun «ochkosi ko'p jamoa yutqazdi» bo'lib ko'rinardi — endi har jamoa yonida aynan shu natija yoziladi.",
      },
    ],
  },
  {
    id: "mentor-team-adventure-result-2026-12-12",
    date: "2026-12-12",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "Jamoaviy o'yin natijasi endi tushunarli 🏆",
    slides: [
      {
        art: "emoji",
        emoji: "⚽",
        title: "G'olib nimaga qarab aniqlanadi — ko'rinib turadi",
        text: "Arqon tortish, Qal'a qamali, Penalti va Orol xazinasida g'olib o'yin maqsadi bo'yicha aniqlanadi (g'alabalar, qal'a HP, gollar, marraga yetish). Avval natijada ochko ko'rsatilgani uchun «ochkosi ko'p jamoa yutqazdi» bo'lib ko'rinardi — endi har jamoa yonida aynan shu natija yoziladi.",
      },
    ],
  },
  {
    id: "student-fixes-2026-12-12",
    date: "2026-12-12",
    audience: "student",
    badge: "Tuzatishlar",
    title: "Imtihon va xaridlar yanada ishonchli 🛡️",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Nimalar tuzatildi",
        text: "Imtihonni topshirgan paytingizda avtosaqlash javoblaringizni bosib ketmaydi. Do'konda, bosh sahifa e'lonida va Premium'da tugmani ikki marta tez bossangiz ham coin faqat bir marta yechiladi. Uy vazifasi bahosidan keyin coin tarixida to'g'ri balans ko'rinadi.",
      },
    ],
  },
  {
    id: "mentor-fixes-2026-12-12",
    date: "2026-12-12",
    audience: "mentor",
    badge: "Tuzatishlar",
    title: "Bir vaqtda kelgan so'rovlar endi baholarni buzmaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🔧",
        title: "Tuzatilgan xatolar",
        text: "Imtihon: qoidabuzarlik bilan yopilgan (0 ball) urinish orqasidan kelgan «Topshirish» endi uni ochib yubormaydi, vaqt tugagach yuborilgan javoblar saqlanmaydi. Uy vazifasi: siz baholayotgan paytda o'quvchi qayta yuborsa, baho «yuborilgan»ga qaytib ketmaydi; coin tarixida balans to'g'ri yoziladi. Premium, seriya himoyasi va e'lonlarda ikki marta bosish xatolari tuzatildi.",
      },
    ],
  },
  {
    id: "student-live-sound-team-voice-2026-12-11",
    date: "2026-12-11",
    audience: "student",
    badge: "Jonli o'yin",
    title: "O'yinda musiqa va jamoa bilan ovozli suhbat 🎧",
    slides: [
      {
        art: "emoji",
        emoji: "🎵",
        title: "Telefoningizda ham musiqa va ovozlar",
        text: "Jonli o'yinlarda endi telefoningizda ham fon musiqasi va effektlar (to'g'ri/noto'g'ri, jang ovozlari) eshitiladi. Yuqoridagi 🔊 tugma bilan o'zingiz o'chirishingiz mumkin. Ustoz o'yinida, katta ekran ochiq bo'lsa, ustoz hammaning ovozini o'chirib qo'yishi mumkin.",
      },
      {
        art: "emoji",
        emoji: "👥",
        title: "Jamoaviy o'yinda — faqat o'z jamoang bilan",
        text: "Jamoaviy o'yinlarda (Jamoaviy, jamoaviy Kiber arena va boshqalar) ovozli suhbatda faqat jamoadoshlaringiz va ustoz eshitadi — raqib jamoa taktikangizni bilmaydi.",
      },
    ],
  },
  {
    id: "mentor-live-sound-team-voice-2026-12-11",
    date: "2026-12-11",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "O'quvchilar telefonida ovoz — bitta tugma bilan boshqaring",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "«O'quvchilarda ovoz» tugmasi",
        text: "Endi o'quvchilar telefonida ham fon musiqasi va ovoz effektlari chalinadi. O'yin ekranining yuqorisidagi «O'quvchilarda ovoz» tugmasi bilan hammasini birdan o'chirasiz. Bu faqat siz yaratgan o'yinda va katta ekran (monitor) ochiq paytda ishlaydi: ekran yopilsa yoki o'quvchilar o'zi o'yin yaratsa — ular o'z ovozini eshitadi.",
      },
      {
        art: "emoji",
        emoji: "👥",
        title: "Jamoaviy ovozli suhbat",
        text: "Jamoaviy o'yinlarda o'quvchilar faqat o'z jamoasi bilan gaplashadi. Siz hammani eshitasiz va sizni hamma eshitadi. Chatda tablar tez almashtirilganda ro'yxat aralashib ketishi ham tuzatildi.",
      },
    ],
  },
  {
    id: "mentor-attendance-settings-2026-12-11",
    date: "2026-12-11",
    audience: "mentor",
    badge: "Davomat",
    title: "Davomat coini va XP — endi o'zingiz belgilaysiz",
    slides: [
      {
        art: "emoji",
        emoji: "⚙️",
        title: "Sozlamalar → Davomat",
        text: "Kelgan, kechikkan va sababli uchun coin va XP, sababsiz qoldirish jarimasi (oy ichida oshib boruvchi yoki har safar bir xil) — hammasini o'zingiz kiritasiz. Davomat XP si endi kamroq: kelgan +15 XP (coin o'zgarmadi, +50).",
      },
      {
        art: "emoji",
        emoji: "⏰",
        title: "Kelish vaqtiga qarab coin",
        text: "Masalan: dars boshlanishigacha kelganga +70, 5 daqiqagacha +50, 15 daqiqadan keyin — avtomatik «kechikkan». QR/kod bilan o'tganlarga o'zi hisoblanadi, proyektorda «hozir kelganga +X coin» ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🔥",
        title: "Aksiya davri",
        text: "Tanlangan kunlarda davomat coini ×1.5, ×2 yoki ×3. Yangi qoida keyingi ochiladigan darslardan amal qiladi — o'tgan darslar qayta hisoblanmaydi.",
      },
    ],
    cta: { label: "Davomat sozlamalari", href: "/mentor/settings?tab=attendance" },
  },
  {
    id: "mentor-arena-controls-2026-12-11",
    date: "2026-12-11",
    audience: "mentor",
    badge: "Kiber arena",
    title: "Kiber arenada o'quvchi endi «qotib» qolmaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🎮",
        title: "Yo'nalish tugmalari tuzatildi",
        text: "Klaviatura tili almashtirilganda yoki oyna fokusni yo'qotganda «pastga» tugmasi yopishib qolib, o'quvchi xarita pastiga ketar va «tepaga» bosganda yurmasdi. Endi W/A/S/D har qanday tilda ishlaydi, telefonda joystik ham qotmaydi. Davomat proyektori ham sekin internetda qotmaydi.",
      },
    ],
  },
  {
    id: "student-attendance-arena-2026-12-11",
    date: "2026-12-11",
    audience: "student",
    badge: "Davomat",
    title: "Darsga vaqtida keling — ko'proq coin! ⏰",
    slides: [
      {
        art: "emoji",
        emoji: "🪙",
        title: "Davomat coini ustoz qoidasi bo'yicha",
        text: "Ustoz davomat uchun coin va XP ni o'zi belgilaydi. Erta kelganlarga ko'proq coin berilishi mumkin — «Davomat» sahifasida hozir kelsangiz qancha olishingiz ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🎮",
        title: "Kiber arena: boshqaruv tuzatildi",
        text: "Endi o'yinchi xarita pastida qotib qolmaydi: W/A/S/D klaviatura qaysi tilda bo'lmasin ishlaydi, telefonda joystik ham yopishib qolmaydi.",
      },
    ],
  },
  {
    id: "student-chat-redesign-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Chat",
    title: "Chat yangilandi: qulay, toza va chiroyli 💬",
    slides: [
      {
        art: "emoji",
        emoji: "🗂️",
        title: "Hammasi · Shaxsiy · Guruhlar",
        text: "Suhbatlar bitta ro'yxatda, oxirgi xabar bo'yicha (umumiy chat — tepada). Yuqoridagi filtrlar bilan faqat shaxsiy yozishmalar yoki faqat guruhlarni ko'ring — har birida o'qilmaganlar soni.",
      },
      {
        art: "emoji",
        emoji: "🖼️",
        title: "Guruh rasmi",
        text: "Guruh egasi yoki admini guruhga rasm qo'yishi mumkin: suhbat tepasidagi rasm ustiga bosing. Shaxsiy yozishmada suhbatdoshingizning personaji ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "✔️",
        title: "Premium — ro'yxatda ham",
        text: "Premium o'quvchilar chatlar ro'yxatida va suhbat tepasida o'z shrifti va galochkasi bilan ko'rinadi. Sanalar ham tushunarli: «Bugun», «Kecha», «29-noyabr».",
      },
    ],
  },
  {
    id: "student-chat-badge-live-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Chat",
    title: "Chatdagi raqam endi to'g'ri ko'rsatadi",
    slides: [
      {
        art: "emoji",
        emoji: "💬",
        title: "O'qildi — raqam o'chdi",
        text: "Menyudagi «Chat» yonidagi o'qilmaganlar soni endi jonli yangilanadi: xabarlarni o'qib bo'lishingiz bilan raqam yo'qoladi (sahifani yangilash shart emas).",
      },
    ],
  },
  {
    id: "student-level6-emblem-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Daraja",
    title: "«Sarkarda» nishoni yangilandi ⚔️",
    slides: [
      {
        art: "emoji",
        emoji: "⚔️",
        title: "Qilichlar va qo'mondon yulduzi",
        text: "6-daraja «Sarkarda» emblemasi endi oddiy bayroqcha emas: platina medal ichida chalishtirilgan ikki qilich va qo'mondon yulduzi, binafsha nur va yaltiroq qirralar bilan.",
      },
    ],
  },
  {
    id: "student-refunds-attendance-arena-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Tuzatildi",
    title: "Davomat coinlari, o'yin qaytarimlari va tezroq Kiber arena ⚡",
    slides: [
      {
        art: "emoji",
        emoji: "🪙",
        title: "Coinlaringiz qaytarildi",
        text: "Davomatdan o'tib coin olmaganlarga coin berildi. O'quvchilar ochgan, lekin boshlanmay qolgan (coin yetmagan yoki bekor qilingan) o'yinlarga qo'shgan coinlaringiz ham balansingizga qaytdi.",
      },
      {
        art: "emoji",
        emoji: "⚡",
        title: "Kiber arena tezlashdi",
        text: "Jang hisob-kitobi telefoningizda ~4 baravar yengillashdi: ko'p o'yinchi va katta O'zbekiston xaritalarida ham qotmaydi.",
      },
    ],
  },
  {
    id: "mentor-attendance-icons-2026-12-02",
    date: "2026-12-02",
    audience: "mentor",
    badge: "Davomat",
    title: "Kelmaganlar ro'yxati — ixcham belgilar",
    slides: [
      {
        art: "emoji",
        emoji: "✅",
        title: "✓ keldi · 🕘 kechikdi · 📄 sababli",
        text: "Dars paytida kelmaganlar ro'yxatida har o'quvchi yonida faqat uchta belgi bor (sichqonchani olib borsangiz — nomi chiqadi). Ism to'liq ko'rinadi. Davomatdan o'tolmay qolgan o'quvchilarni shu yerdan belgilashingiz mumkin.",
      },
    ],
  },
  {
    id: "student-coins-restored-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Tuzatildi",
    title: "Berilmay qolgan coinlar qaytarildi 🪙",
    slides: [
      {
        art: "emoji",
        emoji: "🪙",
        title: "Uzr so'raymiz!",
        text: "Bir necha soat davomida tizim ba'zi coinlarni bermay qo'ydi: kunlik kirish bonusi, jonli o'yin sovrinlari, super baraban va test savollari coini. Xato tuzatildi va berilmay qolgan coinlarning hammasi hisobingizga qo'shildi. Hech kim ikki marta olmaydi va hech kimdan coin olinmaydi.",
      },
    ],
  },
  {
    id: "mentor-coins-fix-2026-12-02",
    date: "2026-12-02",
    audience: "mentor",
    badge: "Tuzatildi",
    title: "Coin berilmay qolish va bosh sahifa xatosi tuzatildi",
    slides: [
      {
        art: "emoji",
        emoji: "🛠️",
        title: "Nima bo'lgan edi",
        text: "Baza ulanishi bir lahzaga uzilganda server nusxasi coin berishni butunlay to'xtatib qo'yardi: o'quvchilarga coin tushmasdi, bosh sahifada «Nimadir xato ketdi» chiqardi. Endi bunday uzilishdan keyin tizim o'zi tiklanadi va coin berish to'xtamaydi.",
      },
    ],
  },
  {
    id: "mentor-attendance-late-2026-12-02",
    date: "2026-12-02",
    audience: "mentor",
    badge: "Davomat",
    title: "Dars paytida «Keldi» / «Kechikdi» belgilash",
    slides: [
      {
        art: "emoji",
        emoji: "🕘",
        title: "Kelmaganlar ro'yxatidan bir bosishda",
        text: "Davomat ochiq paytida ham kelmaganlar ro'yxatidagi o'quvchini «Keldi» yoki «Kechikdi» qilish mumkin: telefoni yo'q yoki QR o'tolmagan o'quvchi uchun. Yopilgan darsda holatni o'zgartirsangiz, coin va jarima darhol yangilanib ko'rinadi.",
      },
    ],
  },
  {
    id: "student-arena-uz-maps-bigger-2026-12-02",
    date: "2026-12-02",
    audience: "student",
    badge: "Kiber arena",
    title: "O'zbekiston xaritalari kattalashdi 🗺️",
    slides: [
      {
        art: "emoji",
        emoji: "🗺️",
        title: "Ko'proq joy — ko'proq taktika",
        text: "Xiva, Buxoro, Tashkent City, Magic City va Arda Khiva xaritalari ~1,5–2 baravar kattalashdi: ko'chalar kengroq, yashirinish va aylanib o'tish uchun joy ko'proq.",
      },
    ],
  },
  {
    id: "student-copy-limit-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Qoida",
    title: "Uzun matnni nusxalab bo'lmaydi 📋",
    slides: [
      {
        art: "emoji",
        emoji: "📋",
        title: "100 belgigacha",
        text: "Saytda 100 belgidan uzun matnni nusxalab ham, yozish maydoniga qo'yib ham bo'lmaydi. Qisqa narsalar (havola, ism, kichik so'z) — bemalol. Javoblarni o'zingiz yozing ✍️",
      },
    ],
  },
  {
    id: "student-homework-honest-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Uy vazifasi",
    title: "Uy vazifasini o'zingiz bajaring ✍️",
    slides: [
      {
        art: "emoji",
        emoji: "✍️",
        title: "Nusxalash cheklandi",
        text: "Yozish maydonlariga (uy vazifasi javobi, chat) 100 belgidan uzun tayyor matnni qo'yib bo'lmaydi, vazifa matnini esa nusxalab bo'lmaydi. Javobni o'zingiz yozing: shunda bilim ham, coin ham sizniki.",
      },
      {
        art: "emoji",
        emoji: "🕵️",
        title: "Halollik tekshiruvi",
        text: "Javob sinfdoshlar javoblari bilan solishtiriladi va AI yozganmi-yo'qmi tekshiriladi. Ko'chirilgan yoki AI yozgan javobni ustoz alohida ko'rib chiqadi.",
      },
    ],
  },
  {
    id: "mentor-homework-honest-2026-12-01",
    date: "2026-12-01",
    audience: "mentor",
    badge: "Uy vazifasi",
    title: "AI va ko'chirishga qarshi yangi nazorat",
    slides: [
      {
        art: "emoji",
        emoji: "🕵️",
        title: "Ko'proq dalil — sizning qaroringiz",
        text: "O'quvchi yozish maydoniga 100 belgidan uzun matn qo'ya olmaydi va topshiriq matnini nusxalay olmaydi. Tekshiruv hisobotida endi quyidagilar ham chiqadi: javob yozilayotganda necha marta boshqa oyna yoki ilovaga o'tilgani va qancha vaqt, tayyor matnni qo'yishga urinishlar soni. AI ehtimoli 60% va undan yuqori bo'lgan javobga AI avtomatik baho qo'ymaydi — u sizga qoldiriladi.",
      },
    ],
  },
  {
    id: "mentor-live-speed-2026-12-01",
    date: "2026-12-01",
    audience: "mentor",
    badge: "Tezlik",
    title: "Bir vaqtda bir nechta jonli o'yin — qotmasdan ⚡",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Server yuki kamaytirildi",
        text: "Jonli o'yin paytida o'quvchilar telefonidagi chat va bildirishnoma so'rovlari to'xtaydi. Chat ro'yxati bazaga bir necha baravar kam murojaat qiladi. O'yin savollari xotirada saqlanadi. Natijada 2–3 o'yin bir vaqtda, 50+ o'quvchi bilan ham sayt sekinlashmaydi.",
      },
      {
        art: "emoji",
        emoji: "🛠️",
        title: "Yangilanishlar o'yin paytida o'rnatilmaydi",
        text: "Sayt yangilanishi (build) o'yin ketayotganda boshlanmaydi: o'yinlar tugaguncha kutadi, ko'pi bilan 45 daqiqa. Ilgari aynan shu paytda server to'liq band bo'lib, o'yin qotib qolardi.",
      },
    ],
  },
  {
    id: "student-live-many-games-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Jonli o'yin",
    title: "Bir nechta o'yin ochiq bo'lsa — xohlaganingizni tanlang 🎮",
    slides: [
      {
        art: "emoji",
        emoji: "🎮",
        title: "Boshqa o'yinga o'tish",
        text: "O'yin ekranining chap tepasidagi ← tugmasi «Jonli o'yinlar» sahifasini ochadi. U yerda sizga ochiq hamma o'yinlar bor: xohlaganingizga qo'shiling.",
      },
      {
        art: "emoji",
        emoji: "🔒",
        title: "Dars vaqtida — faqat ustoz o'yini",
        text: "Dars ketayotganda boshqa o'quvchilar ochgan o'yinlarga qo'shilib bo'lmaydi. Darsdan keyin qo'shilasiz. Ustoz boshlagan o'yinga esa doim kirish mumkin.",
      },
    ],
  },
  {
    id: "mentor-live-many-games-2026-12-01",
    date: "2026-12-01",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "O'quvchilar o'yinlari: dars vaqtida qo'shilish yopiq",
    slides: [
      {
        art: "emoji",
        emoji: "🔒",
        title: "Dars vaqtida taqiq",
        text: "Guruhida dars ketayotgan o'quvchi (jadval bo'yicha yoki davomat ochiq bo'lsa) boshqa o'quvchilar ochgan o'yinga qo'shila olmaydi. Sizning jonli o'yiningizga esa doim qo'shila oladi. Bir nechta o'yin ochiq bo'lsa, o'quvchi ← tugmasi orqali ular orasida bemalol o'tadi.",
      },
    ],
  },
  {
    id: "student-chat-edit-typing-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Chat",
    title: "Xabarni tahrirlash va «yozmoqda…» ✏️",
    slides: [
      {
        art: "emoji",
        emoji: "✏️",
        title: "Xabarni tahrirlash",
        text: "Yuborgan xabaringizni bosib turing (yoki ⋯) → «Tahrirlash». Xato yozilgan so'zni tuzating — xabar yonida «tahrirlandi» deb chiqadi.",
      },
      {
        art: "emoji",
        emoji: "💬",
        title: "Kim yozyapti — darhol ko'rinadi",
        text: "Shaxsiy yozishmada suhbatdoshingiz yozayotganda tepada «yozmoqda…», pastda esa uch nuqtali pufakcha chiqadi. Chatlar ro'yxatida ham ko'rinadi.",
      },
    ],
  },
  {
    id: "student-premium-v2-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Premium",
    title: "IT Xiva Premium yangilandi ✔️",
    slides: [
      {
        art: "emoji",
        emoji: "✔️",
        title: "Ko'k galochka",
        text: "Premium a'zolar ismi yonida endi Instagram'dagidek ko'k tasdiq belgisi chiqadi. Xohlasangiz rangini o'zgartiring, emoji qo'ying yoki olib tashlang.",
      },
      {
        art: "emoji",
        emoji: "🖋️",
        title: "14 xil shrift — jonli o'yinda ham",
        text: "Tanlagan shriftingiz endi faqat chatda emas, jonli o'yinda ham chiqadi: kutish zali, reyting, shohsupa va Kiber arenada.",
      },
      {
        art: "emoji",
        emoji: "🌟",
        title: "Aura va ixtiyoriy fon",
        text: "Proyektorda personajingiz atrofida yulduz, olov yoki chaqmoq aurasi. Xabar foni endi ixtiyoriy: rangli yoki oddiy, tanlov sizda. Premium sahifasida hammasini oldindan sinab ko'rish mumkin.",
      },
    ],
    cta: { label: "Premium sahifasi", href: "/premium" },
  },
  {
    id: "student-arena-revive-3s-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Yangilandi",
    title: "Kiber arena: jamoadoshni ko'tarish endi 3 soniya 🩹",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "Tezroq qutqaring",
        text: "Yiqilgan yoki o'lgan jamoadoshingizni tiriltirish uchun endi F (yoki 🩹) ni 5 emas, 3 soniya bosib turish kifoya. Yiqilgan 50 HP bilan, o'lgan (30 soniya ichida) 30 HP bilan turadi.",
      },
    ],
  },
  {
    id: "mentor-arena-revive-3s-2026-12-01",
    date: "2026-12-01",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Kiber arena: tiriltirish 3 soniyaga qisqardi",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "5 s → 3 s",
        text: "Jamoaviy jangda yiqilgan yoki o'lgan jamoadoshni ko'tarish endi 3 soniya bosib turishni talab qiladi. Proyektorda ko'tarish halqasi ham shunga mos tezroq to'ladi.",
      },
    ],
  },
  {
    id: "student-live-mic-optional-2026-12-01",
    date: "2026-12-01",
    audience: "student",
    badge: "Yangilandi",
    title: "Jonli o'yinga mikrofonsiz ham qo'shilasiz 🎙️",
    slides: [
      {
        art: "emoji",
        emoji: "🎙️",
        title: "Mikrofon — faqat kerak bo'lsa",
        text: "Jonli o'yinga hech qanday ruxsatsiz darhol qo'shilasiz. Ovozli suhbatda gapirmoqchi bo'lsangiz, mikrofon tugmasini bosing — brauzer ruxsat so'raydi, «Ruxsat berish» ni tanlang.",
      },
    ],
  },
  {
    id: "mentor-live-mic-optional-2026-12-01",
    date: "2026-12-01",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Mikrofon endi jonli o'yinga kirishni to'smaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🎙️",
        title: "Faqat mikrofon tugmasi bosilganda",
        text: "O'quvchi jonli o'yinga ruxsatsiz darhol qo'shiladi. Mikrofonga ruxsat faqat o'quvchi ovozli suhbatdagi mikrofon tugmasini bosganda so'raladi.",
      },
    ],
  },
  {
    id: "student-arena-map-stage-fix-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Tuzatildi",
    title: "Kiber arena: xarita tanlash endi o'tib ketmaydi 🗺️",
    slides: [
      {
        art: "emoji",
        emoji: "🗺️",
        title: "Ikkala tanlov ham ishlaydi",
        text: "To'plam tanlangandan keyin xarita ba'zan o'zi tasodifiy tanlanib, jang darhol boshlanib ketardi. Endi to'plamdan keyin albatta xarita tanlash chiqadi: eng ko'p ovoz olgan to'plam ichidan xaritani o'zingiz tanlaysiz. Ikkala bosqich ustoz ekranida ham ko'rinadi.",
      },
    ],
  },
  {
    id: "student-live-lighter-big-games-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Tezroq",
    title: "Katta jonli o'yinlar yengillashdi ⚡",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Ko'p o'yinchi — kamroq qotish",
        text: "Butun sinf yoki barcha sinflar o'ynaydigan katta o'yinlarda server endi bazaga kamroq murojaat qiladi. Boshqalarning holati soniyaning bir qismiga kechroq yangilanishi mumkin, lekin o'yin qotmaydi.",
      },
    ],
  },
  {
    id: "student-arena-vote-faster-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Tezroq",
    title: "Xarita tanlash tezlashdi ⏱️",
    slides: [
      {
        art: "emoji",
        emoji: "⏱️",
        title: "7 + 10 soniya",
        text: "Kiber arenada to'plamga ovoz berish endi 7 soniya, xaritaga ovoz berish 10 soniya davom etadi. Tezroq tanlang!",
      },
    ],
  },
  {
    id: "student-arena-pack-vote-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Kiber arena: avval to'plam, keyin xarita 🗳️",
    slides: [
      {
        art: "emoji",
        emoji: "🗳️",
        title: "Ikki bosqichli ovoz",
        text: "Jang oldidan avval hamma xaritalar to'plamiga ovoz beradi: Klassik olamlar, Yovvoyi dunyolar yoki O'zbekiston (7 soniya). Eng ko'p ovoz olgan to'plam tanlanadi va hamma shu to'plam xaritalaridan birini tanlaydi (10 soniya).",
      },
    ],
  },
  {
    id: "mentor-arena-pack-vote-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber arena: to'plam uchun ovoz — kim nimani tanlagani ekraningizda",
    slides: [
      {
        art: "emoji",
        emoji: "🗳️",
        title: "Avval to'plam, keyin xarita",
        text: "1-bosqichda proyektorda uchta to'plam katta kartada chiqadi va har birining ostida unga ovoz bergan o'quvchilarning ismlari ko'rinadi. 2-bosqichda faqat g'olib to'plamning xaritalari katta qilib ko'rsatiladi. «Xaritaga o'tish» va «Hozir boshlash» tugmalari bosqichni kutmasdan o'tkazadi.",
      },
    ],
  },
  {
    id: "student-lobby-throw-natural-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangilandi",
    title: "Kutish zalida ko'tarib otish endi tabiiyroq 💪",
    slides: [
      {
        art: "emoji",
        emoji: "💪",
        title: "Haqiqiy kuch bilan",
        text: "Endi qo'shningiz yoniga yurib boradi, cho'kkalab sizni boshi uzra ko'taradi, og'irlikdan qaltiraydi, orqaga siltanib ekranga otadi. Siz oynaga urilib yassilanasiz, sirpanib yerga tushasiz, bir sakrab o'zingizni o'nglaysiz. Ikkalangiz bir-biringizga bog'langan holda harakatlanasiz.",
      },
    ],
  },
  {
    id: "student-live-faster-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Tezroq",
    title: "Jonli o'yinlar endi qotmaydi ⚡",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Telefon yengillashdi",
        text: "Katta o'yinlarda telefoningiz o'nlab personajni birdaniga chizib qotib qolardi. Endi zaif telefonlarda bir nechtasi 3D, qolganlari yengil rasmda chiqadi. Ovozli suhbatda ham bir vaqtda ko'pi bilan 4 kishining ovozi eshitiladi.",
      },
    ],
  },
  {
    id: "student-arena-uzbek-maps-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Kiber arenada 5 ta yangi xarita: O'zbekiston 🕌",
    slides: [
      {
        art: "emoji",
        emoji: "🏰",
        title: "Xiva, Buxoro, Tashkent City, Magic City, Arda Khiva",
        text: "Xarita tanlashda yangi «O'zbekiston» to'plami bor. Ichan Qal'a — burjli qal'a devori va to'rt darvoza. Buxoro — olti burchakli shahar va Labi hovuz. Tashkent City — minoralar, park ko'llari va metro. Magic City — ko'l o'rtasidagi dumaloq park. Arda Khiva — sakkiz burchakli bog' va ko'l ustidagi ko'priklar. Har birining shakli va o'lchami boshqacha!",
      },
      {
        art: "emoji",
        emoji: "⚡",
        title: "Jang endi silliqroq",
        text: "Jang paytida telefon qotib qolmasligi uchun hamma o'yinchilarning personajlari xarita uchun ovoz berish paytida oldindan tayyorlanadi.",
      },
    ],
  },
  {
    id: "mentor-arena-uzbek-maps-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber arena: «O'zbekiston» xaritalari to'plami",
    slides: [
      {
        art: "emoji",
        emoji: "🕌",
        title: "5 ta yangi xarita",
        text: "Ichan Qal'a, Buxoro, Tashkent City, Magic City va Arda Khiva. Ular to'rtburchak emas: qal'a devori, olti burchak, doira va sakkiz burchak shaklida, o'lchamlari ham har xil. Hammasi jamoalar uchun teng (to'rt tomonga simmetrik). Proyektordagi ovoz berish oynasida uchinchi qator bo'lib chiqadi.",
      },
    ],
  },
  {
    id: "student-live-mic-howto-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yordam",
    title: "Mikrofonga ruxsat: «Ruxsat berish» ni bosing 🎙️",
    slides: [
      {
        art: "emoji",
        emoji: "👆",
        title: "Brauzer o'zi so'raydi",
        text: "Jonli o'yinni ochganingizda brauzer «itxiva.uz mikrofondan foydalanmoqchi» deb so'raydi. «Ruxsat berish» (Allow) tugmasini bosing, shunda o'yinga kirasiz. Oldin «Ruxsat bermaslik» ni bosgan bo'lsangiz, ekrandagi ko'rsatma bo'yicha 🔒 belgisi orqali yoqing.",
      },
    ],
  },
  {
    id: "student-homework-late-80-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Muhim",
    title: "Kechikkan uyga vazifa — 20% kam coin ⏰",
    slides: [
      {
        art: "emoji",
        emoji: "⏰",
        title: "Vaqtida topshirish foydali",
        text: "Uyga vazifani muddatdan keyin topshirsangiz, vaqtida topshirilganga nisbatan 20% kam coin olasiz: masalan, 40 coinli vazifa uchun eng ko'pi 32 coin. Muddat o'tgani uchun olingan −45 jarima esa qaytarilmaydi.",
      },
    ],
  },
  {
    id: "mentor-homework-late-80-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "Kechikkan vazifaga 20% kam coin",
    slides: [
      {
        art: "emoji",
        emoji: "⏰",
        title: "Yangi qoida",
        text: "Muddatdan keyin topshirilgan javobga ustoz ham, AI ham vaqtida topshirilganga nisbatan 20% kam coin beradi (40 coinli vazifada eng ko'pi 32). Coin maydoni ballga qarab o'zi to'ladi, undan ko'p berib bo'lmaydi. Avval kechikkan javobga sukut bo'yicha 0 coin taklif qilinardi.",
      },
    ],
  },
  {
    id: "student-live-mic-required-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Muhim",
    title: "Jonli o'yinga kirish uchun mikrofon va ovozga ruxsat kerak 🎙️",
    slides: [
      {
        art: "emoji",
        emoji: "🎙️",
        title: "Bir marta ruxsat bering",
        text: "Endi jonli o'yinga kirishdan oldin «Ruxsat berish» tugmasini bosib, mikrofon va ovozga ruxsat berasiz. Bir marta ruxsat bersangiz, keyingi o'yinlarda qayta so'ralmaydi. Mikrofonni ovozli suhbatda baribir o'zingiz yoqasiz.",
      },
    ],
  },
  {
    id: "student-arena-fair-pickups-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Kiber arenada hamma jamoaga teng imkoniyat 🛡❤",
    slides: [
      {
        art: "emoji",
        emoji: "🛡",
        title: "Har jamoa uyiga bir xil sovg'a",
        text: "Jamoaviy jangda har jamoaning bazasi yonida boshidanoq qalqon va jon turadi. Keyin har 8 soniyada hamma jamoaning uyiga bir xil sovg'a chiqadi. Markazdagi uchtalik o'q esa umumiy: kim birinchi yetsa, o'sha oladi.",
      },
    ],
  },
  {
    id: "mentor-live-mic-required-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilar jonli o'yinga mikrofon ruxsati bilan kiradi 🎙️",
    slides: [
      {
        art: "emoji",
        emoji: "🎙️",
        title: "Majburiy ruxsat va teng arena",
        text: "Jonli o'yinga kirishdan oldin o'quvchi mikrofon va ovozga ruxsat berishi shart, rad etsa yoqish yo'riqnomasi chiqadi. Qurilmasida mikrofon umuman bo'lmasa, faqat ovoz tekshiriladi. Jamoaviy Kiber arenada esa sovg'alar har jamoa bazasi yoniga bir xil chiqadi.",
      },
    ],
  },
  {
    id: "mentor-arena-revive-view-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber arenada kim kimni ko'tarayotgani ekraningizda 🩹",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "Yordamni ko'ring",
        text: "Jamoaviy jangda yiqilgan o'yinchi atrofida yashil halqa chiqadi. Jamoadoshi uni ko'tarayotganda ikkisi orasida yashil nur paydo bo'ladi, halqa to'lib boradi, ostida esa «Ali ko'taryapti · 60%» yozuvi turadi. Jang lentasida ham kim kimni ko'targani va kim yiqilgani yoziladi.",
      },
    ],
  },
  {
    id: "student-install-app-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "ITXiva'ni telefoningizga ilova qilib o'rnating 📱",
    slides: [
      {
        art: "emoji",
        emoji: "📲",
        title: "Bosh ekranda — ilovadek",
        text: "Android (Chrome): yuqoridagi ⋮ menyu → «Ilovani o'rnatish» (yoki bosh sahifadagi «Ilovani o'rnatish» tugmasi). iPhone (Safari): pastdagi «Ulashish» ⬆️ → «Bosh ekranga qo'shish». Shundan so'ng ITXiva telefoningizda alohida ilova bo'lib, to'liq ekranda ochiladi va bildirishnomalar keladi.",
      },
      {
        art: "emoji",
        emoji: "🎤",
        title: "Mikrofon va ovozga ruxsat bering",
        text: "Bosh sahifadagi «Mikrofon va ovozni tekshirish» tugmasini bir marta bosing va «Ruxsat berish»ni tanlang — jonli o'yindagi ovozli suhbat darhol ishlaydi. Qisqa ovoz eshitilmasa, telefon ovozini oshiring. Tasodifan taqiqlab qo'ysangiz: 🔒 belgisi → «Mikrofon» → «Ruxsat berish».",
      },
    ],
    cta: { label: "Bosh sahifa", href: "/" },
  },
  {
    id: "student-live-own-screen-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangilandi",
    title: "Jonli o'yinda hamma narsa telefoningizda",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "Monitor bo'lmasa — telefonda",
        text: "«Monitorga qarang» faqat ustoz o'yinni sinfda katta ekranda ochib turganda chiqadi. Boshqa paytda (o'quvchilar o'yini, kechki katta o'yin, ustoz ekranni yopgan bo'lsa) natijalar, reyting va g'oliblar darhol telefoningizda ko'rinadi. Kiber arenada esa har doim o'z personajingiz bilan jang qilasiz.",
      },
    ],
  },
  {
    id: "student-birthdays-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Tug'ilgan kuningizni birga nishonlaymiz! 🎂",
    slides: [
      {
        art: "emoji",
        emoji: "🎂",
        title: "Sizning kuningiz — sizning platformangiz",
        text: "Tug'ilgan kuningizda platforma siz uchun bezatiladi: sharlar, bayram lentasi va tabrik oynasi. Sovg'a sifatida +10 coin beriladi, guruh chatida esa butun guruh sizni tabriklaydi. Buning uchun profilingizda tug'ilgan sanangiz to'g'ri yozilgan bo'lsin.",
      },
      {
        art: "emoji",
        emoji: "🎉",
        title: "Guruhdoshingizni tabriklang",
        text: "Guruhdoshingizning tug'ilgan kuni bo'lsa, ekraningizda tabrik oynasi chiqadi (dars bo'lsa — dars paytida). Bosh sahifada esa bugun tug'ilgan kuni bo'lgan barcha o'quvchilar ko'rinadi — xohlaganingizni tabriklang. Tabrikka 5, 10, 15 … 30 coin sovg'a qo'shishingiz mumkin (balansingizdan). Guruhdoshingiz — guruh chatida, boshqalar — umumiy chatda tabriklanadi.",
      },
    ],
    cta: { label: "Profilim", href: "/profile" },
  },
  {
    id: "mentor-birthdays-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilarning tug'ilgan kunlari",
    slides: [
      {
        art: "emoji",
        emoji: "🎂",
        title: "Tabrik ekrani va +10 coin",
        text: "O'quvchining tug'ilgan kuni (profilidagi sana bo'yicha) bo'lsa, sizning ekraningizda ham e'lon chiqadi va «Tabriklash» tugmasi bor. Guruhda o'sha kuni dars bo'lsa — tabrik dars boshlanganda, bo'lmasa — ertalabdan. Tug'ilgan kun egasiga +10 coin beriladi, guruh chatiga e'lon tushadi, uning ekrani kun bo'yi bayramona bezatiladi.",
      },
      {
        art: "emoji",
        emoji: "📅",
        title: "Shu oydagi tug'ilgan kunlar",
        text: "Bosh sahifada «Yaqinlashayotgan tug'ilgan kunlar» bo'limi bor: shu oyda kimning tug'ilgan kuni, qaysi guruhdan va nechaga to'lishi. Bugungilar ajratib ko'rsatiladi. Ro'yxat o'quvchilar profilidagi sanadan olinadi.",
      },
    ],
  },
  {
    id: "student-daily-big-game-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Har kuni 21:00 da — katta jonli o'yin!",
    slides: [
      {
        art: "emoji",
        emoji: "🌙",
        title: "Barcha sinflar uchun, har kuni",
        text: "Har kuni kechqurun soat 21:00 da barcha sinflar uchun katta jonli o'yin ochiladi — o'yin turi har kuni tasodifiy. Har kimga o'z sinfining savollari tushadi, oxirida final arena. Bosh sahifadagi kartochkadan yoki tepadagi «Jonli o'yinga qo'shilish» tugmasidan kiring.",
      },
      {
        art: "emoji",
        emoji: "🏆",
        title: "Sovrinlar",
        text: "🥇 1-o'rin — 30 coin, 🥈 2-o'rin — 20 coin, 🥉 3-o'rin — 10 coin. Jamoaviy o'yin chiqsa — g'olib jamoaning har bir a'zosiga 20 coin. O'yin ustozsiz ham o'zi boshlanadi: 3 kishi yig'ilib, 1 daqiqa hech kim qo'shilmasa yoki 15 daqiqa o'tsa.",
      },
    ],
    cta: { label: "Jonli o'yinlar", href: "/live" },
  },
  {
    id: "mentor-daily-big-game-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangi",
    title: "Har kungi kechki katta o'yin (21:00)",
    slides: [
      {
        art: "emoji",
        emoji: "🌙",
        title: "Avtomatik, ustozsiz",
        text: "Har kuni 21:00 (Toshkent) da server barcha sinflar uchun jonli o'yin ochadi: turi tasodifiy, 10 ta savol, har o'quvchiga o'z sinfi darslaridan; oxirida final arena. Sovrin: 30 / 20 / 10 coin, jamoaviyda g'olib jamoa a'zolariga 20 coin. «Avto» qoidasi bilan o'zi boshlanadi (3+ o'yinchi va 1 daqiqa sukut, yoki 15 daqiqadan keyin 2 kishi bilan) va oxirigacha o'zi yuradi. O'quvchilar bosh sahifasida e'lon kartochkasi bor, Telegram xabari barcha guruhlarga boradi. Uni «Jonli o'yin» bo'limida kuzatishingiz mumkin.",
      },
    ],
  },
  {
    id: "student-final-arena-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "O'zingiz ochgan o'yin endi doim arena bilan tugaydi!",
    slides: [
      {
        art: "emoji",
        emoji: "⚔️",
        title: "Final jang — har o'yinda",
        text: "Qaysi o'yin turini tanlamang (klassik, sandiq, galaktika poygasi, yashil zona…), oxirida hamma Kiber arenada final jangga chiqadi. Jangda yutgan bonus ochkolar umumiy hisobga qo'shiladi — oxirgi daqiqada ham g'olib bo'lish mumkin!",
      },
    ],
    cta: { label: "O'yin ochish", href: "/live" },
  },
  {
    id: "mentor-live-continues-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Jonli o'yin ustozsiz ham davom etadi",
    slides: [
      {
        art: "emoji",
        emoji: "🛰️",
        title: "Ekranni yopsangiz ham o'yin to'xtamaydi",
        text: "Boshlangan jonli o'yindan chiqib ketsangiz (sahifani yopsangiz yoki boshqa tabga o'tsangiz), 10 soniyadan keyin server o'yinni o'zi yuritadi: vaqt tugasa natija ochiladi, keyingi savol, mini o'yin va jang o'tadi, oxirida g'oliblarga sovrin beriladi. Qaytsangiz, boshqaruv yana sizda. Server o'yinni o'zi soatga qarab yuritadi — o'quvchilar telefoni fonda bo'lsa ham to'xtab qolmaydi. O'quvchilar ochgan o'yinlar avvalgidek o'zi yuradi.",
      },
      {
        art: "emoji",
        emoji: "⏱️",
        title: "«Avto» — kutish zali o'zi boshlanadi",
        text: "Proyektordagi «Avto» yoqilgan bo'lsa: kamida 3 o'yinchi qo'shilib, 1 daqiqa davomida hech kim yangi qo'shilmasa, o'yin o'zi boshlanadi (har yangi o'yinchi kutishni yana 1 daqiqaga uzaytiradi). Ekranda sanoq ko'rinadi. Ekranni yopib ketsangiz ham ishlaydi; «Avto» o'chiq bo'lsa — siz «Boshlash»ni bosasiz. O'quvchilar ochgan o'yinlar endi doim final arena bilan tugaydi.",
      },
    ],
  },
  {
    id: "student-all-grades-game-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Yangi",
    title: "Barcha sinflar uchun bitta o'yin!",
    slides: [
      {
        art: "emoji",
        emoji: "🌍",
        title: "8, 9, 10-sinflar — bitta o'yinda",
        text: "«Jonli o'yinlar»da o'yin ochayotganda «Kimlar uchun» bo'limida endi uchta tanlov bor: butun sinfingiz (sukut bo'yicha), guruhingiz yoki «Barcha sinflar». Barcha sinflar o'yinida hamma birga o'ynaydi, lekin har kimga o'z sinfining savollari tushadi — hech kim noqulay ahvolda qolmaydi.",
      },
      {
        art: "emoji",
        emoji: "🏆",
        title: "Sovrin 2 barobar",
        text: "Barcha sinflar o'yini biroz qimmatroq, lekin g'oliblar sovrini 2 barobar ko'p! Coinni hamma birgalikda yig'adi — do'stlaringizni boshqa sinflardan ham chaqiring.",
      },
    ],
    cta: { label: "O'yin ochish", href: "/live" },
  },
  {
    id: "student-coin-rules-2026-11-30",
    date: "2026-11-30",
    audience: "student",
    badge: "Muhim",
    title: "Coin qoidalari o'zgardi",
    slides: [
      {
        art: "emoji",
        emoji: "✅",
        title: "Darsga keling — +50 coin",
        text: "Darsga kelsangiz endi +50 coin olasiz (avval +10). Kechikib kelsangiz — +20 coin.",
      },
      {
        art: "emoji",
        emoji: "⛔",
        title: "Sababsiz qoldirish qimmatlashdi",
        text: "Darsni sababsiz qoldirsangiz: oy ichida birinchi marta −50 coin, keyingi har safar −100 coin. Sababli bo'lsa (kasallik va h.k.), mentorga ayting — jarima olinmaydi.",
      },
      {
        art: "emoji",
        emoji: "📚",
        title: "Uyga vazifa — muddatida",
        text: "Uyga vazifani muddatida topshirmasangiz −45 coin (avval −20) — va topshirmaguncha har oy yana −45 coin. Vazifaga tegishli bo'lmagan javob (masalan, «..») topshirilgan hisoblanmaydi.",
      },
      {
        art: "emoji",
        emoji: "⭐",
        title: "Vazifa uchun ko'proq coin",
        text: "Uyga vazifa uchun endi 100 ball uchun +40 coin (avval +20) — hali topshirilmagan eski vazifalarda ham. XP esa berilgan coinning yarmi: masalan, 40 coin olsangiz — 20 XP.",
      },
    ],
  },
  {
    id: "mentor-coin-rules-2026-11-30",
    date: "2026-11-30",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Yangi coin qoidalari va butun sinf o'yini ro'yxati",
    slides: [
      {
        art: "emoji",
        emoji: "🪙",
        title: "Davomat va vazifa coinlari",
        text: "Yangi ochilgan darslardan: kelgan +50, kechikkan +20, sababli 0, sababsiz kelmagan — oy ichida 1-marta −50, keyingilari −100. Uyga vazifa muddatida topshirilmasa −45 coin, so'ng topshirilmaguncha muddatdan har to'liq oy o'tganda yana −45. Uyga vazifa sukut mukofoti 100 ball uchun +40 coin — eski 20 coinli vazifalar ham 40 ga o'tkazildi (siz boshqa qiymat qo'ygan vazifalar o'zgarmadi, berilgan baholar ham); vazifa XP si — berilgan coinning yarmi. Oldingi darslar o'z qoidasida qoladi. Balans 0 dan pastga tushmaydi.",
      },
      {
        art: "emoji",
        emoji: "🎮",
        title: "«Butun 8-sinf» o'yinida hamma ko'rinadi",
        text: "O'quvchilar butun sinf uchun ochgan o'yinda kutish zali endi shu sinfdagi barcha guruhlarning qo'shilmagan o'quvchilarini ko'rsatadi, tepada esa «Butun 8-sinf» yoziladi.",
      },
      {
        art: "emoji",
        emoji: "🚫",
        title: "«Tegishli emas» tugmasi — jarimadan qochib bo'lmaydi",
        text: "«..» kabi bo'sh javob endi umuman qabul qilinmaydi. Vazifaga aloqasiz narsa yuborilsa, vazifa sahifasida «Tegishli emas» tugmasini bosing: javob qaytariladi va topshirilmagan hisoblanadi, muddat o'tgan bo'lsa −45 coin jarima darhol tushadi. AI ham aniq aloqasiz javobni o'zi shunday belgilaydi.",
      },
      {
        art: "emoji",
        emoji: "🖼️",
        title: "AI skrinshotlarni endi ko'radi",
        text: "Kod skrinshotlarini ikki bepul model parallel o'qiydi (tez va aniq), shuning uchun AI endi «skrinshot yo'q» deb adashmaydi. Rasm baribir o'qilmasa, AI baho qo'ymaydi — mentorga qoldiradi. Eski noto'g'ri izohni yangilash uchun «AI bilan tekshirish»ni qayta bosing.",
      },
      {
        art: "emoji",
        emoji: "🏫",
        title: "Jonli o'yinni butun sinf yoki hamma uchun oching",
        text: "«Yangi jonli o'yin» → «Kimlar uchun» ro'yxatida guruhlardan tashqari «Butun 8-sinf», «Butun 9-sinf»… va «Barcha o'quvchilar» bor. Savollar sinfning eng ko'p savolli guruhidan olinadi; «Barcha o'quvchilar»da har o'quvchiga o'z sinfi savollari tushadi. Telegram xabari hamma tegishli guruhlarga boradi.",
      },
      {
        art: "emoji",
        emoji: "🌍",
        title: "O'quvchilar barcha sinflar uchun o'yin ocha oladi",
        text: "O'quvchi o'yin ochishda «Butun N-sinf» (sukut), «Guruhim» yoki «Barcha sinflar»ni tanlaydi. Barcha sinflar o'yinida har o'quvchiga o'z sinfi darslaridagi savollar tushadi (vaqti bir xil), narxi ×1.3, sovrin ×2. «Butun sinf uchun ruxsat» o'chirilsa — bu ham yopiladi.",
      },
    ],
  },
  {
    id: "mentor-ai-reads-links-images-2026-11-29",
    date: "2026-11-29",
    audience: "mentor",
    badge: "Yangi",
    title: "AI havolalar, fayllar va rasmlarni ham tekshiradi",
    slides: [
      {
        art: "emoji",
        emoji: "🔗",
        title: "Har bir havola birma-bir ochiladi",
        text: "AI tekshiruvi endi o'quvchi yuborgan havolalarni ochib o'qiydi: GitHub repozitoriy (fayllari va kodi), GitHub fayli yoki gist, Google Docs/Sheets/Slides va Drive fayli (hammaga ochiq bo'lsa), CodePen (HTML/CSS/JS), Scratch loyihasi (spritelar va bloklar), oddiy sayt (manba kodi va CSS/JS). Fayllardan ham matn olinadi: kod, Word, PowerPoint, Excel, zip arxiv, Jupyter, matnli PDF. Skrinshotdagi kodni bepul vision model aynan ko'chiradi. AI panelida qaysi havola ochilgani va qaysi biri ochilmagani sababi bilan ko'rsatiladi (masalan, «ulashish yopiq»).",
      },
      {
        art: "emoji",
        emoji: "🖼️",
        title: "Rasmni saytning o'zida ko'rish",
        text: "Javobdagi rasmlar kichik ko'rinishda chiqadi. Bosilsa, sayt ichida to'liq ekranda ochiladi: kattalashtirish, oldingi/keyingi rasm, Esc bilan yopish. Yonidagi tugma faylni asl nomi bilan yuklab oladi.",
      },
    ],
  },
  {
    id: "student-ai-reads-links-2026-11-29",
    date: "2026-11-29",
    audience: "student",
    badge: "Yangilandi",
    title: "Havola va fayllaringiz ham tekshiriladi",
    slides: [
      {
        art: "emoji",
        emoji: "🔗",
        title: "GitHub, Google Docs, Scratch…",
        text: "Vazifaga havola qo'shsangiz, AI uni ochib tekshiradi: GitHub, Google Docs, CodePen, Scratch, saytlar. Google hujjatini «Havolaga ega hamma ko'ra oladi» qilib ulashing, aks holda AI uni ochib ko'ra olmaydi. Kod skrinshotlari ham o'qiladi.",
      },
    ],
  },
  {
    id: "mentor-free-open-ai-2026-11-29",
    date: "2026-11-29",
    audience: "mentor",
    badge: "Yangi",
    title: "AI tekshiruvi endi bepul ochiq modellarda ishlaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🧠",
        title: "Pullik xizmatsiz",
        text: "Uyga vazifani tekshirish, avtomatik baholash va «AI bilan yozilganmi» tekshiruvi endi bepul ochiq kodli modellarda (gpt-oss-120b, Gemma 4, Qwen 3.8, Llama 3.3, GLM 4.7) ishlaydi. Ular Cloudflare'dagi o'z serverimizda, kalit va to'lovsiz ishga tushadi. Biror model o'chirilsa, keyingisiga o'zi o'tadi. Kunlik bepul limit bor (taxminan 50 ta vazifa tekshiruvi). Tugasa, qolgan vazifalar ertasi kuni o'zi tekshiriladi. Rasm va PDF fayllarni bu modellar ko'rmaydi: bunday vazifalar sizga qoldiriladi.",
      },
    ],
  },
  {
    id: "student-free-ai-check-2026-11-29",
    date: "2026-11-29",
    audience: "student",
    badge: "Yangilandi",
    title: "Vazifalaringiz tezroq tekshiriladi",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "AI tekshiruvi ishga tushdi",
        text: "Uyga vazifani yuborganingizdan keyin AI uni bir necha soniyada tekshiradi: har bir topshiriq bo'yicha to'g'ri yoki xato, xato bo'lsa nima uchun ekanini yozadi. Baho noto'g'ri deb o'ylasangiz, «Bahoga e'tiroz bildirish» tugmasi bor.",
      },
    ],
  },
  {
    id: "mentor-news-batch-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Yangiliklar bitta oynada",
    slides: [
      {
        art: "emoji",
        emoji: "🗂️",
        title: "Ketma-ket modallar yo'q",
        text: "Bir nechta ko'rilmagan e'lon bo'lsa, ular endi bitta oynada «Yangilik 2/5» ko'rinishida ketma-ket ko'rsatiladi («Keyingi yangilik» tugmasi bilan), «Hammasini ko'rdim» bilan birdan yopiladi. 3 haftadan eski e'lonlar oynada chiqmaydi (o'quvchilar ularni umumiy chatda ko'radi).",
      },
    ],
  },
  {
    id: "student-uzbek-skins-3d-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "O'zbek skinlari va ninja niqobi yangilandi",
    slides: [
      {
        art: "skins",
        title: "Dutor, dubulg'a va do'ppi",
        text: "«Dutor ustasi» endi chust do'ppi kiyadi va qo'lida uzun dastali haqiqiy dutor bor. «Ichan qal'a qo'riqchisi»da uchli po'lat dubulg'a: tepasida nayza uchi, oltin hoshiya va ensani yopuvchi sovut to'ri. Ninja niqobi esa yuzga yopishib turadi.",
      },
    ],
    cta: { label: "Skinlarni ko'rish", href: "/profile" },
  },
  {
    id: "student-character-face-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "Personaj yuzi tabiiyroq",
    slides: [
      {
        art: "character-hello",
        title: "Endi shar emas — haqiqiy yuz",
        text: "Personajlar boshi tabiiy shaklga keltirildi: yonoq suyaklari, yumshoq iyak, burun qirrasi, peshona va ensa bor. «Irokez» sochi ham tuzatildi: tikanlar tepadan orqaga ketadi, yon tomonlarda qisqa qirqilgan soch bor.",
      },
    ],
    cta: { label: "Personajimni ko'rish", href: "/profile" },
  },
  {
    id: "mentor-integrity-stronger-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Plagiat va AI nazorati kuchaytirildi",
    slides: [
      {
        art: "emoji",
        emoji: "🔍",
        title: "Endi nimalar tekshiriladi",
        text: "1) Yozish jarayoni: javobning qancha qismi tayyor holda joylashtirilgani (paste) va qancha vaqt yozilgani. 2) AI'siz belgilar: markdown, chatbot iboralari («Albatta!», «Xulosa qilib aytganda»), terilmaydigan belgilar (× → —), avvalgi ishlardan keskin farq. Bular AI ishlamaganda ham ishlaydi. 3) Kod: o'zgaruvchi nomlari va izohlar o'zgartirilsa ham ko'chirma topiladi, hamma yozadigan umumiy tuzilma esa hisobga olinmaydi. 4) Fayllar mazmuni bo'yicha solishtiriladi, boshqa vazifa yoki guruhga yuborilgan aynan shu fayl ham topiladi. Har bir belgi hisobotda iqtibos bilan ko'rsatiladi. Bu taxmin: shubha bo'lsa, o'quvchidan yechimini tushuntirib berishni so'rang.",
      },
    ],
  },
  {
    id: "student-homework-appeal-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangi",
    title: "Bahoga e'tiroz bildirish",
    slides: [
      {
        art: "emoji",
        emoji: "⚖️",
        title: "Baho noto'g'ri deb o'ylaysizmi?",
        text: "Baholangan vazifa ostidagi «Bahoga e'tiroz bildirish» tugmasini bosing va qaysi joy to'g'ri bajarilganini yozing. Ustoz qayta ko'rib chiqadi: bahoni o'zgartiradi yoki sababini tushuntiradi. Bitta vazifa uchun 2 marta yozish mumkin.",
      },
    ],
  },
  {
    id: "mentor-homework-appeal-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilar bahoga e'tiroz bildira oladi",
    slides: [
      {
        art: "emoji",
        emoji: "⚖️",
        title: "E'tirozlar navbatda",
        text: "O'quvchi baholangan vazifaga sabab bilan e'tiroz yuborsa, sizga xabar keladi va vazifa «⚖️ E'tiroz» belgisi bilan tekshirish navbatiga tushadi. Bahoni o'zgartirsangiz, e'tiroz o'zi yopiladi va coin farqi hisoblanadi. Baho to'g'ri bo'lsa, «Rad etish» orqali sababini yozasiz. Bitta vazifa uchun ko'pi bilan 2 ta e'tiroz.",
      },
    ],
  },
  {
    id: "student-lobby-guide-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangi",
    title: "Kutish zalida qo'llanma",
    slides: [
      {
        art: "emoji",
        emoji: "💡",
        title: "Qaysi tugma nima qiladi?",
        text: "«Siz o'yindasiz!» sahifasida endi kichik qo'llanma bor: harakat g'ildiragi, qo'shnilar, kuchaytirgichlar va harakatlar do'koni birma-bir tushuntiriladi, «Ko'rsat» tugmasi kerakli bo'limni ochadi. Yopsangiz, «💡 Yordam» tugmasi orqali qayta ochasiz.",
      },
    ],
  },
  {
    id: "student-arena-team-awards-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Tuzatildi",
    title: "Jamoaviy Kiber arena: g'alaba — butun jamoaga",
    slides: [
      {
        art: "emoji",
        emoji: "🏆",
        title: "Jamoa bilan yutasiz",
        text: "Kiber arena jamoaviy o'ynalganda taqdirlash ham jamoaviy: katta ekranda g'olib jamoalar chiqadi, g'olib jamoaning har bir a'zosi mukofot coinini oladi, telefoningizda esa jamoangizning o'rni ko'rinadi.",
      },
    ],
  },
  {
    id: "mentor-arena-team-awards-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Tuzatildi",
    title: "Jamoaviy Kiber arena: taqdirlash tuzatildi",
    slides: [
      {
        art: "emoji",
        emoji: "🏆",
        title: "Shohsupa va coin — jamoaviy",
        text: "«Jamoaviy» qilib yaratilgan Kiber arenada endi shohsupada g'olib jamoalar chiqadi va mukofot g'olib jamoaning har a'zosiga beriladi (avval 1/2/3-o'rin bo'yicha alohida o'yinchilarga berilardi). Yaratishda mukofot maydoni ham «g'olib jamoaning har a'zosiga» bo'lib ko'rinadi.",
      },
    ],
  },
  {
    id: "student-homework-ai-grade-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangi",
    title: "Uyga vazifa tezroq baholanadi",
    slides: [
      {
        art: "emoji",
        emoji: "🤖",
        title: "AI darhol tekshiradi",
        text: "Vazifani yuborganingizdan keyin AI uni o'zi tekshirib, ball, coin va har bir xato bo'yicha izoh qo'yadi. Ustoz bahoni ko'rib chiqadi va kerak bo'lsa o'zgartiradi. Shubhali ishlarni esa ustozning o'zi tekshiradi.",
      },
    ],
  },
  {
    id: "mentor-homework-ai-grade-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangi",
    title: "Uyga vazifani AI o'zi baholaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🤖",
        title: "Avtomatik baho, nazorat sizda",
        text: "O'quvchi vazifa yuborgach, AI fonda tekshiradi va ishonchi yetarli bo'lsa o'zi baholaydi. Coin sizning formulangiz bilan hisoblanadi (ball × mukofot / 100, kechiksa 0), vazifada «🤖 AI baholadi» belgisi chiqadi. Bahoni istalgan payt o'zgartirishingiz mumkin, coin farqi to'g'ri hisoblanadi. AI ishonchi past bo'lsa, AI yozgan yoki ko'chirilgan bo'lishi mumkin bo'lsa, ish sizga qoldiriladi va sababi ko'rsatiladi. AI ishlamasa, 30 daqiqadan keyin o'zi qayta urinadi. «AI bilan tekshirish» tugmasi endi 45 soniyadan ortiq kutmaydi va xato sababini aniq aytadi.",
      },
    ],
  },
  {
    id: "student-costumes-3d-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "Kostyumlar yangilandi",
    slides: [
      {
        art: "skins",
        title: "Xudilar, dubulg'alar va chug'irma",
        text: "Mushuk, asalari, pingvin, dinozavr va ajdar xudilari endi boshni o'rab turadi: yuz uchun oval teshik, quloqlar, asalarida mo'ylov va chiziqlar, pingvinda tumshuq bor. Kiber zirh va Temir robotda nurli vizor, Ritsarda tirqishli dubulg'a va pat bor. Xorazm palvoni haqiqiy jingalak chug'irma kiyadi.",
      },
    ],
    cta: { label: "Kostyumlarni ko'rish", href: "/profile" },
  },
  {
    id: "student-character-pro-3d-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "Personajlar professional 3D sifatda",
    slides: [
      {
        art: "character-hello",
        title: "Jonliroq yuz va soch",
        text: "Ko'zlar endi katta va yaltiroq: kiprik, qorachiq, yorug' aksi bor, qovoqlar yumshoq ochilib-yopiladi, qosh va og'iz kayfiyatga qarab o'zgaradi. Soch qatlam-qatlam tutamlardan iborat. Teri, mato, jinsi va charm haqiqiy materialdek ko'rinadi, kiyimda burmalar bor.",
      },
      {
        art: "character-shop",
        title: "Do'kon buyumlari qayta ishlandi",
        text: "Chust naqshli do'ppi, chokli kepka, ritsar dubulg'asi, oltin toj, qilich, kubok, dutor, noutbuk, farishta va ajdar qanotlari, ryukzak, reaktiv ranets va hamrohlar yangidan modellashtirildi. Personajlar ham avvalgidan 2 baravar tez yuklanadi.",
      },
    ],
    cta: { label: "Personajimni ko'rish", href: "/profile" },
  },
  {
    id: "mentor-character-pro-3d-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Personajlar: professional 3D sifat",
    slides: [
      {
        art: "character-shop",
        title: "Model va buyumlar qayta ishlandi",
        text: "Yuz (bosh yuzasiga yopishgan ko'zlar, qovoq, kiprik, qosh), qatlamli soch, burmali kiyim, mato, jinsi va charm materiallari, yangi yorug'lik va soyalar. Do'kon buyumlari qayta modellashtirildi: do'ppi, kepka, dubulg'a, toj, qilich, kubok, qanotlar, hamrohlar. Sprite tayyorlash 2 baravar tezlashdi. Narxlar va qoidalar o'zgarmagan.",
      },
    ],
  },
  {
    id: "student-news-in-chat-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangi",
    title: "Yangiliklar endi chatda ham",
    slides: [
      {
        art: "emoji",
        emoji: "📢",
        title: "Hech narsani o'tkazib yubormaysiz",
        text: "Platformaga har yangi imkoniyat qo'shilganda, e'lon «Umumiy chat»ga ham rasm va matn bilan tushadi. Unga reaksiya bosishingiz va do'stlaringiz bilan muhokama qilishingiz mumkin.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-arena-ally-markers-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "Kiber arena: yiqilgan sheriklar ko'rinib turadi",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "Sherigingizni tez toping",
        text: "Jamoaviy jangda yiqilgan (🩹) yoki tiriltirsa bo'ladigan (💀) sherigingiz ekran chetida ismi va masofasi bilan ko'rsatiladi. Eng yaqinigacha yashil yo'l chiziladi, kichik xaritada esa miltillovchi xoch bilan belgilanadi.",
      },
    ],
  },
  {
    id: "mentor-news-and-arena-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangi",
    title: "E'lonlar chatda, arenada sherik ko'rsatkichi",
    slides: [
      {
        art: "emoji",
        emoji: "📢",
        title: "Yangiliklar «Umumiy chat»ga ham tushadi",
        text: "O'quvchilar uchun har bir «Yangilik» e'loni deploydan keyin avtomatik ravishda «Umumiy chat»ga IT Xiva nomidan rasm va matnli karta bo'lib tushadi (har biri bir marta). Chat xabarlari kabi 7 kundan keyin o'chadi.",
      },
      {
        art: "emoji",
        emoji: "🩹",
        title: "Kiber arena: yiqilgan sheriklar",
        text: "Jamoaviy jangda yiqilgan yoki tiriltirsa bo'ladigan sheriklar ekran chetida ismi va masofasi bilan ko'rsatiladi, eng yaqinigacha yo'l chiziladi, xaritada belgilanadi.",
      },
    ],
  },
  {
    id: "student-arena-regen-2026-11-28",
    date: "2026-11-28",
    audience: "student",
    badge: "Yangilandi",
    title: "Kiber arena: jon tezroq tiklanadi",
    slides: [
      {
        art: "emoji",
        emoji: "💚",
        title: "Har soniyada +5 HP",
        text: "O'q tegmay 3 soniya o'tsa, joningiz har soniyada 5 HP dan o'zi tiklanadi — 80 HP gacha. Undan yuqorisi faqat ❤ sovg'asi bilan. Yiqilganda va o'yindan chiqqanda tiklanmaydi.",
      },
    ],
  },
  {
    id: "mentor-arena-regen-2026-11-28",
    date: "2026-11-28",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Kiber arena: HP tiklanishi",
    slides: [
      {
        art: "emoji",
        emoji: "💚",
        title: "+5 HP / soniya, 80% gacha",
        text: "Oxirgi zarardan 3 soniya o'tgach HP har soniyada 5 tadan o'zi tiklanadi, 80 gacha (avval: har 3 soniyada +1, 100 gacha). Yiqilgan va chiqib ketgan o'yinchiga ta'sir qilmaydi.",
      },
    ],
  },
  {
    id: "student-premium-chat-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangi",
    title: "IT Xiva Premium, GIF'lar va stikerlar!",
    slides: [
      {
        art: "emoji",
        emoji: "👑",
        title: "IT Xiva Premium — 150 coin / oy",
        text: "Chatda animatsiyali stikerlar va katta jonli emoji, ismingiz 8 xil chiroyli shriftda, o'zingiz tanlagan premium belgi va rangli xabarlar. Menyudagi «IT Xiva Premium» bo'limida oling va uslubni tanlang.",
      },
      {
        art: "emoji",
        emoji: "🎞️",
        title: "GIF va mashhur stikerlar — hammaga",
        text: "Chatda 😊 tugmasini bosing: 🔥 Mashhur (hamma eng ko'p yuborganlari), 🎞️ GIF — personajingiz «Salom!», «Ura!», «Ketdik!» deydi. «:» yozsangiz stikerlar, «:kul» yozsangiz mos emoji chiqadi. O'chirilgan xabar endi izsiz yo'qoladi.",
      },
    ],
    cta: { label: "Premiumni ko'rish", href: "/premium" },
  },
  {
    id: "mentor-premium-chat-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Yangi",
    title: "Chat: Premium, GIF'lar, emoji takliflari",
    slides: [
      {
        art: "emoji",
        emoji: "💬",
        title: "O'quvchilar uchun yangi imkoniyatlar",
        text: "IT Xiva Premium (150 coin / 30 kun, coin daftariga «IT Xiva Premium» yozuvi bilan yechiladi): animatsiyali stikerlar, chiroyli ism, belgi, rangli xabarlar. Hammaga: o'z GIF to'plamimiz (tashqi saytlarsiz, xavfsiz), mashhur stikerlar, «:» bilan emoji takliflari. O'chirilgan xabar chatda izsiz yo'qoladi (ustoz o'chirgani audit jurnalida qoladi).",
      },
    ],
  },
  {
    id: "student-3d-everywhere-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangi",
    title: "3D personajingiz endi hamma joyda",
    slides: [
      {
        art: "character-games",
        title: "O'yinlarda, reytingda, do'konda — bir xil 3D",
        text: "Yashil zona, Kiber jang, jonli o'yin maydonlari, podium, kutish zali va do'kondagi personaj endi o'sha 3D personajingiz: yuguradi, quvonadi, xafa bo'ladi, o'ylaydi. Birinchi marta ochilganda bir lahza oddiy rasm ko'rinadi — 3D tayyor bo'lgach almashadi.",
      },
    ],
  },
  {
    id: "mentor-3d-everywhere-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Yangilandi",
    title: "O'quvchilar personaji barcha o'yinlarda 3D",
    slides: [
      {
        art: "emoji",
        emoji: "🧸",
        title: "Bir xil 3D personaj — hamma ekranda",
        text: "Har o'quvchining 3D personaji bir marta (fon rejimida) kadrlarga tayyorlanadi va proyektor, telefon, reyting va do'konda ishlatiladi. Kuchsiz qurilmada WebGL bo'lmasa — avvalgi rasm ko'rinadi. O'yin qoidalari va mukofotlar o'zgarmadi.",
      },
    ],
  },
  {
    id: "student-3d-character-v2-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangi",
    title: "Personajingiz endi haqiqiy 3D!",
    slides: [
      {
        art: "character-hello",
        title: "Yangi 3D personaj profilingizda",
        text: "Katta yaltiroq ko'zlar (pirpiratadi va kursoringizga qaraydi), jonli soch tutamlari, mato kiyim, charm botinkalar va yumshoq yorug'lik. Personaj nafas oladi, atrofga qaraydi; bosing — quvonadi yoki sakraydi, sudrang — aylanadi. Keyingi yangilanishlarda xuddi shu 3D personaj o'yinlarga ham ko'chadi.",
      },
    ],
    cta: { label: "3D personajimni ko'rish", href: "/profile?tab=character" },
  },
  {
    id: "mentor-team-cyber-arena-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber arena endi jamoaviy ham bo'ladi",
    slides: [
      {
        art: "emoji",
        emoji: "🤝",
        title: "Jang turi: hamma alohida yoki jamoaviy",
        text: "«Kiber arena» rejimini yaratishda «Jamoaviy»ni tanlang va jamoalar sonini (2–4) belgilang. O'quvchilar qo'shilganda jamoalarga teng bo'linadi, har 3 savoldan keyingi janglar va final jang jamoa jamoaga qarshi o'tadi: jamoadoshga o'q tegmaydi, yiqilganni qutqarish mumkin, g'olib jamoaning har a'zosi +400 ochko oladi.",
      },
    ],
  },
  {
    id: "student-team-cyber-arena-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangi",
    title: "Kiber arena: jamoa bo'lib jang qiling!",
    slides: [
      {
        art: "emoji",
        emoji: "🤝",
        title: "Jamoadoshlar bilan birga",
        text: "Endi Kiber arena jamoaviy ham bo'ladi: kutish zalida jamoangiz ko'rinadi, jangda jamoadoshga o'q tegmaydi, yiqilgan do'stingiz yoniga borib uni qutqaring. Oxirgi qolgan jamoa g'olib!",
      },
    ],
  },
  {
    id: "student-lobby-redesign-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangilandi",
    title: "Kutish zali tartibga keldi",
    slides: [
      {
        art: "emotes",
        title: "«Siz o'yindasiz!» — hammasi joyida",
        text: "Tepada holat va jamoangiz (jamoaviy o'yinlarda rangli belgi bilan), o'rtada personajingiz va harakatlar g'ildiragi, pastda tablar: Qo'shnilar, Kuchaytirgichlar va Harakatlar do'koni. Uzun ro'yxat endi yo'q.",
      },
    ],
  },
  {
    id: "mentor-team-adventure-teams-fix-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Tuzatildi",
    title: "Jamoaviy o'yinlarda jamoalar va jamoaviy Kiber jang",
    slides: [
      {
        art: "emoji",
        emoji: "🤝",
        title: "Arqon tortish, Qal'a qamali, Penalti jangi, Orol xazinasi",
        text: "Kutish zalida o'quvchilar proyektorda endi jamoalar bo'yicha ko'rinadi. Oxiridagi Kiber jangni ham «Jamoaviy» qilib tanlash mumkin: jamoadoshlar birga jang qiladi, bir-biriga o'q tegmaydi. Bu sozlama yangi yaratilgan o'yinlarda ishlaydi.",
      },
    ],
  },
  {
    id: "student-arena-polish-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangilandi",
    title: "Kiber jang: personajingiz endi jangda jonli",
    slides: [
      {
        art: "games",
        title: "Yuguradi, otadi, quvonadi",
        text: "Kiber jangda personajingiz yugurganda oyoq-qo'llari harakatlanadi, o'q tekkanda titraydi, yiqilsa yotib qoladi, qutqarilsa sakrab turadi. Raqibni yiqitsangiz — konfetti va «Zo'r!» yozuvi! Sovg'alar, devorlar va butalar ham yangi ko'rinishda. 🔊 tugmasi bilan ovozni o'chirish mumkin.",
      },
    ],
  },
  {
    id: "mentor-arena-polish-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Kiber jang: yangi grafika, qoidalar o'zgarmadi",
    slides: [
      {
        art: "emoji",
        emoji: "🎨",
        title: "Proyektor va telefonda jonli personajlar",
        text: "O'quvchilarning personajlari jangda to'liq animatsiyali: yugurish, zarba olish, yiqilish va qutqarilish, yiqitgandan keyin quvonish. Proyektorda ham shunday ko'rinadi. HP, o'q, tezlik, zona va coin mukofotlari o'zgarmadi.",
      },
    ],
  },
  {
    id: "student-zone-polish-skins-2026-11-27",
    date: "2026-11-27",
    audience: "student",
    badge: "Yangi",
    title: "Yashil zona yangilandi + 4 ta yangi kostyum",
    slides: [
      {
        art: "games",
        title: "Personajingiz endi jonli harakat qiladi",
        text: "Yashil zonada personajingiz yuguradi, oyoq-qo'llari qimirlaydi, joy olsa sakrab quvonadi, tok ursa titraydi, o'chsa yiqiladi. Yulduz, zona va tuzoqlar ham yangi ko'rinishda. 🔊 tugmasi bilan ovozni o'chirib qo'yishingiz mumkin.",
      },
      {
        art: "skins",
        title: "Yangi kostyumlar: oddiydan afsonaviygacha",
        text: "⚽ Futbolchi (Oddiy), 🎶 Dutor ustasi (Noyob), 🏯 Ichan qal'a qo'riqchisi (Epik) va 💪 Xorazm palvoni (Afsonaviy) — oltin aura va palvon pozasi bilan! Personaj sahifasida har buyumning darajasi rangli ramkada ko'rinadi.",
      },
    ],
    cta: { label: "Personajimni bezash", href: "/profile?tab=character" },
  },
  {
    id: "mentor-zone-polish-2026-11-27",
    date: "2026-11-27",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Yashil zona: yangi grafika, qoidalar o'zgarmadi",
    slides: [
      {
        art: "emoji",
        emoji: "🎨",
        title: "Proyektor va telefonda yangi ko'rinish",
        text: "O'quvchilarning personajlari endi to'liq animatsiyali: yugurish, quvonish, tok urishi, yiqilish. Natijalar ro'yxatida personaj boshi ko'rinadi. O'yin qoidalari, ochko va coin mukofotlari o'zgarmadi. Do'konda 4 ta yangi kostyum (40, 80, 130 va 200 coin) va buyumlar uchun daraja ramkalari qo'shildi.",
      },
    ],
  },
  {
    id: "student-team-adventures-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "4 ta yangi jamoaviy o'yin!",
    slides: [
      {
        art: "emoji",
        emoji: "🪢",
        title: "Arqon tortish va Penalti jangi",
        text: "🪢 Ikki jamoa bitta arqonni tortadi — personajingiz ham tortadi! ⚽ Penalti: burchakni tanlab zarba bering, raqib qayerni qo'riqlashini taxmin qiling.",
      },
      {
        art: "emoji",
        emoji: "🏰",
        title: "Qal'a qamali va Orol xazinasi",
        text: "🏰 Qal'angizni ta'mirlang, qalqon qo'ying yoki raqib qal'asiga hujum qiling. 🏝️ Jamoa bilan orolni kezing: palma oldinga otadi, timsohdan kompas saqlaydi, xazina — birinchi yetganniki!",
      },
    ],
  },
  {
    id: "mentor-team-adventures-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Yangi",
    title: "4 ta yangi jamoaviy rejim",
    slides: [
      {
        art: "emoji",
        emoji: "🧩",
        title: "Arqon tortish, Qal'a qamali, Penalti jangi, Orol xazinasi",
        text: "Jonli o'yin turlariga qo'shildi. O'quvchilar avtomatik jamoalarga bo'linadi (arqon va penalti — 2 jamoa, qal'a va orol — 2–4). Har savoldan keyin telefonda taktika tanlanadi, proyektorda personajlar harakat qiladi. G'olib jamoa o'yin holati bo'yicha (arqon g'alabalari, qal'a HP, gollar, xazinaga yetish) aniqlanadi.",
      },
    ],
  },
  {
    id: "student-arena-maps-wild-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "Kiber jang: 4 ta yangi xarita",
    slides: [
      {
        art: "emoji",
        emoji: "🌋",
        title: "«Yovvoyi dunyolar» to'plami",
        text: "🌋 Vulqon oroli, 🏜️ Cho'l qal'asi, 🐠 Marjon rif va 🏭 Robot zavodi! Ovoz berishda avval to'plamni (Klassik olamlar yoki Yovvoyi dunyolar), keyin xaritani tanlang.",
      },
    ],
  },
  {
    id: "mentor-arena-maps-wild-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber jang: 8 ta xarita, 2 to'plam",
    slides: [
      {
        art: "emoji",
        emoji: "🗺️",
        title: "Yangi xaritalar va ixcham ovoz ekrani",
        text: "«Yovvoyi dunyolar» to'plamida 4 ta yangi xarita (vulqon, cho'l qal'asi, marjon rif, robot zavodi). Proyektorda ikkala to'plam ekranga sig'adi; o'quvchilar telefonda avval to'plamni, keyin xaritani tanlaydi. Ovoz berish 15 soniya.",
      },
    ],
  },
  {
    id: "mentor-team-podium-fix-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Tuzatildi",
    title: "Jamoaviy shohsupa sirini saqlaydi",
    slides: [
      {
        art: "emoji",
        emoji: "🏆",
        title: "G'olib oldindan bilinmaydi",
        text: "Jamoaviy o'yin oxirida shohsupa ustunlari e'londan oldin jamoa rangida (qizil, sariq, yashil…) ko'rinib, g'olib bilinib qolardi. Endi ustun o'rin rangida turadi, jamoa rangi faqat e'lon qilinganda chiqadi.",
      },
    ],
  },
  {
    id: "student-arena-revive-5s-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangilandi",
    title: "Qutqarish — 5 soniya",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "F ni 5 soniya bosib turing",
        text: "Yiqilgan yoki o'lgan (30 soniya ichida) jamoadosh yonida F ni (telefonda 🩹 tugmasini) 5 soniya bosib turing. Yiqilgan — 50 HP, o'lgan — 30 HP bilan qaytadi.",
      },
    ],
  },
  {
    id: "student-arena-revive-dead-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "O'lgan jamoadoshni ham tiriltiring",
    slides: [
      {
        art: "emoji",
        emoji: "🩹",
        title: "30 soniya ichida — F",
        text: "Jamoadosh o'lib qolsa ham, 30 soniya ichida yoniga borib F ni (telefonda 🩹 tugmasini) 5 soniya bosib tursangiz — 30 HP bilan qaytadi. Yiqilgan jamoadosh esa avvalgidek 3 soniyada 50 HP bilan turadi.",
      },
    ],
  },
  {
    id: "student-arena-regen-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "Kiber jang: HP o'zi tiklanadi",
    slides: [
      {
        art: "emoji",
        emoji: "💚",
        title: "Sekin tiklanish",
        text: "O'q yoki zona tegmasa, 5 soniyadan keyin HP har 3 soniyada +1 dan tiklanadi. Yashirinib nafas oling!",
      },
      {
        art: "emoji",
        emoji: "🩹",
        title: "Jamoadoshni qutqarish — F",
        text: "Jamoadosh yiqilsa ekranda xabar va chetda yashil 🩹 ko'rsatkich chiqadi. Yoniga boring va F ni (telefonda 🩹 tugmasini) 3 soniya bosib turing — u 50 HP bilan turadi.",
      },
    ],
  },
  {
    id: "student-live-mobile-text-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangilandi",
    title: "Telefonda savollar o'qishga qulay",
    slides: [
      {
        art: "emoji",
        emoji: "📱",
        title: "Katta va aniq matn",
        text: "Jonli o'yinda savol endi ekranning butun kengligida, o'qiladigan shriftda; variantlar mayda bo'lib ketmaydi. Kodli savollar esa kod shriftida chiqadi.",
      },
    ],
  },
  {
    id: "student-arena-90s-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangilandi",
    title: "Kiber jang endi 90 soniya",
    slides: [
      {
        art: "emoji",
        emoji: "⏱️",
        title: "Ko'proq vaqt",
        text: "Savollar orasidagi Kiber jang 45 emas, 90 soniya davom etadi — sovg'a yig'ish, jamoadoshni qutqarish va zona torayishidan qochishga vaqt yetadi.",
      },
    ],
  },
  {
    id: "mentor-arena-90s-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Kiber jang: 90 soniya",
    slides: [
      {
        art: "emoji",
        emoji: "⏱️",
        title: "Savollar orasidagi jang uzaytirildi",
        text: "Har 3 savoldan keyingi jang endi 90 soniya (avval 45). Oxirgi final jang avvalgidek 2 daqiqa.",
      },
    ],
  },
  {
    id: "student-minigames-combo-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "Mini o'yinlar qiziqroq bo'ldi",
    slides: [
      {
        art: "emoji",
        emoji: "🔥",
        title: "Kombo!",
        text: "Savolli mini o'yinlarda ketma-ket to'g'ri javob — 🔥 kombo: 3 tadan har javob ×2, 6 tadan ×3 ball. Xato qilsangiz kombo yonib ketadi. O'yin davomida nechanchi o'rinda ekaningiz ham ko'rinib turadi.",
      },
      {
        art: "emoji",
        emoji: "💻",
        title: "Ikki yangi o'yin",
        text: "«Kod natijasi» — Python kodi nima chiqarishini toping. «Tez yozish» — ekrandagi IT so'zini tez va xatosiz yozing!",
      },
    ],
  },
  {
    id: "mentor-minigames-combo-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Yangi",
    title: "Mini o'yinlar: kombo va 2 ta yangi o'yin",
    slides: [
      {
        art: "emoji",
        emoji: "🔥",
        title: "Kombo, «Kod natijasi», «Tez yozish»",
        text: "Savolli mini o'yinlarda ketma-ket to'g'ri javob kombo beradi (×2, ×3). Yangi: «Kod natijasi» (Python kodi nima chiqaradi — darslarga bog'liq) va «Tez yozish». O'quvchilar o'yin davomida o'z o'rnini ko'radi.",
      },
    ],
  },
  {
    id: "student-promo-2026-11-26",
    date: "2026-11-26",
    audience: "student",
    badge: "Yangi",
    title: "Bosh sahifada e'loningiz",
    slides: [
      {
        art: "emoji",
        emoji: "📣",
        title: "Loyihangizni hammaga ko'rsating",
        text: "Do'konda \"Bosh sahifada e'lon\": o'zingiz, loyihangiz yoki e'loningiz haqida kartochka yarating — u hammaning bosh sahifasida chiqadi. Kuniga 150 coin, 1–3 kun. Ustoz tasdiqlagach chiqadi; rad etilsa coin qaytadi.",
      },
    ],
    cta: { label: "Do'konni ochish", href: "/shop#promo" },
  },
  {
    id: "mentor-promo-2026-11-26",
    date: "2026-11-26",
    audience: "mentor",
    badge: "Yangi",
    title: "O'quvchilar e'lonlari",
    slides: [
      {
        art: "emoji",
        emoji: "📣",
        title: "Coin evaziga bosh sahifada e'lon",
        text: "O'quvchilar do'kondan bosh sahifaga e'lon (o'zi, loyihasi) joylay oladi. Do'kon → \"Bosh sahifa e'lonlari\" bo'limida tasdiqlang yoki sabab bilan rad eting (coin qaytadi). Bir vaqtda 3 tagacha chiqadi, ko'rinib turganini ham olib tashlash mumkin.",
      },
    ],
    cta: { label: "E'lonlarni ko'rish", href: "/mentor/shop/promos" },
  },
  {
    id: "mentor-home-redesign-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangilandi",
    title: "Yangi bosh sahifa",
    slides: [
      {
        art: "emoji",
        emoji: "🧭",
        title: "Kun bir qarashda",
        text: "Bugungi darslar mavzusi va davomat holati bilan, \"Bajarish kerak\" navbati (vazifa, imtihon, topshiriq, buyurtma), 7 kunlik davomat trendi, ketma-ket darsni qoldirganlar va ertangi darslar. Telegram statistikasi endi Hisobotlar bo'limida.",
      },
    ],
  },
  {
    id: "student-arena-knockdown-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Jamoaviy jang: yiqilish va qutqarish",
    slides: [
      {
        art: "emoji",
        emoji: "🩸",
        title: "HP 10 da yiqilasiz",
        text: "Jamoaviy jangda HP 10 ga tushsa — o'lmaysiz, yiqilasiz: sekin sudralasiz, ota olmaysiz, HP har soniyada kamayadi. 10 soniyada qutqarilmasangiz — chiqasiz.",
      },
      {
        art: "emoji",
        emoji: "🩹",
        title: "Jamoadoshni qutqaring",
        text: "Yiqilgan jamoadosh yoniga boring va F ni (telefonda 🩹) 3 soniya bosib turing — u 50 HP bilan turadi. Butun jamoa yiqilsa — hammasi chiqadi, shuning uchun bir-biringizni himoya qiling!",
      },
    ],
  },
  {
    id: "student-arena-hp-revive-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Kiber jang: 100 HP va tiriltirish",
    slides: [
      {
        art: "emoji",
        emoji: "💚",
        title: "Endi jon emas — 100 HP",
        text: "Chap yuqorida sog'liq polosasi: 0 dan 100 gacha. Har o'q 16–20 HP oladi (ko'p to'g'ri javob — kuchliroq lazer), ❤ sovg'asi +30 HP. HP'ingizni faqat o'zingiz ko'rasiz!",
      },
      {
        art: "emoji",
        emoji: "🩹",
        title: "Jamoadoshni tiriltiring",
        text: "Jamoaviy jangda yiqilgan jamoadosh yoniga boring va F ni (telefonda 🩹 tugmasini) 3 soniya bosib turing — u 40 HP bilan turadi. O'q tegsa, qaytadan boshlanadi. Har kimni ko'pi bilan 2 marta.",
      },
    ],
  },
  {
    id: "mentor-arena-hp-revive-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber jang: 100 HP va tiriltirish",
    slides: [
      {
        art: "emoji",
        emoji: "💚",
        title: "HP va tiriltirish",
        text: "O'yinchilarda endi 100 HP (o'q 16–20, zona 10, ❤ +30). Har o'quvchi faqat o'z HP'ini ko'radi; katta ekranda hammaniki ko'rinadi. Jamoaviy jangda yiqilgan jamoadoshni 3 soniyada tiriltirish mumkin (40 HP, ko'pi bilan 2 marta).",
      },
    ],
  },
  {
    id: "student-chat-mentions-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Chatda @belgilash va Telegram xabarlari",
    slides: [
      {
        art: "emoji",
        emoji: "📣",
        title: "@ bilan belgilang",
        text: "Xabarga @ yozing va ro'yxatdan odamni tanlang — u albatta ko'radi. Sizni belgilashsa, shaxsiy xabar yozishsa yoki xabaringizga javob berishsa — Telegram botga xabar keladi.",
      },
      {
        art: "emoji",
        emoji: "😀",
        title: "Stiker matn bilan",
        text: "Matn yozib turib 😀 dan stiker tanlasangiz — u xabarga qo'shiladi. Faqat stiker yoki 1–3 ta emoji yuborsangiz — katta bo'lib ko'rinadi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-mentions-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangi",
    title: "Chatda @belgilash",
    slides: [
      {
        art: "emoji",
        emoji: "📣",
        title: "O'quvchini @ bilan belgilang",
        text: "Guruh yoki umumiy chatda @ yozib o'quvchini tanlang — unga Telegram va push orqali xabar boradi. Guruhdagi oddiy xabarlar Telegramga yuborilmaydi (faqat shaxsiy xabar, belgilash va javob). Chat sahifasi endi butun ekranni egallaydi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-arena-zone-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Kiber jang: toraluvchi zona",
    slides: [
      {
        art: "emoji",
        emoji: "🌀",
        title: "Xavfsiz doira torayadi",
        text: "Jang davomida binafsha \"bo'ron\" chekkadan yaqinlashadi va xavfsiz doira bosqichma-bosqich kichrayadi. Oq punktir — keyingi doira: oldindan o'sha tomonga yuring!",
      },
      {
        art: "emoji",
        emoji: "⚠️",
        title: "Tashqarida qolmang",
        text: "Doiradan tashqarida har 2,5 soniyada 1 ❤ ketadi — qalqon ham himoya qilmaydi. Ko'rsatkich xavfsiz tomonni ko'rsatadi. Endi chekkada yashirinib vaqt o'tkazib bo'lmaydi!",
      },
    ],
  },
  {
    id: "mentor-arena-zone-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangi",
    title: "Kiber jang: toraluvchi zona",
    slides: [
      {
        art: "emoji",
        emoji: "🌀",
        title: "O'yinchilar oxirida bir joyda to'planadi",
        text: "Jangning 20% dan keyin xavfsiz doira 3 bosqichda torayadi (oxirgi ~10% da kichik doira). Tashqarida har 2,5 s da 1 jon ketadi; zona yiqitganlar lentada \"⚡ Zona\" deb ko'rinadi. Katta ekranda ham zona chiziladi.",
      },
    ],
  },
  {
    id: "student-chat-plus-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Chat yangilandi: ovoz, rasm, stiker va bildirishnomalar",
    slides: [
      {
        art: "emoji",
        emoji: "📨",
        title: "Xabarlar endi pastda",
        text: "O'ng pastdagi \"Xabarlar\" tugmasini bosing — chat istalgan sahifada ochiladi, keyin yana yig'ib qo'yasiz. O'qilmaganlar soni tugmada ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🎤",
        title: "Ovozli xabar, rasm va stikerlar",
        text: "Mikrofon tugmasi — 2 daqiqagacha ovozli xabar. 🖼 tugmasi yoki rasmni tashlash — rasm yuborish. 😀 — stikerlar. Havolalar bosiladigan bo'ladi.",
      },
      {
        art: "emoji",
        emoji: "❤️",
        title: "Javob va reaksiya",
        text: "Xabarni ikki marta bosing — ❤️. O'ng tugma (telefonda uzoq bosish): javob berish, reaksiya, nusxa olish, kim o'qiganini ko'rish. ✓ — yuborildi, ✓✓ — o'qildi. Kim yozayotgani ham ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🔔",
        title: "Bildirishnomalar",
        text: "Chatdagi \"yoqish\" tugmasini bosing — sayt yopiq bo'lsa ham yangi xabar telefoningizga keladi. Kerak bo'lmasa, suhbat tepasidagi 🔔 bilan ovozsiz qiling.",
      },
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Xavfsizlik",
        text: "Guruhingizga admin tayinlang yoki \"faqat adminlar yozadi\" rejimini yoqing. Bezovta qilgan odamni bloklang, yomon xabar ustidan ustozga shikoyat qiling.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-plus-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangi",
    title: "Chat: ovoz, rasm, push-bildirishnoma va shikoyatlar",
    slides: [
      {
        art: "emoji",
        emoji: "📨",
        title: "Pastki \"Xabarlar\" paneli",
        text: "Chat istalgan sahifada o'ng pastdan ochiladi va yig'iladi. Ovozli xabar, rasm (avtomatik kichraytiriladi), stiker, javob, reaksiya, ✓/✓✓ va \"yozmoqda\" qo'shildi. Ovoz va rasmlar ham 7 kunda o'chadi.",
      },
      {
        art: "emoji",
        emoji: "🚩",
        title: "Shikoyatlar va moderatsiya",
        text: "O'quvchi xabar ustidan shikoyat qilsa — Telegramga keladi va amallar tarixiga yoziladi. O'ng tugma menyusidan xabarni o'chirish yoki o'quvchiga 1 soat/1 kun yozishni taqiqlash mumkin; istalgan o'quvchilar guruhini o'chira olasiz.",
      },
      {
        art: "emoji",
        emoji: "🔔",
        title: "Push-bildirishnomalar",
        text: "Shaxsiy xabar, guruh xabari yoki sizga berilgan javob sayt yopiq bo'lsa ham telefonga keladi (chatdagi \"yoqish\" tugmasi). Keraksiz suhbatni 🔔 bilan ovozsiz qiling.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "student-chat-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Yangi",
    title: "Chat: sinfdoshlar bilan yozishing",
    slides: [
      {
        art: "emoji",
        emoji: "💬",
        title: "Umumiy, guruh va shaxsiy chat",
        text: "Menyuda yangi \"Chat\" bo'limi: umumiy chat (hamma o'quvchilar va ustozlar), o'z guruhingiz chati va shaxsiy xabarlar (\"Yangi xabar\" → ismni qidiring). \"Guruh yaratish\" bilan o'zingiz guruh ochib, do'stlaringizni qo'shishingiz mumkin — masalan, loyiha jamoasi uchun.",
      },
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Qoidalar",
        text: "Xabarlar 7 kundan keyin avtomatik o'chadi. Xavfsizlik uchun ustozlar barcha suhbatlarni ko'ra oladi, qo'pol xabarni o'chirib, yozishni vaqtincha taqiqlashi mumkin. Odobli bo'ling va hech qachon parol, SMS-kod yoki shaxsiy ma'lumot yubormang!",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-chat-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Yangi",
    title: "Chat va moderatsiya",
    slides: [
      {
        art: "emoji",
        emoji: "💬",
        title: "Umumiy, o'quv guruhlari, o'quvchilar guruhlari, shaxsiy xabarlar",
        text: "\"Chat\" bo'limida: umumiy chat, har bir o'quv guruhining chati (avtomatik), siz va o'quvchilar yaratgan guruhlar, shaxsiy xabarlar. O'quvchilar o'zi guruh yaratib, a'zo qo'sha oladi (guruh egasi qo'shadi/chiqaradi). Xabarlar 7 kundan keyin avtomatik o'chadi.",
      },
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Kuzatuv",
        text: "\"Kuzatuv\" tabida o'quvchilar guruhlari va shaxsiy xabarlarini ko'rasiz (siz a'zo bo'lmasangiz — faqat o'qish). O'quvchi xabari yonidagi qalqon belgisi: xabarni o'chirish yoki 1 soat / 1 kun yozishni taqiqlash. O'chirilgan xabarlar amallar tarixiga yoziladi.",
      },
    ],
    cta: { label: "Chatni ochish", href: "/chat" },
  },
  {
    id: "mentor-auto-publish-2026-11-25",
    date: "2026-11-25",
    audience: "mentor",
    badge: "Darslar",
    title: "Kun darsi o'zi nashr bo'ladi",
    slides: [
      {
        art: "emoji",
        emoji: "📅",
        title: "Dars boshlanishida — vazifa va testi bilan",
        text: "Dars sanasi bugun bo'lgan qoralama dars guruh jadvalidagi dars boshlanish vaqtida o'zi nashr bo'ladi: uyga vazifasi (muddati kamida bir hafta) va testi ham ochiladi, o'quvchilarga Telegram xabar boradi. Har bir dars bir marta — keyin qoralamaga olsangiz, qayta ochilmaydi. Jonli o'yin yaratishda endi sukut bo'yicha \"Barcha testlardan aralash\" tanlangan (faqat nashr qilingan darslar testlari).",
      },
    ],
  },
  {
    id: "student-auto-publish-2026-11-25",
    date: "2026-11-25",
    audience: "student",
    badge: "Darslar",
    title: "Dars o'z vaqtida ochiladi",
    slides: [
      {
        art: "emoji",
        emoji: "📚",
        title: "Konspekt, vazifa va test — dars boshlanishida",
        text: "Har bir dars o'z kunida, dars boshlanishi bilan ochiladi: konspekt (PDF), uyga vazifa va 20 savollik test. Telegram botga ham xabar keladi. Konspektni darsdan keyin qayta o'qib, keyin vazifani bajaring.",
      },
    ],
  },
  {
    id: "mentor-live-sound-menu-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "Ovoz sozlamalari bir joyda",
    slides: [
      {
        art: "emoji",
        emoji: "🎚️",
        title: "Musiqa balandligi va suhbat tugmalari",
        text: "O'yin ekranining tepasida: 🎙 mikrofon, 🎧 suhbat va 👥 \"Hammani o'chirish\" bitta guruhda. ⚙ tugmasida hamma ovoz sozlamalari: kuy tanlash, musiqa balandligi, effekt ovozlari, suhbat balandligi va mikrofon kuchi. Kim gapirayotgani ekran tepasida suzib chiqadi. Test paytida ham o'quvchilar gapirsa — siz eshitasiz, ular esa bir-birini eshitmaydi. G'oliblar e'lon qilingach ham suhbat 15 daqiqa davom etadi.",
      },
    ],
  },
  {
    id: "student-live-voice-rules-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Ovozli suhbat",
    title: "Test paytida — faqat ustoz eshitadi",
    slides: [
      {
        art: "emoji",
        emoji: "🎙️",
        title: "Savol paytida va g'oliblar e'lonida",
        text: "Savolga javob bermaguningizcha hech kimni eshitmaysiz, gapirsangiz — sizni faqat ustoz eshitadi. Javob bergach — javob berganlar bilan gaplashasiz. O'yin tugab, g'oliblar e'lon qilinganda ham hamma bilan 15 daqiqa gaplasha olasiz.",
      },
    ],
  },
  {
    id: "student-live-voice-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Ovozli suhbat",
    title: "Jonli o'yinda endi gaplashish mumkin",
    slides: [
      {
        art: "character-games",
        title: "🎙 Mikrofon va 🎧 karnay tugmalari",
        text: "O'yinga qo'shilgach, tepada ovozli suhbat paneli chiqadi: mikrofonni yoqing va do'stlaringiz bilan gaplashing. Kim gapirayotgani tepada ismi va \"sakraydigan\" ovoz ustunchalari bilan ko'rinadi. Sozlama tugmasida karnay balandligi va mikrofon kuchini o'zgartirasiz.",
      },
      {
        art: "emoji",
        emoji: "🔒",
        title: "Savol paytida — avval javob",
        text: "Savol chiqqanda javob bermaguningizcha hech kimni eshitmaysiz, gapirsangiz — sizni faqat ustoz eshitadi. Javob bergach — javob berganlar bilan gaplashasiz; natija chiqqach (va g'oliblar e'lonida) yana hamma birga. Ustoz dars paytida hammaning mikrofonini o'chirib qo'yishi mumkin. Ovoz yozib olinmaydi va hech qayerda saqlanmaydi.",
      },
    ],
  },
  {
    id: "mentor-live-voice-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "O'yinda ovozli suhbat",
    slides: [
      {
        art: "character-games",
        title: "O'quvchilar o'yin davomida gaplashadi",
        text: "Jonli o'yinda (sizniki ham, o'quvchilarniki ham) ovozli suhbat bor: mikrofon, karnay va balandlik tugmalari, tepada kim gapirayotgani. Savol paytida javob bermagan o'quvchi hech kimni eshitmaydi, uning gapini faqat siz eshitasiz; javob berganlar bir-biri bilan gaplashadi, natija chiqqach (va g'oliblar e'lonida) hamma birga. Buni server majburlaydi. Ovoz yozilmaydi va saqlanmaydi.",
      },
      {
        art: "emoji",
        emoji: "🔇",
        title: "Dars paytida — \"Hammani o'chirish\"",
        text: "O'yin ekranidagi ovoz panelida \"Hammani o'chirish\" tugmasi bor: bosilsa, o'quvchilarning hech biri gapira olmaydi (eshitishadi). Yana bosilsa, mikrofonlar qaytadi. Siz ham mentor akkauntidan o'yin ekranida suhbatga qo'shilib, o'quvchilar bilan gaplasha olasiz (mikrofon tugmasi). Proyektordan o'quvchilar ovozi chiqmasin desangiz — karnay tugmasini o'chiring.",
      },
    ],
  },
  {
    id: "mentor-group-balance-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Guruhlar",
    title: "Guruh ro'yxatida — coin balansi",
    slides: [
      {
        art: "character-shop",
        title: "Hozir ishlatsa bo'ladigan coin",
        text: "Guruhlar bo'limidagi o'quvchilar ro'yxatida endi \"Balans\" ustuni: o'quvchining hozir do'konda ishlata oladigan coini (sarflangan va jarimalar ayirilgan). Ustun bo'yicha saralash ham balans bo'yicha ishlaydi. Jami ishlab topilgan coin o'quvchi profilida.",
      },
    ],
  },
  {
    id: "student-game-telegram-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Telegram",
    title: "O'quvchi o'yinlari endi botda e'lon qilinadi",
    slides: [
      {
        art: "character-games",
        title: "Do'stingiz o'yin ochdi — bot darhol xabar beradi",
        text: "Kimdir guruhingiz yoki butun sinfingiz (masalan, barcha 9-sinflar) uchun jonli o'yin ochsa, Telegram botga xabar keladi: kim ochgani, o'yin turi, nechta savol, g'oliblarga qancha coin berilishi va o'yin uchun qancha coin yig'ilgani. \"🎮 O'yinga qo'shilish\" tugmasini bosing — to'g'ri o'yinga kirasiz. Xabar kerak bo'lmasa, profilda \"Jonli o'yin\" bildirishnomasini o'chirib qo'yishingiz mumkin.",
      },
    ],
    cta: { label: "Telegram sozlamalari", href: "/profile" },
  },
  {
    id: "mentor-student-game-telegram-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Telegram",
    title: "O'quvchi o'yin ochsa — sizga xabar",
    slides: [
      {
        art: "character-games",
        title: "Bot o'quvchilarga ham, sizga ham yozadi",
        text: "O'quvchi jonli o'yin ochganda guruhi (yoki butun sinf uchun bo'lsa — shu sinfning barcha guruhlari) o'quvchilariga Telegram e'loni boradi: sovrinlar, coin yig'ish holati va \"O'yinga qo'shilish\" tugmasi. Sizga esa kim, qaysi tur, kimlar uchun ochgani va e'lon nechta o'quvchiga ketgani haqida xabar keladi — \"Kuzatish\" tugmasi bilan. Profildagi \"O'quvchi jonli o'yin ochdi\" sozlamasi bilan o'chirish mumkin.",
      },
    ],
  },
  {
    id: "student-new-minigames-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Yangi o'yinlar",
    title: "5 ta yangi mini-o'yin",
    slides: [
      {
        art: "games",
        title: "Har 3 savoldan keyin — yangi sinovlar",
        text: "Jonli o'yindagi qisqa o'yinlarga 5 ta yangisi qo'shildi: 🔍 Farqni top — bir xil belgilar orasidan boshqachasini toping; ⚖️ Qaysi katta? — ikki misoldan kattasini tanlang; 🔢 Keyingi son — qatordagi qonuniyatni toping; 🍎 Sanab ko'r — aralash belgilar ichida nechtaligini toping; ✅ Rost yoki yolg'on — IT haqidagi gaplar. Har to'g'ri javob +40 ochko, xato — 1,5 soniya pauza!",
      },
    ],
  },
  {
    id: "mentor-new-minigames-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Jonli o'yin",
    title: "5 ta yangi mini-o'yin",
    slides: [
      {
        art: "games",
        title: "Savollar orasidagi o'yinlar ko'paydi",
        text: "Har 3 savoldan keyingi qisqa o'yinlarga qo'shildi: Farqni top, Qaysi katta?, Keyingi son, Sanab ko'r va Rost yoki yolg'on (IT faktlari). Hammasi telefonda o'ynaladi, tez bosishga emas — diqqat va fikrlashga qurilgan; har to'g'ri javob 40 ochko. Bir o'yinda turlar takrorlanmaydi — endi 12 xil raund aylanadi.",
      },
    ],
  },
  {
    id: "student-xp-learning-only-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Muhim",
    title: "XP — faqat o'qish uchun",
    slides: [
      {
        art: "character-levels",
        title: "Darajangiz bilimingizni ko'rsatadi",
        text: "Endi XP (tajriba) faqat o'qish uchun beriladi: uyga vazifa, test va imtihon, darsga kelish va topshiriqlar. Platformaga kirish, ustoz bonusi, nishonlar va o'yin sovrinlari coin beradi, lekin XP bermaydi. Darajangizni ko'tarish uchun — darsga keling, testlarni yeching, vazifalarni topshiring!",
      },
    ],
  },
  {
    id: "mentor-xp-learning-only-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "XP faqat o'qish faoliyatidan",
    slides: [
      {
        art: "character-levels",
        title: "XP qoidasi o'zgardi",
        text: "XP endi faqat uyga vazifa, test/imtihon, darsga kelish va topshiriqlar uchun beriladi (coin miqdoriga teng). Kunlik kirish, ustoz bonusi, nishonlar va jonli o'yin sovrinlari faqat coin beradi. «Coin berish» oynasida XP sukut bo'yicha «XP bermaslik» — kerak bo'lsa, qo'lda tanlaysiz. Avval olingan XP o'zgarmadi.",
      },
    ],
  },
  {
    id: "student-games-grade-default-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Yangilik",
    title: "Butun sinf bilan o'ynang",
    slides: [
      {
        art: "emoji",
        emoji: "🏫",
        title: "Sinflarga umumiy o'yin — o'sha narxda",
        text: "O'yin ochganda endi sukut bo'yicha «8-sinflarga umumiy» (o'z sinfingiz) tanlangan bo'ladi: barcha parallel guruhlar qo'shila oladi va narxi guruh o'yini bilan bir xil — qo'shimcha coin yo'q. Faqat guruhingiz uchun kerak bo'lsa, «Guruhim»ni tanlang.",
      },
    ],
  },
  {
    id: "mentor-student-games-grade-default-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchi o'yini: sinfga umumiy — sukut bo'yicha",
    slides: [
      {
        art: "emoji",
        emoji: "🏫",
        title: "Sinfga umumiy, qo'shimcha narxsiz",
        text: "O'quvchi o'yin ochganda «N-sinflarga umumiy» birinchi turadi va sukut bo'yicha tanlangan. Butun sinf o'yini endi guruh o'yini bilan bir xil narxda — «qo'shimcha narx» sozlamasi olib tashlandi. «Butun sinf uchun ruxsat» o'chirilsa, faqat «Guruhim» qoladi.",
      },
    ],
  },
  {
    id: "student-games-min3-2026-11-23",
    date: "2026-11-23",
    audience: "student",
    badge: "Yangilik",
    title: "Jonli o'yin endi 3 kishidan",
    slides: [
      {
        art: "emoji",
        emoji: "👥",
        title: "Uch kishi yig'ilsa — boshlanadi",
        text: "O'zingiz ochgan jonli o'yin endi 5 emas, 3 ta o'yinchi qo'shilishi bilan boshlanadi. Ikki do'stingizni chaqiring — kutib o'tirmaysiz!",
      },
    ],
  },
  {
    id: "mentor-quiz-balanced-min3-2026-11-23",
    date: "2026-11-23",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Testlar tenglashtirildi, o'yin 3 kishidan",
    slides: [
      {
        art: "emoji",
        emoji: "⚖️",
        title: "385 ta savol tuzatildi",
        text: "To'g'ri javobi uzunligidan bilinib qolayotgan barcha test va imtihon savollarining variantlari bir xil uzunlik va uslubda qayta yozildi — to'g'ri javob ma'nosi o'zgarmadi. «AI bilan hammasini tuzatish» tugmasi olib tashlandi; yangi savollarda muammo bo'lsa, «Darslar» sahifasida ogohlantirish chiqadi, test muharririda «Variantlarni tenglashtirish» bor.",
      },
      {
        art: "emoji",
        emoji: "👥",
        title: "O'quvchi o'yini — kamida 3 kishi",
        text: "O'quvchilar ochgan jonli o'yin endi 3 ta o'yinchi bilan boshlanadi (avval 5). Kerak bo'lsa, «Jonli o'yin» sozlamalarida o'zgartirishingiz mumkin.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/mentor/lessons" },
  },
  {
    id: "anti-cheat-2026-11",
    date: "2026-11-21",
    audience: "student",
    badge: "Muhim",
    title: "Testlarda halol o'yin",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Endi har kim o'z bilimi bilan",
        text: "Test, imtihon va jonli o'yin paytida savollarni nusxalab, AI yoki kengaytmaga berib bo'lmaydi. Boshqa oyna yoki ilovaga o'tsangiz, screenshot olmoqchi bo'lsangiz — ekran xiralashadi va bu mentorga ko'rinadi. Ekranda ismingiz yozilgan suv belgisi turadi.",
      },
      {
        art: "emoji",
        emoji: "🔀",
        title: "Uzun javob — to'g'ri javob emas",
        text: "Variantlar endi bir xil uzunlikda va har kimga o'z tartibida chiqadi. Eng uzun variantni yoki «doim B»ni tanlash ishlamaydi — savolni o'qib, o'ylab javob bering. Uzun savollarda shrift o'zi kichrayadi, ekran buzilmaydi.",
      },
    ],
  },
  {
    id: "mentor-anti-cheat-2026-11",
    date: "2026-11-21",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Anti-cheat va AI bilan 20 ta savol",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Anti-cheat",
        text: "Test va jonli o'yinda savol va variantlar matn emas, rasm bo'lib chiziladi: nusxalab ham, AI kengaytmasi o'qiy olmaydi. Copy/paste, o'ng tugma, DevTools yopiq; boshqa oynaga o'tish va screenshot urinishida ekran xiralashadi. Inson ulgurmaydigan tezlikdagi (bot) javob tezlik balini olmaydi. Qaydlar: dars natijalarida test bali yonida ⚠️, «Jonli o'yin» sahifasida «Anti-cheat: so'nggi qaydlar». Eslatma: telefon screenshotini yoki boshqa qurilmadan suratga olishni brauzer to'liq taqiqlay olmaydi — suv belgisi kimniki ekanini ko'rsatadi.",
      },
      {
        art: "emoji",
        emoji: "⚖️",
        title: "To'g'ri javob uzunligidan bilinmaydi",
        text: "«AI bilan 20 ta savol» — mavzu bo'yicha 20 ta savol, variantlar bir xil uzunlik va uslubda; bilinib qolganlari avtomatik tenglashtiriladi. Muharrirda bunday savollar sariq belgilanadi va «Variantlarni tenglashtirish» tugmasi bor. Variantlar har o'quvchiga o'z tartibida chiqadi.",
      },
    ],
    cta: { label: "Darslarga o'tish", href: "/mentor/lessons" },
  },
  {
    id: "mentor-student-games-monitor-2026-11",
    date: "2026-11-21",
    audience: "mentor",
    badge: "Yaxshilandi",
    title: "O'quvchi o'yinlari kuzatuvi aniqroq",
    slides: [
      {
        art: "emoji",
        emoji: "🛰️",
        title: "Holat to'g'ri ko'rinadi, o'yin osilib qolmaydi",
        text: "«▶ Boshlash» bosilgach kuzatuvda «Boshlanmoqda…» chiqadi (avval adashtirib «O'yinchi kutilmoqda» yozilardi). Siz panelni ochib turganingizda o'yin o'zi oldinga yuradi — o'quvchilar telefonini yopib qo'ysa ham. Tashlab ketilgan o'quvchi o'yini endi 3 soat emas, 1 soatda yopiladi va guruhni band qilib turmaydi.",
      },
    ],
  },
  {
    id: "lobby-screen-throw-2026-11",
    date: "2026-11-21",
    audience: "student",
    badge: "Yangilik",
    title: "Endi to'g'ri ekranga otasiz!",
    slides: [
      {
        art: "emoji",
        emoji: "💥",
        title: "Ekranga urilib yopishadi",
        text: "Kutish zalida yoningizdagini boshingiz uzra yonboshlatib ko'tarasiz va to'g'ri ekranga otasiz: u yon tomoni bilan oynaga urilib yopishadi (oyna yoriladi!), pastga sirpanib tushadi va yugurib joyiga qaytadi. Otish tugamaguncha ikkalangiz ham boshqa tugmani bosa olmaysiz.",
      },
    ],
  },
  {
    id: "mentor-lobby-screen-throw-2026-11",
    date: "2026-11-21",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Kutish zali: ekranga otish",
    slides: [
      {
        art: "emoji",
        emoji: "💥",
        title: "Ko'tarib ekranga otish",
        text: "O'quvchi qo'shnisini boshi uzra yonboshlatib ko'taradi va to'g'ri ekranga otadi: personaj proyektorda (ortiqcha kattalashmasdan) yon tomoni bilan oynaga urilib yopishadi, pastga sirpanadi va yugurib joyiga qaytadi (~4 soniya). Otish davomida ikkala ishtirokchi boshqa otishda qatnasha olmaydi; har bir o'quvchi uchun 10 soniyalik oraliq avvalgidek.",
      },
    ],
  },
  {
    id: "emotes-natural-2026-11",
    date: "2026-11-21",
    audience: "student",
    badge: "Yangilik",
    title: "Harakatlar tabiiyroq bo'ldi",
    slides: [
      {
        art: "emotes",
        title: "Haqiqiy harakatlar",
        text: "«Qo'lini o'pib salom» — personaj kaftini labiga olib boradi va o'pichni uchiradi; «Salyut» — tirsak yonga, kaft qosh oldida; «Dab» — ikkala qo'l bir chiziqda, yuz tirsakka yashiringan. Qo'llar endi hamma harakatda yelkadan to'g'ri aylanadi.",
      },
    ],
    cta: { label: "Harakatlarni ko'rish", href: "/profile?tab=character" },
  },
  {
    id: "xp-rules-2026-11",
    date: "2026-11-21",
    audience: "student",
    badge: "Qoida",
    title: "XP va jarimalar yangilandi",
    slides: [
      {
        art: "emoji",
        emoji: "⚡",
        title: "Jarima endi XP olmaydi",
        text: "Darsni sababsiz qoldirsangiz yoki uyga vazifani topshirmasangiz — faqat coin olinadi, XP (tajriba) kamaymaydi. Avval jarima bilan olingan XP sizga qaytarildi! Uyga vazifa jarimasi endi har safar bir xil — 20 coin.",
      },
      {
        art: "emoji",
        emoji: "🎮",
        title: "Jonli o'yinda — faqat coin",
        text: "Jonli o'yinlarda g'olib bo'lsangiz yoki sovg'a qutisini ochsangiz faqat coin olasiz. XP esa o'qish uchun: darsga kelish, test, uyga vazifa va topshiriqlar.",
      },
    ],
  },
  {
    id: "mentor-xp-rules-2026-11",
    date: "2026-11-21",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "XP va coin qoidalari qayta ko'rib chiqildi",
    slides: [
      {
        art: "emoji",
        emoji: "⚖️",
        title: "XP — faqat o'qish uchun",
        text: "Jarimalar endi XP olmaydi (faqat coin); avval olingan XP o'quvchilarga avtomatik qaytarildi. Uyga vazifa jarimasi — har safar bir xil 20 coin; dars qoldirish — avvalgidek oy ichida 10 / 30 / 50 coin. Jonli o'yin sovrinlari, sovg'a qutilari va o'yindagi to'g'ri javoblar — faqat coin. Profil to'ldirish va Telegram ulash bonusi ham faqat coin. Davomat, test, vazifa, nishon va topshiriqlar XP beradi; siz qo'lda coin berganda XP ni o'zingiz belgilaysiz.",
      },
      {
        art: "emoji",
        emoji: "↩️",
        title: "Xato jarimani qaytarsangiz — sanoq ham qaytadi",
        text: "«Coin iqtisodi»da xato yozilgan jarimani bekor qilsangiz, u oy ichidagi jarima sanog'idan ham chiqadi: o'quvchining keyingi haqiqiy jarimasi birinchidek (−10) hisoblanadi. Avval qaytarilgan jarimalar ham to'g'rilandi. «Bekor qilish» ro'yxati endi sana bo'yicha — bugunga yaqini birinchi.",
      },
    ],
  },
  {
    id: "mentor-student-games-start-2026-11",
    date: "2026-11-21",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchilar o'yinini boshlash — sozlamalar",
    slides: [
      {
        art: "emoji",
        emoji: "▶️",
        title: "O'yinchilar soni va avtomatik boshlanish",
        text: "«Jonli o'yin» → «O'quvchilar yaratgan o'yinlar» → «Sozlamalar»da endi o'yin boshlanishi uchun kamida nechta o'yinchi kerakligini (sukutda 5) va tayyor o'yin necha daqiqa yangi o'yinchi kutib o'zi boshlanishini (sukutda 5) o'zgartirasiz. Kuzatuv ro'yxatida tayyor o'yin yonida «▶ Boshlash» tugmasi chiqadi.",
      },
    ],
    cta: { label: "Sozlash", href: "/mentor/live" },
  },
  {
    id: "student-games-min5-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Qoida",
    title: "O'quvchilar o'yini kamida 5 kishi bilan",
    slides: [
      {
        art: "emoji",
        emoji: "👥",
        title: "Kamida 5 o'yinchi",
        text: "O'zingiz ochgan jonli o'yin kamida 5 kishi qo'shilganda (va coin yig'ilgach) boshlanadi. Uni o'yin egasi yoki mentor boshlaydi; 5 daqiqa yangi o'yinchi qo'shilmasa — o'zi boshlanadi.",
      },
    ],
  },
  {
    id: "mentor-student-games-min5-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchilar o'yini: kamida 5 o'yinchi",
    slides: [
      {
        art: "emoji",
        emoji: "👥",
        title: "Boshlashni egasi yoki siz hal qilasiz",
        text: "O'quvchilar o'yini kamida 5 o'yinchi qo'shilmaguncha boshlanmaydi. Tayyor o'yinni o'yin egasi yoki siz (proyektordagi «Boshlash») boshlaysiz; 5 daqiqa yangi o'yinchi qo'shilmasa — o'zi boshlanadi. 20 daqiqada yig'ilmasa — bekor, coin qaytadi.",
      },
    ],
  },
  {
    id: "student-games-sale-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Skidka",
    title: "Jonli o'yinlar arzonlashdi!",
    slides: [
      {
        art: "emoji",
        emoji: "🏷️",
        title: "Har bir o'yin 5 coin arzon",
        text: "«Jonli o'yin» bo'limida o'yin ochish endi skidkada: har bir tur 5 coin arzon — masalan, klassik 15 emas, 10 coin. Mentor ba'zan bepul davr ham ochadi — o'shanda coin to'lamasdan o'yin ochib, o'zingiz boshlaysiz!",
      },
    ],
    cta: { label: "O'yin ochish", href: "/live" },
  },
  {
    id: "mentor-student-games-sale-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchilar o'yini: skidka va bepul davr",
    slides: [
      {
        art: "emoji",
        emoji: "🎁",
        title: "Skidka va bepul davr sizning qo'lingizda",
        text: "«Jonli o'yin» → «O'quvchilar yaratgan o'yinlar» → «Sozlamalar»: skidka (sukutda har o'yin 5 coin arzon, 0 — o'chiq) va bepul davr — boshlanish/tugash vaqtini belgilang yoki «1 soat», «Bugun kechgacha», «3 kun», «1 hafta» tugmalarini bosing. Bepul davrda o'quvchilar coin to'lamasdan o'yin ochadi va o'zi boshlaydi; bepul o'yinlarda sovrin sukut bo'yicha berilmaydi (xohlasangiz yoqasiz).",
      },
    ],
    cta: { label: "Sozlash", href: "/mentor/live" },
  },
  {
    id: "arena-shield-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Kiber arenada qalqon endi yaqqol ko'rinadi",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Oltin qalqon",
        text: "Kiber arenada qalqon olgan o'yinchi atrofida endi oltin-kamalaksimon nurli gardish, olti burchakli energiya to'ri va tepasida oltin qalqon belgisi chiqadi — qizil, ko'k yoki boshqa jamoada bo'lsangiz ham darhol bilinadi.",
      },
    ],
  },
  {
    id: "mentor-arena-shield-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Kiber arena: qalqon effekti",
    slides: [
      {
        art: "emoji",
        emoji: "🛡️",
        title: "Qalqon jamoa rangidan ajralib turadi",
        text: "Jamoaviy arenada ko'k jamoa halqasi va qalqon bir-biriga o'xshab qolardi. Endi qalqon alohida effektda: oltin nurli aylanuvchi gardish, olti burchakli to'r va tepada qalqon belgisi — proyektorda ham, o'quvchi ekranida ham.",
      },
    ],
  },
  {
    id: "characters-real-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Personajlar yanada jonli va harakatlar arzon!",
    slides: [
      {
        art: "character-hello",
        title: "Haqiqiyroq yuz va tana",
        text: "Personajingiz yuzi endi odamnikiga o'xshaydi: jag' va yonoq, bodom shaklidagi ko'zlar (qovoq, kiprik, rangli kamalak parda), burun va lablar. Qo'l va oyoqlar hajmli soyali, qo'llar tirsakdan bukiladi — salom berish, yugurish, karate va kuch ko'rsatish ancha tabiiy.",
      },
      {
        art: "emotes",
        title: "Harakatlar endi 5 coindan",
        text: "«Personajim» → «Harakatlar»: barcha harakatlar arzonlashdi — 5 dan 30 coingacha. Raqs 12, gitara 22, chempion 30 coin. Salom berish, qo'lini o'pib salom va sakrash avvalgidek bepul.",
      },
    ],
    cta: { label: "Harakatlarni ko'rish", href: "/profile?tab=character" },
  },
  {
    id: "mentor-characters-real-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Personajlar: realistikroq ko'rinish, arzon harakatlar",
    slides: [
      {
        art: "emoji",
        emoji: "🧑",
        title: "Yuz, soya va tirsak bo'g'imi",
        text: "O'quvchilar personaji hozirgi uslubda realistikroq bo'ldi: jag'li yuz, haqiqiyroq ko'z, burun va lablar, qo'l-oyoqlarda hajmli soya, tirsakdan bukiladigan qo'llar. Harakatlar (emotlar) narxi 5–30 coinga tushirildi (avval 30–150).",
      },
    ],
  },
  {
    id: "lobby-throw-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Endi ko'tarib otasiz!",
    slides: [
      {
        art: "emoji",
        emoji: "🤾",
        title: "Ko'tarib otish",
        text: "Kutish zalida yoningizdagini endi shunchaki itarmaysiz: personajingiz unga yaqinlashib, boshi uzra ko'taradi va otib yuboradi — u havoda aylanib uchadi, yerga tushib chang ko'taradi. Bir marta otgandan keyin 10 soniya kutasiz.",
      },
    ],
  },
  {
    id: "mentor-lobby-throw-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Kutish zali: ko'tarib otish",
    slides: [
      {
        art: "emoji",
        emoji: "🤾",
        title: "Itarish o'rniga ko'tarib otish, 10 soniya oraliq",
        text: "Kutish zalidagi hazil endi jonliroq: o'quvchi qo'shnisini boshi uzra ko'tarib yon tomonga otadi (havoda aylanadi, qo'nganda chang ko'tariladi) — proyektorda ham shunday ko'rinadi. Bir o'quvchi otgandan keyin 10 soniya qayta bosa olmaydi.",
      },
    ],
  },
  {
    id: "lobby-push-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Kutish zalida hazillashing!",
    slides: [
      {
        art: "emoji",
        emoji: "🤜",
        title: "Yoningizdagini itaring",
        text: "Jonli o'yinning kutish zalida telefoningizda chap yoki o'ngdagi o'yinchi nomi bilan tugma chiqadi — bosing, personajingiz uni itarib yuboradi! Buni siz ham, u ham telefonda, hamma esa katta ekranda ko'radi.",
      },
      {
        art: "emoji",
        emoji: "📺",
        title: "G'oliblar — avval katta ekranda",
        text: "O'yin tugaganda telefoningiz «Monitorga qarang!» deydi: g'oliblar avval katta ekranda e'lon qilinadi, keyin o'z o'rningiz telefonda chiqadi. Harakatlarda endi stikerlar chiqmaydi — faqat personajingiz harakat qiladi.",
      },
    ],
  },
  {
    id: "mentor-lobby-push-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Kutish zali va g'oliblar e'loni",
    slides: [
      {
        art: "emoji",
        emoji: "🤜",
        title: "O'quvchilar yonidagini itarib hazillashadi",
        text: "Kutish zalida o'quvchi chap yoki o'ng qo'shnisini itara oladi (proyektordagi tartib bo'yicha; jamoaviyda — o'z jamoasi qatorida). Itaruvchi tashlanadi, itarilgan uchib gandiraklaydi — proyektorda ham ko'rinadi. Harakatlarda emoji-stikerlar olib tashlandi.",
      },
      {
        art: "emoji",
        emoji: "📺",
        title: "G'oliblar avval proyektorda",
        text: "O'yin tugaganda o'quvchilar telefonida ~12 soniya «Monitorga qarang!» chiqadi — shohsupa proyektorda ochilib bo'lgach, har kim o'z o'rnini va coin tabrigini telefonda ko'radi.",
      },
    ],
  },
  {
    id: "characters-v3-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Personajlar yangilandi va arzonlashdi!",
    slides: [
      {
        art: "character-hello",
        title: "Haqiqiy odamga o'xshash tana",
        text: "Personajingiz endi o'smir nisbatida: bo'yin, yelka, beli toraygan gavda, tirsakda bukiladigan qo'llar, barmoqli kaftlar, kamar, tizzali shim va krossovka. Hamma o'yinlarda shunday ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🦸",
        title: "Yangi qahramonlar — 50 coindan",
        text: "«Personajim» → «Kostyum» bo'limida yangi qahramonlar: Asalari (50), Super qahramon (60), Soya ninja (80), Kosmonavt (90), Ritsar (100), Temir robot (120), Sehrgar (140). Eski kostyumlar ham arzonlashdi — 50 dan 150 coingacha.",
      },
      {
        art: "character-shop",
        title: "Buyumlar endi juda arzon",
        text: "Soch, ko'z, kiyim, bosh kiyim, hamroh va boshqa buyumlar endi 2 coindan boshlanadi — ko'pchiligi 2–30 coin. Personajingizni xohlagancha bezang!",
      },
    ],
    cta: { label: "Personajimni bezash", href: "/profile?tab=character" },
  },
  {
    id: "mentor-characters-v3-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Personajlar narxi va jonli o'yinlar ro'yxati",
    slides: [
      {
        art: "emoji",
        emoji: "🧍",
        title: "Personajlar: yangi tana, yangi narxlar",
        text: "O'quvchilar personajining tanasi odamga yaqin nisbatda qayta chizildi. Personaj buyumlari narxi 2–30 coinga tushirildi, kostyumlar (butun personaj) 50–150 coin; 7 ta yangi original qahramon qo'shildi (Asalari, Super qahramon, Soya ninja, Kosmonavt, Ritsar, Temir robot, Sehrgar).",
      },
      {
        art: "emoji",
        emoji: "📄",
        title: "Oxirgi o'yinlar — sahifalab",
        text: "«Jonli o'yin» sahifasidagi «Oxirgi o'yinlar» endi 5 tadan sahifalab ko'rsatiladi (oxirgi 60 ta o'yin); o'quvchilar o'yinlari ro'yxati ham shunday.",
      },
    ],
  },
  {
    id: "student-games-prizes-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "O'quvchilar o'yinida endi sovrin bor!",
    slides: [
      {
        art: "emoji",
        emoji: "🏆",
        title: "G'oliblarga coin",
        text: "O'zingiz ochgan jonli o'yinlarda ham g'oliblar coin yutadi: 🥇 1-o'rin — 30, 🥈 2-o'rin — 20, 🥉 3-o'rin — 10 coin. Jamoaviy o'yinda g'olib jamoaning har bir a'zosiga 20 coin. Sovrin o'yinda kamida 3 kishi qatnashsa beriladi — do'stlaringizni chaqiring!",
      },
    ],
    cta: { label: "O'yin ochish", href: "/live" },
  },
  {
    id: "mentor-student-games-prizes-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchilar o'yinida g'oliblarga coin",
    slides: [
      {
        art: "emoji",
        emoji: "🏆",
        title: "Sovrinlar va himoya",
        text: "O'quvchilar ochgan o'yinlarda endi g'oliblarga coin beriladi: 1-o'rin 30, 2-o'rin 20, 3-o'rin 10, jamoaviyda g'olib jamoa a'zolariga 20. Sovrin faqat kamida 3 o'yinchi qatnashganda beriladi (o'quvchi yolg'iz o'ynab coin yig'masin); sovg'a qutisi va test savollari coini yo'q. Miqdorlar va o'yinchilar sonini «Jonli o'yin» → «O'quvchilar yaratgan o'yinlar» → «Sozlamalar»da o'zgartirasiz.",
      },
    ],
    cta: { label: "Sozlash", href: "/mentor/live" },
  },
  {
    id: "student-games-2026-11",
    date: "2026-11-20",
    audience: "student",
    badge: "Yangilik",
    title: "Endi jonli o'yinni o'zingiz ochasiz!",
    slides: [
      {
        art: "emoji",
        emoji: "🎮",
        title: "O'z o'yiningizni oching",
        text: "Menyudagi «Jonli o'yin» bo'limida istalgan o'yin turini tanlang: guruhingiz uchun yoki butun sinfingiz (masalan, barcha 8-sinflar) uchun. O'yinni o'zingiz ham o'ynaysiz — proyektor shart emas, o'yin o'zi yuradi.",
      },
      {
        art: "emoji",
        emoji: "🤝",
        title: "Narxini birgalikda yig'asiz",
        text: "Har o'yinning narxi bor (10 coindan, masalan klassik — 15). Siz birinchi hissani qo'shasiz, do'stlaringiz ham +1, +2, +5 qo'shadi. Coin to'lgach o'yin bir necha soniyada o'zi boshlanadi. Boshlanmasa — har kimga o'z coini qaytariladi.",
      },
      {
        art: "emoji",
        emoji: "⚠️",
        title: "Qoidalar",
        text: "G'oliblarga coin beriladi: 🥇 30, 🥈 20, 🥉 10, jamoaviy o'yinda g'olib jamoaning har biriga 20 (kamida 3 kishi o'ynasa). Dars vaqtida o'yin ochib bo'lmaydi. Darsni sababsiz qoldirsangiz, 2 kun jonli o'yinlarga kira olmaysiz — darslarga qatnashing!",
      },
    ],
    cta: { label: "O'yin ochish", href: "/live" },
  },
  {
    id: "mentor-student-games-2026-11",
    date: "2026-11-20",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "O'quvchilar o'z jonli o'yinlarini ochadi",
    slides: [
      {
        art: "emoji",
        emoji: "🎮",
        title: "O'quvchilar o'yin ochadi, birgalikda coin yig'adi",
        text: "O'quvchi «Jonli o'yin» bo'limida guruhi yoki butun sinfi uchun o'yin ochadi; narxini qatnashchilar birgalikda coin qo'shib yig'adi (masalan, klassik 15 coin: 5+2+4+3+1). Narx to'lgach o'yin o'zi boshlanadi, server o'zi boshqaradi. G'oliblarga coin: 30/20/10, jamoaviyda g'olib jamoa a'zolariga 20 (kamida 3 o'yinchi bo'lsa; sozlamalardan o'zgartirasiz). Sovg'a qutisi va test coini yo'q. Boshlanmasa — har kimga o'z coini qaytadi.",
      },
      {
        art: "emoji",
        emoji: "🛠️",
        title: "To'liq boshqaruv sizda",
        text: "Jonli o'yin sahifasidagi «O'quvchilar yaratgan o'yinlar» → «Sozlamalar»: yoqish/o'chirish, dars vaqtida taqiqlash, har tur narxi (0 — yopiq), butun sinf uchun ruxsat, kunlik limit. Darsni sababsiz qoldirgan o'quvchi uchun jonli o'yinlar necha kun yopilishini ham shu yerda belgilaysiz (sukutda 2 kun, mentor o'yinlariga ham).",
      },
      {
        art: "emoji",
        emoji: "👀",
        title: "Kuzating va to'xtating",
        text: "Shu sahifada hozir ketayotgan o'quvchi o'yinlari ko'rinadi: kim ochgan, kimlar qancha coin qo'shgan, kimlar o'ynayapti va qaysi bosqichda. «Kuzatish» — proyektor ko'rinishida ochiladi, «To'xtatish» — o'yinni yopadi (xohlasangiz coin qaytariladi). Siz guruhda o'yin ochsangiz, o'quvchilar o'yini avtomatik to'xtaydi.",
      },
    ],
    cta: { label: "Sozlash", href: "/mentor/live" },
  },
  {
    id: "arena-board-2026-11",
    date: "2026-11-19",
    audience: "student",
    badge: "Yangilik",
    title: "Kiber arenada statistika",
    slides: [
      {
        art: "emoji",
        emoji: "📊",
        title: "Tab — kim nechta kill qildi?",
        text: "Kiber arenada kompyuterda Tab tugmasini bosib turing (telefonda — yuqoridagi 📊 tugmasi): har bir o'yinchining kill soni, necha marta yiqilgani, qolgan joni va kim chiqib ketgani ko'rinadi. Eng ko'p kill qilgan 👑 bilan belgilanadi, jamoaviy jangda — jamoalar bo'yicha.",
      },
    ],
  },
  {
    id: "mentor-arena-board-2026-11",
    date: "2026-11-19",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Kiber arenada o'quvchilar uchun statistika",
    slides: [
      {
        art: "emoji",
        emoji: "📊",
        title: "Tab bosilganda jang statistikasi",
        text: "Kiber arena paytida o'quvchilar o'z qurilmasida Tab tugmasini bosib turib (telefonda 📊 tugmasi) jadvalni ko'radi: kill, o'lim, qolgan jon va kim chiqib ketgani; jamoaviy jangda jamoalar bo'yicha jami kill. Jang davom etaveradi — jadval o'yinni to'xtatmaydi.",
      },
    ],
  },
  {
    id: "mentor-reports-2026-11",
    date: "2026-11-19",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Hisobotlar va ro'yxatlar yangilandi",
    slides: [
      {
        art: "emoji",
        emoji: "📊",
        title: "Hisobotlar tezroq ochiladi",
        text: "«Hisobotlar» sahifasi (ayniqsa «O'quv yili» davri) endi ancha tez yuklanadi: coinlar baza ichida hisoblanadi, bo'limlar bir vaqtda yuklanadi. Uyga vazifalar qutisi, imtihonlar va e'lonlar ro'yxati ham yengillashdi.",
      },
      {
        art: "emoji",
        emoji: "🔤",
        title: "Ismlar o'zbek alifbosi tartibida",
        text: "Jadvallarda ismlar endi hamma joyda bir xil — o'zbek alifbosi bo'yicha saralanadi: Oʻ, Gʻ, Sh, Ch harflari Z dan keyin keladi. Avval hisobot jadvali ochilganda tartib bir lahzada o'zgarib ketardi — bu tuzatildi.",
      },
      {
        art: "emoji",
        emoji: "👥",
        title: "Guruhdagi o'quvchilar soni doim to'g'ri",
        text: "Guruh kartochkasi va guruh sahifasidagi o'quvchilar soni endi har safar bazadan sanaladi — o'quvchini arxivlash yoki tiklashdan keyin ham to'g'ri ko'rinadi. Davomat proyektori ham serverga kamroq yuk beradi.",
      },
    ],
    cta: { label: "Hisobotlarni ochish", href: "/mentor/reports" },
  },
  {
    id: "mentor-live-2026-11",
    date: "2026-11-19",
    audience: "mentor",
    badge: "Platformada yangilik",
    title: "Jonli o'yinlarda nimalar o'zgardi",
    slides: [
      {
        art: "games",
        title: "O'quvchilar personaji barcha o'yinlarda",
        text: "Yashil zona va Kiber arenada robotlar o'rniga o'quvchilarning o'z personajlari yuradi, Galaktika poygasida kema kabinasida uchuvchining boshi ko'rinadi. Javob berib bo'lgan o'quvchilar kutish paytida harakat (emot) yuboradi — proyektordagi personajlar qatorida ko'rinadi.",
      },
      {
        art: "boosters",
        title: "O'quvchilar uchun kuchaytirgichlar",
        text: "O'quvchilar coin evaziga sotib olib, savol paytida ishlatadi: ✂️ 50/50 (15 coin), ⚡ ×2 ochko (20 coin, faqat oddiy savol rejimlarida), 🛡️ Qalqon (20 coin — bitta xato kechiriladi). Har savolda har turdan bittadan, bir o'yinda har turdan ko'pi bilan 3 ta. Sarflangan coin «Coin iqtisodi»da «purchase» sifatida ko'rinadi.",
      },
      {
        art: "emoji",
        emoji: "🎲",
        title: "Mini o'yinlar tartibi endi tasodifiy",
        text: "Har 3 savoldan keyingi mini o'yin endi har doim omad g'ildiragi bo'lmaydi: tartib har o'yinda boshqacha va hamma tur bir martadan chiqmaguncha takrorlanmaydi. «Qisqa o'yinlarda Yashil zona ham chiqsin» yoqilgan bo'lsa, Yashil zona ham shu navbatga qo'shiladi.",
      },
      {
        art: "emoji",
        emoji: "⚡",
        title: "Tezroq va yengilroq",
        text: "Natijani ochish katta guruhlarda ham bir lahzada bajariladi, sahifalar serverga kamroq yuk beradi. Jonli o'yin paytida o'quvchilar ekraniga e'lon, mukofot yoki yangilik oynalari chiqmaydi — ular o'yindan keyin ko'rsatiladi.",
      },
    ],
    cta: { label: "Jonli o'yinlar", href: "/mentor/live" },
  },
  {
    id: "live-random-2026-11",
    date: "2026-11-19",
    audience: "student",
    badge: "Yangilik",
    title: "Jonli o'yinlar yanada qiziqarli",
    slides: [
      {
        art: "emoji",
        emoji: "🎲",
        title: "Mini o'yinlar har safar boshqacha",
        text: "Har 3 savoldan keyin chiqadigan mini o'yin endi tasodifiy: mo'ljalga otish, xotira, tez hisob, rang tuzog'i, reaksiya, omad g'ildiragi, bonus raund yoki Yashil zona. Hamma o'yin bir martadan chiqmaguncha takrorlanmaydi!",
      },
      {
        art: "emoji",
        emoji: "🎯",
        title: "O'yin paytida hech narsa xalaqit bermaydi",
        text: "Savolga javob berayotganingizda ekranga e'lon, mukofot yoki yangilik oynasi chiqmaydi — ular o'yin tugagach ko'rsatiladi.",
      },
    ],
  },
  {
    id: "boosters-2026-11",
    date: "2026-11-19",
    audience: "student",
    badge: "Yangilik",
    title: "Personajingiz endi barcha o'yinlarda",
    slides: [
      {
        art: "games",
        title: "Hamma o'yinda — o'z personajingiz",
        text: "Yashil zonada robot o'rniga personajingiz yuguradi, Kiber arenada qurol bilan jang qiladi, Galaktika poygasida kemangiz kabinasida o'tiradi. Savolga javob berib kutayotganda ham harakat tugmalarini bosing — katta ekranda ko'rinadi.",
      },
      {
        art: "boosters",
        title: "O'yin uchun kuchaytirgichlar",
        text: "Coinga sotib oling va savol paytida bosing: ✂️ 50/50 — ikkita noto'g'ri variant o'chadi; ⚡ ×2 — keyingi to'g'ri javob ikki baravar ochko; 🛡️ Qalqon — bitta xato kechiriladi (jon ketmaydi, seriya uzilmaydi). Kutish zalida yoki «Personajim» → «O'yin uchun» bo'limida.",
      },
    ],
    cta: { label: "Kuchaytirgich olish", href: "/profile?tab=character" },
  },
  {
    id: "emotes-2026-11",
    date: "2026-11-19",
    audience: "student",
    badge: "Yangilik",
    title: "Personaj harakatlari va yangi qoidalar",
    slides: [
      {
        art: "emotes",
        title: "Personajingiz harakat qiladi!",
        text: "Jonli o'yinning kutish zalida telefoningizda tugmani bosing — personajingiz katta ekranda salom beradi, qo'lini o'pib salomlashadi yoki sakraydi. Bu 3 ta harakat hammaga bepul.",
      },
      {
        art: "character-shop",
        title: "20 dan ortiq yangi harakat",
        text: "Raqs, qarsak, kuch ko'rsatish, gitara, karate, sehr, salyut, chempion va boshqalar — «Personajim» → «Harakatlar» bo'limida coin evaziga oching. Personajlar ham yangilandi: endi yanada chiroyli va 3D ko'rinishi sifatliroq.",
      },
      {
        art: "xp-penalty",
        title: "Diqqat: jarimada XP ham olinadi",
        text: "Darsni sababsiz qoldirsangiz yoki uyga vazifani muddatida topshirmasangiz — endi coin bilan birga shuncha XP ham kamayadi. Dars sababli deb belgilansa, XP qaytariladi. Darslarga qatnashing va vazifalarni vaqtida topshiring!",
      },
    ],
    cta: { label: "Harakatlarni ko'rish", href: "/profile?tab=character" },
  },
  {
    id: "character-2026-11",
    date: "2026-11-18",
    audience: "student",
    badge: "Yangilik",
    title: "Endi sizning shaxsiy personajingiz bor!",
    slides: [
      {
        art: "character-hello",
        title: "Personajingizni yarating",
        text: "Profil → «Personajim» bo'limida teri rangi, soch, ko'z, kiyim, bosh kiyim va boshqa qismlarni tanlang. Personajni 2D yoki 3D ko'rinishda ko'rasiz — sichqoncha bilan aylantiring, bosing — u sakraydi!",
      },
      {
        art: "character-levels",
        title: "Daraja oshgani sari kuchayadi",
        text: "Boshida hammada oddiy personaj. XP to'plab darajangiz oshganda personaj o'zi chiroyliroq bo'ladi: supasi temirdan oltin va olmosgacha o'zgaradi, aura, nurlar va yulduzlar paydo bo'ladi, yangi kiyimlar ochiladi.",
      },
      {
        art: "character-shop",
        title: "Coin bilan upgrade qiling",
        text: "Coinlaringizga qilich, plash, qanot, toj, hamroh (mushuk, dron, ajdar) va boshqa buyumlarni sotib oling. «Kuch upgrade» — personaj atrofida uchqunlar va yorqin nur.",
      },
      {
        art: "character-games",
        title: "Jonli o'yinlarda shu personaj bilan",
        text: "Mentor jonli o'yin boshlaganda siz o'z personajingiz bilan qatnashasiz: proyektorda yuguradi, raketada uchadi, ko'prikdan sakraydi, konda oltin qazadi, g'alabada shohsupada raqsga tushadi.",
      },
      {
        art: "character-prizes",
        title: "O'yinlarda personajga sovg'a yuting",
        text: "Omad g'ildiragidagi 🎁 Super priz va 🎡 Super barabandan endi faqat coin emas — personaj uchun yangi buyum yoki ⚡ kuch ham chiqadi. Sovg'a buyumlari darajadan qat'i nazar ochiladi!",
      },
    ],
    cta: { label: "Personajimni yaratish", href: "/profile?tab=character" },
  },
];

/** O'quvchiga hali ko'rsatilmagan eng yangi yangilik (ro'yxat yangidan eskiga) */
/** Shundan eski e'lonlar oynada ko'rsatilmaydi (ular chatda bor) — uzoq kirmagan o'quvchiga eskilar to'planib qolmasin */
export const NEWS_MAX_AGE_DAYS = 21;
/** Bir oynada ko'pi bilan shuncha e'lon */
export const NEWS_MAX_BATCH = 12;

/** Ko'rilmagan e'lonlar, eng yangisi birinchi (NEWS shu tartibda yoziladi) */
export function pendingNewsList(seen: readonly string[], audience: NewsItem["audience"] = "student", now = Date.now()): NewsItem[] {
  const since = now - NEWS_MAX_AGE_DAYS * 86_400_000;
  return NEWS.filter((n) => n.audience === audience && !seen.includes(n.id) && Date.parse(n.date) >= since).slice(0, NEWS_MAX_BATCH);
}

export function pendingNews(seen: readonly string[], audience: NewsItem["audience"] = "student", now = Date.now()): NewsItem | null {
  return pendingNewsList(seen, audience, now)[0] ?? null;
}
