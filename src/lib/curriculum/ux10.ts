import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// UI/UX dizayn va Front-end (qo'llanma 10-sinf uchun, 11-sinflarda o'tiladi) — 1-chorak (36 mashg'ulot).

const CH1 = "I bob. UX dizayn asoslari va strategiyasi";
const CH2 = "II bob. UX tadqiqotlari va foydalanuvchi ehtiyojlarini aniqlash";
const CH3 = "III bob. UI dizayn elementlari va vizual ierarxiya";
const CH4 = "IV bob. Prototiplash va wireframe yaratish";

const FIGMA = { title: "Figma", url: "https://www.figma.com" };
const FIGMA_LEARN = { title: "Figma Learn — rasmiy qo'llanma", url: "https://help.figma.com/hc/en-us" };
const SUBMIT_FIGMA = "Figma/FigJam fayl havolasini («Anyone with the link can view») yuboring.";

const TOPICS: TopicDraft[] = [
  {
    chapter: CH1,
    topic: "UX dizaynning strategik roli va biznes maqsadlari bilan uyg'unlashuvi",
    practice: ["strategy"],
    lessons: [
      {
        title: "UX dizayn nima va mahsulot muvaffaqiyatidagi o'rni",
        goal: "UX va UI farqini, UX dizaynerning vazifasini va yaxshi UX biznesga nima berishini tushunish.",
        points: [
          "UX (User Experience) — foydalanuvchining mahsulot bilan ishlashdagi butun tajribasi: qulaylik, tezlik, his-tuyg'u.",
          "UI (User Interface) — ko'rinadigan qism: tugmalar, ranglar, shriftlar. UX — «qanday ishlaydi», UI — «qanday ko'rinadi».",
          "Yaxshi UX: foydalanuvchi maqsadiga tez va oson erishadi, xato kam qiladi, yana qaytib keladi.",
          "Yomon UX narxi: savatni tashlab ketish, ko'p shikoyat, qo'llab-quvvatlashga ortiqcha xarajat.",
          "UX dizayner jarayoni: tadqiqot → tahlil → g'oya → prototip → sinov → takomillashtirish.",
        ],
        terms: ["UX", "UI", "foydalanuvchi tajribasi", "mahsulot"],
        homework: [
          "Siz ko'p ishlatadigan 2 ta ilovani tanlang (bittasi yoqadi, bittasi yoqmaydi). Har biri uchun 3 ta yaxshi va 3 ta yomon UX jihatini skrinshotlar bilan yozing.",
        ],
        submit: "skrinshotlar va izohlarni bitta hujjat (Google Docs/PDF) qilib yuboring.",
      },
      {
        title: "Biznes maqsadlari va UX: online shop misolida",
        goal: "biznes maqsadlarini foydalanuvchi ehtiyojlari bilan bog'lash va natijani o'lchash.",
        points: [
          "Biznes maqsadi o'lchanadigan bo'lsin: «buyurtmalarni 20% ga oshirish», «qaytib keluvchi xaridorlarni ko'paytirish».",
          "Foydalanuvchi ehtiyoji: «mahsulotni tez topish», «yetkazib berish narxini oldindan bilish».",
          "UX qarori ikkalasini bog'laydi: qulay qidiruv va filtr → mahsulot tez topiladi → xarid ko'payadi.",
          "Metrikalar: konversiya (xarid qilganlar ulushi), savatni tashlab ketish, vazifani bajarish vaqti, NPS.",
          "Online shop tahlili: bosh sahifa → katalog → mahsulot kartasi → savat → to'lov — har qadamdagi to'siqni topish.",
        ],
        terms: ["biznes maqsadi", "konversiya", "metrika", "NPS", "KPI"],
        homework: [
          "O'zbek online do'konlaridan birini tanlang (Uzum, Asaxiy va h.k.). Xarid yo'lini qadamma-qadam o'tib, har qadamdagi muammo va yaxshilash taklifini jadvalga yozing.",
          "Shu do'kon uchun 2 ta biznes maqsad va ularni o'lchaydigan metrikalarni yozing.",
        ],
        submit: "jadval (Google Sheets/Docs havolasi).",
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Foydalanuvchiga yo'naltirilgan dizayn (User-Centered Design)",
    practice: ["ucd"],
    lessons: [
      {
        title: "User-Centered Design tamoyillari va bosqichlari",
        goal: "dizaynni foydalanuvchidan boshlash va UCD bosqichlarini bilish.",
        points: [
          "UCD — har bir qaror real foydalanuvchi ehtiyojiga asoslanadigan dizayn yondashuvi.",
          "Bosqichlar: 1) loyiha va foydalanuvchini aniqlash, 2) muammoni aniqlash, 3) yechim g'oyalari, 4) prototip, 5) foydalanuvchi bilan sinash.",
          "Jarayon takrorlanuvchi (iterativ): sinov natijasiga ko'ra oldingi bosqichga qaytiladi.",
          "«Men ham foydalanuvchiman» — xato: dizayner o'zini emas, maqsadli auditoriyani o'rganadi.",
          "Design Thinking bosqichlari: Empathize → Define → Ideate → Prototype → Test.",
        ],
        terms: ["UCD", "iteratsiya", "Design Thinking", "maqsadli auditoriya"],
        links: [FIGMA],
        homework: [
          "Maktab oshxonasi uchun buyurtma ilovasi g'oyasini oling. 3 ta sinfdoshingizdan oshxonadagi muammolarni so'rang va ularni yozing.",
          "Eng muhim muammo uchun bitta jumlali «muammo bayonoti» tuzing: «[Kim] ... qilishi kerak, chunki ...».",
        ],
        submit: "suhbat qaydlari va muammo bayonoti.",
      },
      {
        title: "UCD amaliyoti: FigJam'da g'oyalar va sinov rejasi",
        goal: "FigJam'da g'oyalar yig'ish, ularni saralash va sinov rejasini tuzish.",
        points: [
          "FigJam — Figma'ning onlayn doska (whiteboard) rejimi: stikerlar, shakllar, ulagichlar, ovoz berish.",
          "Brainstorm: 5 daqiqada imkon qadar ko'p g'oya, tanqidsiz. Keyin o'xshashlarini guruhlash (affinity).",
          "Saralash: «ta'sir — kuch» matritsasi (katta ta'sir, kam kuch — birinchi navbatda).",
          "Sinov rejasi: kim sinaydi, qanday vazifa beriladi, nimani o'lchaymiz (vaqt, xatolar, fikr).",
        ],
        terms: ["FigJam", "brainstorm", "affinity diagram", "sinov rejasi"],
        links: [FIGMA, FIGMA_LEARN],
        homework: [
          "Oldingi darsdagi muammo uchun FigJam'da kamida 10 ta g'oya yozing, guruhlang va «ta'sir — kuch» matritsasiga joylang.",
          "Tanlangan g'oya uchun 3 qadamli sinov rejasini yozing.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Interfeys dizaynida asosiy tamoyillar: usability, accessibility, simplicity",
    practice: ["principles"],
    lessons: [
      {
        title: "Usability va Nielsen'ning 10 evristikasi",
        goal: "interfeysning qulayligini baholash mezonlarini o'rganish.",
        points: [
          "Usability — foydalanuvchi maqsadiga qanchalik oson, tez va xatosiz erishishi.",
          "Nielsen evristikalari: 1) tizim holati ko'rinsin, 2) real dunyo tili, 3) nazorat va erkinlik (bekor qilish), 4) izchillik, 5) xatoning oldini olish.",
          "6) eslashdan ko'ra tanib olish, 7) moslashuvchanlik (tezkor tugmalar), 8) estetik va minimal dizayn, 9) xatoni tushunish va tuzatishga yordam, 10) yordam va hujjatlar.",
          "Evristik tahlil — interfeysni shu 10 qoida bo'yicha tekshirish va muammolarni jiddiyligi bo'yicha baholash.",
        ],
        terms: ["usability", "evristika", "izchillik", "evristik tahlil"],
        links: [{ title: "Nielsen Norman Group — 10 Usability Heuristics", url: "https://www.nngroup.com/articles/ten-usability-heuristics/" }],
        homework: [
          "Bitta sayt yoki ilovani 10 evristika bo'yicha tahlil qiling: har biri uchun «bajarilgan/buzilgan» va misol (skrinshot).",
        ],
        submit: "tahlil hujjati havolasi.",
      },
      {
        title: "Accessibility va simplicity: hamma uchun qulay va sodda interfeys",
        goal: "imkoniyati cheklangan foydalanuvchilarni hisobga olish va interfeysni soddalashtirish.",
        points: [
          "Accessibility (a11y) — interfeysdan hamma foydalana olishi: ko'rishi past, rang ajrata olmaydigan, faqat klaviatura ishlatadiganlar.",
          "Kontrast: oddiy matn uchun kamida 4.5:1 (WCAG AA), katta matn uchun 3:1.",
          "Ma'lumotni faqat rang bilan bermang (xato — qizil rang + belgi + matn).",
          "Klaviatura bilan boshqaruv: Tab bilan barcha elementlarga yetish, ko'rinadigan fokus.",
          "Simplicity: bitta ekranda bitta asosiy maqsad, ortiqcha elementlarni olib tashlash, aniq matnlar.",
          "Bosiladigan maydon kamida 44×44 px (mobilda).",
        ],
        terms: ["accessibility", "kontrast", "WCAG", "fokus", "simplicity"],
        links: [{ title: "WebAIM — kontrastni tekshirish", url: "https://webaim.org/resources/contrastchecker/" }],
        homework: [
          "Bitta saytda 5 ta rang juftligining kontrastini WebAIM'da tekshiring va natijani yozing.",
          "Shu saytning bir ekranini Figma'da soddalashtirilgan holda qayta chizing (oldin/keyin).",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Veb-ilova uchun foydalanuvchi yo'lini (user journey) chizish",
    practice: ["journey"],
    lessons: [
      {
        title: "User journey: bosqichlar va aloqa nuqtalari",
        goal: "foydalanuvchi maqsadga qanday yo'l bilan borishini tushunish.",
        points: [
          "User journey — foydalanuvchi maqsadga erishguncha bosib o'tadigan qadamlar ketma-ketligi.",
          "Aloqa nuqtalari (touchpoints) — foydalanuvchi mahsulot bilan to'qnashadigan joylar: reklama, sayt, SMS, kuryer.",
          "Bosqichlar: xabardorlik → izlash → tanlash → harakat (xarid/ro'yxatdan o'tish) → foydalanish → qaytish.",
          "Har bosqichda: foydalanuvchi nima qiladi, nima o'ylaydi, nimani his qiladi.",
          "Og'riqli nuqtalar (pain points) — foydalanuvchi qiynaladigan, to'xtaydigan yoki ketib qoladigan joylar.",
        ],
        terms: ["user journey", "touchpoint", "pain point", "bosqich"],
        links: [FIGMA],
        homework: [
          "Kinoteatr chiptasini onlayn sotib olish yo'lini yozing: kamida 6 qadam, har birida aloqa nuqtasi va mumkin bo'lgan muammo.",
        ],
        submit: "matn yoki FigJam havolasi.",
      },
      {
        title: "Veb-ilova uchun user journey chizish va muammolarni yechish",
        goal: "FigJam'da user journey chizish, muammoli nuqtalarni topish va yechim taklif qilish.",
        points: [
          "Avval maqsad va personani aniqlang: «9-sinf o'quvchisi uyga vazifani topshirmoqchi».",
          "Qadamlarni chapdan o'ngga joylang; har qadam ostiga harakat, fikr va his-tuyg'u (😀 😐 😞).",
          "His-tuyg'u egri chizig'i pastga tushgan joy — og'riqli nuqta.",
          "Har og'riqli nuqtaga yechim: qadamni olib tashlash, avtomatlashtirish, aniqroq matn.",
        ],
        terms: ["his-tuyg'u egri chizig'i", "yechim", "FigJam"],
        links: [FIGMA],
        homework: [
          "Tanlagan veb-ilovangiz (kutubxona, kundalik, do'kon) uchun FigJam'da to'liq user journey chizing: kamida 6 bosqich, 3 ta og'riqli nuqta va ularning yechimlari.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Foydalanuvchi tadqiqot usullari: intervyu, so'rov, kuzatish",
    practice: ["research"],
    lessons: [
      {
        title: "Tadqiqot usullari: sifat va miqdoriy",
        goal: "qaysi savolga qaysi tadqiqot usuli mos kelishini bilish.",
        points: [
          "Sifat (qualitative) tadqiqot — «nima uchun?» savoliga javob: intervyu, kuzatish. Kam odam, chuqur tushuncha.",
          "Miqdoriy (quantitative) tadqiqot — «qancha?», «nechta?»: so'rovnoma, analitika. Ko'p odam, raqamlar.",
          "Intervyu — 5–8 kishi bilan yakkama-yakka suhbat. Kuzatish — foydalanuvchi real sharoitda qanday ishlashini ko'rish.",
          "So'rovnoma — ko'p odamdan bir xil savollar (Google Forms).",
          "Tadqiqot rejasi: maqsad → savollar → ishtirokchilar → usul → muddat.",
        ],
        terms: ["sifat tadqiqot", "miqdoriy tadqiqot", "intervyu", "so'rovnoma", "kuzatish"],
        homework: [
          "Loyihangiz uchun tadqiqot rejasini yozing: maqsad, 3 ta asosiy savol, kimlar ishtirok etadi, qaysi usul va nima uchun.",
        ],
        submit: "reja hujjati.",
      },
      {
        title: "Intervyu savollarini tuzish va o'tkazish",
        goal: "to'g'ri intervyu savollari tuzish va suhbatni qayd etish.",
        points: [
          "Ochiq savollar bering: «Oxirgi marta ... qanday qildingiz?» — «Sizga yoqadimi?» emas.",
          "Yo'naltiruvchi savollardan qoching: «Bu qulay, to'g'rimi?» — noto'g'ri.",
          "Kelajak haqida emas, o'tmishdagi real tajriba haqida so'rang.",
          "«Nima uchun?» deb chuqurroq so'rang (5 marta «nima uchun» usuli).",
          "Ruxsat so'rab yozib oling; javoblarni so'zma-so'z qayd eting, xulosani keyin chiqaring.",
        ],
        terms: ["ochiq savol", "yo'naltiruvchi savol", "5 why", "qayd"],
        homework: [
          "8–10 ta intervyu savoli tuzing va 2 kishi bilan intervyu o'tkazing. Har bir suhbatdan 3 ta asosiy topilmani yozing.",
        ],
        submit: "savollar va intervyu qaydlari.",
      },
      {
        title: "Google Forms so'rovnomasi va kuzatish natijalarini tahlil qilish",
        goal: "so'rovnoma o'tkazish va natijalardan xulosa chiqarish.",
        points: [
          "Google Forms savol turlari: bitta tanlov, ko'p tanlov, shkala (1–5), qisqa javob.",
          "Savollar qisqa, bitta savolda bitta narsa; javob variantlari to'liq bo'lsin («Boshqa» varianti).",
          "Kamida 15–20 javob to'plang; «Javoblar» bo'limida avtomatik diagrammalar.",
          "Kuzatishda: foydalanuvchi nima qildi, qayerda to'xtadi, nima dedi — vaqt bilan yozing.",
          "Tahlil: takrorlanuvchi muammolarni guruhlang (affinity) va eng ko'p uchraganini ajrating.",
        ],
        terms: ["Google Forms", "shkala", "affinity", "topilma (insight)"],
        links: [{ title: "Google Forms", url: "https://forms.google.com" }],
        homework: [
          "Loyihangiz bo'yicha 8–10 savolli Google Forms so'rovnoma tuzing va kamida 15 javob to'plang.",
          "Natijalardan 3 ta asosiy xulosa (insight) yozing.",
        ],
        submit: "so'rovnoma havolasi va xulosalar.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Persona va empatiya xaritasini yaratish",
    practice: ["persona"],
    lessons: [
      {
        title: "Persona: tarkibiy qismlari va yaratish",
        goal: "tadqiqot natijalari asosida ishonchli persona yaratish.",
        points: [
          "Persona — tadqiqot asosida yaratilgan umumlashgan «tipik foydalanuvchi» portreti.",
          "Tarkibi: ism, yosh, rasm, kasb/holat, maqsadlar, og'riqli nuqtalar (frustrations), odatlar, texnologiyadan foydalanish, iqtibos.",
          "Persona to'qima emas — har bir xususiyat tadqiqotdagi real ma'lumotga tayanadi.",
          "Odatda 2–4 ta persona yetarli; asosiy (primary) persona uchun dizayn qilinadi.",
          "Persona jamoaga «biz kim uchun ishlayapmiz?» degan savolga bir xil javob beradi.",
        ],
        terms: ["persona", "maqsad", "frustration", "primary persona"],
        links: [FIGMA],
        homework: [
          "Oldingi intervyu va so'rovnoma natijalaridan foydalanib Figma'da 1 ta to'liq persona kartasi yarating.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Empatiya xaritasi: Says, Thinks, Does, Feels",
        goal: "foydalanuvchini chuqurroq tushunish va dizayn qarorlarini asoslash.",
        points: [
          "Empatiya xaritasi 4 bo'limdan iborat: Says (aytadi), Thinks (o'ylaydi), Does (qiladi), Feels (his qiladi).",
          "Says — intervyudagi iqtiboslar; Does — kuzatilgan harakatlar; Thinks va Feels — xulosalar.",
          "Says va Thinks orasidagi farq — muhim topilma (aytgani boshqa, o'ylagani boshqa).",
          "Pastda: Pains (qiyinchiliklar) va Gains (istaklar) qo'shiladi.",
          "Xaritadan dizayn qarori: «Feels: vaqtim yo'q» → «buyurtma 3 bosishda».",
        ],
        terms: ["empatiya xaritasi", "Says", "Thinks", "Does", "Feels", "pains", "gains"],
        links: [FIGMA],
        homework: [
          "Personangiz uchun FigJam'da empatiya xaritasini to'ldiring (har bo'limda kamida 3 ta stiker) va undan 2 ta dizayn qarori chiqaring.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Foydalanuvchi tarixi va senariysini yozish",
    practice: ["stories"],
    lessons: [
      {
        title: "User story va qabul qilish mezonlari",
        goal: "foydalanuvchi ehtiyojini user story formatida yozish.",
        points: [
          "Format: «Men [rol] sifatida [harakat] qilishni istayman, chunki [maqsad/foyda]».",
          "Misol: «Men o'quvchi sifatida uyga vazifani telefondan topshirishni istayman, chunki kompyuterim yo'q».",
          "Qabul qilish mezonlari (acceptance criteria) — story qachon «tayyor» hisoblanishi: «Rasm 10 MB gacha yuklanadi», «Topshirilgandan keyin tasdiq chiqadi».",
          "INVEST: mustaqil, kelishiladigan, qimmatli, baholanadigan, kichik, tekshiriladigan.",
          "Katta story (epic) kichik story'larga bo'linadi.",
        ],
        terms: ["user story", "acceptance criteria", "epic", "INVEST"],
        homework: [
          "Loyihangiz uchun 6 ta user story yozing, har biriga 2–3 ta qabul qilish mezoni.",
        ],
        submit: "matn yoki jadval havolasi.",
      },
      {
        title: "Foydalanuvchi senariylari va funksional talablar",
        goal: "senariy yozish va uni funksional talablarga aylantirish.",
        points: [
          "Senariy — persona aniq vaziyatda maqsadga qanday erishishini hikoya qiluvchi qisqa matn.",
          "Tarkibi: kim, qayerda, qachon, maqsadi, qadamlar, natija.",
          "Senariydan funksional talablar ajratiladi: «Tizim ... qilishi kerak».",
          "Talablarni ustuvorlik bo'yicha saralash — MoSCoW: Must, Should, Could, Won't.",
        ],
        example: "Senariy: Dilnoza (15) avtobusda ketayotib, ertangi test uchun konspektni telefonidan ochadi...\nTalab: «Tizim konspektni internetsiz ham ko'rsatishi kerak» — Should.",
        terms: ["senariy", "funksional talab", "MoSCoW"],
        homework: [
          "Personangiz uchun 2 ta senariy yozing va ulardan kamida 8 ta funksional talab chiqarib, MoSCoW bo'yicha saralang.",
        ],
        submit: "hujjat havolasi.",
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Ma'lumotlardan foydalanuvchi yo'li xaritasi chizish (User Journey Map)",
    practice: ["cjm"],
    lessons: [
      {
        title: "Customer Journey Map tuzilishi",
        goal: "tadqiqot ma'lumotlarini yo'l xaritasiga joylash tamoyillarini bilish.",
        points: [
          "CJM — persona maqsadga erishish yo'lining vizual xaritasi: tadqiqot ma'lumotlariga asoslanadi.",
          "Qatorlar: bosqichlar, harakatlar, aloqa nuqtalari, fikrlar, his-tuyg'ular (egri chiziq), muammolar, imkoniyatlar.",
          "Ustunlar: bosqichlar (masalan: izlash → tanlash → buyurtma → kutish → olish).",
          "Har bir yozuv real tadqiqotdan (iqtibos, kuzatuv, so'rovnoma) olinadi.",
          "Imkoniyatlar qatori — xarita natijasi: nimani yaxshilash kerak.",
        ],
        terms: ["CJM", "bosqich", "imkoniyat", "his-tuyg'u egri chizig'i"],
        links: [FIGMA],
        homework: [
          "Loyihangiz uchun CJM jadvalini (bosqichlar va qatorlar) qog'ozda yoki Google Sheets'da to'ldiring.",
        ],
        submit: "jadval havolasi yoki rasmi.",
      },
      {
        title: "FigJam'da CJM vizualizatsiyasi",
        goal: "CJM'ni FigJam'da chiroyli va tushunarli vizuallashtirish.",
        points: [
          "Shablon: FigJam'da «Customer journey map» shablonidan boshlash mumkin.",
          "Ranglar kodlari: muammolar — qizil, imkoniyatlar — yashil, fikrlar — sariq stikerlar.",
          "His-tuyg'u egri chizig'ini chiziq yoki emoji bilan ko'rsating.",
          "Eng muhim 3 ta imkoniyatni ajratib ko'rsating — ular keyingi dizayn ishining asosi.",
        ],
        terms: ["FigJam shablon", "vizualizatsiya", "ustuvorlik"],
        links: [FIGMA],
        homework: [
          "Loyihangiz CJM'ini FigJam'da to'liq vizuallashtiring: kamida 5 bosqich, his-tuyg'u egri chizig'i va 3 ta ustuvor imkoniyat.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Ranglar psixologiyasi va tipografiya",
    practice: ["color"],
    lessons: [
      {
        title: "Rang nazariyasi va ranglar psixologiyasi",
        goal: "ranglarning ta'sirini bilish va brendga mos palitra tanlash.",
        points: [
          "Rang doirasi: asosiy, ikkilamchi, uchlamchi ranglar. Issiq (qizil, to'q sariq) va sovuq (ko'k, yashil) ranglar.",
          "Uyg'unliklar: monoxrom, analog (yonma-yon), komplementar (qarama-qarshi), triada.",
          "Psixologiya: ko'k — ishonch (bank), yashil — tabiat, muvaffaqiyat; qizil — shoshilinchlik, xato; sariq — diqqat.",
          "Interfeys palitrasi: asosiy (primary), ikkilamchi, neytral (kulranglar), holat ranglari (success, warning, error).",
          "60-30-10 qoidasi: 60% asosiy fon, 30% ikkilamchi, 10% urg'u rangi.",
        ],
        terms: ["rang doirasi", "komplementar", "palitra", "60-30-10", "primary"],
        links: [{ title: "Coolors — palitra generatori", url: "https://coolors.co" }],
        homework: [
          "Loyihangiz uchun palitra tuzing: primary, secondary, 3 ta neytral, success/warning/error. Har rangni nima uchun tanlaganingizni yozing.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Kontrast talablari va rangni to'g'ri qo'llash",
        goal: "palitrani o'qiluvchan va hamma uchun qulay qilish.",
        points: [
          "WCAG AA: oddiy matn 4.5:1, katta matn (24 px yoki 18.7 px qalin) 3:1.",
          "Och fonda och kulrang matn — eng ko'p uchraydigan xato.",
          "Har bir rangning och va to'q tuslari (50–900 shkala) kerak: fon, chegara, matn uchun.",
          "Qorong'i rejim: sof qora (#000) o'rniga to'q kulrang; to'yingan ranglarni yumshatish.",
          "Rang ko'r foydalanuvchilar: qizil-yashilni faqat rang bilan farqlamang.",
        ],
        terms: ["kontrast nisbati", "WCAG AA", "tus shkalasi", "dark mode"],
        links: [{ title: "WebAIM — kontrastni tekshirish", url: "https://webaim.org/resources/contrastchecker/" }],
        homework: [
          "Palitrangiz uchun 50–900 tus shkalasini Figma'da yarating va matn/fon juftliklarining kontrastini tekshirib yozing.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Tipografiya: shriftlar, ierarxiya va interval",
        goal: "o'qiluvchan matn tizimi (type scale) yaratish.",
        points: [
          "Shrift turlari: serif (Times — an'anaviy), sans-serif (Inter, Roboto — interfeyslar uchun), monospace (kod).",
          "Interfeysda 1–2 ta shrift oilasi yetarli; ierarxiya o'lcham, qalinlik va rang bilan yaratiladi.",
          "Type scale: 12, 14, 16 (asosiy matn), 20, 24, 32, 40 px — bir xil nisbat bilan oshadi.",
          "Qator balandligi (line-height): matn uchun 1.4–1.6; sarlavha uchun 1.1–1.3.",
          "Qator uzunligi: 50–75 belgi — eng qulay o'qish.",
        ],
        terms: ["serif", "sans-serif", "type scale", "line-height", "ierarxiya"],
        links: [{ title: "Google Fonts", url: "https://fonts.google.com" }],
        homework: [
          "Figma'da Text styles yarating: H1, H2, H3, Body, Caption, Button — o'lcham, qalinlik va line-height bilan. Ularni bitta namunaviy sahifada qo'llang.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Grid tizimlari va kompozitsiya",
    practice: ["grid"],
    lessons: [
      {
        title: "Grid tizimlari va 8-pt qoidasi",
        goal: "elementlarni modulli setka bo'yicha tartibli joylash.",
        points: [
          "Grid — ustunlar (columns), oraliqlar (gutters) va chetlar (margins)dan iborat setka.",
          "Odatiy setkalar: desktop — 12 ustun, planshet — 8, mobil — 4.",
          "8-pt tizimi: barcha o'lcham va oraliqlar 8 ga karrali (8, 16, 24, 32...); kichik joylarda 4.",
          "Figma'da: Frame → Layout grid → Columns (Count, Gutter, Margin).",
          "Setka izchillik beradi: dizayn tartibli ko'rinadi va dasturchiga o'tkazish oson.",
        ],
        terms: ["grid", "column", "gutter", "margin", "8-pt"],
        links: [FIGMA_LEARN],
        homework: [
          "Figma'da desktop (1440 px, 12 ustun) va mobil (375 px, 4 ustun) freymlar yarating va setkalarini sozlang.",
          "Desktop freymda bosh sahifa bloklarini (header, banner, 3 ta kartochka) setka bo'yicha joylang.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Kompozitsiya: vizual ierarxiya, muvozanat va bo'sh joy",
        goal: "ko'z avval eng muhim narsani ko'radigan kompozitsiya qurish.",
        points: [
          "Vizual ierarxiya: o'lcham, rang, kontrast, joylashuv bilan muhimlik darajasi ko'rsatiladi.",
          "O'qish naqshlari: F-naqsh (matnli sahifalar), Z-naqsh (landing sahifalar).",
          "Yaqinlik (proximity): bog'liq elementlar yaqin, bog'liq bo'lmaganlari uzoq.",
          "Bo'sh joy (white space) — «bo'sh» emas: diqqatni jamlaydi va havo beradi.",
          "Muvozanat: simmetrik (rasmiy) va asimmetrik (dinamik).",
        ],
        terms: ["vizual ierarxiya", "F-naqsh", "Z-naqsh", "proximity", "white space"],
        homework: [
          "Oldingi darsdagi sahifangizni ierarxiya va bo'sh joy bo'yicha qayta ishlang: oldin/keyin variantlarini yonma-yon qo'yib, nimani o'zgartirganingizni yozing.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Ikonka, tugma va navigatsiya elementlarini dizayni",
    practice: ["elements"],
    lessons: [
      {
        title: "Ikonkalar va tugmalar: uslub va holatlar",
        goal: "izchil ikonkalar va barcha holatlari bilan tugmalar loyihalash.",
        points: [
          "Ikonkalar bir uslubda bo'lsin: chiziqli (outline) yoki to'ldirilgan (filled), bir xil qalinlik va o'lcham (24 px).",
          "Tushunarsiz ikonka yoniga matn qo'shing. Tayyor to'plamlar: Material Symbols, Lucide, Phosphor.",
          "Tugma turlari: asosiy (primary), ikkilamchi (secondary), matnli (text/ghost), xavfli (danger).",
          "Holatlar: default, hover, active (pressed), focus, disabled, loading.",
          "Tugma matni — fe'l: «Saqlash», «Buyurtma berish» («OK» emas).",
        ],
        terms: ["ikonka uslubi", "primary button", "hover", "disabled", "focus"],
        links: [{ title: "Lucide ikonkalari", url: "https://lucide.dev" }],
        homework: [
          "Figma'da 3 turdagi tugmani (primary, secondary, danger) barcha holatlari bilan chizing.",
          "Loyihangiz uchun bir uslubdagi 12 ta ikonka to'plamini tanlang va joylang.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Navigatsiya: header, tab bar, sidebar, breadcrumbs",
        goal: "foydalanuvchi adashmaydigan navigatsiya loyihalash.",
        points: [
          "Header — sayt tepasidagi asosiy menyu (logo, bo'limlar, qidiruv, profil).",
          "Tab bar — mobil ilova pastidagi 3–5 ta asosiy bo'lim.",
          "Sidebar — yon panel: ko'p bo'limli ilovalar va admin panellar uchun.",
          "Breadcrumbs — «Bosh sahifa › Katalog › Telefonlar» — chuqur sahifalarda joyni ko'rsatadi.",
          "Joriy bo'lim ajralib tursin (rang, chiziq); bo'lim nomlari qisqa va tushunarli.",
        ],
        terms: ["header", "tab bar", "sidebar", "breadcrumbs", "faol holat"],
        homework: [
          "Loyihangiz uchun desktop header + sidebar va mobil tab bar loyihalang; faol bo'limni ajratib ko'rsating.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH3,
    topic: "UI kit (style guide) ishlab chiqish",
    practice: ["uikit"],
    lessons: [
      {
        title: "Dizayn tizimi va UI kit: ranglar va matn uslublari",
        goal: "UI kit nima ekanini bilish va uning asosini — stillarni yaratish.",
        points: [
          "Dizayn tizimi — qoidalar, komponentlar va hujjatlar to'plami (Material Design, Apple HIG). UI kit — uning tayyor elementlar to'plami.",
          "Afzalligi: izchillik, tezlik, jamoada bir xil til.",
          "Figma Styles: Color styles (primary/500, neutral/100 ...) va Text styles (H1, Body ...).",
          "Nomlash tizimi: kategoriya/nom/variant — masalan «color/primary/600».",
          "Effect styles: soyalar (elevation) — 2–3 daraja yetarli.",
        ],
        terms: ["dizayn tizimi", "UI kit", "Color styles", "Text styles", "Effect styles"],
        links: [FIGMA_LEARN],
        homework: [
          "Loyihangiz uchun Figma'da «Foundations» sahifasini yarating: barcha rang va matn stillari nomlangan holda.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Komponentlar va Auto Layout",
        goal: "qayta ishlatiladigan komponentlar va moslashuvchan Auto Layout bilan ishlash.",
        points: [
          "Komponent (Ctrl/Cmd + Alt + K) — asosiy nusxa; instance — undan olingan nusxa. Asosiysi o'zgarsa, hammasi yangilanadi.",
          "Auto Layout (Shift + A) — elementlarni avtomatik joylaydi: yo'nalish, oraliq (gap), ichki chekinish (padding).",
          "Hug contents — tarkibga moslashadi; Fill container — joyni to'ldiradi; Fixed — qat'iy o'lcham.",
          "Tugma = Auto Layout (ikonka + matn) + padding 12/20 — matn uzaysa tugma ham kengayadi.",
        ],
        terms: ["component", "instance", "Auto Layout", "hug", "fill", "padding"],
        links: [FIGMA_LEARN],
        homework: [
          "Auto Layout bilan komponentlar yarating: tugma, input maydoni, kartochka, navbar. Har birini 2 ta instance bilan sinang.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Variantlar va style guide hujjati",
        goal: "komponent variantlari bilan to'liq UI kit va style guide yig'ish.",
        points: [
          "Variants — bir komponentning turli ko'rinishlari bitta to'plamda: Type=Primary/Secondary, State=Default/Hover/Disabled, Size=S/M/L.",
          "Properties: boolean (ikonka bor/yo'q), text (tugma matni), instance swap (ikonka almashtirish).",
          "Style guide sahifasi: ranglar, tipografiya, oraliqlar, komponentlar va ularni qo'llash qoidalari (Do/Don't).",
          "UI kit'ni kutubxona (Library) qilib nashr etsa, boshqa fayllarda ham ishlatiladi.",
        ],
        terms: ["variants", "component properties", "style guide", "library"],
        links: [FIGMA_LEARN],
        homework: [
          "Tugma komponentini variantlar to'plamiga aylantiring (Type × State × Size). Loyihangiz uchun 1 sahifalik style guide tayyorlang.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH4,
    topic: "Prototip va ularning turlari",
    practice: ["prototype"],
    lessons: [
      {
        title: "Prototiplash maqsadi va aniqlik darajalari",
        goal: "low-fidelity va high-fidelity prototiplar farqini va qachon qaysi biri kerakligini bilish.",
        points: [
          "Prototip — mahsulotning sinash uchun yaratilgan dastlabki modeli. Maqsad — g'oyani arzon va tez tekshirish.",
          "Low-fidelity (lo-fi): qog'oz eskizlari, oddiy wireframe — kulrang bloklar, ranglarsiz. Tez va arzon.",
          "Mid-fidelity: aniq tuzilma, haqiqiy matnlar, lekin dizaynsiz.",
          "High-fidelity (hi-fi): haqiqiy dizayn, ranglar, rasmlar va o'tishlar — tayyor ilovaga o'xshaydi.",
          "Qoidasi: g'oya bosqichida lo-fi, tasdiqlash va sinov uchun hi-fi.",
        ],
        terms: ["prototip", "lo-fi", "hi-fi", "wireframe", "eskiz"],
        homework: [
          "Loyihangizning 4 ta asosiy ekranini qog'ozda lo-fi eskiz qilib chizing va suratga oling.",
        ],
        submit: "eskizlar rasmlari.",
      },
      {
        title: "Qog'oz, raqamli va interaktiv prototiplar, vositalar",
        goal: "prototip turlari va vositalarini tanlay olish.",
        points: [
          "Qog'oz prototip — kartalar bilan «ekranlar»; sinovchi barmog'i bilan «bosadi», dizayner kartani almashtiradi.",
          "Raqamli statik prototip — Figma'dagi ekranlar, bog'lanmagan.",
          "Interaktiv prototip — ekranlar bog'langan, bosish va o'tishlar ishlaydi.",
          "Vositalar: Figma (eng ommabop), Adobe XD, Sketch, ProtoPie (murakkab animatsiyalar), Framer.",
          "Prototip bilan sinov: 5 nafar foydalanuvchi muammolarning ~85% ini topadi.",
        ],
        terms: ["qog'oz prototip", "interaktiv prototip", "Figma", "ProtoPie", "sinov"],
        links: [FIGMA],
        homework: [
          "Qog'oz eskizlaringiz asosida 1 kishi bilan qog'oz prototip sinovini o'tkazing va 3 ta topilmani yozing.",
          "Eskizlarni Figma'da kulrang wireframe sifatida qayta chizing.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH4,
    topic: "UX flow diagrammalari",
    practice: ["flows"],
    lessons: [
      {
        title: "User flow, task flow va wireflow",
        goal: "turli oqim diagrammalarini farqlash va belgilarini bilish.",
        points: [
          "Task flow — bitta vazifaning chiziqli qadamlari (tarmoqlanishsiz).",
          "User flow — persona bo'yicha, shartlar va tarmoqlar bilan: «ro'yxatdan o'tganmi? — ha/yo'q».",
          "Wireflow — wireframe ekranlari + strelkalar: ekran ko'rinishi va o'tishlar birga.",
          "Belgilar: oval — boshlanish/tugash, to'rtburchak — ekran/sahifa, romb — qaror (shart), strelka — o'tish.",
          "Diagramma kirish nuqtasidan (entry point) boshlanadi va maqsadga yetish bilan tugaydi.",
        ],
        terms: ["task flow", "user flow", "wireflow", "entry point", "qaror"],
        links: [FIGMA],
        homework: [
          "Ilovaga kirish (login) uchun FigJam'da user flow chizing: to'g'ri parol, noto'g'ri parol, parolni unutish tarmoqlari bilan.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Ro'yxatdan o'tish va xarid jarayoni uchun oqim diagrammalari",
        goal: "real jarayonlar uchun to'liq oqim diagrammalarini tuzish.",
        points: [
          "Ro'yxatdan o'tish: telefon → SMS kod → ma'lumotlar → tasdiq; xato holatlari (kod noto'g'ri, vaqt tugadi).",
          "Xarid: katalog → mahsulot → savat → manzil → to'lov → tasdiq; savat bo'sh, to'lov rad etildi holatlari.",
          "Har qadamni kamaytirish mumkinmi? — ortiqcha qadamlar konversiyani tushiradi.",
          "«Baxtli yo'l» (happy path) va xato yo'llarini alohida rang bilan ko'rsating.",
        ],
        terms: ["happy path", "xato holati", "konversiya", "qadam"],
        links: [FIGMA],
        homework: [
          "Loyihangizning asosiy jarayoni (ro'yxatdan o'tish yoki xarid) uchun to'liq user flow yoki wireflow chizing: kamida 2 ta xato holati bilan.",
        ],
        submit: SUBMIT_FIGMA,
      },
    ],
  },
  {
    chapter: CH4,
    topic: "Figma/Adobe XD'da interaktiv wireframe yaratish",
    practice: ["figma"],
    lessons: [
      {
        title: "Figma'da wireframe yaratish",
        goal: "Figma asboblari bilan tez va tartibli wireframe chizish.",
        points: [
          "Asosiy asboblar: Frame (F), Rectangle (R), Text (T), Pen (P), Move (V). Ctrl/Cmd + D — nusxalash.",
          "Freym o'lchamlari: Desktop 1440, iPhone 393×852, Android 360×800.",
          "Wireframe — kulrang tuslar, oddiy bloklar, haqiqiy matnlar (Lorem ipsum emas).",
          "Qatlamlarni nomlang va guruhlang (Ctrl/Cmd + G); sahifalarni ajrating: Wireframes, Design, Components.",
          "Auto Layout va setka wireframe'da ham ishlatiladi.",
        ],
        terms: ["Frame", "wireframe", "qatlamlar", "Ctrl+G"],
        links: [FIGMA, FIGMA_LEARN],
        homework: [
          "Loyihangizning 5 ta ekrani uchun Figma'da wireframe chizing (nomlangan qatlamlar bilan).",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Prototype rejimi: bog'lanishlar va Smart Animate",
        goal: "wireframe'larni bog'lab, interaktiv prototip qilish va sinash.",
        points: [
          "Prototype tabi: elementdan freymga strelka tortiladi (connection).",
          "Trigger: On click, On drag, While hovering, After delay. Action: Navigate to, Open overlay, Back, Scroll to.",
          "Animatsiya: Instant, Dissolve, Move in/out, Smart Animate (bir xil nomli qatlamlar silliq harakatlanadi).",
          "Overlay — modal oyna, menyu, bildirishnomalar uchun.",
          "Present (▶) — prototipni ko'rish; telefonda Figma ilovasi orqali sinash; havolani ulashish.",
        ],
        terms: ["connection", "trigger", "Smart Animate", "overlay", "Present"],
        links: [FIGMA_LEARN],
        homework: [
          "5 ta ekraningizni bog'lang: kamida bitta overlay (modal) va bitta Smart Animate o'tishi bo'lsin. 1 kishiga sinatib, fikrini yozing.",
        ],
        submit: "prototip havolasi (Present rejimi) va sinov qaydi.",
      },
    ],
  },
  {
    chapter: CH4,
    topic: "Mobil ilova uchun prototip tayyorlash. Oraliq nazorat",
    practice: ["mobile"],
    lessons: [
      {
        title: "Mobil ekranlar va platforma qoidalari: Material Design va HIG",
        goal: "mobil dizayn o'lchamlari va Android/iOS qoidalarini bilish.",
        points: [
          "O'lchamlar: iPhone 393×852 pt, Android 360×800 dp. Xavfsiz zona (safe area): notch va pastki chiziq.",
          "Bosiladigan maydon: iOS kamida 44×44 pt, Android 48×48 dp.",
          "Material Design (Android): FAB tugma, Navigation bar, Top app bar, kartochkalar va soyalar.",
          "Human Interface Guidelines (iOS): Tab bar pastda, Navigation bar, katta sarlavhalar, tizim shrifti SF Pro.",
          "Bosh barmoq zonasi: asosiy amallar ekranning pastki qismida bo'lsin.",
        ],
        terms: ["safe area", "Material Design", "HIG", "dp/pt", "thumb zone"],
        links: [{ title: "Material Design 3", url: "https://m3.material.io" }, { title: "Apple Human Interface Guidelines", url: "https://developer.apple.com/design/human-interface-guidelines" }],
        homework: [
          "Bitta ekranni (masalan, profil) ikki xil — Material Design va iOS HIG uslubida chizing va farqlarini yozing.",
        ],
        submit: SUBMIT_FIGMA,
      },
      {
        title: "Mobil ilova uchun interaktiv prototip va sinov",
        goal: "mobil ilovaning to'liq interaktiv prototipini yaratib, foydalanuvchilar bilan sinash.",
        points: [
          "Asosiy oqim ekranlari: splash → onboarding → kirish → bosh sahifa → asosiy vazifa → natija.",
          "Mobil interaksiyalar: swipe (On drag), scroll, pastdan chiqadigan oyna (bottom sheet), tab bar o'tishlari.",
          "Sinov: 3–5 foydalanuvchiga aniq vazifa bering («... buyurtma bering»), aralashmang, kuzating.",
          "Natijalar: vazifa bajarildimi, qancha vaqt ketdi, qayerda adashdi — va tuzatishlar ro'yxati.",
        ],
        terms: ["onboarding", "bottom sheet", "usability test", "vazifa"],
        links: [FIGMA_LEARN],
        homework: [
          "Loyihangizning mobil prototipini kamida 8 ta bog'langan ekran bilan tayyorlang va 3 kishi bilan sinab, natijalar jadvalini to'ldiring.",
        ],
        submit: "prototip havolasi va sinov jadvali.",
      },
      {
        title: "Oraliq nazorat",
        goal: "chorak davomida o'rganilgan UX va UI mavzulari bo'yicha bilimni tekshirish.",
        points: [
          "Nazorat qamrovi: UX strategiyasi, UCD, tamoyillar, tadqiqot, persona, user story, CJM, rang, tipografiya, grid, UI kit, prototip, flow, Figma, mobil dizayn.",
          "Tayyorlanish: «Testlar» bo'limidagi «Imtihon sinovi»ni ishlang.",
          "Mobil prototipingizni taqdimotga tayyorlang: muammo → tadqiqot → yechim → sinov natijalari.",
        ],
        homework: [],
        quizSize: 25,
        practice: ["strategy", "ucd", "principles", "journey", "research", "persona", "stories", "cjm", "color", "grid", "elements", "uikit", "prototype", "flows", "figma", "mobile"],
      },
    ],
  },
];

export const UX10_PLAN = buildPlan("ux10", "UI/UX dizayn va Front-end (11-sinf)", TOPICS);
