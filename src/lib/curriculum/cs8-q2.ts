import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// 8-sinf · Web Full-stack dasturlash — 2-chorak (7 hafta, 21 mashg'ulot), qo'llanmaning dars soatlari jadvali bo'yicha.
// Testlar darsning o'zida (bank «Testlar» bo'limi 1-chorakniki bo'lib qoladi).

const CH1 = "I bob. Front-end dasturlash asoslari. HTML va CSS";

const MDN_HTML = { title: "MDN — HTML qo'llanmasi", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content" };
const MDN_CSS = { title: "MDN — CSS qo'llanmasi", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics" };
const SUBMIT_WEB = "index.html (va style.css) fayllarini yoki CodePen havolasini hamda brauzerdagi natija skrinshotini yuboring.";

const TOPICS: TopicDraft[] = [
  {
    chapter: CH1,
    topic: "Internet qanday ishlaydi? DNS, hosting, domen. Front-end va Back-end texnologiyalari",
    practice: [],
    lessons: [
      {
        title: "Internet qanday ishlaydi? DNS, hosting, domen. Front-end va Back-end",
        goal: "veb-sayt brauzerga qanday yetib kelishini va Front-end hamda Back-end vazifalarini tushunish.",
        points: [
          "Mijoz–server arxitekturasi: brauzer (mijoz) so'rov yuboradi, server javob qaytaradi. Javob — HTML, CSS, JS, rasm va boshqa fayllar.",
          "Domen — saytning eslab qolinadigan nomi (itxiva.uz). IP manzil — serverning raqamli manzili (masalan, 104.21.3.7).",
          "DNS — «internet telefon kitobi»: domen nomini IP manzilga aylantiradi. Brauzer avval DNS'dan IP'ni so'raydi, keyin serverga ulanadi.",
          "Hosting — sayt fayllari saqlanadigan va kecha-kunduz ishlaydigan server xizmati. Domen va hosting alohida sotib olinadi.",
          "HTTP — so'rov va javob qoidalari; HTTPS — shifrlangan HTTP (manzil satridagi qulf belgisi).",
          "Front-end — foydalanuvchi ko'radigan qism (HTML, CSS, JavaScript). Back-end — server tomoni: ma'lumotlar bazasi, login, hisob-kitob (Python, Django, PostgreSQL).",
          "Full-stack dasturchi ikkala qismni ham biladi. Bu chorakda Front-end'dan — HTML va CSS'dan boshlaymiz.",
        ],
        terms: ["mijoz", "server", "domen", "IP manzil", "DNS", "hosting", "HTTP/HTTPS", "Front-end", "Back-end"],
        homework: [
          "Sevimli 3 ta saytingiz domenini yozing va har birining domen zonasini (.uz, .com, .org …) ko'rsating.",
          "Brauzerda biror sayt ochilganda nima sodir bo'lishini 5 qadamda o'z so'zlaringiz bilan yozing (domen → DNS → IP → server → sahifa).",
          "Front-end va Back-end farqini kundalik hayotdan misol bilan tushuntiring (masalan, restoran zali va oshxona).",
        ],
        submit: "javoblarni matn ko'rinishida yuboring.",
        links: [{ title: "MDN — Internet qanday ishlaydi", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work" }],
        quiz: [
          ["DNS nima qiladi?", "Domen nomini IP manzilga aylantiradi", "Sayt fayllarini serverda saqlab turadi", "Sahifani rang va shriftlar bilan bezaydi", "Foydalanuvchi parollarini shifrlaydi"],
          ["Sayt fayllari kecha-kunduz turadigan xizmat qanday ataladi?", "Hosting", "Domen", "Brauzer", "Router"],
          ["Qaysi biri Front-end texnologiyasi?", "CSS", "PostgreSQL", "Django", "Linux server"],
          ["HTTPS ning HTTP dan asosiy farqi nima?", "Ma'lumotlar shifrlangan holda uzatiladi", "Sahifa ikki baravar tezroq chiziladi", "Rasmlar yuqori sifatda ko'rsatiladi", "Domen nomi umuman kerak bo'lmaydi"],
          ["Mijoz–server modelida brauzer kim?", "Mijoz", "Server", "Hosting", "DNS"],
          ["Ma'lumotlar bazasi bilan ishlash qaysi qismga tegishli?", "Back-end", "Front-end", "Dizayn", "Brauzer"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "HTML hujjatining umumiy strukturasi va asosiy teglari, atributlari",
    practice: [],
    lessons: [
      {
        title: "HTML hujjati tuzilishi, asosiy teglar va atributlar",
        goal: "HTML hujjat skeletini yozish va matnli sahifa yaratishni o'rganish.",
        points: [
          "HTML — sahifa tuzilishini belgilash tili. Teg ochiladi va yopiladi: <p>matn</p>. Ba'zilari yopilmaydi: <br>, <img>.",
          "Hujjat skeleti: <!DOCTYPE html>, <html lang=\"uz\">, <head> (sahifa haqida ma'lumot) va <body> (ko'rinadigan qism).",
          "<head> ichida: <meta charset=\"UTF-8\"> (o'zbek harflari to'g'ri chiqishi uchun), <title> (brauzer yorlig'idagi nom).",
          "Sarlavhalar <h1>…<h6>: sahifada bitta <h1>. Matn: <p>, <strong> (muhim), <em> (urg'u), <br> (yangi qator), <hr> (chiziq).",
          "Atribut — tegga qo'shimcha ma'lumot: nom=\"qiymat\". Masalan: lang, id, class, title.",
          "VS Code'da «!» yozib Tab bosilsa skelet tayyor bo'ladi; «Live Server» kengaytmasi o'zgarishni darhol ko'rsatadi.",
        ],
        example: `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <title>Mening sahifam</title>
</head>
<body>
  <h1>Salom, men Aliman!</h1>
  <p>Men <strong>8-sinfda</strong> o'qiyman va <em>dasturlashni</em> yoqtiraman.</p>
</body>
</html>`,
        terms: ["teg", "atribut", "<head>", "<body>", "<h1>", "<p>", "DOCTYPE"],
        homework: [
          "«Men haqimda» sahifasini yarating: <h1> da ismingiz, kamida 3 ta <p> paragraf, <strong> va <em> teglari ishlatilsin.",
          "<title> ga «Ism Familiya — portfolio» deb yozing va lang=\"uz\" atributini qo'ying.",
          "Sahifa oxiriga <hr> va sana yozilgan kichik paragraf qo'shing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_HTML, { title: "VS Code yuklab olish", url: "https://code.visualstudio.com/" }],
        quiz: [
          ["Sahifaning ko'rinadigan qismi qaysi teg ichida yoziladi?", "<body>", "<head>", "<title>", "<meta>"],
          ["Brauzer yorlig'idagi nomni qaysi teg belgilaydi?", "<title>", "<h1>", "<header>", "<name>"],
          ["Sahifada nechta <h1> bo'lishi tavsiya etiladi?", "Bitta", "Ikkita", "Oltita", "Cheklanmagan"],
          ["O'zbek harflari to'g'ri chiqishi uchun nima yoziladi?", "<meta charset=\"UTF-8\">", "<meta name=\"language\" content=\"uz\">", "<html charset=\"uzbek\">", "<body lang=\"uz-latin\">"],
          ["Qaysi teg yopuvchi tegsiz yoziladi?", "<br>", "<p>", "<h2>", "<strong>"],
          ["lang=\"uz\" bu nima?", "Atribut", "Teg", "Selektor", "Xossa"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Jadval, ro'yxat va forma elementlari bilan ishlash teglari",
    practice: [],
    lessons: [
      {
        title: "Jadvallar, ro'yxatlar va formalar",
        goal: "ma'lumotni jadval va ro'yxatda ko'rsatish hamda foydalanuvchidan ma'lumot oladigan forma tuzish.",
        points: [
          "Ro'yxatlar: <ul> — tartibsiz (nuqtali), <ol> — tartibli (raqamli); har bir band <li>.",
          "Jadval: <table> → qator <tr> → katak <td>; sarlavha katagi <th>. colspan/rowspan — kataklarni birlashtirish.",
          "Forma: <form> ichida <label> va <input>. type: text, email, password, number, date, checkbox, radio.",
          "<label for=\"ism\"> va <input id=\"ism\"> bog'lanadi: yozuvga bosilsa maydon tanlanadi (qulaylik).",
          "Boshqa elementlar: <textarea> (ko'p qatorli matn), <select> va <option> (ro'yxatdan tanlash), <button type=\"submit\">.",
          "required, placeholder, min/max atributlari brauzerning o'zida tekshiruv beradi.",
        ],
        example: `<form>
  <label for="ism">Ism:</label>
  <input id="ism" type="text" placeholder="Ismingiz" required>
  <label for="sinf">Sinf:</label>
  <select id="sinf"><option>8-A</option><option>8-B</option></select>
  <button type="submit">Yuborish</button>
</form>`,
        terms: ["<ul>", "<ol>", "<li>", "<table>", "<tr>", "<td>", "<form>", "<input>", "<label>"],
        homework: [
          "Haftalik dars jadvalingizni <table> bilan tuzing: kunlar — ustunlar, darslar — qatorlar, sarlavhalar <th> da.",
          "Sevimli 5 ta kitob yoki filmingizni <ol> ro'yxatida yozing.",
          "«To'garakka yozilish» formasini yarating: ism, email, sinf (<select>), qiziqishlar (checkbox) va «Yuborish» tugmasi.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_HTML],
        quiz: [
          ["Raqamlangan ro'yxat qaysi teg bilan yoziladi?", "<ol>", "<ul>", "<li>", "<dl>"],
          ["Jadvalning bitta qatori qaysi teg?", "<tr>", "<td>", "<th>", "<table>"],
          ["Jadval sarlavha katagi qaysi teg?", "<th>", "<td>", "<head>", "<caption>"],
          ["Parol kiritish maydoni qanday yoziladi?", "<input type=\"password\">", "<input type=\"secret\">", "<password>", "<input type=\"hide\">"],
          ["Maydonni to'ldirish majburiy bo'lishi uchun qaysi atribut?", "required", "placeholder", "value", "checked"],
          ["Ro'yxatdan bitta variant tanlash uchun qaysi element qulay?", "<select>", "<textarea>", "<table>", "<ol>"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Havolalar va navigatsiya uchun teglar. Rasmlar va media elementlari",
    practice: [],
    lessons: [
      {
        title: "Havolalar, navigatsiya, rasmlar va media",
        goal: "sahifalarni havolalar bilan bog'lash, rasm, audio va video joylash.",
        points: [
          "Havola: <a href=\"manzil\">matn</a>. To'liq manzil (https://…) yoki nisbiy manzil (about.html).",
          "target=\"_blank\" — havolani yangi oynada ochadi; href=\"#bolim\" — shu sahifadagi id=\"bolim\" elementiga o'tadi; mailto: — pochta.",
          "Navigatsiya menyusi — havolalar ro'yxati: <nav><ul><li><a>…</a></li></ul></nav>.",
          "Rasm: <img src=\"rasm.jpg\" alt=\"tavsif\">. alt — rasm chiqmasa yoki ekran o'quvchi uchun matn (majburiy deb hisoblang).",
          "Rasm formatlari: JPG (foto), PNG (shaffof fon), SVG (vektor, belgilar), WebP (yengil, zamonaviy).",
          "Media: <video src controls> va <audio src controls>; YouTube video — <iframe> orqali joylanadi.",
        ],
        example: `<nav>
  <a href="index.html">Bosh sahifa</a>
  <a href="about.html">Men haqimda</a>
  <a href="https://itxiva.uz" target="_blank">IT Xiva</a>
</nav>
<img src="images/men.jpg" alt="Mening rasmim" width="300">`,
        terms: ["<a>", "href", "target", "<img>", "src", "alt", "<video>", "<audio>"],
        homework: [
          "Portfoliongizga ikkinchi sahifa (about.html) qo'shing va ikkala sahifaga bir xil navigatsiya menyusi yozing.",
          "Sahifaga kamida 2 ta rasm joylang — har biriga mazmunli alt yozing.",
          "Bitta foydali YouTube darsligini <iframe> bilan joylang va pastiga havolasini yangi oynada ochiladigan qilib qo'ying.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_HTML],
        quiz: [
          ["Havola manzili qaysi atributda yoziladi?", "href", "src", "alt", "link"],
          ["Havolani yangi oynada ochish uchun nima yoziladi?", "target=\"_blank\"", "open=\"new\"", "href=\"new\"", "window=\"yes\""],
          ["Rasm chiqmasa ko'rinadigan matn qaysi atributda?", "alt", "title", "src", "name"],
          ["Shaffof fonli rasm uchun qaysi format mos?", "PNG", "JPG", "MP3", "TXT"],
          ["Video boshqaruv tugmalari chiqishi uchun qaysi atribut?", "controls", "buttons", "play", "player"],
          ["href=\"#aloqa\" nima qiladi?", "Sahifadagi id=\"aloqa\" bo'limiga o'tadi", "«aloqa» nomli yangi sahifa yaratadi", "Pochta dasturini «aloqa» bilan ochadi", "aloqa.html faylini yuklab oladi"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "HTML5 semantik teglari va semantik elementlarning roli",
    practice: [],
    lessons: [
      {
        title: "HTML5 semantik teglari",
        goal: "sahifani ma'noli bo'limlarga ajratish va semantikaning qidiruv tizimlari hamda qulaylik uchun ahamiyatini bilish.",
        points: [
          "Semantik teg nomi o'z vazifasini bildiradi: <header>, <nav>, <main>, <section>, <article>, <aside>, <footer>.",
          "<div> va <span> ma'nosiz «quti»lar — faqat bezash uchun guruhlashda ishlatiladi.",
          "<header> — sahifa yoki bo'lim boshi (logo, menyu); <main> — asosiy mazmun (sahifada bitta); <footer> — pastki qism (aloqa, mualliflik).",
          "<section> — mavzuli bo'lim (sarlavhasi bilan); <article> — mustaqil maqola yoki kartochka; <aside> — yon ma'lumot.",
          "Foydasi: Google sahifani yaxshiroq tushunadi (SEO), ekran o'quvchi dasturlar ko'zi ojiz foydalanuvchiga to'g'ri o'qib beradi, kod tushunarli bo'ladi.",
        ],
        example: `<header><h1>Ali Valiyev</h1><nav>…</nav></header>
<main>
  <section id="loyihalar">
    <h2>Loyihalarim</h2>
    <article><h3>Kalkulyator</h3><p>…</p></article>
  </section>
</main>
<footer>© 2027 Ali Valiyev</footer>`,
        terms: ["semantika", "<header>", "<main>", "<section>", "<article>", "<footer>", "SEO"],
        homework: [
          "Portfolio sahifangizni semantik teglar bilan qayta tuzing: header (ism va menyu), main (kamida 2 ta section), footer.",
          "«Loyihalarim» bo'limida 3 ta <article> kartochka yozing (sarlavha, qisqa tavsif, rasm).",
          "Nima uchun <div> o'rniga semantik teg yaxshiroq — 2–3 gap bilan yozing.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_HTML],
        quiz: [
          ["Sahifaning asosiy mazmuni qaysi tegga yoziladi?", "<main>", "<aside>", "<header>", "<span>"],
          ["Mustaqil maqola yoki kartochka uchun qaysi teg mos?", "<article>", "<nav>", "<footer>", "<br>"],
          ["Navigatsiya menyusi uchun semantik teg qaysi?", "<nav>", "<menu-bar>", "<links>", "<div>"],
          ["Qaysi teg semantik emas?", "<div>", "<section>", "<footer>", "<header>"],
          ["Semantik teglar nimaga yordam beradi?", "Qidiruv tizimlari va ekran o'quvchilarga", "Sahifa ranglarini avtomatik tanlashga", "Rasmlarni siqib, hajmini kamaytirishga", "Parollarni xavfsiz saqlashga"],
          ["Mualliflik va aloqa ma'lumoti odatda qayerda bo'ladi?", "<footer>", "<main>", "<head>", "<article>"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "CSS ulash usullari, selektorlar va CSS sintaksisi. CSSda matn va shriftlar bilan ishlash",
    practice: [],
    lessons: [
      {
        title: "CSS ulash usullari, selektorlar va sintaksis",
        goal: "CSS'ni sahifaga ulash va kerakli elementni selektor bilan tanlab bezashni o'rganish.",
        points: [
          "CSS — sahifa ko'rinishini (rang, o'lcham, joylashuv) belgilaydi. Qoida: selektor { xossa: qiymat; }.",
          "Ulash usullari: inline (style=\"…\" atributi), internal (<style> teg <head> ichida), external (<link rel=\"stylesheet\" href=\"style.css\">). Eng to'g'risi — external.",
          "Selektorlar: teg (p), class (.karta), id (#bosh), guruh (h1, h2), avlod (nav a), hammasi (*).",
          "class ko'p elementga beriladi, id — sahifada bitta elementga.",
          "Kaskad: bir elementga bir nechta qoida tushsa — aniqroq selektor (id > class > teg) va keyin yozilgani g'olib.",
          "Ranglar: nomi (red), HEX (#0d9488), rgb(13, 148, 136). Izoh: /* … */.",
        ],
        example: `/* style.css */
body { background: #f8fafc; }
h1 { color: #0d9488; }
.karta { border: 1px solid #ddd; padding: 16px; }
#bosh { text-align: center; }`,
        terms: ["selektor", "xossa", "qiymat", "class", "id", "external CSS", "kaskad"],
        homework: [
          "Portfoliongiz uchun style.css yarating va <link> bilan ulang (inline stil ishlatmang).",
          "Teg, class va id selektorlaridan kamida 2 tadan foydalaning (masalan, .karta, #bosh, nav a).",
          "Sahifaga o'zingizga yoqqan 3 ta rangdan iborat rang sxemasini qo'llang (HEX kodlarda).",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["CSS'ni ulashning eng to'g'ri usuli qaysi?", "Alohida .css fayl (external)", "Har tegga style atributi", "Faqat <style> tegi", "CSS'ni HTML ichiga matn qilib"],
          ["class selektori qanday yoziladi?", ".karta", "#karta", "karta()", "*karta"],
          ["id selektori qanday yoziladi?", "#bosh", ".bosh", "@bosh", "bosh{}"],
          ["Qaysi selektor eng kuchli (aniqroq)?", "id", "class", "teg", "*"],
          ["CSS qoidasi qaysi ko'rinishda to'g'ri?", "p { color: red; }", "p: color = red", "<p color=red>", "p ( color: red )"],
          ["nav a selektori nimani tanlaydi?", "nav ichidagi barcha havolalarni", "Faqat birinchi havolani", "nav va a ni alohida", "Sahifadagi barcha teglarni"],
        ],
      },
      {
        title: "CSSda matn va shriftlar bilan ishlash",
        goal: "matnni o'qishli va chiroyli qilish: shrift, o'lcham, qator oralig'i va tekislash.",
        points: [
          "font-family — shrift; zaxira bilan yoziladi: font-family: \"Inter\", Arial, sans-serif.",
          "Google Fonts'dan shrift ulash: <link> kodini <head> ga qo'yib, font-family da nomini yozish.",
          "font-size (16px, 1.25rem), font-weight (400 oddiy, 700 qalin), font-style: italic.",
          "line-height: 1.5 — qatorlar orasi (o'qish qulayligi uchun 1.4–1.7).",
          "text-align (left, center, right, justify), text-decoration (underline, none), text-transform (uppercase), letter-spacing.",
          "Matn rangi bilan fon orasida kontrast yetarli bo'lsin — kulrang ustida och kulrang o'qilmaydi.",
        ],
        example: `body {
  font-family: "Inter", Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  color: #1e293b;
}
h1 { font-size: 2.5rem; font-weight: 800; letter-spacing: -0.5px; }
a { text-decoration: none; color: #0d9488; }`,
        terms: ["font-family", "font-size", "font-weight", "line-height", "text-align", "Google Fonts"],
        homework: [
          "Google Fonts'dan 2 ta shrift tanlab ulang: biri sarlavhalar, biri matn uchun.",
          "Sarlavhalar va matn uchun o'lcham, qalinlik va line-height belgilang; havolalarning tagidagi chiziqni olib tashlang.",
          "Bitta paragrafga text-align: justify, sarlavhaga text-transform: uppercase qo'llab, farqini ko'ring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS, { title: "Google Fonts", url: "https://fonts.google.com/" }],
        quiz: [
          ["Matn qalinligini qaysi xossa belgilaydi?", "font-weight", "font-size", "text-bold", "line-height"],
          ["Qatorlar orasidagi masofa qaysi xossa?", "line-height", "letter-spacing", "margin-line", "text-gap"],
          ["Havola tagidagi chiziqni olib tashlash:", "text-decoration: none", "text-align: none", "font-style: none", "underline: off"],
          ["Matnni markazga tekislash:", "text-align: center", "align: middle", "font-align: center", "center: true"],
          ["font-family oxiridagi sans-serif nima uchun?", "Asosiy shrift yuklanmasa zaxira", "Matnni qalin va yirik qilib ko'rsatadi", "Barcha harflarni kursivga o'giradi", "Matn rangini kulrangga o'zgartiradi"],
          ["Barcha harflarni katta qilish:", "text-transform: uppercase", "font-variant: capital", "text-case: uppercase", "font-weight: uppercase"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "CSS background va border xossalari",
    practice: [],
    lessons: [
      {
        title: "CSS background va border xossalari",
        goal: "elementlarga fon rangi, rasm, gradient va chegara berishni o'rganish.",
        points: [
          "background-color — fon rangi; background-image: url(\"rasm.jpg\") — fon rasmi.",
          "background-size: cover (to'liq qoplash), background-position: center, background-repeat: no-repeat.",
          "Gradient: background: linear-gradient(135deg, #0d9488, #2563eb).",
          "Chegara: border: 2px solid #ccc (qalinlik, uslub, rang); uslublar: solid, dashed, dotted.",
          "Bir tomon: border-bottom, border-left. border-radius: 12px — burchaklarni yumaloqlash; 50% — doira.",
          "box-shadow: 0 4px 12px rgba(0,0,0,.1) — soya; kartochkalarga «suzib turgan» ko'rinish beradi.",
        ],
        example: `.hero {
  background: url("images/fon.jpg") center / cover no-repeat;
  color: white;
}
.karta {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}
.avatar { border-radius: 50%; }`,
        terms: ["background", "background-size", "linear-gradient", "border", "border-radius", "box-shadow"],
        homework: [
          "Portfolioning bosh qismiga (hero) fon rasmi yoki gradient qo'ying, matn o'qiladigan bo'lsin.",
          "Loyiha kartochkalariga chegara, border-radius va soya bering.",
          "O'z rasmingizni doira shaklida (border-radius: 50%) ko'rsating.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Fon rasmi butun maydonni qoplashi uchun:", "background-size: cover", "background-size: small", "background-repeat: cover", "background: full"],
          ["Burchaklarni yumaloqlash xossasi:", "border-radius", "border-round", "corner", "radius-box"],
          ["border: 2px dashed red — chiziq uslubi qanday?", "Shtrixli", "Yaxlit", "Nuqtali", "Ikki qavat"],
          ["Rasmni doira shaklida ko'rsatish:", "border-radius: 50%", "border: circle", "shape: round", "radius: 100px auto"],
          ["Ikki rang orasida silliq o'tish nima deyiladi?", "Gradient", "Soya", "Chegara", "Filtr"],
          ["Elementga soya beruvchi xossa:", "box-shadow", "text-shadow-box", "shadow-color", "border-shadow"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "CSSda box model va o'lcham birliklari. Flexbox va Grid tizimlari",
    practice: [],
    lessons: [
      {
        title: "Box model va o'lcham birliklari",
        goal: "har bir element «quti» ekanini tushunish va o'lchamlarni to'g'ri berish.",
        points: [
          "Box model: content (mazmun) → padding (ichki bo'shliq) → border (chegara) → margin (tashqi bo'shliq).",
          "box-sizing: border-box — width ichiga padding va border ham kiradi; o'lchamni hisoblash osonlashadi (har loyihada yoqing).",
          "Qisqa yozuv: padding: 10px 20px (yuqori-past, chap-o'ng); margin: 0 auto — blokni markazga.",
          "Blok elementlar (div, p, h1) butun qatorni egallaydi; inline (span, a) — faqat matn kengligini. display bilan o'zgartiriladi.",
          "Birliklar: px (aniq), % (otasiga nisbatan), rem (asosiy shriftga nisbatan), vw/vh (ekran kengligi/balandligi).",
          "max-width: 1100px; margin: 0 auto — kontentni katta ekranda ham o'qishli kenglikda ushlab turadi.",
        ],
        example: `* { box-sizing: border-box; }
.container { max-width: 1100px; margin: 0 auto; padding: 0 16px; }
.karta { width: 300px; padding: 20px; border: 1px solid #ddd; margin-bottom: 24px; }`,
        terms: ["box model", "padding", "margin", "border-box", "px", "rem", "%", "vw/vh"],
        homework: [
          "Sahifangizda .container yarating (max-width va margin: 0 auto) — kontent markazda tursin.",
          "Brauzerning DevTools (F12) oynasida bitta kartochkaning box model chizmasini skrinshot qiling.",
          "Kartochkalarga padding va margin berib, ular orasidagi masofani bir xil qiling.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Element chegarasi bilan mazmuni orasidagi bo'shliq:", "padding", "margin", "border", "gap"],
          ["Elementlar orasidagi tashqi bo'shliq:", "margin", "padding", "content", "outline"],
          ["box-sizing: border-box nima qiladi?", "width ichiga padding va border ham kiradi", "Element chegarasini butunlay yashiradi", "Elementni sahifa markaziga qo'yadi", "Elementga avtomatik soya qo'shadi"],
          ["Blokni gorizontal markazga qo'yish:", "margin: 0 auto", "padding: center", "align: auto", "text-align: block"],
          ["1rem nimaga teng?", "Asosiy (html) shrift o'lchamiga", "Ekran kengligining 1 foiziga", "Har doim 10px ga", "Ota element kengligiga"],
          ["Qaysi element sukut bo'yicha inline?", "<span>", "<div>", "<p>", "<section>"],
        ],
      },
      {
        title: "Flexbox bilan maket qurish",
        goal: "elementlarni qatorga terish, tekislash va orasini boshqarishni Flexbox bilan o'rganish.",
        points: [
          "Ota elementga display: flex — bolalari bir qatorga tiziladi (asosiy o'q — gorizontal).",
          "flex-direction: row | column — yo'nalish; flex-wrap: wrap — sig'masa keyingi qatorga o'tadi.",
          "justify-content — asosiy o'q bo'yicha: flex-start, center, space-between, space-around.",
          "align-items — ko'ndalang o'q bo'yicha: stretch, center, flex-start, flex-end.",
          "gap: 16px — elementlar orasidagi masofa (margin'siz).",
          "flex: 1 — bola bo'sh joyni teng bo'lib egallaydi. Odatiy ishlatish: menyu, kartochkalar qatori, markazlash.",
        ],
        example: `nav { display: flex; justify-content: space-between; align-items: center; }
.kartalar { display: flex; flex-wrap: wrap; gap: 20px; }
.kartalar .karta { flex: 1 1 260px; }
.markaz { display: flex; justify-content: center; align-items: center; min-height: 100vh; }`,
        terms: ["display: flex", "justify-content", "align-items", "flex-wrap", "gap", "flex: 1"],
        homework: [
          "Sahifa menyusini Flexbox bilan qiling: logo chapda, havolalar o'ngda.",
          "Loyiha kartochkalarini flex-wrap bilan qatorga tering — oyna torayganda keyingi qatorga o'tsin.",
          "«Flexbox Froggy» o'yinining kamida 12 bosqichini o'tib, oxirgi bosqich skrinshotini yuboring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS, { title: "Flexbox Froggy (o'yin)", url: "https://flexboxfroggy.com/" }],
        quiz: [
          ["Flexbox'ni yoqish uchun ota elementga nima yoziladi?", "display: flex", "flex: on", "display: block", "position: flex"],
          ["Elementlarni asosiy o'q bo'yicha chetlarga yoyish:", "justify-content: space-between", "align-items: space-between", "flex-wrap: space-around", "text-align: justify-all"],
          ["Ko'ndalang o'q bo'yicha markazlash:", "align-items: center", "justify-content: left", "text-align: center", "flex-direction: center"],
          ["Sig'magan elementlar keyingi qatorga o'tishi uchun:", "flex-wrap: wrap", "flex-direction: column", "overflow: hidden", "display: inline"],
          ["Elementlar orasidagi masofani beruvchi xossa:", "gap", "space", "between", "padding-flex"],
          ["flex-direction: column nima qiladi?", "Elementlarni ustma-ust teradi", "Elementlarni yashiradi", "Tartibni teskari qiladi", "Ustunlarni yo'q qiladi"],
        ],
      },
      {
        title: "CSS Grid tizimi",
        goal: "ikki o'lchamli (qator va ustun) maketni Grid bilan qurishni o'rganish.",
        points: [
          "display: grid — ota element to'rga aylanadi; grid-template-columns ustunlarni belgilaydi.",
          "fr — bo'sh joyning ulushi: grid-template-columns: 1fr 2fr 1fr.",
          "repeat(3, 1fr) — 3 ta teng ustun; repeat(auto-fit, minmax(250px, 1fr)) — ekranga qarab ustunlar soni o'zi moslashadi.",
          "gap — qator va ustunlar orasi. grid-column: span 2 — element ikki ustunni egallaydi.",
          "grid-template-areas — maketni nomlar bilan chizish: \"header header\" \"aside main\".",
          "Flexbox — bir yo'nalishli (qator), Grid — ikki yo'nalishli (sahifa maketi, galereya).",
        ],
        example: `.galereya {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}
.sahifa {
  display: grid;
  grid-template-areas: "header header" "aside main" "footer footer";
  grid-template-columns: 240px 1fr;
}`,
        terms: ["display: grid", "grid-template-columns", "fr", "repeat()", "minmax()", "grid-template-areas"],
        homework: [
          "Kamida 6 ta rasmdan iborat galereyani Grid bilan yarating (repeat(auto-fit, minmax(...))).",
          "Bitta rasmni grid-column: span 2 bilan kattaroq qilib ko'rsating.",
          "«Grid Garden» o'yinining kamida 12 bosqichini o'tib, skrinshotini yuboring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS, { title: "Grid Garden (o'yin)", url: "https://cssgridgarden.com/" }],
        quiz: [
          ["Grid'da 3 ta teng ustun qanday yoziladi?", "grid-template-columns: repeat(3, 1fr)", "grid-template-rows: repeat(3, 1fr)", "grid-columns: 3 equal columns", "display: grid-3-columns"],
          ["fr birligi nimani bildiradi?", "Bo'sh joyning ulushini", "Piksel sonini", "Shrift o'lchamini", "Ekran balandligini"],
          ["Element ikki ustunni egallashi uchun:", "grid-column: span 2", "grid-row: span 2", "width: 2fr auto", "colspan: 2 columns"],
          ["Grid qaysi holatda Flexbox'dan qulayroq?", "Qator va ustunli sahifa maketida", "Bitta tugmani bezash kerak bo'lganda", "Matn rangini o'zgartirish kerak bo'lganda", "Havolani yangi oynada ochishda"],
          ["minmax(220px, 1fr) nimani bildiradi?", "Ustun kamida 220px, ko'pi bilan 1fr", "Ustun aniq 220px, o'zgarmaydi", "Ustun 1fr dan kichik bo'lolmaydi", "Qator balandligi 220px bo'ladi"],
          ["Maketni nomlar bilan chizish xossasi:", "grid-template-areas", "grid-template-names", "grid-area-layout", "grid-template-map"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "CSS pseudo class va pseudo elementlar. CSS positionlari",
    practice: [],
    lessons: [
      {
        title: "Pseudo class, pseudo element va position",
        goal: "element holatlarini (hover, focus) bezash va elementni aniq joyga qo'yishni o'rganish.",
        points: [
          "Pseudo class — element holati: :hover (sichqoncha ustida), :focus (maydon tanlangan), :active (bosilgan), :first-child, :nth-child(2n).",
          "Pseudo element — elementning bir qismi yoki qo'shimchasi: ::before, ::after (content: \"\" bilan), ::placeholder, ::first-letter.",
          "position: static (oddiy), relative (o'z joyidan siljish), absolute (eng yaqin relative otaga nisbatan), fixed (ekranga mahkam), sticky (aylantirganda yopishib qoladi).",
          "top, right, bottom, left — siljish; z-index — qaysi element ustda turishi.",
          "Amaliy misollar: tugma ustiga kelganda rang o'zgarishi, kartochka burchagidagi «Yangi» belgisi (absolute), yopishqoq menyu (sticky).",
        ],
        example: `.tugma:hover { background: #0f766e; }
input:focus { outline: 2px solid #0d9488; }
.karta { position: relative; }
.karta .belgi { position: absolute; top: 12px; right: 12px; }
header { position: sticky; top: 0; z-index: 10; }`,
        terms: [":hover", ":focus", "::before", "::after", "relative", "absolute", "fixed", "sticky", "z-index"],
        homework: [
          "Barcha tugma va havolalarga :hover holatini bering (rang yoki soya o'zgarsin).",
          "Sahifa menyusini position: sticky bilan yuqorida yopishib turadigan qiling.",
          "Bitta kartochka burchagiga position: absolute bilan «Yangi» belgisini qo'ying.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Sichqoncha element ustiga kelgandagi holat:", ":hover", ":focus", ":active", ":checked"],
          ["Ekranga mahkam turadigan (aylantirganda qimirlamaydigan) position:", "fixed", "static", "relative", "inherit"],
          ["absolute element nimaga nisbatan joylashadi?", "Eng yaqin position berilgan otaga", "Har doim sahifa boshiga", "Oldingi elementga", "Brauzer oynasining o'rtasiga"],
          ["Qaysi element ustda turishini belgilaydi?", "z-index", "top", "order", "layer"],
          ["::before ishlashi uchun nima shart?", "content xossasi", "position: fixed", "display: grid", "id atributi"],
          ["Aylantirganda yuqoriga yopishib qoladigan menyu:", "position: sticky", "position: static", "float: top", "display: sticky"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Moslashuvchan (responsiv) dizayn va media so'rovlar. Figma haqida ma'lumot va ishlash",
    practice: [],
    lessons: [
      {
        title: "Responsiv dizayn: viewport va mobile-first",
        goal: "sahifa telefon, planshet va kompyuterda qulay ko'rinishi tamoyillarini tushunish.",
        points: [
          "Responsiv dizayn — bitta sahifa har xil ekran kengligiga moslashadi. Foydalanuvchilarning ko'pchiligi saytni telefondan ochadi.",
          "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> — usiz telefon sahifani kichraytirib ko'rsatadi.",
          "Mobile-first: avval telefon uchun yoziladi, keyin kattaroq ekranlar uchun qo'shimchalar qilinadi.",
          "Moslashuvchan o'lchamlar: %, rem, max-width; rasmlar uchun img { max-width: 100%; height: auto; }.",
          "Flexbox (flex-wrap) va Grid (auto-fit) o'zi ham ko'p joyda moslashuvni beradi.",
          "Tekshirish: DevTools → «Toggle device toolbar» (Ctrl+Shift+M) — turli telefon o'lchamlarida ko'rish.",
        ],
        example: `<meta name="viewport" content="width=device-width, initial-scale=1">

img { max-width: 100%; height: auto; }
.container { width: 100%; max-width: 1100px; padding: 0 16px; margin: 0 auto; }`,
        terms: ["responsiv dizayn", "viewport", "mobile-first", "max-width", "DevTools"],
        homework: [
          "Portfoliongizga viewport meta tegini qo'shing va barcha rasmlarga max-width: 100% bering.",
          "DevTools'da sahifani iPhone SE va iPad o'lchamida oching, nimalar buzilayotganini ro'yxat qiling.",
          "Kamida 3 ta buzilgan joyni tuzating va oldin/keyin skrinshotlarini yuboring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Telefonda sahifa to'g'ri masshtabda chiqishi uchun nima kerak?", "viewport meta tegi", "<title> tegida qurilma nomi", "favicon.ico belgisi", "font-family: mobile"],
          ["Mobile-first nimani bildiradi?", "Avval telefon uchun yozish", "Faqat telefon uchun yozish", "Avval katta ekran uchun yozish", "Telefonda saytni yopish"],
          ["Rasm konteynerdan chiqib ketmasligi uchun:", "max-width: 100%", "width: 2000px", "float: left", "position: fixed"],
          ["DevTools'da qurilmalar rejimi qaysi tugmalar bilan ochiladi?", "Ctrl+Shift+M", "Ctrl+P", "Alt+F4", "Ctrl+Z"],
          ["Qaysi birlik moslashuvchan emas (qat'iy)?", "px", "%", "rem", "vw"],
          ["Responsiv dizayn nima uchun muhim?", "Ko'p foydalanuvchi saytni telefondan ochadi", "Sayt hajmi va og'irligi oshadi", "Sahifa ranglari o'zi o'zgarib turadi", "Domen va hosting arzonroq bo'ladi"],
        ],
      },
      {
        title: "Media so'rovlar (media queries)",
        goal: "ekran kengligiga qarab turli CSS qoidalarini qo'llashni o'rganish.",
        points: [
          "Media so'rov: @media (min-width: 768px) { … } — faqat ekran 768px va undan keng bo'lsa ishlaydi.",
          "Mobile-first'da min-width ishlatiladi: avval telefon stillari, keyin @media ichida planshet va kompyuter stillari.",
          "Odatiy chegaralar (breakpoint): 576px (katta telefon), 768px (planshet), 1024px (noutbuk), 1280px (katta ekran).",
          "Ko'p uchraydigan o'zgarishlar: ustunlar soni (1 → 2 → 3), menyu ko'rinishi, shrift o'lchami, bo'shliqlar.",
          "max-width bilan teskari yo'nalish ham bor, lekin bitta loyihada bir uslubni tanlang.",
        ],
        example: `.kartalar { display: grid; grid-template-columns: 1fr; gap: 16px; }
@media (min-width: 768px) {
  .kartalar { grid-template-columns: repeat(2, 1fr); }
}
@media (min-width: 1024px) {
  .kartalar { grid-template-columns: repeat(3, 1fr); }
  h1 { font-size: 3rem; }
}`,
        terms: ["@media", "min-width", "max-width", "breakpoint"],
        homework: [
          "Kartochkalar telefonda 1, planshetda 2, kompyuterda 3 ustun bo'lsin (media so'rovlar bilan).",
          "Telefonda menyu havolalari ustma-ust, kompyuterda bir qatorda tursin.",
          "Sahifani 3 xil o'lchamda skrinshot qilib yuboring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["@media (min-width: 768px) qachon ishlaydi?", "Ekran 768px va undan keng bo'lsa", "Ekran 768px dan tor bo'lsa", "Faqat telefonlarda ochilganda", "Ekran o'lchamidan qat'i nazar"],
          ["Mobile-first uslubda qaysi shart ko'proq ishlatiladi?", "min-width", "max-width", "max-height", "orientation"],
          ["Planshet uchun odatiy breakpoint:", "768px", "100px", "3000px", "50px"],
          ["Breakpoint nima?", "Maket o'zgaradigan ekran kengligi", "CSS faylidagi sintaksis xatosi", "Tugmaning bosilgan holati", "Sahifadagi rang palitrasi"],
          ["Media so'rov ichida nima yoziladi?", "Oddiy CSS qoidalari", "HTML teglar", "JavaScript kod", "Rasm fayllari"],
          ["Telefonda 1, kompyuterda 3 ustun qilish uchun nima o'zgaradi?", "grid-template-columns", "font-family va font-size", "border-color va border-width", "z-index va position"],
        ],
      },
      {
        title: "Figma bilan tanishuv: maketdan sahifaga",
        goal: "Figma'da tayyor maketni o'qish va undan o'lcham, rang, shriftlarni olib sahifaga ko'chirish.",
        points: [
          "Figma — brauzerda ishlaydigan bepul interfeys dizayn dasturi; jamoa bir faylda birga ishlaydi.",
          "Asosiy tushunchalar: Frame (ekran/sahifa), Layer (qatlam), Group, Auto layout (Flexbox'ga o'xshash), Components.",
          "Dev Mode yoki o'ng paneldagi Inspect: elementning o'lchami, rangi (HEX), shrifti, bo'shliqlari va hatto CSS kodi ko'rinadi.",
          "Rasm va belgilarni eksport qilish: elementni tanlab → Export → PNG/SVG.",
          "Ish tartibi: maketni bo'limlarga ajratish → HTML tuzilmasi → umumiy stillar (ranglar, shriftlar) → bo'limma-bo'lim CSS → responsiv tekshiruv.",
        ],
        terms: ["Figma", "Frame", "Layer", "Auto layout", "Inspect / Dev Mode", "Export"],
        homework: [
          "Figma'da bepul hisob oching va Figma Community'dan bitta oddiy «landing page» maketini nusxalang.",
          "Maketdagi asosiy ranglar (HEX), shriftlar va sarlavha o'lchamlarini jadvalga yozing.",
          "Maketning birinchi ekranini (hero bo'limi) HTML va CSS'da yasang.",
        ],
        submit: "Figma havolasini, jadvalni va sahifa fayllarini (yoki CodePen havolasini) yuboring.",
        links: [{ title: "Figma", url: "https://www.figma.com/" }, { title: "Figma Community", url: "https://www.figma.com/community" }],
        quiz: [
          ["Figma'da ekran yoki sahifa nima deb ataladi?", "Frame", "Layer", "Plugin", "Export"],
          ["Elementning CSS qiymatlarini Figma'da qayerdan ko'rish mumkin?", "Inspect / Dev Mode", "Layers panelidan", "Comments bo'limidan", "Prototype yorlig'idan"],
          ["Figma'dagi Auto layout CSS'dagi qaysi texnologiyaga o'xshaydi?", "Flexbox", "position: fixed", "Media query", "font-face"],
          ["Belgini sifatini yo'qotmay eksport qilish uchun qaysi format?", "SVG", "JPG", "GIF", "BMP"],
          ["Maketni sahifaga ko'chirishda birinchi qadam:", "Maketni bo'limlarga ajratish", "Darhol animatsiya yozish", "Domen va hosting sotib olish", "Saytni Netlify'ga deploy qilish"],
          ["Figma qayerda ishlaydi?", "Brauzerda (va ilova sifatida)", "Faqat telefon ilovasida", "Faqat Linux serverlarida", "Faqat internetsiz (oflayn)"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Git va GitHub, hosting va SEO bo'yicha umumiy bilimlar",
    practice: [],
    lessons: [
      {
        title: "Git va GitHub, hosting va SEO asoslari",
        goal: "loyihani Git bilan saqlash, GitHub'ga joylash va sahifani qidiruv tizimlariga tayyorlashni bilish.",
        points: [
          "Git — versiyalarni boshqarish tizimi: har bir o'zgarish «commit» bo'lib saqlanadi, istalgan vaqtga qaytish mumkin.",
          "Asosiy buyruqlar: git init, git add ., git commit -m \"izoh\", git push. GitHub — repozitoriylar saqlanadigan sayt.",
          "GitHub Pages — statik saytni bepul joylash: repozitoriy → Settings → Pages.",
          "Hosting turlari: statik (HTML/CSS/JS — Netlify, Vercel, GitHub Pages) va server talab qiladigan (Back-end bilan).",
          "SEO — qidiruv tizimida yuqoriroq chiqish: aniq <title>, <meta name=\"description\">, bitta <h1>, semantik teglar, rasmlarda alt, tez yuklanish.",
          "Yaxshi URL va fayl nomlari: about.html, loyihalar.html (bo'shliqsiz, kichik harfda).",
        ],
        example: `git init
git add .
git commit -m "Portfolio: birinchi versiya"
git branch -M main
git remote add origin https://github.com/login/portfolio.git
git push -u origin main`,
        terms: ["Git", "commit", "repozitoriy", "GitHub", "GitHub Pages", "SEO", "meta description"],
        homework: [
          "GitHub'da «portfolio» repozitoriysini yarating va loyihangizni kamida 3 ta commit bilan joylang.",
          "Sahifangizga <meta name=\"description\"> yozing va <title> ni aniq qiling.",
          "GitHub Pages orqali saytni yoqing va havolasini yuboring.",
        ],
        submit: "GitHub repozitoriy havolasini va GitHub Pages sayt havolasini yuboring.",
        links: [{ title: "GitHub Docs — Hello World", url: "https://docs.github.com/en/get-started/start-your-journey/hello-world" }, { title: "GitHub Pages", url: "https://pages.github.com/" }],
        quiz: [
          ["O'zgarishlarni Git tarixiga saqlash buyrug'i:", "git commit", "git save", "git store", "git keep"],
          ["Lokal o'zgarishlarni GitHub'ga yuborish:", "git push", "git pull", "git init", "git status"],
          ["Statik saytni bepul joylash xizmati qaysi?", "GitHub Pages", "PostgreSQL", "Figma", "VS Code"],
          ["Qidiruv natijasida ko'rinadigan qisqa tavsif qayerda yoziladi?", "<meta name=\"description\">", "<footer> ichidagi matnda", "<p class=\"seo-text\">", "<h6> sarlavhasida"],
          ["SEO nima?", "Qidiruv tizimlari uchun saytni optimallashtirish", "Sayt dizaynini chizish uchun ishlatiladigan dastur", "Ma'lumotlar bazasining relatsion bo'lmagan turi", "Brauzer uchun reklamalarni bloklovchi kengaytma"],
          ["Yangi Git repozitoriysini boshlash:", "git init", "git start", "git new", "git create"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "CSSda animatsiyalar va transformatsiyalar",
    practice: [],
    lessons: [
      {
        title: "CSS transition va transform",
        goal: "holat o'zgarishini silliq qilish va elementni siljitish, aylantirish, kattalashtirishni o'rganish.",
        points: [
          "transition — xossa o'zgarishini silliq qiladi: transition: background 0.3s ease.",
          "Vaqt funksiyalari: ease, linear, ease-in, ease-out, ease-in-out.",
          "transform: translate(x, y) — siljitish; scale(1.05) — kattalashtirish; rotate(15deg) — aylantirish; skew — qiyshaytirish.",
          "transform va opacity animatsiyasi eng yengil (sahifani qayta hisoblamaydi) — shularni ishlating.",
          "Mikro-interaksiyalar: tugma ustiga kelganda ko'tarilishi, kartochkaning kattalashishi foydalanuvchiga javob beradi.",
        ],
        example: `.karta { transition: transform 0.3s ease, box-shadow 0.3s ease; }
.karta:hover { transform: translateY(-6px) scale(1.02); box-shadow: 0 12px 24px rgba(0,0,0,.12); }
.tugma { transition: background-color 0.2s; }`,
        terms: ["transition", "transform", "translate", "scale", "rotate", "ease"],
        homework: [
          "Loyiha kartochkalariga hover'da ko'tarilish va soya kuchayishini transition bilan qo'shing.",
          "Tugmalarga rang o'zgarishini 0.2–0.3 soniyalik transition bilan bering.",
          "Bitta belgini (ikonka) hover'da 360° aylanadigan qiling.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Xossa o'zgarishini silliq qiluvchi xossa:", "transition", "transform", "animation-name", "display"],
          ["Elementni 1.1 marta kattalashtirish:", "transform: scale(1.1)", "transform: size(1.1)", "zoom: big", "scale: 110px"],
          ["Elementni 45 gradusga burish:", "transform: rotate(45deg)", "transform: turn(45px)", "rotate-angle: 45deg", "transform: skew(45)"],
          ["Qaysi xossalarni animatsiya qilish eng yengil?", "transform va opacity", "width va height", "margin va padding", "font-size va border"],
          ["transition: all 0.3s ease — 0.3s nima?", "Davomiylik", "Kechikish soni", "Takrorlar soni", "O'lcham"],
          ["Elementni yuqoriga siljitish:", "transform: translateY(-10px)", "transform: moveUp(10px)", "translate-y: top 10px", "transform: scaleY(-10px)"],
        ],
      },
      {
        title: "CSS keyframes animatsiyalari",
        goal: "@keyframes yordamida o'z-o'zidan ishlaydigan animatsiyalar yaratish.",
        points: [
          "@keyframes nom { from { … } to { … } } yoki foizlar bilan (0%, 50%, 100%) — animatsiya bosqichlari.",
          "animation: nom 2s ease-in-out infinite — nom, davomiylik, vaqt funksiyasi, takror.",
          "Xossalar: animation-delay (kechikish), animation-iteration-count (takror: 3, infinite), animation-direction: alternate, animation-fill-mode: forwards.",
          "Mos joylari: yuklanish belgisi (spinner), sahifa ochilganda sarlavhaning paydo bo'lishi, e'tibor tortuvchi tugma.",
          "Me'yorni biling: haddan ortiq animatsiya chalg'itadi. prefers-reduced-motion — animatsiyani yoqtirmaydiganlar uchun o'chirish.",
        ],
        example: `@keyframes paydo {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}
h1 { animation: paydo 0.8s ease-out; }

@keyframes aylanish { to { transform: rotate(360deg); } }
.spinner { animation: aylanish 1s linear infinite; }`,
        terms: ["@keyframes", "animation", "infinite", "animation-delay", "prefers-reduced-motion"],
        homework: [
          "Sahifa ochilganda hero sarlavhasi va matni pastdan paydo bo'ladigan animatsiya yozing (matnga delay bilan).",
          "CSS'da yuklanish belgisi (spinner) yasang.",
          "@media (prefers-reduced-motion: reduce) ichida animatsiyalarni o'chiring.",
        ],
        submit: SUBMIT_WEB,
        links: [MDN_CSS],
        quiz: [
          ["Animatsiya bosqichlari qaysi qoida bilan yoziladi?", "@keyframes", "@media", "@import", "@font-face"],
          ["Animatsiyani cheksiz takrorlash:", "infinite", "forever", "loop: yes", "repeat-all"],
          ["animation-delay nima?", "Animatsiya boshlanishidan oldingi kutish", "Animatsiyaning umumiy tezligi", "Animatsiya takrorlari soni", "Animatsiyaning nomi va turi"],
          ["Animatsiya oxirgi holatda qolishi uchun:", "animation-fill-mode: forwards", "animation-direction: end", "animation-play-state: last", "transition-fill: forwards"],
          ["@keyframes ichida 50% nimani bildiradi?", "Animatsiyaning yarmidagi holat", "Element o'lchamining yarmini", "Shaffoflik 50% bo'lishini", "Animatsiya tezligi yarmiga tushishini"],
          ["prefers-reduced-motion nima uchun kerak?", "Animatsiyani yoqtirmaydiganlarga hurmat", "Animatsiyalarni ikki baravar tezlatish", "Sahifa rangini qorong'i qilish", "Shriftlarni tezroq yuklash"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Jamoa bilan ishlash va loyiha qilish. Loyihani bepul hostingga (Netlify, Vercel) deploy qilish",
    practice: [],
    lessons: [
      {
        title: "Jamoaviy loyiha: reja, rollar va maket",
        goal: "kichik jamoada veb-loyihani rejalashtirish, vazifalarni bo'lish va maketni kelishib olish.",
        points: [
          "Loyiha bosqichlari: g'oya → talablar (nima bo'lishi kerak) → maket (Figma yoki qog'ozda) → kod → tekshirish → deploy.",
          "Rollar: jamoa sardori (vazifalarni kuzatadi), dizayner, HTML/CSS bo'limlari mas'ullari. Har kim kamida bitta bo'limni o'zi yozadi.",
          "Vazifalarni ko'rinadigan qilish: Trello yoki GitHub Projects doskasi — «Qilish kerak / Jarayonda / Tayyor».",
          "Kelishuvlar: umumiy ranglar va shriftlar (CSS o'zgaruvchilari :root { --asosiy: #0d9488; }), class nomlash qoidasi, papka tuzilmasi.",
          "Git bilan birga ishlash: har kim o'z bo'limini alohida faylda yoki branch'da yozadi, keyin birlashtiriladi.",
        ],
        terms: ["talablar", "maket", "jamoa sardori", "Trello / GitHub Projects", "CSS o'zgaruvchilari", "branch"],
        homework: [
          "Jamoangiz bilan loyiha mavzusini tanlang (maktab sayti, to'garak sahifasi, kichik do'kon, sayohat sahifasi …).",
          "Sahifa bo'limlari ro'yxatini va kim nima qilishini yozing; vazifalar doskasini yarating.",
          "O'zingizga tegishli bo'limning maketini (Figma yoki qog'ozda rasm) tayyorlang.",
        ],
        submit: "jamoa a'zolari, rollar ro'yxati, doska havolasi va maketingiz rasmini yuboring.",
        links: [{ title: "GitHub Projects", url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects" }],
        quiz: [
          ["Loyihada koddan oldin nima qilinadi?", "Talablar va maket tayyorlanadi", "Sayt darhol deploy qilinadi", "Domen va hosting o'chiriladi", "Barcha testlar o'chirib qo'yiladi"],
          ["Vazifalar doskasidagi odatiy ustunlar:", "Qilish kerak / Jarayonda / Tayyor", "HTML / CSS / JavaScript fayllar", "Dushanba / Seshanba / Chorshanba", "Ha / Yo'q / Bilmayman / Keyin"],
          ["Umumiy ranglarni bir joyda saqlash uchun CSS'da nima ishlatiladi?", "CSS o'zgaruvchilari (--asosiy)", "Har bir tegga inline style", "<font color> tegi har joyda", "!important belgisi (har qoidada)"],
          ["Jamoada kodni birlashtirishga qaysi vosita yordam beradi?", "Git", "Paint", "Excel", "Telegram stikerlar"],
          ["Jamoa sardorining asosiy vazifasi:", "Vazifalar bajarilishini kuzatish", "Hamma kodni yolg'iz o'zi yozish", "Faqat rasm va belgilar chizish", "Loyihani oxirida o'chirish"],
          ["Class nomlash qoidasi nima uchun kelishiladi?", "Kod tushunarli va bir xil bo'lishi uchun", "Sayt tezroq yuklanishi uchun", "Rasmlar hajmi kichrayishi uchun", "Domen arzonroq bo'lishi uchun"],
        ],
      },
      {
        title: "Loyihani yakunlash va Netlify / Vercel'ga deploy qilish",
        goal: "jamoaviy loyihani yakunlab, internetga bepul joylash va boshqalarga ulashish.",
        points: [
          "Deploy — saytni hammaga ochiq serverga joylash. Statik saytlar uchun Netlify va Vercel bepul.",
          "Netlify Drop: loyiha papkasini brauzerga sudrab tashlash — bir daqiqada havola tayyor.",
          "GitHub bilan ulash: Netlify/Vercel'da «Import from GitHub» — har push'da sayt o'zi yangilanadi.",
          "Deploydan oldin tekshiruv: barcha havolalar ishlaydimi, rasmlar yo'li to'g'rimi (katta-kichik harf!), telefonda ko'rinishi, <title> va description.",
          "Natijani taqdim etish: loyiha maqsadi, kim nima qilgani, qiyinchiliklar va keyingi rejalar.",
        ],
        terms: ["deploy", "Netlify", "Vercel", "Netlify Drop", "domen (subdomen)"],
        homework: [
          "Jamoaviy loyihani yakunlab, Netlify yoki Vercel'ga deploy qiling.",
          "Saytni telefon va kompyuterda tekshirib, topilgan xatolarni tuzating.",
          "Taqdimot uchun 4–5 slayd yoki qisqa matn tayyorlang: maqsad, rollar, natija, qiyinchiliklar.",
        ],
        submit: "sayt havolasini, GitHub repozitoriy havolasini va taqdimot faylini yuboring.",
        links: [{ title: "Netlify Drop", url: "https://app.netlify.com/drop" }, { title: "Vercel", url: "https://vercel.com/" }],
        quiz: [
          ["Deploy nima?", "Saytni hammaga ochiq serverga joylash", "Saytni serverdan butunlay o'chirish", "Kodni chiroyli formatlab yozish", "Figma'da maket chizish jarayoni"],
          ["Papkani sudrab tashlab saytni joylash imkonini beruvchi xizmat:", "Netlify Drop", "GitHub Issues", "Figma", "PostgreSQL"],
          ["GitHub bilan ulangan Vercel loyihasi qachon yangilanadi?", "Har push qilinganda", "Faqat yilda bir marta", "Hech qachon", "Faqat qo'lda o'chirilganda"],
          ["Serverda rasm chiqmasligining keng tarqalgan sababi:", "Fayl nomidagi katta-kichik harf farqi", "Rasm juda yuqori sifatli bo'lgani", "CSS faylida izohlar borligi", "Sahifada <h1> tegi borligi"],
          ["Netlify va Vercel qanday saytlar uchun bepul?", "Statik saytlar (HTML/CSS/JS)", "Faqat bank tizimlari", "Faqat o'yin serverlari", "Faqat ma'lumotlar bazasi"],
          ["Deploydan keyin nima qilinadi?", "Sayt telefon va kompyuterda tekshiriladi", "GitHub repozitoriysi o'chiriladi", "Kodni hammadan yashirish kerak", "Hech narsa, ish tugadi"],
        ],
      },
    ],
  },
  {
    chapter: CH1,
    topic: "Yakuniy nazorat ishi",
    practice: [],
    lessons: [
      {
        title: "Yakuniy nazorat ishi: HTML va CSS",
        goal: "chorak davomida o'rganilgan HTML va CSS bilimlarini nazariy test va amaliy topshiriq orqali tekshirish.",
        points: [
          "Nazariy qism: HTML teglari, atributlar, semantika, CSS selektorlari, box model, Flexbox, Grid, position, media so'rovlar, animatsiya.",
          "Amaliy qism: berilgan maket bo'yicha responsiv sahifa (header, kartochkalar, forma, footer) yasash.",
          "Baholash: tuzilma va semantika, CSS sifati, responsivlik, tozalik va o'z vaqtida topshirish.",
        ],
        homework: [],
        quiz: [
          ["Sahifaning ko'rinadigan qismi qaysi tegda?", "<body>", "<head>", "<meta>", "<title>"],
          ["Rasm tavsifi qaysi atributda?", "alt", "href", "src", "title-img"],
          ["class selektori belgisi:", ".", "#", "@", "&"],
          ["Ichki bo'shliq xossasi:", "padding", "margin", "gap-in", "border"],
          ["Flexbox'da asosiy o'q bo'yicha tekislash:", "justify-content", "align-items", "text-align", "vertical-align"],
          ["Grid'da 3 ta teng ustun:", "repeat(3, 1fr)", "3 * 1fr()", "columns(3)", "grid(3)"],
          ["Ekranga mahkam turadigan position:", "fixed", "static", "relative", "absolute"],
          ["Telefonda to'g'ri masshtab uchun nima kerak?", "viewport meta tegi", "<footer> tegi", "favicon belgisi", "<hr> chizig'i"],
          ["Ekran 768px va kengroq bo'lganda ishlaydigan qoida:", "@media (min-width: 768px)", "@media (max-width: 768px)", "@screen 768", "@width > 768"],
          ["Xossa o'zgarishini silliq qilish:", "transition", "transform", "translate", "keyframes-only"],
        ],
      },
    ],
  },
];

export const CS8_Q2_PLAN = buildPlan("cs8", "Web Full-stack dasturlash — HTML va CSS", TOPICS, 2);
