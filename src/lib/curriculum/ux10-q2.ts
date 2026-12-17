import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// 10/11-sinf · Advanced UX/UI dizayn va Advanced Front-end — 2-chorak (7 hafta, 21 mashg'ulot), qo'llanmaning dars soatlari
// jadvali bo'yicha. Testlar darsning o'zida (bank «Testlar» bo'limi 1-chorakniki bo'lib qoladi).

const CH5 = "V bob. Front-end asoslari (HTML5, CSS3, JavaScript)";
const CH6 = "VI bob. JavaScript va prototip dizaynini ishlab chiqish";

const MDN_A11Y = { title: "MDN — Accessibility", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility" };
const MDN_CSS = { title: "MDN — CSS layout", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout" };
const MDN_JS = { title: "MDN — JavaScript qo'llanmasi", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" };
const JS_INFO = { title: "javascript.info (rus/ingliz)", url: "https://javascript.info/" };
const SUBMIT_WEB = "loyiha fayllarini (yoki CodePen / GitHub havolasini) va natija skrinshotini yuboring.";

const TOPICS: TopicDraft[] = [
  {
    chapter: CH5,
    topic: "Semantik HTML va accessibility",
    practice: [],
    lessons: [
      {
        title: "Semantik HTML5 va hujjat tuzilmasi",
        goal: "UX maketini ma'noli HTML tuzilmasiga aylantirish va semantikaning foydalanuvchi uchun ahamiyatini tushunish.",
        points: [
          "Semantik teglar vazifasini bildiradi: <header>, <nav>, <main>, <section>, <article>, <aside>, <footer>, <figure>/<figcaption>.",
          "Sarlavhalar ierarxiyasi (h1 → h2 → h3) — sahifaning «mundarijasi»; darajani sakrab o'tmang, bezash uchun ishlatmang.",
          "Tugma — <button> (amal bajaradi), havola — <a href> (boshqa joyga olib boradi). <div onclick> klaviaturadan ishlamaydi.",
          "Ro'yxatlar (<ul>, <ol>), jadvallar (<table> va <th scope>) va <time datetime> ham ma'no beradi.",
          "Foydasi: ekran o'quvchilar, qidiruv tizimlari, brauzerning «o'qish rejimi» va jamoadagi dasturchilar sahifani to'g'ri tushunadi.",
        ],
        example: `<header>
  <a href="/" class="logo">Studio</a>
  <nav aria-label="Asosiy"><ul><li><a href="#ish">Ishlar</a></li></ul></nav>
</header>
<main>
  <h1>Raqamli mahsulotlar dizayni</h1>
  <section aria-labelledby="ish"><h2 id="ish">So'nggi ishlar</h2>
    <article><h3>Bank ilovasi</h3><figure><img src="bank.png" alt="Bank ilovasining bosh ekrani"><figcaption>Mobil bank, 2027</figcaption></figure></article>
  </section>
</main>
<footer><small>© 2027 Studio</small></footer>`,
        terms: ["semantik HTML", "sarlavhalar ierarxiyasi", "<button> va <a>", "<figure>", "landmark"],
        homework: [
          "1-chorakda Figma'da chizgan mobil ilova yoki sayt maketingizning bitta ekranini semantik HTML'da tuzing (CSS'siz).",
          "Sarlavhalar ierarxiyasini brauzer kengaytmasi (masalan, «HeadingsMap») yoki DevTools bilan tekshiring.",
          "Barcha amallar <button>, barcha o'tishlar <a> bilan yozilganini tekshirib, ro'yxat qiling.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_A11Y],
        quiz: [
          ["Sahifadagi amalni bajaruvchi (masalan, «Saqlash») element:", "<button>", "<a href>", "<div>", "<span>"],
          ["Rasm va uning izohi uchun semantik juftlik:", "<figure> va <figcaption>", "<img> va <caption>", "<picture> va <label>", "<section> va <title>"],
          ["Sarlavhalar ierarxiyasida to'g'ri tartib:", "h1 → h2 → h3", "h1 → h4 → h2", "h3 → h1 → h6", "Tartib muhim emas"],
          ["<div onclick> ning asosiy kamchiligi:", "Klaviatura va ekran o'quvchi bilan ishlamaydi", "Sahifa haddan tashqari chiroyli bo'ladi", "Brauzer uni tezroq bajarib yuboradi", "Qidiruv tizimida reytingni oshiradi"],
          ["Sahifaning asosiy mazmuni uchun teg:", "<main>", "<aside>", "<section> har doim", "<body> ichida <div>"],
          ["Semantik HTML kimga birinchi navbatda yordam beradi?", "Ekran o'quvchi va qidiruv tizimlariga", "Faqat dizaynerlarga, ko'rinish uchun", "Faqat serverga, tezlik uchun", "Hech kimga, bu faqat odat"],
        ],
      },
      {
        title: "Accessibility: alt matnlar, ARIA va klaviatura",
        goal: "interfeysni ko'zi ojiz, kam ko'radigan va faqat klaviaturadan foydalanuvchilar uchun ham qulay qilish.",
        points: [
          "Accessibility (a11y) — hamma uchun foydalanish imkoniyati; WCAG — xalqaro tavsiyalar (A, AA, AAA darajalari).",
          "alt matni rasm vazifasini aytadi: «Bank ilovasining bosh ekrani». Bezak rasmi — alt=\"\" (ekran o'quvchi o'tkazib yuboradi).",
          "Kontrast: oddiy matn uchun kamida 4.5:1 (WCAG AA). Faqat rang bilan ma'lumot bermang (xato — qizil + belgi + matn).",
          "Klaviatura: Tab bilan barcha elementlarga yetish, ko'rinadigan fokus (:focus-visible), mantiqiy tartib. outline: none qilmang!",
          "ARIA — semantika yetmaganda: aria-label (belgili tugma), aria-expanded (ochiq/yopiq), aria-hidden, role. Birinchi qoida: imkon bo'lsa, oddiy HTML ishlating.",
          "Tekshirish vositalari: Lighthouse (DevTools), axe DevTools, klaviaturadan sichqonchasiz o'tib chiqish.",
        ],
        example: `<button class="icon" aria-label="Menyuni ochish" aria-expanded="false">☰</button>
<img src="decor.svg" alt="">
<a href="#main" class="skip">Asosiy mazmunga o'tish</a>

:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }`,
        terms: ["a11y", "WCAG", "alt", "kontrast 4.5:1", ":focus-visible", "ARIA", "aria-label", "Lighthouse"],
        homework: [
          "O'tgan darsdagi sahifangizga Lighthouse → Accessibility tekshiruvini o'tkazing va natijani skrinshot qiling.",
          "Topilgan kamida 5 ta muammoni tuzating (alt, kontrast, fokus, aria-label …) va qayta tekshirib, bahoni ko'rsating.",
          "Sahifani faqat klaviatura bilan boshidan oxirigacha o'tib chiqing va qiyin joylarni yozing.",
        ],
        submit: "oldin/keyin Lighthouse skrinshotlarini va kod havolasini yuboring.",
        links: [MDN_A11Y, { title: "WebAIM — kontrast tekshirgich", url: "https://webaim.org/resources/contrastchecker/" }],
        quiz: [
          ["Bezak uchun ishlatilgan rasmning alt qiymati:", "alt=\"\" (bo'sh)", "alt=\"rasm\"", "alt yozilmaydi", "alt=\"bezak rasmi\""],
          ["WCAG AA bo'yicha oddiy matn kontrasti kamida:", "4.5:1", "1:1", "2:1", "10:1"],
          ["Faqat belgidan iborat tugmaga nom berish:", "aria-label", "aria-hidden", "title-only", "role=\"img\""],
          ["Fokus ko'rinishini olib tashlash (outline: none) nega yomon?", "Klaviatura foydalanuvchisi qayerdaligini ko'rmaydi", "Sahifa sezilarli darajada sekinlashib qoladi", "Tugmalar rangi o'z-o'zidan o'zgarib ketadi", "Qidiruv tizimlarida sayt reytingi tushadi"],
          ["ARIA'ning birinchi qoidasi:", "Imkon bo'lsa oddiy semantik HTML ishlatish", "Har bir tegga role atributini yozish", "Hamma joyda faqat <div> ishlatish", "aria-hidden ni hamma elementga qo'yish"],
          ["Accessibility'ni avtomatik tekshirish vositasi:", "Lighthouse", "Photoshop", "pgAdmin", "Git"],
        ],
      },
      {
        title: "Formalarning accessibility talablari",
        goal: "hamma foydalana oladigan, xatolarni tushunarli ko'rsatadigan formalar yaratish.",
        points: [
          "Har bir maydonning ko'rinadigan <label for> yorlig'i bo'lsin; placeholder yorliq o'rnini bosmaydi (yozilganda yo'qoladi).",
          "To'g'ri input turlari: email, tel, number, date — telefonda mos klaviatura chiqadi; autocomplete=\"email\" — avtomatik to'ldirish.",
          "Guruhlash: <fieldset> va <legend> (masalan, radio tugmalar guruhi).",
          "Xatolar: maydon yonida matn bilan, aria-invalid=\"true\" va aria-describedby orqali xato matniga bog'lash; faqat qizil rang yetarli emas.",
          "Majburiy maydonlar: required va yorliqda belgi (*) + izoh «* — majburiy».",
          "Tugma matni amalni aytsin: «Yuborish» emas, «Ro'yxatdan o'tish».",
        ],
        example: `<form novalidate>
  <label for="email">Email *</label>
  <input id="email" type="email" autocomplete="email" required
         aria-describedby="email-xato" aria-invalid="true">
  <p id="email-xato" class="xato">Email to'g'ri emas: masalan, ali@mail.uz</p>
  <fieldset><legend>Yo'nalish</legend>
    <label><input type="radio" name="yon" value="ux"> UI/UX</label>
    <label><input type="radio" name="yon" value="fe"> Front-end</label>
  </fieldset>
  <button type="submit">Ro'yxatdan o'tish</button>
</form>`,
        terms: ["<label for>", "autocomplete", "<fieldset>", "<legend>", "aria-invalid", "aria-describedby"],
        homework: [
          "«Kursga yozilish» formasini yarating: ism, email, telefon, yo'nalish (radio), izoh va rozilik (checkbox).",
          "Har maydon uchun mos type va autocomplete qo'ying; xato matnlarini aria-describedby bilan bog'lang.",
          "Formani telefonda oching va qaysi klaviaturalar chiqqanini skrinshot qiling.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_A11Y],
        quiz: [
          ["Nima uchun placeholder yorliq o'rnini bosmaydi?", "Yozilganda yo'qoladi va eslab bo'lmaydi", "Uni brauzerlar umuman qo'llamaydi", "Juda katta joy egallab, xalaqit beradi", "Uning rangini o'zgartirib bo'lmaydi"],
          ["Telefonda raqamli klaviatura chiqishi uchun telefon maydoni:", "type=\"tel\"", "type=\"text\"", "type=\"phone-number\"", "type=\"digits\""],
          ["Radio tugmalar guruhini nomlash:", "<fieldset> va <legend>", "<div> va <strong>", "<group> va <name>", "<ul> va <caption>"],
          ["Maydonni xato matniga bog'lash:", "aria-describedby", "aria-labelledby-error", "aria-hidden=\"true\"", "data-error-text"],
          ["Brauzer avtomatik to'ldirishi uchun:", "autocomplete=\"email\"", "fill=\"auto\"", "remember=\"yes\"", "value=\"auto\""],
          ["Eng yaxshi tugma matni:", "«Ro'yxatdan o'tish»", "«OK, davom etish»", "«Shu yerni bosing»", "«Tugma №1 (asosiy)»"],
        ],
      },
    ],
  },
  {
    chapter: CH5,
    topic: "Responsiv dizayn (media queries)",
    practice: [],
    lessons: [
      {
        title: "Mobile-first yondashuvi va viewport",
        goal: "interfeysni avval mobil ekran uchun loyihalash va kodlash tamoyilini o'zlashtirish.",
        points: [
          "Mobile-first: eng kichik ekran uchun asosiy tajriba, keyin kattaroq ekranlarda imkoniyat qo'shiladi (progressive enhancement).",
          "Viewport meta tegi: <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.",
          "Mobil UX qoidalari: bosish maydoni kamida 44×44px, asosiy amal bosh barmoq yetadigan joyda, matn kamida 16px.",
          "Kontent ustuvorligi: telefonda eng muhimi birinchi — ikkinchi darajali bloklar pastga yoki yig'iladigan bo'limga.",
          "Nisbiy birliklar: rem (shrift), % va fr (kenglik), vh/dvh (ekran balandligi; mobil brauzer paneli uchun dvh).",
        ],
        example: `/* Asos: telefon */
.kartalar { display: grid; gap: 1rem; }
.tugma { min-height: 44px; padding: 0 1.25rem; font-size: 1rem; }
.hero { min-height: 100dvh; }`,
        terms: ["mobile-first", "progressive enhancement", "viewport", "44×44px", "rem", "dvh"],
        homework: [
          "Maketingizning bosh sahifasini 360px kenglik uchun kodlang (faqat mobil versiya).",
          "Barcha bosiladigan elementlar kamida 44×44px ekanini DevTools bilan tekshiring.",
          "Telefonda kontent tartibi qanday tanlanganini 3–4 gapda asoslang.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Mobile-first'da birinchi qaysi ekran uchun yoziladi?", "Eng kichik (telefon)", "Eng katta monitor", "O'rtacha planshet", "Televizor ekrani"],
          ["Bosish maydonining tavsiya etilgan eng kichik o'lchami:", "44×44px", "10×10px", "20×5px", "100×100px"],
          ["Mobil brauzer paneliga moslashadigan ekran balandligi birligi:", "dvh", "px", "pt", "cm"],
          ["Telefonda matn uchun tavsiya etilgan eng kichik o'lcham:", "16px", "8px", "10px", "6px"],
          ["Progressive enhancement nima?", "Oddiy asosga kattaroq ekranlarda imkoniyat qo'shish", "Saytni ataylab sekinlashtirib borish", "Faqat katta kompyuter uchun yozish", "Ortiqcha kodni avtomatik o'chirish"],
          ["viewport meta tegisiz telefonda nima bo'ladi?", "Sahifa kichraytirilib ko'rinadi", "Sahifa umuman ochilmaydi", "Barcha rasmlar yo'qolib qoladi", "Hech narsa o'zgarmaydi, bir xil"],
        ],
      },
      {
        title: "Media queries va breakpointlar",
        goal: "maketni ekran kengligiga qarab o'zgartirishni media so'rovlar bilan boshqarish.",
        points: [
          "@media (min-width: 48rem) { … } — mobile-first'da kengroq ekranlar uchun qo'shimcha qoidalar.",
          "Breakpoint qurilmaga emas, kontentga qarab tanlanadi: maket «buzila boshlagan» joy — breakpoint.",
          "Odatiy qiymatlar: 40rem (640px), 48rem (768px), 64rem (1024px), 80rem (1280px).",
          "Boshqa xususiyatlar: (orientation: landscape), (hover: hover) — sichqonchali qurilma, (prefers-color-scheme: dark), (prefers-reduced-motion).",
          "Container queries (@container) — komponent sahifaga emas, o'z konteyneri kengligiga moslashadi (zamonaviy brauzerlar).",
        ],
        example: `.kartalar { grid-template-columns: 1fr; }
@media (min-width: 48rem) { .kartalar { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 64rem) { .kartalar { grid-template-columns: repeat(3, 1fr); } }
@media (hover: hover) { .karta:hover { transform: translateY(-4px); } }
@media (prefers-color-scheme: dark) { body { background: #0f172a; color: #e2e8f0; } }`,
        terms: ["@media", "breakpoint", "min-width", "hover: hover", "prefers-color-scheme", "@container"],
        homework: [
          "Mobil versiyangizni planshet va kompyuter uchun kengaytiring (kamida 2 ta breakpoint).",
          "Hover effektlarini faqat (hover: hover) ichida yozing.",
          "Qorong'i mavzuni prefers-color-scheme: dark bilan qo'shing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Breakpoint qanday tanlanishi to'g'ri?", "Kontent buzila boshlagan kenglikda", "Faqat iPhone ekran o'lchamida", "Tasodifiy tanlangan kengliklarda", "Har 100 pikselda bittadan"],
          ["Sichqonchali qurilmalarni aniqlash:", "@media (hover: hover)", "@media (mouse)", "@media (pointer: none)", "@media screen-mouse"],
          ["Qorong'i mavzu so'rovi:", "prefers-color-scheme: dark", "prefers-theme: night", "color-mode: dark-scheme", "dark-mode: enabled"],
          ["Komponentning o'z konteyneriga moslashishi:", "Container queries", "Media queries", "Flex-wrap", "Viewport"],
          ["48rem odatda necha pikselga teng?", "768px", "480px", "1024px", "48px"],
          ["Animatsiyani kamaytirishni xohlovchilar uchun so'rov:", "prefers-reduced-motion", "reduce-animation: on", "motion-preference: off", "prefers-no-transition"],
        ],
      },
      {
        title: "Flexbox va Grid bilan moslashuvchan maket, rasmlar va tipografiya",
        goal: "media so'rovlarsiz ham moslashadigan maket, rasm va shrift o'lchamlarini qurish.",
        points: [
          "Grid: repeat(auto-fit, minmax(16rem, 1fr)) — ustunlar soni o'zi moslashadi; Flexbox: flex-wrap va flex: 1 1 16rem.",
          "Moslashuvchan tipografiya: font-size: clamp(1.75rem, 4vw + 1rem, 3rem) — kichik va katta ekranda chegaralangan.",
          "Rasmlar: max-width: 100%; height: auto; aspect-ratio: 16 / 9 va object-fit: cover — kesilgan, lekin buzilmagan.",
          "srcset va sizes — har ekran uchun mos o'lchamdagi rasm (trafik tejaladi); <picture> — art direction.",
          "loading=\"lazy\" — ekranga yaqinlashganda yuklanadi; width/height atributlari sahifa «sakrashi»ning (CLS) oldini oladi.",
        ],
        example: `.galereya { display: grid; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); gap: 1rem; }
h1 { font-size: clamp(1.75rem, 4vw + 1rem, 3rem); }
.muqova { aspect-ratio: 16 / 9; object-fit: cover; width: 100%; }

<img src="ish-800.jpg" srcset="ish-400.jpg 400w, ish-800.jpg 800w, ish-1600.jpg 1600w"
     sizes="(min-width: 64rem) 33vw, 100vw" width="800" height="450" loading="lazy" alt="…">`,
        terms: ["auto-fit", "minmax", "clamp()", "aspect-ratio", "object-fit", "srcset", "loading=lazy", "CLS"],
        homework: [
          "Portfolio galereyasini auto-fit/minmax bilan media so'rovsiz moslashuvchan qiling.",
          "Sarlavhalar o'lchamini clamp() bilan bering va 360px hamda 1440px da ko'rsating.",
          "Rasmlarga srcset, width/height va loading=\"lazy\" qo'shing; Lighthouse Performance natijasini yuboring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS, { title: "MDN — Responsive images", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images" }],
        quiz: [
          ["Shrift o'lchamini pastki va yuqori chegara bilan moslashuvchan qilish:", "clamp()", "calc() faqat", "min-font", "scale()"],
          ["Media so'rovsiz moslashuvchan ustunlar:", "repeat(auto-fit, minmax(16rem, 1fr))", "repeat(3, 100px) fixed columns", "grid-template: auto-columns(16rem)", "columns: auto-fit minmax 16rem"],
          ["Rasmni kesib, lekin cho'zmasdan to'ldirish:", "object-fit: cover", "object-fit: fill", "background: stretch", "resize: both"],
          ["Ekranga yaqinlashganda yuklanadigan rasm:", "loading=\"lazy\"", "defer", "async", "preload=\"none\""],
          ["Turli ekranlarga turli o'lchamdagi rasm berish:", "srcset va sizes", "alt va title", "href va src", "width: auto"],
          ["Rasm width/height atributlari nimaga yordam beradi?", "Sahifa sakrashining (CLS) oldini oladi", "Rasm hajmini avtomatik siqadi", "Qidiruvda rasmni yashirib qo'yadi", "Rasm ranglarini yaxshilab beradi"],
        ],
      },
    ],
  },
  {
    chapter: CH5,
    topic: "CSS animatsiya",
    practice: [],
    lessons: [
      {
        title: "Transition, transform va vaqt funksiyalari",
        goal: "holat o'zgarishlarini silliq va tabiiy qilish, animatsiya vaqtini to'g'ri tanlash.",
        points: [
          "transition: xossa davomiylik vaqt-funksiyasi kechikish — transition: transform 200ms ease-out.",
          "Faqat transform va opacity'ni animatsiya qiling — GPU'da yengil ishlaydi; width/top kabi xossalar sahifani qayta chizadi.",
          "Vaqt funksiyalari: ease-out (kirish — tez boshlanib sekinlashadi), ease-in (chiqish), cubic-bezier() — o'z egri chizig'ingiz.",
          "Davomiylik: kichik elementlar 100–200ms, katta panellar 250–400ms; 500ms dan uzog'i sekin tuyuladi.",
          "transform-origin — aylanish/kattalashish markazi; transform'lar ketma-ketligi natijaga ta'sir qiladi.",
        ],
        example: `.tugma { transition: transform 150ms ease-out, background-color 150ms; }
.tugma:hover { transform: translateY(-2px); }
.tugma:active { transform: scale(0.97); }
.panel { transform: translateX(100%); transition: transform 300ms cubic-bezier(.2, .8, .2, 1); }
.panel.ochiq { transform: translateX(0); }`,
        terms: ["transition", "transform", "ease-out", "cubic-bezier", "transform-origin", "GPU"],
        homework: [
          "Tugmalar uchun hover, active va focus holatlariga 150–200ms li transition bering.",
          "Yon panel (drawer) yasang: tugma bosilganda o'ngdan silliq chiqsin (class qo'shish orqali — JS 1 qator).",
          "cubic-bezier.com'da o'z egri chizig'ingizni yasab, panelga qo'llang.",
        ],
        submit: SUBMIT_WEB,
        links: [{ title: "cubic-bezier.com", url: "https://cubic-bezier.com/" }, MDN_CSS],
        quiz: [
          ["Animatsiya uchun eng yengil xossalar:", "transform va opacity", "width va height", "top va left", "margin va padding"],
          ["Element paydo bo'lishi (kirish) uchun mos vaqt funksiyasi:", "ease-out", "ease-in", "step-end", "linear har doim"],
          ["Kichik elementlar uchun tavsiya etilgan davomiylik:", "100–200ms", "2–3 soniya", "1 daqiqa", "0ms"],
          ["Aylanish markazini belgilovchi xossa:", "transform-origin", "rotate-center", "pivot", "origin-point"],
          ["O'z animatsiya egri chizig'ini berish:", "cubic-bezier()", "curve()", "bezier-line()", "ease(custom)"],
          ["Tugma bosilganda biroz kichrayishi uchun:", "transform: scale(0.97)", "width: 97% !important", "zoom: out 3 percent", "font-size: smaller"],
        ],
      },
      {
        title: "Keyframes va mikro-interaksiyalar",
        goal: "@keyframes bilan murakkabroq animatsiyalar va UX'ni yaxshilovchi mikro-interaksiyalar yaratish.",
        points: [
          "@keyframes — bosqichli animatsiya; animation: nom 600ms ease-out both, animation-delay bilan ketma-ket (stagger) chiqish.",
          "Mikro-interaksiya: trigger → qoida → javob (feedback) → takror/holat. Masalan, «like» bosilganda yurakcha sakrashi.",
          "UX'dagi o'rni: amal qabul qilinganini bildiradi, e'tiborni yo'naltiradi, kutishni yengillashtiradi (skeleton, spinner).",
          "Skeleton loader — kontent yuklanguncha kulrang bloklar va «yaltirash» animatsiyasi.",
          "prefers-reduced-motion: reduce — animatsiyani o'chirish yoki minimal qilish; animatsiya bezak emas, ma'no tashisin.",
        ],
        example: `@keyframes yurak { 0% { transform: scale(1); } 40% { transform: scale(1.35); } 100% { transform: scale(1); } }
.like.faol { animation: yurak 400ms ease-out; color: #e11d48; }

@keyframes yaltirash { to { background-position: -200% 0; } }
.skeleton { background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
            background-size: 200% 100%; animation: yaltirash 1.2s linear infinite; }

@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`,
        terms: ["@keyframes", "stagger", "mikro-interaksiya", "feedback", "skeleton loader", "prefers-reduced-motion"],
        homework: [
          "Kartochkalar ro'yxati sahifa ochilganda ketma-ket (stagger, animation-delay) paydo bo'lsin.",
          "«Like» tugmasi uchun mikro-interaksiya yasang (bosilganda sakrash va rang o'zgarishi).",
          "Kontent yuklanayotgan holat uchun skeleton loader yasang va prefers-reduced-motion qoidasini qo'shing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Elementlarning ketma-ket paydo bo'lishi qanday ataladi?", "Stagger", "Bounce", "Fade", "Loop"],
          ["Mikro-interaksiyaning asosiy vazifasi:", "Foydalanuvchiga amal natijasini bildirish", "Sahifani og'irroq va boyroq qilish", "Matnni foydalanuvchidan yashirish", "Serverga qo'shimcha yuk berish"],
          ["Kontent yuklanguncha ko'rsatiladigan kulrang bloklar:", "Skeleton loader", "Placeholder rasm", "Modal", "Tooltip"],
          ["animation: nom 600ms ease-out both — both nima qiladi?", "Boshlang'ich va oxirgi holatni saqlaydi", "Animatsiyani ikki marta takrorlaydi", "Ikki elementga birdaniga qo'llaydi", "Animatsiyani teskari yo'nalishda o'ynatadi"],
          ["Harakatni kamaytirish istagini hisobga olish:", "@media (prefers-reduced-motion: reduce)", "@media (motion-level: low-motion)", "animation-speed: slow-mode-reduce", "@supports (reduced-motion: reduce)"],
          ["Mikro-interaksiya bosqichlaridan biri:", "Trigger (ishga tushiruvchi)", "Deploy (joylash)", "Commit (saqlash)", "Migratsiya (ko'chirish)"],
        ],
      },
    ],
  },
  {
    chapter: CH5,
    topic: "JS yordamida interaktiv elementlar yaratish",
    practice: [],
    lessons: [
      {
        title: "Modal oyna: ochish, yopish va fokus",
        goal: "JavaScript bilan qulay va accessible modal oyna yaratish.",
        points: [
          "Elementni topish: document.querySelector(\".modal\"); hodisa: tugma.addEventListener(\"click\", ...).",
          "class bilan boshqarish: classList.add / remove / toggle(\"ochiq\") — ko'rinish CSS'da, mantiq JS'da.",
          "Zamonaviy usul: <dialog> elementi — dialog.showModal() va dialog.close(); fon (::backdrop) va Esc o'zi ishlaydi.",
          "Yopish yo'llari: «×» tugmasi, Esc tugmasi, fonga bosish. Ochilganda fokus modal ichiga, yopilganda — ochgan tugmaga qaytadi.",
          "Modal ichidagi sarlavha aria-labelledby bilan bog'lanadi; ochiq paytda orqa sahifa aylantirilmaydi.",
        ],
        example: `<button id="och">Batafsil</button>
<dialog id="oyna" aria-labelledby="oyna-sarlavha">
  <h2 id="oyna-sarlavha">Loyiha haqida</h2>
  <p>…</p>
  <button id="yop" aria-label="Yopish">×</button>
</dialog>

const oyna = document.querySelector("#oyna");
document.querySelector("#och").addEventListener("click", () => oyna.showModal());
document.querySelector("#yop").addEventListener("click", () => oyna.close());
oyna.addEventListener("click", (e) => { if (e.target === oyna) oyna.close(); }); // fonga bosish`,
        terms: ["querySelector", "addEventListener", "classList", "<dialog>", "showModal()", "fokus", "::backdrop"],
        homework: [
          "Portfolio kartochkalariga «Batafsil» modalini <dialog> bilan qo'shing (har kartochka o'z ma'lumoti bilan).",
          "Modal Esc, «×» va fonga bosish bilan yopilsin; yopilganda fokus tugmaga qaytsin.",
          "::backdrop ga xira fon va modalga paydo bo'lish animatsiyasini bering.",
        ],
        submit: SUBMIT_WEB,
        links: [{ title: "MDN — <dialog>", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog" }, MDN_JS],
        quiz: [
          ["<dialog> ni modal sifatida ochish:", "dialog.showModal()", "dialog.open = 1", "dialog.display()", "showDialog(dialog)"],
          ["CSS class'ni qo'shish/olib tashlashni almashtirish:", "classList.toggle()", "className.switch()", "style.toggle()", "class.flip()"],
          ["Modal ortidagi fonni bezash uchun pseudo element:", "::backdrop", "::before-modal", "::overlay", "::shadow"],
          ["Modal yopilganda fokus qayerga qaytishi kerak?", "Uni ochgan tugmaga", "Sahifa boshiga", "Hech qayerga", "Footer'ga"],
          ["Bosish hodisasini tinglash:", "addEventListener(\"click\", fn)", "onClickListen(\"click\", fn)", "listen.onclick(\"click\", fn)", "element.event(\"click\", fn)"],
          ["Modal yopishning odatiy klaviatura tugmasi:", "Esc", "Enter", "Space", "Tab"],
        ],
      },
      {
        title: "Akkordeon va tablar",
        goal: "kontentni yig'iladigan bo'limlar va tablar bilan ixcham ko'rsatishni o'rganish.",
        points: [
          "Akkordeon — sarlavha bosilganda ostidagi kontent ochiladi/yopiladi (FAQ bo'limlari). Oddiy yo'l: <details> va <summary>.",
          "JS bilan: tugma aria-expanded=\"true/false\" va panel hidden atributi; bir vaqtda faqat bittasi ochiq bo'lishi ham mumkin.",
          "Tablar — bir joyda bir nechta panel: role=\"tablist\", role=\"tab\", role=\"tabpanel\", aria-selected.",
          "Klaviatura: tablar orasida ← → strelkalar bilan o'tish (WAI-ARIA andozasi).",
          "Hodisalarni delegatsiya qilish: ota elementga bitta listener — e.target.closest(\"button\") bilan qaysi tugma bosilganini aniqlash.",
        ],
        example: `<details><summary>Kurs qancha davom etadi?</summary><p>9 oy, haftasiga 3 dars.</p></details>

document.querySelector(".tablar").addEventListener("click", (e) => {
  const tab = e.target.closest("[role=tab]");
  if (!tab) return;
  document.querySelectorAll("[role=tab]").forEach((t) => t.setAttribute("aria-selected", t === tab));
  document.querySelectorAll("[role=tabpanel]").forEach((p) => (p.hidden = p.id !== tab.dataset.panel));
});`,
        terms: ["akkordeon", "<details>/<summary>", "aria-expanded", "tablist", "aria-selected", "delegatsiya", "closest()"],
        homework: [
          "Kamida 5 ta savolli FAQ akkordeonini yasang (avval <details>, keyin JS va aria-expanded bilan).",
          "«Xizmatlar» bo'limini 3 ta tab bilan qiling; tablar strelkalar bilan ham almashsin.",
          "Hodisa delegatsiyasidan foydalaning (har tugmaga alohida listener emas).",
        ],
        submit: SUBMIT_WEB,
        links: [{ title: "WAI-ARIA — Tabs andozasi", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" }, MDN_JS],
        quiz: [
          ["JS'siz akkordeon uchun HTML elementlari:", "<details> va <summary>", "<dialog> va <form>", "<nav> va <ul>", "<select> va <option>"],
          ["Bo'lim ochiq yoki yopiqligini bildiruvchi atribut:", "aria-expanded", "aria-label", "aria-hidden doim", "data-open"],
          ["Tanlangan tabni bildiruvchi atribut:", "aria-selected", "aria-checked", "selected-tab", "aria-active"],
          ["Hodisa delegatsiyasi nima?", "Ota elementga bitta listener qo'yish", "Har elementga 10 tadan listener", "Hodisalarni butunlay o'chirish", "CSS animatsiyasining bir turi"],
          ["Bosilgan element ichidan eng yaqin tugmani topish:", "e.target.closest(\"button\")", "e.target.parent(\"button\")", "document.find(\"button\")", "e.nearest.button()"],
          ["Panelni yashirish uchun HTML atributi:", "hidden", "invisible", "display", "close"],
        ],
      },
      {
        title: "Slayder va forma validatsiyasi",
        goal: "rasm slayderi va foydalanuvchiga tushunarli javob beradigan forma tekshiruvini yozish.",
        points: [
          "Slayder: joriy indeks (let i = 0), oldingi/keyingi tugmalar, i = (i + 1) % slaydlar.length; translateX(-i * 100%).",
          "Avtomatik aylanish setInterval bilan — sichqoncha ustida yoki fokusda to'xtasin; nuqta-indikatorlar va aria-label.",
          "CSS scroll-snap — JS'siz slayder: overflow-x: auto; scroll-snap-type: x mandatory.",
          "Forma validatsiyasi: brauzerniki (required, type, pattern) + JS'da tushunarli xabar: input.validity, setCustomValidity.",
          "Qachon tekshirish: maydondan chiqqanda (blur) yoki yuborishda (submit — e.preventDefault()), yozish paytida emas (bezovta qiladi).",
          "Muvaffaqiyat holati ham ko'rsatilsin: «Rahmat! Arizangiz qabul qilindi».",
        ],
        example: `const forma = document.querySelector("form");
forma.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = forma.elements.email;
  const xato = document.querySelector("#email-xato");
  if (!email.validity.valid) {
    xato.textContent = "Email to'g'ri emas: masalan, ali@mail.uz";
    email.setAttribute("aria-invalid", "true");
    email.focus();
    return;
  }
  forma.replaceWith(Object.assign(document.createElement("p"), { textContent: "Rahmat! Arizangiz qabul qilindi." }));
});`,
        terms: ["slayder", "setInterval", "scroll-snap", "validity", "setCustomValidity", "preventDefault", "blur"],
        homework: [
          "Kamida 4 ta slaydli slayder yasang: tugmalar, nuqtalar, avtomatik aylanish (hover'da to'xtaydi).",
          "O'tgan darsdagi «Kursga yozilish» formasiga JS validatsiya qo'shing: xatolar maydon yonida, muvaffaqiyat xabari.",
          "Xuddi shu slayderni scroll-snap bilan JS'siz ham yasab, farqini 2–3 gapda yozing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, { title: "MDN — Client-side form validation", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation" }],
        quiz: [
          ["Oxirgi slayddan keyin birinchisiga qaytish formulasi:", "i = (i + 1) % n", "i = i + 1", "i = n - 1", "i = i * 2"],
          ["Formaning sahifani qayta yuklashini to'xtatish:", "e.preventDefault()", "e.stop()", "return true", "form.cancel()"],
          ["JS'siz slayder uchun CSS imkoniyati:", "scroll-snap", "position: sticky", "z-index", "float"],
          ["Maydon to'g'riligini tekshirish xossasi:", "input.validity.valid", "input.isValid()", "input.check.ok", "input.value.valid"],
          ["Xatoni qachon ko'rsatish qulayroq?", "Maydondan chiqqanda yoki yuborishda", "Har bir harf yozilgan zahoti", "Sahifa ochilishi bilan darhol", "Hech qachon, foydalanuvchi o'zi biladi"],
          ["Avtomatik aylanish uchun JS funksiyasi:", "setInterval", "setAttribute", "querySelector", "fetch"],
        ],
      },
    ],
  },
  {
    chapter: CH6,
    topic: "JavaScript (DOM, ES6+, event loop)",
    practice: [],
    lessons: [
      {
        title: "DOM bilan ishlash va hodisalar",
        goal: "sahifa elementlarini JavaScript bilan topish, o'zgartirish, yaratish va hodisalarga javob berish.",
        points: [
          "DOM — brauzer HTML'dan quradigan obyektlar daraxti; JS shu daraxtni o'zgartiradi, ekran o'zi yangilanadi.",
          "Topish: querySelector, querySelectorAll (NodeList — forEach bor); o'zgartirish: textContent, classList, setAttribute, style, dataset.",
          "Yaratish: document.createElement, append/prepend, remove; xavfsizlik: foydalanuvchi matnini innerHTML'ga qo'ymang (XSS) — textContent.",
          "Hodisalar: click, input, change, submit, keydown, scroll; hodisa obyekti e: e.target, e.key, e.preventDefault().",
          "Hodisa yuqoriga ko'tariladi (bubbling) — shuning uchun delegatsiya ishlaydi; e.stopPropagation() kamdan-kam kerak.",
        ],
        example: `const royxat = document.querySelector("#vazifalar");
const input = document.querySelector("#yangi");

document.querySelector("#qosh").addEventListener("click", () => {
  if (!input.value.trim()) return;
  const li = document.createElement("li");
  li.textContent = input.value;          // innerHTML emas — xavfsiz
  royxat.append(li);
  input.value = "";
});
royxat.addEventListener("click", (e) => e.target.closest("li")?.classList.toggle("bajarildi"));`,
        terms: ["DOM", "querySelectorAll", "textContent", "createElement", "dataset", "bubbling", "XSS"],
        homework: [
          "«Vazifalar ro'yxati» (to-do) yasang: qo'shish, bajarildi deb belgilash, o'chirish.",
          "Enter tugmasi bilan ham qo'shilsin (keydown, e.key === \"Enter\").",
          "Bajarilgan vazifalar sonini sarlavhada ko'rsatib boring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, JS_INFO],
        quiz: [
          ["Foydalanuvchi matnini xavfsiz qo'yish uchun:", "textContent", "innerHTML", "outerHTML", "document.write"],
          ["Barcha mos elementlarni topish:", "querySelectorAll", "getElement", "findAll", "selectAll"],
          ["Yangi element yaratish:", "document.createElement(\"li\")", "new HTMLElement(\"li\")", "document.addElement(\"li\")", "document.newTag(\"li\")"],
          ["Bosilgan tugma nomini aniqlash (klaviatura):", "e.key", "e.code faqat", "e.button", "e.value"],
          ["Hodisaning ota elementlarga ko'tarilishi:", "Bubbling", "Hoisting", "Closure", "Callback"],
          ["data-id=\"5\" atributini JS'da o'qish:", "el.dataset.id", "el.data.id()", "el.getData(id)", "el.id.data"],
        ],
      },
      {
        title: "ES6+ imkoniyatlari va event loop",
        goal: "zamonaviy JavaScript sintaksisini va JS kodni qanday tartibda bajarishini tushunish.",
        points: [
          "let/const (var emas); arrow function: (a, b) => a + b; shablon satr: `Salom, ${ism}`.",
          "Destructuring: const { ism, yosh } = user; const [birinchi, ...qolgan] = royxat.",
          "Spread: [...a, ...b], { ...user, yosh: 16 }; default parametrlar; optional chaining user?.manzil?.shahar va ?? operatori.",
          "Massiv metodlari: map, filter, find, some, reduce — sikl o'rniga ifodali kod.",
          "Event loop: JS bitta oqimda ishlaydi — call stack bo'shaganda navbatdagi vazifalar bajariladi. Microtask (Promise) navbati macrotask (setTimeout)dan oldin.",
          "Shuning uchun console.log(1); setTimeout(() => log(2)); Promise.resolve().then(() => log(3)); log(4) → 1, 4, 3, 2.",
        ],
        example: `const kurslar = [
  { nomi: "UI/UX", narx: 300, faol: true },
  { nomi: "Front-end", narx: 350, faol: false },
];
const faollar = kurslar.filter((k) => k.faol).map(({ nomi }) => nomi);
const jami = kurslar.reduce((s, k) => s + k.narx, 0);
console.log(\`Faol: \${faollar.join(", ")}, jami: \${jami}\`);

console.log(1);
setTimeout(() => console.log(2));
Promise.resolve().then(() => console.log(3));
console.log(4); // 1, 4, 3, 2`,
        terms: ["let/const", "arrow function", "shablon satr", "destructuring", "spread", "?.", "map/filter/reduce", "event loop", "microtask"],
        homework: [
          "Kurslar (yoki mahsulotlar) massivi bilan 6 ta vazifa: filter, map, find, some, reduce va destructuring ishlating.",
          "Event loop misolini o'zingiz yozib, natija tartibini oldindan taxmin qiling va tekshiring.",
          "Eski uslubdagi (var, function, for) 15–20 qatorli kodni ES6+ uslubiga qayta yozing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, JS_INFO, { title: "Loupe — event loop vizualizatsiyasi", url: "http://latentflip.com/loupe/" }],
        quiz: [
          ["Qiymati qayta berilmaydigan o'zgaruvchi:", "const", "var", "let", "static"],
          ["Massivdan shartga mos elementlarni ajratish:", "filter", "map", "reduce", "push"],
          ["user?.manzil?.shahar — ?. nima qiladi?", "Qiymat yo'q bo'lsa xatosiz undefined qaytaradi", "Qiymatni xotiradan o'chirib tashlaydi", "Ichma-ich takrorlanuvchi sikl yaratadi", "Barcha qiymatlarni matnga aylantiradi"],
          ["const { ism } = user — bu nima?", "Destructuring", "Spread", "Closure", "Hoisting"],
          ["Qaysi biri birinchi bajariladi?", "Promise.then (microtask)", "setTimeout (macrotask)", "Ikkalasi bir vaqtda", "Tasodifiy"],
          ["Massiv elementlari yig'indisi uchun qulay metod:", "reduce", "filter", "find", "some"],
        ],
      },
    ],
  },
  {
    chapter: CH6,
    topic: "Asinxron JavaScript: Promise, async/await, fetch",
    practice: [],
    lessons: [
      {
        title: "Asinxronlik, callback va Promise",
        goal: "vaqt talab qiladigan amallar sahifani «qotirmasligi» uchun asinxron kod yozishni tushunish.",
        points: [
          "Asinxron amal — natijasi keyinroq keladigan ish: serverdan ma'lumot, taymer, fayl o'qish. Kutish paytida sahifa ishlashda davom etadi.",
          "Callback — natija tayyor bo'lganda chaqiriladigan funksiya; ichma-ich callbacklar — «callback hell».",
          "Promise — kelajakdagi natija: pending → fulfilled (resolve) yoki rejected (reject).",
          ".then(natija => …) .catch(xato => …) .finally(() => …) — zanjir.",
          "Bir nechta so'rov: Promise.all([...]) — hammasi tayyor bo'lganda; Promise.race — birinchisi; Promise.allSettled — har birining holati.",
        ],
        example: `const kut = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

kut(1000)
  .then(() => console.log("1 soniya o'tdi"))
  .then(() => kut(500))
  .then(() => console.log("yana yarim soniya"))
  .catch((e) => console.error("Xato:", e))
  .finally(() => console.log("tugadi"));`,
        terms: ["asinxron", "callback", "callback hell", "Promise", "resolve/reject", "then/catch", "Promise.all"],
        homework: [
          "kut(ms) funksiyasi bilan svetofor simulyatsiyasini yozing: qizil 3s → sariq 1s → yashil 3s (Promise zanjiri).",
          "Tasodifan 50% holatda reject bo'ladigan Promise yozing va .catch bilan xatoni sahifada ko'rsating.",
          "Promise.all bilan 3 ta turli vaqtli kutishni parallel bajaring va umumiy vaqtni o'lchang.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, JS_INFO],
        quiz: [
          ["Promise'ning boshlang'ich holati:", "pending", "fulfilled", "rejected", "done"],
          ["Promise xatosini ushlash:", ".catch()", ".then() faqat", ".error()", ".fail()"],
          ["Hamma promise'lar tugashini kutish:", "Promise.all", "Promise.first", "Promise.wait", "Promise.any doim"],
          ["Ichma-ich callbacklar muammosi qanday ataladi?", "Callback hell", "Event loop", "Hoisting", "Bubbling"],
          ["Xato bo'lsa ham, bo'lmasa ham bajariladigan blok:", ".finally()", ".always()", ".end()", ".done()"],
          ["Asinxron kodning asosiy foydasi:", "Kutish paytida sahifa qotib qolmaydi", "Kod har doim ikki baravar qisqaradi", "Internet tezligi sezilarli oshadi", "CSS fayllar tezroq ulanadi"],
        ],
      },
      {
        title: "async/await, fetch va xatolarni qayta ishlash",
        goal: "fetch bilan serverdan ma'lumot olish va async/await'da xatolarni to'g'ri boshqarish.",
        points: [
          "async funksiya har doim Promise qaytaradi; await — Promise natijasini kutadi (kod sinxron kabi o'qiladi).",
          "fetch(url) → Response; await res.json() — JSON'ni obyektga aylantirish. res.ok false bo'lsa (404, 500) — xatoni o'zingiz tashlang.",
          "try { … } catch (e) { … } finally { … } — tarmoq xatolari va server xatolarini ushlash.",
          "UX holatlari: yuklanmoqda (skeleton/spinner) → ma'lumot → bo'sh holat → xato (va «Qayta urinish» tugmasi).",
          "POST so'rov: fetch(url, { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify(data) }).",
          "Bepul o'quv API'lari: jsonplaceholder.typicode.com, dummyjson.com.",
        ],
        example: `async function mahsulotlar() {
  holat.textContent = "Yuklanmoqda…";
  try {
    const res = await fetch("https://dummyjson.com/products?limit=6");
    if (!res.ok) throw new Error("Server xatosi: " + res.status);
    const { products } = await res.json();
    royxat.replaceChildren(...products.map((p) => Object.assign(document.createElement("li"), { textContent: p.title })));
    holat.textContent = "";
  } catch (e) {
    holat.textContent = "Yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.";
  }
}`,
        terms: ["async", "await", "fetch", "Response", "res.json()", "res.ok", "try/catch", "JSON.stringify"],
        homework: [
          "dummyjson.com'dan mahsulotlarni yuklab, kartochkalar ko'rinishida chiqaring (rasm, nom, narx).",
          "Yuklanish (skeleton), xato va bo'sh holatlarni chiroyli ko'rsating; «Qayta urinish» tugmasi bo'lsin.",
          "Internetni o'chirib (DevTools → Network → Offline) xato holatini sinab, skrinshot qiling.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, { title: "DummyJSON", url: "https://dummyjson.com/" }],
        quiz: [
          ["async funksiya nima qaytaradi?", "Promise", "Har doim string", "undefined faqat", "Massiv"],
          ["JSON javobni obyektga aylantirish:", "await res.json()", "res.text().obj", "JSON.stringify(res)", "res.parse()"],
          ["Server 404 qaytarsa, fetch o'zi xato tashlaydimi?", "Yo'q, res.ok ni tekshirish kerak", "Ha, catch o'zi har doim ushlaydi", "Sahifa avtomatik yopilib qoladi", "Brauzer sahifani qayta yuklaydi"],
          ["async/await'da xatoni ushlash:", "try / catch", "if / else faqat", "switch", "for / of"],
          ["Obyektni POST uchun matnga aylantirish:", "JSON.stringify(data)", "JSON.parse(data)", "data.toText()", "String.json(data)"],
          ["Ma'lumot yuklanayotganda foydalanuvchiga nima ko'rsatiladi?", "Yuklanish holati (skeleton yoki spinner)", "Bo'sh oq ekran, hech qanday belgisiz", "Darhol qizil xato xabari oynasi", "Oldingi sahifa qayta ochilib qoladi"],
        ],
      },
    ],
  },
  {
    chapter: CH6,
    topic: "Modulyar JavaScript va komponent yondashuvi",
    practice: [],
    lessons: [
      {
        title: "ES modullar: import va export",
        goal: "katta kodni mantiqiy fayllarga (modullarga) ajratish va ularni ulashni o'rganish.",
        points: [
          "Modul — o'z ichida yopiq fayl; tashqariga faqat export qilinganlar chiqadi. Global o'zgaruvchilar to'qnashuvi yo'qoladi.",
          "Nomli eksport: export function formatNarx() {} → import { formatNarx } from \"./utils.js\".",
          "Default eksport: export default class Karta {} → import Karta from \"./karta.js\". Bir faylda bitta default.",
          "Brauzerda: <script type=\"module\" src=\"main.js\"></script>; import yo'lida .js kengaytmasi yoziladi; Live Server orqali oching (file:// da ishlamaydi).",
          "Tuzilma namunasi: main.js (ishga tushirish), api.js (fetch), ui/ (komponentlar), utils.js (yordamchilar), state.js (holat).",
        ],
        example: `// utils.js
export const formatNarx = (n) => n.toLocaleString("uz-UZ") + " so'm";

// api.js
export async function olish(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

// main.js
import { formatNarx } from "./utils.js";
import { olish } from "./api.js";`,
        terms: ["modul", "export", "import", "default export", "type=\"module\"", "papka tuzilmasi"],
        homework: [
          "O'tgan darsdagi mahsulotlar sahifasini modullarga ajrating: api.js, utils.js, ui.js, main.js.",
          "Kamida bitta default va ikkita nomli eksport ishlating.",
          "Papka tuzilmasini README.md da qisqa izoh bilan yozing.",
        ],
        submit: SUBMIT_WEB,
        links: [{ title: "MDN — JavaScript modules", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules" }],
        quiz: [
          ["Brauzerda modul skriptini ulash:", "<script type=\"module\">", "<script module=\"true\">", "<module src=\"main.js\">", "<script lang=\"es6\">"],
          ["Nomli eksportni import qilish:", "import { nom } from \"./f.js\"", "import nom from \"./f.js\" har doim", "require(nom)", "include nom"],
          ["Bir faylda nechta default eksport bo'lishi mumkin?", "Bitta", "Cheklanmagan", "Ikkita", "Umuman bo'lmaydi"],
          ["Modullarning asosiy foydasi:", "Kod tartibli va global to'qnashuvlar yo'q", "Sahifa ancha og'irroq bo'lib qoladi", "CSS fayllar umuman kerak bo'lmaydi", "Server va hosting kerak bo'lmaydi"],
          ["Modulli sahifa file:// da ochilsa:", "Ishlamaydi — lokal server kerak", "Ancha tezroq ishlaydi", "Faqat CSS qismi ishlaydi", "Hech qanday farqi yo'q"],
          ["fetch bilan ishlaydigan kodni qaysi modulga qo'ygan ma'qul?", "api.js", "style.css", "index.html", "README.md"],
        ],
      },
      {
        title: "Qayta ishlatiladigan komponentlar",
        goal: "UI'ni mustaqil, qayta ishlatiladigan bo'laklarga (komponentlarga) bo'lib yozishni o'rganish — React'ga tayyorgarlik.",
        points: [
          "Komponent — o'z vazifasi, tuzilishi va ko'rinishi bo'lgan UI bo'lagi: Tugma, Karta, Modal, Qidiruv maydoni.",
          "Funksiya-komponent: ma'lumot (props) oladi va DOM element qaytaradi: Karta({ nomi, narx, rasm }) → <article>.",
          "Bir komponent — bir vazifa; ichki tafsilotlar yashirin, tashqariga oddiy interfeys (parametrlar va hodisalar — onTanlash callback).",
          "Dizayn tizimi bilan bog'liqlik: Figma'dagi komponentlar (UI kit) ↔ koddagi komponentlar; nomlar bir xil bo'lsin.",
          "Holat o'zgarsa — ro'yxatni qayta chizish (render) funksiyasi; bu yondashuv React'da avtomatlashtirilgan.",
        ],
        example: `export function Karta({ nomi, narx, rasm }, onTanlash) {
  const el = document.createElement("article");
  el.className = "karta";
  el.innerHTML = '<img alt=""><h3></h3><p class="narx"></p><button>Savatga</button>';
  el.querySelector("img").src = rasm;
  el.querySelector("h3").textContent = nomi;
  el.querySelector(".narx").textContent = narx + " so'm";
  el.querySelector("button").addEventListener("click", () => onTanlash(nomi));
  return el;
}

// render
royxat.replaceChildren(...mahsulotlar.map((m) => Karta(m, (nomi) => savat.push(nomi))));`,
        terms: ["komponent", "props", "render", "callback", "UI kit", "dizayn tizimi"],
        homework: [
          "Kamida 3 ta komponent yozing (Karta, Tugma, Modal yoki Badge) va mahsulotlar sahifasida ishlating.",
          "Karta komponenti tashqaridan callback olsin (masalan, «Savatga» bosilganda) — savat soni sarlavhada yangilansin.",
          "Figma'dagi UI kit komponentlaringiz bilan koddagilarni solishtirib jadval tuzing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS, JS_INFO],
        quiz: [
          ["Komponentga tashqaridan beriladigan ma'lumot (React atamasi):", "props", "state faqat", "style", "route"],
          ["Yaxshi komponentning belgisi:", "Bitta aniq vazifani bajaradi", "Hamma narsani qiladi", "Global o'zgaruvchilarga tayanadi", "Faqat bir marta ishlatiladi"],
          ["Komponent hodisani tashqariga qanday bildiradi?", "Callback funksiya chaqiradi", "alert() oynasini chiqarib", "Sahifani qayta yuklab", "console.log yozib qo'yib"],
          ["Holat o'zgarganda ro'yxatni qayta chizish nima deyiladi?", "Render", "Deploy", "Commit", "Fetch"],
          ["Figma'dagi UI kit va koddagi komponentlar nomlari bir xil bo'lishi foydasi:", "Dizayner va dasturchi bir tilda gapiradi", "Figma fayl hajmi sezilarli kichrayadi", "Sayt va internet tezligi oshib ketadi", "Hech qanday foydasi yo'q, odat xolos"],
          ["Komponent yondashuvi qaysi kutubxonaning asosida?", "React", "jQuery UI faqat", "Bootstrap Icons", "Lodash"],
        ],
      },
    ],
  },
  {
    chapter: CH6,
    topic: "JavaScript orqali interaktiv UI yaratish",
    practice: [],
    lessons: [
      {
        title: "Dinamik ro'yxatlar, qidiruv va filtrlar",
        goal: "foydalanuvchi kiritishiga qarab darhol yangilanadigan ro'yxat, qidiruv va filtrlar yaratish.",
        points: [
          "Ma'lumot (massiv) — haqiqat manbai; UI undan render qilinadi. Filtr ma'lumotni o'zgartirmaydi, ko'rsatiladigan nusxani tanlaydi.",
          "Qidiruv: input hodisasi, matnni kichik harfga o'tkazib includes bilan solishtirish; debounce (300ms) — har harfda og'ir ish qilmaslik.",
          "Filtrlar: kategoriya tugmalari (chip), narx oralig'i, «faqat mavjud» — barcha shartlar birga qo'llanadi.",
          "Saralash: sort((a, b) => a.narx - b.narx) — nusxada ([...royxat].sort).",
          "Bo'sh holat: «Hech narsa topilmadi» va filtrlarni tozalash tugmasi; natijalar soni ko'rsatiladi (aria-live=\"polite\").",
        ],
        example: `let qidiruv = "", kategoriya = "hammasi";
const korinadi = () => mahsulotlar
  .filter((m) => kategoriya === "hammasi" || m.kategoriya === kategoriya)
  .filter((m) => m.nomi.toLowerCase().includes(qidiruv));

function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
input.addEventListener("input", debounce((e) => { qidiruv = e.target.value.trim().toLowerCase(); render(); }));`,
        terms: ["render", "haqiqat manbai", "filter", "includes", "debounce", "sort", "bo'sh holat", "aria-live"],
        homework: [
          "Mahsulotlar sahifasiga qidiruv (debounce bilan), kategoriya filtrlari va narx bo'yicha saralash qo'shing.",
          "Natijalar sonini va «Hech narsa topilmadi» holatini ko'rsating.",
          "Barcha filtrlarni bir bosishda tozalovchi tugma qo'shing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_JS],
        quiz: [
          ["Har harfda emas, yozish to'xtaganda ishlash usuli:", "Debounce", "Bubbling", "Hoisting", "Polling"],
          ["Matnda so'z borligini tekshirish:", "includes()", "indexOf() === 0 faqat", "equals()", "contains() doim"],
          ["Asl massivni buzmasdan saralash:", "[...royxat].sort(...)", "royxat.sort() har doim", "royxat.order()", "sort(royxat, true)"],
          ["Natijalar soni o'zgarganini ekran o'quvchiga bildirish:", "aria-live=\"polite\"", "aria-hidden", "role=\"img\"", "tabindex=\"-1\""],
          ["Filtr natijasi bo'sh bo'lsa nima ko'rsatiladi?", "«Hech narsa topilmadi» va tozalash tugmasi", "Bo'sh oq joy, hech qanday xabarsiz", "Qizil xato oynasi va ogohlantirish", "Sahifa yopilib, boshiga qaytadi"],
          ["Narx bo'yicha o'sish tartibida saralash:", "sort((a, b) => a.narx - b.narx)", "sort((a, b) => b.narx - a.narx)", "sort(narx)", "reverse()"],
        ],
      },
      {
        title: "localStorage va holatni boshqarish",
        goal: "foydalanuvchi tanlovlarini brauzerda saqlash va ilova holatini bir joydan boshqarish.",
        points: [
          "localStorage — brauzerda doimiy saqlanadigan kalit-qiymat (faqat matn): setItem, getItem, removeItem. sessionStorage — oyna yopilguncha.",
          "Obyektlarni saqlash: JSON.stringify bilan yozish, JSON.parse bilan o'qish; buzilgan qiymat uchun try/catch va sukut qiymati.",
          "Maxfiy ma'lumot (parol, token) localStorage'da saqlanmaydi — har qanday skript o'qiy oladi.",
          "Holat (state) — bitta obyekt: { savat: [], mavzu: \"light\", filtr: {...} }. O'zgartirish faqat bitta funksiya orqali → saqlash → render.",
          "Misollar: qorong'i mavzu tanlovi, savat, sevimlilar, oxirgi ochilgan tab.",
        ],
        example: `const KALIT = "dokon-holat";
const holat = (() => {
  try { return { savat: [], mavzu: "light", ...JSON.parse(localStorage.getItem(KALIT)) }; }
  catch { return { savat: [], mavzu: "light" }; }
})();

function yangila(ozgarish) {
  Object.assign(holat, ozgarish);
  localStorage.setItem(KALIT, JSON.stringify(holat));
  render();
}
yangila({ mavzu: "dark" });`,
        terms: ["localStorage", "sessionStorage", "JSON.stringify/parse", "state", "render", "sukut qiymati"],
        homework: [
          "Mahsulotlar sahifasiga savat qo'shing: sahifa yangilansa ham savat saqlanib qolsin (localStorage).",
          "Qorong'i/yorug' mavzu almashtirgichini yasang va tanlovni eslab qolsin.",
          "Holatni bitta obyektda saqlang va o'zgartirishni faqat bitta funksiya orqali bajaring.",
        ],
        submit: SUBMIT_WEB,
        links: [{ title: "MDN — Web Storage API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API" }],
        quiz: [
          ["localStorage qanday qiymatlarni saqlaydi?", "Faqat matn (string)", "Har qanday obyektni to'g'ridan-to'g'ri", "Faqat sonlarni", "Faqat rasmlarni"],
          ["Obyektni localStorage'ga yozishdan oldin:", "JSON.stringify()", "JSON.parse()", "toString() faqat", "Object.freeze()"],
          ["Oyna yopilganda o'chadigan saqlash joyi:", "sessionStorage", "localStorage", "Cookie doim", "IndexedDB"],
          ["localStorage'da saqlamaslik kerak bo'lgan narsa:", "Parol va tokenlar", "Mavzu tanlovi", "Savat", "Til tanlovi"],
          ["Qiymatni o'qish metodi:", "localStorage.getItem(\"kalit\")", "localStorage.read(\"kalit\")", "localStorage[\"kalit\"].get()", "storage.load()"],
          ["Holatni bitta funksiya orqali o'zgartirish foydasi:", "Saqlash va render hech qachon unutilmaydi", "Kod ataylab uzunroq va murakkab bo'ladi", "Sahifa sezilarli darajada sekinlashadi", "Hech qanday foydasi yo'q, faqat odat"],
        ],
      },
    ],
  },
  {
    chapter: CH6,
    topic: "Prototip dizaynni HTML/CSS/JavaScript'da kodlash. Oraliq nazorat",
    practice: [],
    lessons: [
      {
        title: "Figma prototipini piksel aniqlikda kodlash",
        goal: "1-chorakda yaratilgan Figma prototipini ishlaydigan, responsiv va interaktiv sahifaga aylantirish.",
        points: [
          "Tayyorgarlik: Figma Dev Mode'dan ranglar, shriftlar, bo'shliqlar (spacing scale) va radiuslarni CSS o'zgaruvchilariga ko'chirish (:root { --rang-asosiy: … }).",
          "Komponentlarni ajratish: Figma'dagi har komponent → HTML bo'lak + CSS class + kerak bo'lsa JS komponent.",
          "Piksel aniqlik: maket ustiga screenshot qo'yib solishtirish (PerfectPixel kengaytmasi yoki opacity bilan).",
          "Interaktivlik: prototipdagi o'tishlar (modal, tab, menyu, forma) JS'da; holatlar (hover, focus, disabled, xato) CSS'da.",
          "Yakuniy tekshiruv: responsiv (360 / 768 / 1280), Lighthouse (Accessibility ≥ 90), klaviatura bilan o'tish.",
        ],
        terms: ["design tokens", "CSS o'zgaruvchilari", "Dev Mode", "piksel aniqlik", "holatlar", "Lighthouse"],
        homework: [
          "Figma prototipingizdagi kamida 2 ta ekranni HTML/CSS/JS'da kodlang (navigatsiya, kamida bitta modal yoki forma ishlasin).",
          "Ranglar, shriftlar va bo'shliqlarni :root dagi CSS o'zgaruvchilari sifatida yozing.",
          "Maket bilan kodni yonma-yon solishtirgan skrinshot va Lighthouse natijasini yuboring.",
        ],
        submit: "Figma havolasini, GitHub/Netlify havolasini va solishtirish skrinshotlarini yuboring.",
        links: [{ title: "Figma — Dev Mode", url: "https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode" }, MDN_CSS],
        quiz: [
          ["Figma'dagi ranglar va o'lchamlarni CSS'da saqlashning eng yaxshi usuli:", "CSS o'zgaruvchilari (:root)", "Har joyda qo'lda HEX yozish", "Har tegga inline stil berish", "Ranglarni rasm qilib qo'yish"],
          ["Design tokens nima?", "Rang, shrift, bo'shliq kabi asosiy dizayn qiymatlari", "Foydalanuvchilarning parollari va login ro'yxati", "Server va API uchun maxfiy kalitlar to'plami", "Loyiha fayllari va papkalarining nomlari"],
          ["Maket va kodni solishtirish usuli:", "Maket skrinshotini ustiga qo'yib solishtirish", "Taxminan, ko'z bilan chamalab solishtirish", "Faqat telefon ekranida ochib ko'rish bilan", "Solishtirish umuman shart emas, kod yetadi"],
          ["Interaktiv holatlardan biri:", "disabled", "deploy", "commit", "SERIAL"],
          ["Kodlangan sahifani qaysi kengliklarda tekshirish kerak?", "Telefon, planshet va kompyuter", "Faqat 1920px monitorda", "Faqat 360px telefonda", "Tekshirish shart emas"],
          ["Figma'da CSS qiymatlarini ko'rish rejimi:", "Dev Mode", "Prototype", "FigJam", "Comments"],
        ],
      },
      {
        title: "Oraliq nazorat: interaktiv prototip himoyasi",
        goal: "chorak davomida o'rganilgan HTML, CSS va JavaScript bilimlarini amaliy loyiha va test orqali tekshirish.",
        points: [
          "Amaliy qism: kodlangan prototipni taqdim etish — semantik HTML, responsivlik, animatsiyalar, interaktiv elementlar, fetch yoki localStorage.",
          "Himoya: 3–5 daqiqa — qaysi muammoni yechadi, qanday qarorlar qabul qilindi, qiyinchiliklar, keyingi qadamlar.",
          "Nazariy qism: accessibility, media so'rovlar, animatsiya, DOM, ES6+, Promise va async/await, modullar.",
          "Baholash: dizaynga moslik, kod sifati va tuzilmasi, accessibility, ishlashi va taqdimot.",
        ],
        homework: [],
        quiz: [
          ["Bezak rasmining alt qiymati:", "alt=\"\"", "alt=\"rasm\"", "alt=\"bezak\"", "alt yozilmaydi"],
          ["Mobile-first'da kengroq ekran uchun shart:", "@media (min-width: ...)", "@media (max-width: ...)", "@media print", "@media (hover: none)"],
          ["Animatsiya uchun eng yengil xossalar:", "transform va opacity", "width va height", "top va left", "margin va border"],
          ["<dialog> ni modal ochish:", "showModal()", "open()", "display()", "show(true)"],
          ["Xavfsiz matn qo'yish:", "textContent", "innerHTML", "document.write", "outerHTML"],
          ["Massivdan shart bo'yicha ajratish:", "filter", "map", "reduce", "join"],
          ["async funksiya qaytaradi:", "Promise", "string", "null", "array"],
          ["fetch'da 404 holatini aniqlash:", "res.ok tekshiriladi", "catch o'zi ushlaydi", "Brauzer yopiladi", "Aniqlab bo'lmaydi"],
          ["Nomli import:", "import { a } from \"./a.js\"", "import a() from \"./a.js\"", "require(\"./a.js\").a()", "include { a } \"./a.js\""],
          ["localStorage'ga obyektni yozishdan oldin:", "JSON.stringify", "JSON.parse", "Object.keys", "String.raw"],
        ],
      },
    ],
  },
];

export const UX10_Q2_PLAN = buildPlan("ux10", "Advanced Front-end: semantik HTML, responsiv dizayn va JavaScript", TOPICS, 2);
