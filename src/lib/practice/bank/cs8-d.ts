import { topic } from "./helpers";

// 8-sinf, I–II bob: qo'shimcha nazariy savollar (1000 talik bank uchun). Har mavzuda vaziyatli savollar ko'proq.

export const hardwareMore = topic("cs8", "hardware", (t) => {
  t.c(1, "Kompyuterning «miyasi» deb qaysi qism ataladi?", ["Protsessor (CPU)", "Monitor", "Klaviatura", "Kolonka"], "CPU barcha hisoblash va boshqarish amallarini bajaradi — shuning uchun «miya».", "CPU — Central Processing Unit: markaziy.");
  t.c(1, "Qaysi qurilma ma'lumotni kompyuterga KIRITADI?", ["Mikrofon", "Kolonka", "Printer", "Proyektor"], "Mikrofon ovozni kompyuterga kiritadi. Kolonka, printer, proyektor — chiqarish qurilmalari.");
  t.c(1, "Qaysi qurilma ma'lumotni kompyuterdan CHIQARADI?", ["Proyektor", "Skaner", "Veb-kamera", "Sichqoncha"], "Proyektor tasvirni ekranga chiqaradi. Skaner, kamera, sichqoncha — kiritish qurilmalari.");
  t.c(1, "Kompyuter o'chirilganda qaysi xotiradagi ma'lumot yo'qoladi?", ["RAM (tezkor xotira)", "SSD", "HDD", "Fleshka"], "RAM vaqtinchalik xotira: tok uzilsa tozalanadi. SSD, HDD, fleshka — doimiy xotira.");
  t.c(1, "Barcha qismlar ulanadigan asosiy plata nima deyiladi?", ["Ona plata (motherboard)", "Videokarta", "Quvvat bloki", "Tarmoq kartasi"], "Ona plata CPU, RAM, disklar va boshqa qismlarni bir-biriga ulaydi.");
  t.c(1, "Protsessor tezligi qaysi birlikda o'lchanadi?", ["GHz (gigagers)", "GB (gigabayt)", "dpi", "Vatt"], "Protsessor chastotasi gigagersda: 3.5 GHz — sekundiga 3.5 milliard takt.");
  t.c(2, "Sensorli ekran qanday qurilma?", ["Ham kiritish, ham chiqarish", "Faqat kiritish", "Faqat chiqarish", "Xotira qurilmasi"], "Sensorli ekran tasvirni ko'rsatadi (chiqarish) va barmoq bosishini qabul qiladi (kiritish).");
  t.c(2, "Kompyuter yoqilganda qurilmalarni tekshiruvchi jarayon qanday ataladi?", ["POST (Power On Self Test)", "Format", "Defragmentatsiya", "Update"], "BIOS/UEFI yoqilishi bilan POST orqali RAM, klaviatura, disklarni tekshiradi.");
  t.c(2, "SSD ning HDD dan asosiy afzalligi nima?", ["Ancha tez ishlaydi va harakatlanuvchi qismi yo'q", "Doim arzonroq", "Hajmi doim kattaroq", "Elektr talab qilmaydi"], "SSD flesh-xotira asosida — aylanadigan disk yo'q, shuning uchun tez va zarbaga chidamli.");
  t.c(2, "Kompyuter ishlash tamoyilining to'g'ri tartibi qaysi?", ["Kiritish → qayta ishlash → saqlash → chiqarish", "Chiqarish → kiritish → saqlash", "Saqlash → chiqarish → kiritish", "Qayta ishlash → kiritish → chiqarish"], "Ma'lumot kiritiladi, CPU qayta ishlaydi, xotirada saqlanadi va natija chiqariladi.");
  t.c(2, "Ko'p dastur bir vaqtda ochilganda kompyuter sekinlashdi. Qaysi qismni oshirish ko'proq yordam beradi?", ["RAM hajmini", "Monitor o'lchamini", "Kolonka quvvatini", "Klaviaturani"], "Ochiq dasturlar RAMda turadi; RAM yetmasa tizim sekin diskdan foydalanadi.");
  t.c(2, "Qaysi biri doimiy (o'chganda ham saqlanadigan) xotira emas?", ["RAM", "HDD", "SSD", "Xotira kartasi"], "RAM — vaqtinchalik. Qolganlari ma'lumotni tok bo'lmasa ham saqlaydi.");
  t.c(3, "Ali yangi o'yin o'rnatdi, lekin «disk to'la» xabari chiqdi. Qaysi qismning hajmi yetmayapti?", ["Doimiy xotira (HDD/SSD)", "RAM", "Protsessor", "Ona plata"], "Dastur fayllari doimiy xotiraga o'rnatiladi — joy yetmasa «disk to'la» chiqadi.");
  t.c(3, "Qaysi juftlikda ikkala qurilma ham KIRITISH qurilmasi?", ["Skaner va veb-kamera", "Printer va skaner", "Monitor va mikrofon", "Kolonka va klaviatura"], "Skaner rasmni, veb-kamera videoni kompyuterga kiritadi.");
  t.c(3, "Kompyuter yoqildi, lekin POST paytida «signal» chalib to'xtadi. Bu nimani bildiradi?", ["Uskunada (masalan RAMda) muammo bor", "Internet yo'q", "Antivirus eskirgan", "Parol noto'g'ri"], "POST uskunalarni tekshiradi; xato bo'lsa signal (beep) bilan xabar beradi.");
  t.c(3, "CPU ning qaysi xususiyati katta bo'lsa, u odatda tezroq ishlaydi?", ["Chastota (GHz) va yadrolar soni", "Og'irligi", "Rangi", "Kabel uzunligi"], "Ko'proq yadro — parallel ish, yuqori chastota — sekundiga ko'proq amal.");
  t.c(3, "Qaysi tasdiq NOTO'G'RI?", ["RAM fayllarni uzoq muddat saqlash uchun ishlatiladi", "SSD — doimiy xotira", "CPU hisoblash amallarini bajaradi", "Monitor — chiqarish qurilmasi"], "RAM vaqtinchalik xotira; uzoq saqlash — HDD/SSD vazifasi.");
  t.w(1, "Kompyuter o'chganda tozalanadigan tezkor xotira qisqartmasi (3 harf).", ["RAM"], "RAM — Random Access Memory, vaqtinchalik xotira.");
  t.w(2, "Ichida aylanadigan disk bo'lmagan, tez ishlaydigan doimiy xotira qisqartmasi (3 harf).", ["SSD"], "SSD — Solid State Drive: flesh-xotira asosida, HDD dan tez.");
  t.w(2, "Rasm yoki hujjatni qog'ozdan kompyuterga kirituvchi qurilma nomi (1 so'z).", ["skaner", "scanner"], "Skaner qog'ozdagi tasvirni raqamli faylga aylantiradi.");
  t.w(3, "Kompyuter yoqilganda birinchi ishga tushadigan tizim (BIOS ning zamonaviy varianti, 4 harf).", ["UEFI"], "UEFI — BIOS ning zamonaviy o'rinbosari: POST va OT yuklanishini boshqaradi.");
});

export const osMore = topic("cs8", "os", (t) => {
  t.c(1, "Operatsion tizim nima?", ["Kompyuter qurilmalari va dasturlarini boshqaradigan asosiy dastur", "Faqat o'yin dasturi", "Brauzer turi", "Antivirus"], "OT — boshqa barcha dasturlar ishlaydigan asosiy dastur: Windows, macOS, Linux.");
  t.c(1, "Qaysi biri mobil operatsion tizim?", ["Android", "Windows 11", "Linux Mint", "macOS"], "Android va iOS — telefonlar uchun OT.");
  t.c(1, "Windows'da ekranning pastidagi ochiq dasturlar ko'rinadigan panel nima?", ["Vazifalar paneli (Taskbar)", "Ish stoli", "Korzina", "Explorer"], "Taskbar'da Start tugmasi, ochiq dasturlar va soat bo'ladi.");
  t.c(1, "Fayl va papkalarni ko'rish uchun Windows'dagi dastur nomi?", ["Explorer (Provodnik)", "Paint", "Task Manager", "Notepad"], "Explorer (Win+E) — fayl va papkalar boshqaruvchisi.");
  t.c(1, "Ochiq kodli va bepul operatsion tizim qaysi?", ["Linux", "Windows", "macOS", "iOS"], "Linux kodi ochiq; serverlarda eng ko'p ishlatiladi.");
  t.c(2, "Dastur osilib qoldi va yopilmayapti. Nima qilish kerak?", ["Ctrl+Shift+Esc → Task Manager → «Vazifani yakunlash»", "Monitorni o'chirish", "Fayllarni o'chirish", "Klaviaturani almashtirish"], "Task Manager osilgan dasturni majburan yopadi.");
  t.c(2, "Keraksiz dasturni to'g'ri o'chirish yo'li qaysi?", ["Sozlamalar → Ilovalar (Apps) → O'chirish", "Ish stolidagi yorliqni o'chirish", "Korzinani tozalash", "Kompyuterni qayta yoqish"], "Yorliqni o'chirish dasturni o'chirmaydi — Apps yoki Boshqaruv paneli orqali o'chiriladi.");
  t.c(2, "Apple kompyuterlarining operatsion tizimi qaysi?", ["macOS", "Android", "Windows", "Ubuntu"], "Apple noutbuk va kompyuterlari macOS da, telefonlari iOS da ishlaydi.");
  t.c(2, "Start menyusini klaviaturadan ochadigan tugma qaysi?", ["Win (Windows) tugmasi", "Esc", "Tab", "Caps Lock"], "Windows logotipi tushirilgan tugma Start menyusini ochadi.");
  t.c(2, "Serverlarda eng ko'p qaysi OT ishlatiladi?", ["Linux", "Windows XP", "iOS", "Android"], "Linux bepul, barqaror va ochiq kodli — serverlar uchun qulay.");
  t.c(3, "Qaysi biri operatsion tizim EMAS?", ["Google Chrome", "Windows", "Linux", "Android"], "Chrome — brauzer (amaliy dastur), u OT ustida ishlaydi.");
  t.c(3, "Task Manager'da nimani ko'rish mumkin?", ["Ochiq dasturlar va CPU/RAM yuklanishi", "Internetdagi saytlar ro'yxati", "Korzinadagi fayllar", "Elektron pochta"], "Task Manager jarayonlar, CPU, xotira, disk yuklanishini ko'rsatadi.");
  t.c(3, "Dasturning o'rnatish fayli (installer) odatda qaysi kengaytmada bo'ladi?", [".exe yoki .msi", ".mp3", ".jpg", ".txt"], "Windows'da dastur o'rnatuvchilari .exe yoki .msi fayllar.");
  t.c(3, "Nima uchun OT ni yangilab turish kerak?", ["Xavfsizlik teshiklari yopiladi va xatolar tuzatiladi", "Ekran rangi o'zgaradi", "Internet bepul bo'ladi", "Fayllar o'chadi"], "Yangilanishlar zaifliklarni yopadi — viruslardan himoya qiladi.");
  t.c(3, "Bir kompyuterda bir vaqtda bir nechta dastur ishlashini kim ta'minlaydi?", ["Operatsion tizim", "Monitor", "Brauzer", "Klaviatura"], "OT protsessor vaqti va xotirani dasturlar orasida taqsimlaydi.");
  t.w(1, "Osilgan dasturni yopish uchun ochiladigan Windows vositasi (inglizcha, 2 so'z).", ["Task Manager", "taskmanager"], "Task Manager — Ctrl+Shift+Esc.");
  t.w(2, "Task Manager'ni ochuvchi tugmalar birikmasi (masalan: Ctrl+Alt+X).", ["Ctrl+Shift+Esc", "Ctrl + Shift + Esc", "ctrl+shift+esc"], "Ctrl+Shift+Esc to'g'ridan-to'g'ri Task Manager'ni ochadi.");
  t.w(3, "iPhone telefonlarining operatsion tizimi nomi.", ["iOS"], "iOS — Apple telefonlari uchun OT.");
});

export const internetMore = topic("cs8", "internet", (t) => {
  t.c(1, "Brauzer nima?", ["Veb-sahifalarni ochadigan dastur", "Qidiruv sayti", "Pochta manzili", "Virus turi"], "Chrome, Edge, Firefox, Safari — brauzerlar.");
  t.c(1, "Qaysi biri qidiruv tizimi?", ["Google", "Firefox", "Edge", "Windows"], "Google, Yandex, Bing — qidiruv tizimlari; Firefox va Edge — brauzerlar.");
  t.c(1, "Elektron pochta manzilida qaysi belgi albatta bo'ladi?", ["@", "#", "&", "%"], "Manzil login@domen ko'rinishida: ali@gmail.com.");
  t.c(1, "Xatga fayl biriktirish nima deyiladi?", ["Ilova (attachment)", "Mavzu", "Imzo", "Spam"], "Biriktirilgan fayl — ilova (attachment), 📎 belgisi.");
  t.c(2, "Xatni bir nechta odamga yuborib, qabul qiluvchilar bir-birini KO'RMASLIGI uchun qaysi maydon ishlatiladi?", ["BCC (yashirin nusxa)", "CC (nusxa)", "Kimga (To)", "Mavzu"], "BCC dagi manzillar boshqalarga ko'rinmaydi.");
  t.c(2, "Faqat «uz» saytlaridan qidirish uchun qaysi so'rov to'g'ri?", ["olimpiada site:uz", "olimpiada -uz", "\"uz\" olimpiada", "olimpiada uz?"], "site: operatori qidiruvni bitta domen yoki zonaga cheklaydi.");
  t.c(2, "\"Amir Temur hayoti\" qo'shtirnoqda qidirilsa nima bo'ladi?", ["Aynan shu ibora bor sahifalar topiladi", "Bu so'zlar chiqarib tashlanadi", "Faqat rasmlar chiqadi", "Qidiruv ishlamaydi"], "Qo'shtirnoq — aniq ibora bo'yicha qidirish.");
  t.c(2, "«python -ilon» so'rovida minus nima qiladi?", ["«ilon» so'zi bor natijalarni chiqarib tashlaydi", "So'zlarni qo'shadi", "Aniq ibora qidiradi", "Saytni tanlaydi"], "Minus (-) keraksiz so'zni natijalardan olib tashlaydi.");
  t.c(2, "Xatning mazmunini qisqa bildiradigan maydon qaysi?", ["Mavzu (Subject)", "BCC", "Ilova", "Kimga"], "Mavzu qabul qiluvchiga xat nima haqida ekanini darhol ko'rsatadi.");
  t.c(3, "Notanishdan «Siz yutdingiz! Havolani bosing» xati keldi. To'g'ri harakat?", ["Havolani bosmay, xatni o'chirish yoki spam deb belgilash", "Havolani darhol bosish", "Parolni javob qilib yuborish", "Ilovani ochib ko'rish"], "Bunday xatlar odatda phishing — havola va ilovalarni ochmang.");
  t.c(3, "Qaysi manzil to'g'ri yozilgan elektron pochta?", ["laylo.karimova@mail.uz", "laylo karimova@mail.uz", "laylo@@mail.uz", "laylo.mail.uz"], "Login@domen: bo'sh joy bo'lmaydi va @ bitta bo'ladi.");
  t.c(3, "Ustoz xatni direktorga yubordi va o'rinbosarga nusxa ko'rinadigan qilmoqchi. O'rinbosar qaysi maydonga yoziladi?", ["CC", "BCC", "Mavzu", "Ilova"], "CC — ochiq nusxa: hamma uni ko'radi.");
  t.c(3, "Internet va brauzer haqida qaysi tasdiq to'g'ri?", ["Brauzer — dastur, Internet — butun dunyo tarmoqlari tarmog'i", "Brauzer va Internet bir narsa", "Google — brauzer", "Internet faqat bitta kompyuter"], "Internet — tarmoq, brauzer — undagi sahifalarni ochuvchi dastur.");
  t.c(3, "Ilova (attachment) sifatida kelgan «hujjat.pdf.exe» fayli nimadan dalolat beradi?", ["Hujjat niqobidagi dastur — virus bo'lishi mumkin", "Oddiy PDF hujjat", "Rasm fayli", "Musiqa fayli"], "Oxirgi kengaytma .exe — bu ishga tushadigan dastur; ochmang.");
  t.w(1, "Elektron pochta manzilidagi @ belgisi o'zbekchada xalq orasida qanday ataladi? (1 so'z)", ["kuchukcha"], "@ — «kuchukcha», inglizcha «at».");
  t.w(2, "Yashirin nusxa maydonining qisqartmasi (3 harf).", ["BCC"], "BCC — Blind Carbon Copy.");
  t.w(3, "Bitta saytdan qidirish uchun ishlatiladigan Google operatori (masalan: xyz:).", ["site:", "site"], "site:uz yoki site:kun.uz — faqat shu domendan qidiradi.");
});

export const malwareMore = topic("cs8", "malware", (t) => {
  t.c(1, "Boshqa fayllarga yopishib o'zidan nusxa ko'paytiradigan zararli dastur nima?", ["Virus", "Antivirus", "Brauzer", "Arxivator"], "Virus fayllarga yuqib, tarqaladi.");
  t.c(1, "Antivirus nima qiladi?", ["Zararli dasturlarni aniqlab, o'chiradi yoki karantinga oladi", "Internetni tezlatadi", "Fayllarni chop etadi", "Rasm chizadi"], "Antivirus bazasi asosida viruslarni topadi va zararsizlantiradi.");
  t.c(1, "Windows'ga o'rnatilgan bepul antivirus nomi?", ["Microsoft Defender", "Photoshop", "WinRAR", "Excel"], "Windows Defender (Microsoft Defender) — tizimning o'z himoyasi.");
  t.c(1, "Fayllarni shifrlab, ochish uchun pul talab qiladigan dastur turi?", ["Ransomware", "Spyware", "Antivirus", "Driver"], "Ransomware — to'lov talab qiluvchi dastur.");
  t.c(2, "Foydali o'yin qiyofasida kirib, yashirincha zarar keltiradigan dastur nima?", ["Troyan", "Brauzer", "Antivirus", "Drayver"], "Troyan otidek: tashqi ko'rinishi foydali, ichi zararli.");
  t.c(2, "Klaviaturada yozilgan parollarni yashirincha yozib oladigan josus dastur turi?", ["Spyware (keylogger)", "Arxivator", "Defragmentator", "Antivirus"], "Spyware ma'lumot o'g'irlaydi; keylogger tugma bosishlarni yozib oladi.");
  t.c(2, "Karantin nima?", ["Shubhali fayl ajratib qo'yiladigan xavfsiz joy", "Fayl nusxasi", "Internet tezligi", "Yangi papka"], "Karantindagi fayl ishga tusha olmaydi, lekin kerak bo'lsa tiklanadi.");
  t.c(2, "Antivirus bazasini nega yangilab turish kerak?", ["Yangi paydo bo'lgan viruslarni ham tanishi uchun", "Ekran yorug'roq bo'lishi uchun", "Internet arzonlashishi uchun", "Fayllar kichrayishi uchun"], "Har kuni yangi viruslar chiqadi — eski baza ularni tanimaydi.");
  t.c(3, "Do'stingiz fleshkasini berdi. Birinchi navbatda nima qilish kerak?", ["Antivirus bilan tekshirish", "Darhol barcha fayllarni ochish", "Kompyuterni formatlash", "Fleshkani sindirish"], "Fleshkalar orqali viruslar ko'p tarqaladi — avval tekshiring.");
  t.c(3, "Qaysi holat virus belgisi bo'lishi mumkin?", ["Kompyuter sababsiz sekinlashdi va noma'lum oynalar chiqyapti", "Monitor yangi", "Internet tez", "Fayl muvaffaqiyatli saqlandi"], "Sababsiz sekinlik, reklama oynalari, o'zgargan fayllar — xavf belgisi.");
  t.c(3, "Dasturlarni qayerdan yuklash xavfsiz?", ["Ishlab chiqaruvchining rasmiy saytidan", "Noma'lum forumdagi havoladan", "Reklama bannerdan", "«Bepul crack» saytdan"], "Rasmiy sayt va do'konlar zararli kod qo'shilmagan versiyani beradi.");
  t.c(3, "Ransomware hujumidan eng yaxshi himoya qaysi?", ["Muhim fayllarning zaxira nusxasi (backup)", "Monitorni o'chirib qo'yish", "Parolsiz Wi-Fi", "Antivirusni o'chirish"], "Zaxira nusxa bo'lsa, shifrlangan fayllarni pulsiz tiklash mumkin.");
  t.c(3, "Qaysi biri antivirus dasturi EMAS?", ["WinRAR", "Kaspersky", "ESET NOD32", "Avast"], "WinRAR — arxivator; qolganlari antiviruslar.");
  t.w(1, "Foydali dastur qiyofasidagi zararli dastur nomi (1 so'z).", ["troyan", "trojan"], "Troyan oti afsonasidan olingan nom.");
  t.w(2, "Shubhali fayllar ajratib qo'yiladigan antivirus bo'limi nomi (1 so'z).", ["karantin", "quarantine"], "Karantin — fayl ishga tushmaydigan izolyatsiya.");
  t.w(3, "Fayllarni shifrlab, pul talab qiluvchi dastur inglizcha nomi (1 so'z).", ["ransomware"], "Ransom — to'lov (garov puli).");
});

export const typingMore = topic("cs8", "typing", (t) => {
  t.c(1, "Touch typing nima?", ["Klaviaturaga qaramasdan 10 barmoq bilan yozish", "Bir barmoq bilan yozish", "Sensorli ekranda yozish", "Ovoz bilan yozish"], "Touch typing — ko'r usulda, barcha barmoqlar bilan yozish.");
  t.c(1, "Chap qo'l barmoqlari asosiy qatorda qaysi tugmalarda turadi?", ["A S D F", "J K L ;", "Q W E R", "Z X C V"], "Chap qo'l — A S D F, o'ng qo'l — J K L ;.");
  t.c(1, "Probel (Space) qaysi barmoq bilan bosiladi?", ["Bosh barmoq", "Ko'rsatkich barmoq", "Jimjiloq", "O'rta barmoq"], "Bosh barmoqlar faqat probel uchun.");
  t.c(1, "F1–F12 tugmalari qaysi guruhga kiradi?", ["Funksional tugmalar", "Raqamli blok", "Yo'nalish tugmalari", "Harf tugmalari"], "F1–F12 — funksional tugmalar (F1 — yordam, F2 — nomlash...).");
  t.c(2, "Kursordan CHAPDAGI belgini qaysi tugma o'chiradi?", ["Backspace", "Delete", "Insert", "Home"], "Backspace — chapdagi, Delete — o'ngdagi belgini o'chiradi.");
  t.c(2, "Barcha harflar doimiy katta yozilishi uchun qaysi tugma yoqiladi?", ["Caps Lock", "Shift", "Tab", "Alt"], "Caps Lock yoqilganda harflar katta yoziladi (indikator yonadi).");
  t.c(2, "Bitta katta harf yozish uchun qaysi tugma ushlab turiladi?", ["Shift", "Caps Lock", "Ctrl", "Esc"], "Shift ushlab turilganda faqat shu harf katta bo'ladi.");
  t.c(2, "Klaviaturaning o'ng tomonidagi kalkulyatorga o'xshash qism nima deyiladi?", ["Raqamli blok (Numpad)", "Funksional qator", "Asosiy qator", "Boshqaruv bloki"], "Numpad — raqamlarni tez kiritish uchun; Num Lock bilan yoqiladi.");
  t.c(3, "Tez yozishni o'rganishda nima muhimroq?", ["Avval aniqlik, keyin tezlik", "Faqat tezlik", "Klaviaturaga qarab yozish", "Bir barmoqda yozish"], "Aniqlik tezlikdan muhim: xatoni tuzatish vaqt oladi.");
  t.c(3, "Qaysi tugmada barmoqni topish uchun bo'rtiq belgi bor?", ["F va J", "A va ;", "Q va P", "Space va Enter"], "F va J dagi bo'rtiqlar ko'rsatkich barmoqlarni asosiy qatorga qaytaradi.");
  t.c(3, "O'ng qo'l ko'rsatkich barmog'i asosiy qatorda qaysi tugmada turadi?", ["J", "F", "K", "H"], "O'ng qo'l: J (ko'rsatkich), K, L, ; (jimjiloq).");
  t.c(3, "Matnda kursorni qator boshiga o'tkazadigan tugma?", ["Home", "End", "Page Down", "Insert"], "Home — qator boshiga, End — qator oxiriga.");
  t.w(1, "Yozish tezligining o'lchov birligi qisqartmasi (3 harf).", ["WPM"], "WPM — words per minute, daqiqasiga so'zlar.");
  t.w(2, "Kursordan o'ngdagi belgini o'chiradigan tugma nomi (inglizcha).", ["Delete", "Del"], "Delete — o'ngdagi, Backspace — chapdagi belgini o'chiradi.");
  t.w(3, "O'ng qo'l asosiy qatordagi tugmalar (masalan: A S D F ko'rinishida).", ["J K L ;", "JKL;", "j k l ;"], "O'ng qo'l: J K L ;.");
});

export const digitalMore = topic("cs8", "digital", (t) => {
  t.c(1, "Raqamli savodxonlik nima?", ["Raqamli texnologiyalardan to'g'ri, samarali va xavfsiz foydalana olish", "Faqat tez yozish", "Faqat o'yin o'ynash", "Kompyuter yig'ish"], "U texnik ko'nikma, xavfsizlik va odobni birga qamraydi.");
  t.c(1, "Netiket nima?", ["Internetdagi muloqot odobi", "Internet tezligi", "Virus turi", "Brauzer nomi"], "Netiket = net (tarmoq) + etiket (odob).");
  t.c(1, "Raqamli iz nima?", ["Internetda qoldirgan post, izoh, qidiruv kabi izlaringiz", "Klaviaturadagi barmoq izi", "Fayl kengaytmasi", "Monitor dog'i"], "Raqamli iz uzoq saqlanadi va boshqalarga ko'rinishi mumkin.");
  t.c(2, "Chatda HAMMASINI KATTA HARFDA yozish nimani bildiradi?", ["Baqirish — bu odobsizlik", "Hurmat", "Tezlik", "Xavfsizlik"], "Netiketda katta harf baqirish deb qabul qilinadi.");
  t.c(2, "Ijtimoiy tarmoqda shov-shuvli xabar ko'rdingiz. Ulashishdan oldin nima qilasiz?", ["Manba, sana va muallifni tekshirib, ishonchli manbalarga solishtiraman", "Darhol hammaga yuboraman", "Faqat sarlavhasini o'qiyman", "Izohlarga ishonaman"], "Feyk xabarni tekshirmasdan ulashish uni tarqatishdir.");
  t.c(2, "my.gov.uz orqali davlat xizmatidan foydalanish nimaga misol?", ["Raqamli transformatsiya", "Spam", "Phishing", "Netiket buzilishi"], "Xizmatlarning onlaynga o'tishi — raqamli transformatsiya.");
  t.c(2, "Raqamli transformatsiyaning afzalligi qaysi?", ["Tezkorlik va qog'ozbozlikning kamayishi", "Navbatlarning ko'payishi", "Hujjatlarning yo'qolishi", "Ishning sekinlashishi"], "Elektron hujjat aylanishi vaqt va qog'ozni tejaydi.");
  t.c(3, "Raqamli iz haqida qaysi fikr to'g'ri?", ["O'chirilgan post ham skrinshotda yoki arxivda qolishi mumkin", "Post o'chirilsa iz butunlay yo'qoladi", "Raqamli iz faqat kompyuterda bo'ladi", "Raqamli iz 1 kunda o'chadi"], "Internetga chiqqan ma'lumotni to'liq qaytarib olish qiyin.");
  t.c(3, "Qaysi xatti-harakat netiketga ZID?", ["Bir xil reklama xabarini guruhga qayta-qayta yuborish", "Salomlashib yozish", "Boshqaning fikrini hurmat qilish", "Qisqa va aniq yozish"], "Spam yuborish — netiket buzilishi.");
  t.c(3, "Feyk xabar belgisi qaysi?", ["Manbasiz, his-tuyg'uga chaqiruvchi «tezda tarqating!» matni", "Rasmiy saytda e'lon qilingan", "Bir nechta OAV tasdiqlagan", "Sana va muallif ko'rsatilgan"], "Feyklar ko'pincha manbasiz va shoshiltiruvchi bo'ladi.");
  t.c(3, "Elektron imzo (ERI) nimaga xizmat qiladi?", ["Elektron hujjatni kim imzolaganini tasdiqlaydi", "Rasm chizadi", "Virusni o'chiradi", "Internetni tezlatadi"], "ERI qog'ozdagi imzoning raqamli o'rinbosari.");
  t.w(1, "Internetdagi muloqot odobi qanday ataladi? (1 so'z)", ["netiket", "netiquette"], "Netiket — tarmoq odobi.");
  t.w(2, "Davlat xizmatlarining yagona interaktiv portali manzili (masalan: abc.uz).", ["my.gov.uz", "my.gov.uz/"], "my.gov.uz — davlat xizmatlarini onlayn olish portali.");
  t.w(3, "Internetda qoldirilgan barcha izlar qanday ataladi? (2 so'z)", ["raqamli iz", "raqamli izlar"], "Raqamli iz — onlayn harakatlar tarixi.");
});

export const webMore = topic("cs8", "web", (t) => {
  t.c(1, "DNS nima qiladi?", ["Domen nomini IP-manzilga aylantiradi", "Saytni chiroyli qiladi", "Virus o'chiradi", "Faylni arxivlaydi"], "DNS — «internetning telefon kitobi».");
  t.c(1, "Saytning odam eslab qoladigan nomi nima?", ["Domen", "IP-manzil", "Protokol", "Port"], "itxiva.uz — domen; uning ortida IP-manzil turadi.");
  t.c(1, "O'zbekistonning milliy domen zonasi qaysi?", [".uz", ".ru", ".com", ".us"], ".uz — O'zbekiston milliy domeni.");
  t.c(1, "Brauzerdagi qulf 🔒 belgisi nimani bildiradi?", ["Ulanish HTTPS — shifrlangan", "Sayt yopiq", "Internet yo'q", "Sayt pullik"], "HTTPS ma'lumotni shifrlab uzatadi.");
  t.c(2, "Hosting nima?", ["Sayt fayllari saqlanadigan va doim ishlab turadigan server xizmati", "Domen nomi", "Brauzer turi", "Qidiruv tizimi"], "Sayt 24/7 ochilishi uchun fayllari hosting serverida turadi.");
  t.c(2, "HTTP va HTTPS ning farqi nima?", ["HTTPS — shifrlangan, xavfsiz", "HTTP tezroq va xavfsizroq", "Farqi yo'q", "HTTPS faqat rasmlar uchun"], "S — Secure: ma'lumotlar shifrlanadi.");
  t.c(2, "Sahifa ochilishining to'g'ri tartibi qaysi?", ["URL → DNS → IP → HTTP so'rov → HTML javob → brauzer chizadi", "HTML → DNS → URL → IP", "IP → URL → HTML → DNS", "Brauzer chizadi → URL → DNS"], "Avval domen IP ga aylanadi, keyin serverdan sahifa so'raladi.");
  t.c(2, "IPv4 manzil nechta sondan iborat?", ["4 ta (har biri 0–255)", "2 ta", "6 ta", "8 ta"], "Masalan 192.168.1.1 — 4 ta son, nuqta bilan ajratilgan.");
  t.c(3, "Server brauzerga sahifani qaysi tilda yuboradi?", ["HTML", "Python", "Excel", "MP3"], "Javob HTML (va CSS, JS) — brauzer uni chizadi.");
  t.c(3, "Qaysi saytga parol kiritish xavfsizroq?", ["https://bank.uz", "http://bank-uz.free.site", "http://192.0.2.7/login", "bank.uz.login-free.com"], "HTTPS va haqiqiy domen — xavfsizlik belgisi.");
  t.c(3, "DNS ishlamay qolsa nima bo'ladi?", ["Domen nomi bilan saytlar ochilmaydi, IP bilan esa ochilishi mumkin", "Kompyuter o'chadi", "Barcha fayllar o'chadi", "Monitor ishlamaydi"], "DNS domenni IP ga aylantira olmasa, brauzer serverni topa olmaydi.");
  t.c(3, "https://kun.uz/news manzilida domen qaysi?", ["kun.uz", "https", "news", "kun"], "Protokol — https, domen — kun.uz, yo'l — /news.");
  t.c(3, "Qaysi biri protokol?", ["HTTPS", "Chrome", ".uz", "Google"], "HTTPS — ma'lumot uzatish qoidasi (protokol).");
  t.w(1, "Domenni IP-manzilga aylantiruvchi tizim qisqartmasi (3 harf).", ["DNS"], "DNS — Domain Name System.");
  t.w(2, "Shifrlangan veb-protokol nomi (5 harf).", ["HTTPS"], "HTTPS — HTTP Secure.");
  t.w(3, "Sayt fayllari 24/7 saqlanadigan server xizmati nomi (1 so'z).", ["hosting", "xosting"], "Hosting — saytni internetda «yashatish» xizmati.");
});

export const cloudMore = topic("cs8", "cloud", (t) => {
  t.c(1, "Bulutli saqlash nima?", ["Fayllar internetdagi serverlarda saqlanadi", "Fayllar faqat fleshkada saqlanadi", "Fayllar qog'ozda saqlanadi", "Fayllar o'chiriladi"], "Bulutdagi faylni istalgan qurilmadan ochish mumkin.");
  t.c(1, "Qaysi biri bulutli saqlash xizmati?", ["Google Drive", "Paint", "Notepad", "Task Manager"], "Google Drive, OneDrive, Dropbox — bulutli saqlash.");
  t.c(1, "Google'ning onlayn jadval dasturi qaysi?", ["Google Sheets", "Google Docs", "Google Slides", "Google Maps"], "Sheets — jadval, Docs — matn, Slides — taqdimot.");
  t.c(1, "Google Drive'da bepul qancha joy beriladi?", ["15 GB", "1 GB", "100 GB", "1 TB"], "Bepul akkauntga 15 GB beriladi (Gmail va Fotolar bilan umumiy).");
  t.c(2, "Hujjatni o'qishi mumkin, lekin o'zgartira olmasligi uchun qaysi huquq beriladi?", ["Ko'ruvchi (Viewer)", "Muharrir (Editor)", "Egasi (Owner)", "Izohchi"], "Viewer faqat ko'radi.");
  t.c(2, "Hujjatni o'zgartirmay, faqat izoh qoldira oladigan huquq?", ["Izoh qoldiruvchi (Commenter)", "Muharrir", "Ko'ruvchi", "Administrator"], "Commenter matnni o'zgartirmaydi, izoh va taklif qoldiradi.");
  t.c(2, "Trello qanday ko'rinishdagi vazifalar doskasi?", ["Kanban (ustunlarda kartochkalar)", "Jadval", "Matn hujjati", "Taqdimot"], "Kanban: «Qilinadi → Jarayonda → Bajarildi» ustunlari.");
  t.c(2, "Bulutli hujjatlarning afzalligi qaysi?", ["Bir vaqtda birga ishlash va avtomatik saqlash", "Faqat bitta kompyuterda ochiladi", "Internetsiz ham hamma bilan ulashiladi", "Saqlash uchun Ctrl+S majburiy"], "Google Docs o'zgarishlarni avtomatik saqlaydi va tarixni yuritadi.");
  t.c(3, "Guruh loyihasida 5 kishi bitta taqdimot ustida ishlaydi. Eng qulay vosita?", ["Google Slides (muharrir huquqi bilan ulashish)", "Har kim alohida fleshkada", "Qog'ozda chizish", "Faylni 5 marta e-mailda yuborish"], "Bulutli taqdimotda hamma bir vaqtda ishlaydi.");
  t.c(3, "Hujjatdagi o'chirilgan paragrafni qaytarish uchun Google Docs'da nima ishlatiladi?", ["Versiyalar (o'zgarishlar) tarixi", "Korzina", "Task Manager", "DNS"], "Version history istalgan oldingi holatni tiklaydi.");
  t.c(3, "Microsoft'ning bulutli saqlash xizmati qaysi?", ["OneDrive", "Dropbox", "Google Drive", "iCloud"], "OneDrive — Microsoft 365 bilan birga keladi.");
  t.c(3, "Qaysi holatda bulutli saqlash ayniqsa foydali?", ["Telefon yo'qolsa ham fayllar saqlanib qoladi", "Internet umuman yo'q joyda", "Faylni hech kim ko'rmasligi kerak bo'lsa ham parolsiz", "Faqat chop etish uchun"], "Bulut — zaxira nusxa: qurilma yo'qolsa ham ma'lumot qoladi.");
  t.w(1, "Google'ning onlayn matn hujjatlari xizmati (2 so'z).", ["Google Docs", "Docs"], "Google Docs — Word ning onlayn muqobili.");
  t.w(2, "Hujjatni to'liq tahrirlash huquqi inglizcha nomi (1 so'z).", ["Editor", "muharrir"], "Editor — muharrir.");
  t.w(3, "Ustunlardagi kartochkalar bilan ishlaydigan vazifalar doskasi usuli nomi (1 so'z).", ["kanban"], "Kanban — yaponcha «kartochka» degani.");
});

export const gitMore = topic("cs8", "git", (t) => {
  t.c(1, "Git nima?", ["Versiyalarni boshqarish tizimi", "Brauzer", "Antivirus", "Matn muharriri"], "Git kod o'zgarishlari tarixini saqlaydi.");
  t.c(1, "GitHub nima?", ["Git loyihalarini saqlash va hamkorlik platformasi", "Operatsion tizim", "Qidiruv tizimi", "Dasturlash tili"], "GitHub — repolarni internetda saqlash xizmati.");
  t.c(1, "Yangi repo yaratadigan buyruq?", ["git init", "git push", "git log", "git pull"], "git init joriy papkada yangi repo boshlaydi.");
  t.c(1, "Commitlar tarixini ko'rsatadigan buyruq?", ["git log", "git add", "git init", "git clone"], "git log — kim, qachon, qanday commit qilgani.");
  t.c(2, "O'zgarishlarni GitHub'ga yuboradigan buyruq?", ["git push", "git pull", "git status", "git init"], "push — yuborish, pull — tortib olish.");
  t.c(2, "GitHub'dagi yangi o'zgarishlarni kompyuterga olib keladigan buyruq?", ["git pull", "git push", "git add", "git commit"], "pull — repodagi o'zgarishlarni lokal nusxaga qo'shadi.");
  t.c(2, "Mavjud repodan to'liq nusxa ko'chiradigan buyruq?", ["git clone", "git init", "git log", "git status"], "git clone <manzil> — repo va uning butun tarixini yuklaydi.");
  t.c(2, "Qaysi fayl loyihaning tavsifi uchun ishlatiladi?", ["README.md", "index.exe", "photo.jpg", "data.zip"], "README.md — Markdown formatidagi loyiha tavsifi.");
  t.c(2, "Branch (tarmoq) nima?", ["Asosiy koddan ajralgan alohida ish yo'nalishi", "Commit xabari", "GitHub paroli", "Fayl kengaytmasi"], "Branch'da yangi funksiya asosiy kodni buzmasdan yoziladi.");
  t.c(3, "Faylni o'zgartirdingiz. Commit qilishning to'g'ri tartibi?", ["git add → git commit -m \"...\" → git push", "git push → git add → git commit", "git commit → git init → git add", "git clone → git push → git add"], "Avval tayyorlash (add), keyin saqlash (commit), keyin yuborish (push).");
  t.c(3, "Qaysi commit xabari eng yaxshi?", ["\"Login sahifasiga parol tekshiruvi qo'shildi\"", "\"o'zgarish\"", "\"asdf\"", "\"...\""], "Commit xabari nima o'zgarganini aniq aytishi kerak.");
  t.c(3, "Qaysi fayllar o'zgargan, qaysilari add qilinganini ko'rsatuvchi buyruq?", ["git status", "git log", "git push", "git clone"], "git status — joriy holat.");
  t.c(3, "Asosiy branch odatda qanday nomlanadi?", ["main", "test", "readme", "origin"], "Zamonaviy repolarda asosiy tarmoq — main (ilgari master).");
  t.c(3, "Repository (repo) nima?", ["Loyiha papkasi va uning butun o'zgarishlar tarixi", "Faqat bitta fayl", "GitHub parol", "Kompyuter nomi"], "Repo ichida fayllar va barcha commitlar saqlanadi.");
  t.w(1, "O'zgarishni saqlash nuqtasini yaratadigan git buyrug'i (2 so'z, xabarsiz).", ["git commit"], "git commit -m \"xabar\" — saqlash nuqtasi.");
  t.w(2, "Faylni commitga tayyorlaydigan git buyrug'i (masalan: git xxx).", ["git add", "git add ."], "git add fayl — keyingi commitga qo'shadi.");
  t.w(3, "Repo holatini (o'zgargan fayllarni) ko'rsatuvchi git buyrug'i.", ["git status"], "git status — nima o'zgargani va nima tayyorlangani.");
});

export const itfieldsMore = topic("cs8", "itfields", (t) => {
  t.c(1, "Saytning foydalanuvchi ko'radigan qismini yaratish yo'nalishi?", ["Frontend", "Backend", "DevOps", "Data Science"], "Frontend: HTML, CSS, JavaScript.");
  t.c(1, "Server va ma'lumotlar bazasi bilan ishlash yo'nalishi?", ["Backend", "Frontend", "Dizayn", "Typing"], "Backend — sayt «orqa tomoni»: server, baza, mantiq.");
  t.c(1, "Android ilovalari ko'pincha qaysi tilda yoziladi?", ["Kotlin", "Swift", "HTML", "SQL"], "Android — Kotlin (va Java), iOS — Swift.");
  t.c(1, "iOS ilovalari uchun asosiy til?", ["Swift", "Kotlin", "PHP", "CSS"], "Apple ilovalari Swift tilida yoziladi.");
  t.c(2, "Bitta kod bilan Android va iOS ilova yaratish imkonini beruvchi vosita?", ["Flutter", "Excel", "Photoshop", "Git"], "Flutter — kross-platforma framework (Dart tili).");
  t.c(2, "Ma'lumotlarni tahlil qilib, xulosa va grafik chiqaruvchi yo'nalish?", ["Data Science", "Frontend", "Typing", "Hardware"], "Data Science: Python, statistika, vizualizatsiya.");
  t.c(2, "Kompyuter ma'lumotlardan o'rganadigan yo'nalish?", ["Machine Learning", "Backend", "Web dizayn", "Netiket"], "ML — AI ning bo'limi: model ma'lumotlardan qonuniyat topadi.");
  t.c(2, "Dasturni avtomatik yig'ish va serverga joylash bilan shug'ullanuvchi yo'nalish?", ["DevOps", "Frontend", "Data Science", "UI dizayn"], "DevOps: Docker, CI/CD, bulut.");
  t.c(3, "Sayt tugmasi rangini o'zgartirish kimning ishi?", ["Frontend dasturchi", "Backend dasturchi", "DevOps", "Data scientist"], "Ko'rinadigan qism — frontend.");
  t.c(3, "Foydalanuvchi parolini bazada tekshirish kimning ishi?", ["Backend dasturchi", "Frontend dasturchi", "Grafik dizayner", "Data analyst"], "Server tomonidagi mantiq — backend.");
  t.c(3, "Kompaniya serverlarini xakerlardan himoya qiluvchi mutaxassis?", ["Kiberxavfsizlik mutaxassisi", "Frontend dasturchi", "SMM menejer", "Data scientist"], "Cybersecurity — tizim va ma'lumot himoyasi.");
  t.c(3, "Qaysi juftlik to'g'ri?", ["Frontend — HTML/CSS/JS", "Backend — Photoshop", "Mobile — Excel", "DevOps — Paint"], "Frontend texnologiyalari: HTML, CSS, JavaScript.");
  t.w(1, "Saytning ko'rinadigan qismi bilan ishlovchi yo'nalish (1 so'z, inglizcha).", ["frontend", "front-end"], "Frontend — foydalanuvchi ko'radigan qism.");
  t.w(2, "Sun'iy intellekt inglizcha qisqartmasi (2 harf).", ["AI"], "AI — Artificial Intelligence.");
  t.w(3, "Android va iOS uchun bitta koddan ilova yaratuvchi Google framework'i.", ["Flutter"], "Flutter — Dart tilida yoziladi.");
});

export const cyberMore = topic("cs8", "cyber", (t) => {
  t.c(1, "Qaysi parol eng kuchli?", ["T0shkent#2026!Ko'k", "123456", "parol", "ali2010"], "Uzun, harf-raqam-belgi aralash parol kuchli.");
  t.c(1, "2FA nima?", ["Paroldan tashqari ikkinchi tasdiq (kod)", "Ikkita parol yozish", "Ikkita kompyuter", "Ikki marta yangilash"], "2FA — ikki bosqichli autentifikatsiya.");
  t.c(1, "Phishing nima?", ["Soxta sayt yoki xat orqali parol o'g'irlash", "Baliq ovlash o'yini", "Antivirus turi", "Tez yozish usuli"], "Phishing — «fishing» (baliq ovlash) dan: qurbonni qarmoqqa ilintirish.");
  t.c(2, "«Bankdan qo'ng'iroq qilyapmiz, SMS kodni ayting» — bu nima?", ["Ijtimoiy muhandislik (firibgarlik)", "Bank xizmati", "2FA", "Yangilanish"], "Bank xodimi hech qachon SMS kodni so'ramaydi.");
  t.c(2, "Kuchli parol kamida nechta belgidan iborat bo'lishi tavsiya etiladi?", ["12", "4", "6", "3"], "Kamida 12 belgi, turli belgilar aralash.");
  t.c(2, "Har bir akkaunt uchun alohida parol nega kerak?", ["Bitta parol o'g'irlansa, boshqa akkauntlar xavfsiz qoladi", "Chiroyli ko'rinadi", "Internet tezlashadi", "Majburiy emas"], "Bitta parol hamma joyda bo'lsa, bitta sizish hammasini ochadi.");
  t.c(2, "Kafedagi ochiq Wi-Fi da nima qilmaslik kerak?", ["Bank va muhim akkauntlarga kirish", "Ob-havoni ko'rish", "Yangiliklarni o'qish", "Musiqa tinglash"], "Ochiq tarmoqda trafik tutib olinishi mumkin.");
  t.c(3, "Soxta saytni qanday aniqlash mumkin?", ["Domen nomida kichik farq bor (g00gle.com) va HTTPS yo'q", "Sayt chiroyli", "Sayt tez ochildi", "Saytda rasm bor"], "Phishing saytlar asl domenga o'xshash nom ishlatadi.");
  t.c(3, "Paroldan tashqari autentifikator ilovasidagi kod so'raldi. Bu nima?", ["2FA", "Phishing", "Virus", "Spam"], "Ikkinchi omil — siz egalik qiladigan qurilmadagi kod.");
  t.c(3, "Do'stingiz parolingizni so'radi. Nima qilasiz?", ["Hech kimga parol aytmayman", "Aytaman, chunki do'st", "Telefonda yozib beraman", "Parolni o'zgartirmasdan aytaman"], "Parol shaxsiy — eng yaqin odamga ham aytilmaydi.");
  t.c(3, "Qaysi biri ijtimoiy muhandislik hujumi?", ["O'zini ustoz deb tanishtirib, akkaunt kodini so'rash", "Antivirusni yangilash", "Kuchli parol qo'yish", "2FA ni yoqish"], "Firibgar ishonchli shaxs qiyofasiga kiradi.");
  t.c(3, "Telefoningizga so'ramagan holda 2FA kodi keldi. Bu nimani bildiradi?", ["Kimdir parolingiz bilan kirmoqchi — parolni darhol o'zgartiring", "Hammasi joyida", "Telefon buzildi", "Internet tezlashdi"], "Kod kelishi parolingiz ma'lum bo'lganini ko'rsatadi; 2FA sizni saqlab qoldi.");
  t.w(1, "Ikki bosqichli autentifikatsiya qisqartmasi (3 belgi).", ["2FA"], "2FA — two-factor authentication.");
  t.w(2, "Soxta sayt orqali parol o'g'irlash inglizcha nomi (1 so'z).", ["phishing", "fishing"], "Phishing — firibgarlik usuli.");
  t.w(3, "Odamni aldab maxfiy ma'lumot oldirish usuli nomi (2 so'z).", ["ijtimoiy muhandislik", "social engineering"], "Ijtimoiy muhandislik — texnikani emas, odamni «buzish».");
});

export const algoMore = topic("cs8", "algo", (t) => {
  t.c(1, "Algoritm nima?", ["Maqsadga erishish uchun amallarning aniq va tartibli ketma-ketligi", "Kompyuter qismi", "Dasturlash tili", "Fayl turi"], "Retsept ham algoritmga misol.");
  t.c(1, "Qaysi biri algoritmga misol?", ["Choy damlash bosqichlari", "Kitob muqovasi", "Qalam rangi", "Daraxt"], "Aniq ketma-ket qadamlar — algoritm.");
  t.c(1, "Algoritmni ifodalash usuli EMAS qaysi?", ["Rang tanlash", "So'z bilan", "Blok-sxema", "Dastur kodi"], "Algoritm so'z, blok-sxema yoki kod (psevdokod) bilan ifodalanadi.");
  t.c(2, "«Har bir qadam aniq va tushunarli bo'lishi» qaysi xossa?", ["Aniqlik", "Ommaviylik", "Diskretlik", "Natijaviylik"], "Aniqlik — ijrochi har qadamni bir xil tushunadi.");
  t.c(2, "«Algoritm alohida qadamlarga bo'lingan» qaysi xossa?", ["Diskretlik", "Aniqlik", "Ommaviylik", "Natijaviylik"], "Diskret — bo'laklarga ajralgan.");
  t.c(2, "«Algoritm turli kiruvchi ma'lumotlar uchun ishlaydi» qaysi xossa?", ["Ommaviylik", "Diskretlik", "Aniqlik", "Natijaviylik"], "Masalan, ikki sonni qo'shish algoritmi istalgan sonlar uchun ishlaydi.");
  t.c(2, "«Ma'lum qadamlardan keyin natijaga olib keladi» qaysi xossa?", ["Natijaviylik", "Ommaviylik", "Diskretlik", "Aniqlik"], "Algoritm cheksiz davom etmay, natija berishi shart.");
  t.c(2, "Shartga qarab turli yo'ldan boradigan algoritm turi?", ["Tarmoqlanuvchi", "Chiziqli", "Takrorlanuvchi", "Tasodifiy"], "If/Else — tarmoqlanish.");
  t.c(3, "«Tuz qo'shing — ta'mga qarab» qadami algoritmning qaysi xossasini buzadi?", ["Aniqlik", "Diskretlik", "Ommaviylik", "Natijaviylik"], "«Ta'mga qarab» noaniq — har kim har xil tushunadi.");
  t.c(3, "Katta masalani kichik qismlarga bo'lish nima deyiladi?", ["Dekompozitsiya", "Kompilyatsiya", "Formatlash", "Shifrlash"], "Dekompozitsiya — algoritmik fikrlashning asosiy usuli.");
  t.c(3, "«10 marta o'tirib-turing» qaysi turdagi algoritm?", ["Takrorlanuvchi", "Chiziqli", "Tarmoqlanuvchi", "Hech biri"], "Bir amal ko'p marta — sikl.");
  t.c(3, "Qaysi ko'rsatma algoritm bo'la OLMAYDI?", ["«Yaxshi narsa qil»", "«Suvni qaynating, choy soling, 5 daqiqa kuting»", "«Ikki sonni kiriting va yig'indisini chiqaring»", "«Eshikni oching, kiring, yoping»"], "«Yaxshi narsa qil» — aniq qadamlar yo'q.");
  t.w(1, "Amallar shartsiz, ketma-ket bajariladigan algoritm turi (1 so'z).", ["chiziqli"], "Chiziqli algoritm — yuqoridan pastga.");
  t.w(2, "Masalani kichik qismlarga bo'lish qanday ataladi? (1 so'z)", ["dekompozitsiya"], "Dekompozitsiya — bo'laklarga ajratish.");
  t.w(3, "Algoritmning «qadamlarga bo'linganlik» xossasi nomi (1 so'z).", ["diskretlik"], "Diskretlik — alohida qadamlar.");
});

export const flowMore = topic("cs8", "flow", (t) => {
  t.c(1, "Flowgorithm nima?", ["Algoritmni blok-sxema ko'rinishida tuzib ishga tushiruvchi dastur", "Brauzer", "O'yin", "Antivirus"], "Flowgorithm bepul o'quv dasturi.");
  t.c(1, "Blok-sxemada «Boshlanish» va «Tugash» qaysi shakl?", ["Oval", "Romb", "Parallelogramm", "To'rtburchak"], "Oval — boshlanish (Main) va tugash (End).");
  t.c(1, "Shart (If) qaysi shakl bilan chiziladi?", ["Romb", "Oval", "Doira", "Uchburchak"], "Romb ichidagi shartdan «Ha» va «Yo'q» chiqadi.");
  t.c(1, "Kiritish (Input) va chiqarish (Output) qaysi shakl?", ["Parallelogramm", "Romb", "Oval", "Yulduz"], "Parallelogramm — ma'lumot kiritish/chiqarish.");
  t.c(2, "Qiymat berish (Assign) bloki qaysi shakl?", ["To'g'ri to'rtburchak", "Romb", "Oval", "Parallelogramm"], "Assign — hisoblash: summa = a + b.");
  t.c(2, "Flowgorithm'da o'zgaruvchini e'lon qiluvchi blok?", ["Declare", "Output", "If", "End"], "Declare bilan nom va tur beriladi.");
  t.c(2, "Blok-sxemada strelkalar nimani ko'rsatadi?", ["Bajarilish tartibini", "Xatolarni", "Rangni", "Fayl hajmini"], "Strelka bir blokdan keyingisiga o'tishni ko'rsatadi.");
  t.c(2, "Qaysi blokdan ikkita chiqish (Ha/Yo'q) bo'ladi?", ["If (romb)", "Output", "Assign", "Declare"], "Shart natijasiga qarab ikki tarmoq.");
  t.c(3, "Foydalanuvchidan yoshini so'rash uchun qaysi blok kerak?", ["Input", "Output", "Assign", "If"], "Input — klaviaturadan qiymat olish.");
  t.c(3, "Ekranga «Salom!» chiqarish uchun qaysi blok?", ["Output", "Input", "Declare", "Assign"], "Output — natijani ekranga chiqarish.");
  t.c(3, "Flowgorithm'da qaysi sikl bloki tanani kamida bir marta bajaradi?", ["Do", "While", "For", "If"], "Do: avval tana, keyin shart.");
  t.c(3, "Blok-sxemaning to'g'ri tartibi qaysi?", ["Main → Declare → Input → Assign → Output → End", "End → Input → Main", "Output → Input → Declare → Main", "Assign → End → Main → Input"], "Kiritish → qayta ishlash → chiqarish.");
  t.w(1, "Shart bloki shaklining nomi (1 so'z).", ["romb"], "Romb — If bloki.");
  t.w(2, "Kiritish/chiqarish bloki shakli nomi (1 so'z).", ["parallelogramm", "parallelogram"], "Parallelogramm — Input/Output.");
  t.w(3, "Flowgorithm'da hisoblash natijasini o'zgaruvchiga yozuvchi blok nomi (inglizcha).", ["Assign"], "Assign — qiymat berish.");
});

export const projectsMore = topic("cs8", "projects", (t) => {
  t.c(1, "Kalkulyator loyihasida qaysi holatni alohida tekshirish shart?", ["Nolga bo'lish", "Musbat son", "Juft son", "Bir xonali son"], "0 ga bo'lib bo'lmaydi — xato chiqmasligi uchun tekshiriladi.");
  t.c(1, "Login tizimida login va parol qanday taqqoslanadi?", ["login == \"admin\" AND parol == \"1234\"", "login > parol", "login + parol", "login OR parol"], "Ikkalasi ham to'g'ri bo'lishi kerak — AND.");
  t.c(1, "Bankomatda pul yechishdan oldin nima tekshiriladi?", ["summa <= balans", "summa > balans", "balans == 0", "summa mod 2 == 0"], "Balansdan ortiq pul berilmaydi.");
  t.c(2, "Baholash tizimida foiz qanday hisoblanadi?", ["ball / max * 100", "ball * max", "max / ball", "ball + 100"], "Masalan 45 / 50 * 100 = 90%.");
  t.c(2, "Bankomat menyusi qayta-qayta ko'rsatilishi uchun nima ishlatiladi?", ["While sikli", "Faqat Output", "Declare", "Oval"], "Foydalanuvchi «chiqish»ni tanlaguncha menyu sikl ichida aylanadi.");
  t.c(2, "Login 3 marta xato kiritilsa bloklash uchun nima kerak?", ["Urinishlar hisoblagichi (count)", "Rasm", "Rang", "Taymer o'chirish"], "count = count + 1; count == 3 bo'lsa — blok.");
  t.c(2, "Chegaraviy test qiymatiga misol qaysi?", ["0 va maksimal ball", "Faqat 50", "Faqat matn", "Faqat 7"], "Chegaralarda xato ko'p bo'ladi — 0, max, manfiy son bilan sinaladi.");
  t.c(3, "Kalkulyatorga amal sifatida «%» kiritildi, dasturda faqat + − * / bor. To'g'ri yo'l?", ["«Noma'lum amal» xabarini chiqarish (oxirgi Else)", "Dasturni to'xtatib qo'yish", "Natijani 0 deb chiqarish", "Hech narsa qilmaslik"], "Oxirgi Else noto'g'ri kiritishni ushlaydi.");
  t.c(3, "Baholash: ≥ 86 — a'lo, ≥ 71 — yaxshi, ≥ 56 — qoniqarli. 71% qaysi baho?", ["Yaxshi", "A'lo", "Qoniqarli", "Qoniqarsiz"], "71 ≥ 71 — yaxshi chegarasi ichida.");
  t.c(3, "Bankomatda balans 50 000, 70 000 so'raldi. Dastur nima qilishi kerak?", ["«Mablag' yetarli emas» deb, balansni o'zgartirmaslik", "Balansni −20 000 qilish", "70 000 berish", "Dasturni yopish"], "summa <= balans sharti yolg'on — pul berilmaydi.");
  t.c(3, "Qaysi test «noto'g'ri qiymat» testiga misol?", ["Yosh maydoniga «abc» kiritish", "Yoshga 15 kiritish", "Ballga 80 kiritish", "Summaga 1000 kiritish"], "Dastur kutilmagan kiritishga ham to'g'ri javob berishi kerak.");
  t.w(1, "Login va parol ikkalasi ham to'g'ri bo'lishini tekshiradigan mantiqiy amal (inglizcha).", ["AND", "va"], "AND — ikkala shart rost bo'lsa rost.");
  t.w(2, "Bankomat menyusini qayta ko'rsatish uchun ishlatiladigan sikl turi (1 so'z).", ["While"], "While — shart rost ekan takrorlanadi.");
  t.w(3, "Ball 42, maksimal 60. Foizni yozing (son).", ["70", "70%"], "42 / 60 * 100 = 70.");
});
