import { distinct, pick, rint, topic } from "./helpers";

// 8-sinf · I bob. Kompyuter savodxonligi va arxitekturasi

export const hardware = topic("cs8", "hardware", (t) => {
  t.c(1, "Kompyuterning «miyasi» deb qaysi qurilmaga aytiladi?", ["Protsessor (CPU)", "Tezkor xotira (RAM)", "Qattiq disk (HDD)", "Ona plata"], "Protsessor barcha hisoblash va boshqarish amallarini bajaradi, shuning uchun uni kompyuterning miyasi deyishadi.", "CPU = Central Processing Unit — markaziy hisoblash qurilmasi.");
  t.c(1, "Kompyuter o'chirilganda qaysi xotiradagi ma'lumot o'chib ketadi?", ["RAM (tezkor xotira)", "SSD", "HDD", "Fleshka"], "RAM — energiyaga bog'liq (uchuvchan) xotira: tok uzilsa, undagi ma'lumot yo'qoladi. Disk va fleshka esa ma'lumotni saqlab qoladi.", "RAM — «qoralama daftar»: ish tugasa, o'chiriladi.");
  t.c(1, "Quyidagilardan qaysi biri KIRITISH qurilmasi?", ["Klaviatura", "Monitor", "Printer", "Kolonka"], "Klaviatura orqali kompyuterga ma'lumot kiritiladi. Monitor, printer va kolonka esa natijani chiqaradi.", "Kiritish — kompyuterga, chiqarish — kompyuterdan.");
  t.c(1, "Quyidagilardan qaysi biri CHIQARISH qurilmasi?", ["Printer", "Sichqoncha", "Skaner", "Mikrofon"], "Printer kompyuterdagi ma'lumotni qog'ozga chiqaradi. Sichqoncha, skaner va mikrofon — kiritish qurilmalari.");
  t.c(1, "Barcha qurilmalarni bir-biriga ulaydigan asosiy plata qanday ataladi?", ["Ona plata (motherboard)", "Videokarta", "Quvvat bloki", "Tarmoq kartasi"], "Ona plataga protsessor, RAM, disklar va boshqa kartalar ulanadi — u hammasini bog'laydi.");
  t.c(1, "Protsessor tezligi qaysi birlikda o'lchanadi?", ["GHz (gigagers)", "GB (gigabayt)", "Mbit/s", "dpi"], "Protsessorning takt chastotasi gers (Hz) da, zamonaviy protsessorlarda GHz da o'lchanadi. GB — xotira hajmi birligi.", "GHz — tezlik, GB — hajm.");
  t.c(1, "Monitorning diagonali qaysi birlikda ko'rsatiladi?", ["Dyuym (inch)", "Santimetr", "Piksel", "Gers"], "Monitor va noutbuk ekrani diagonali dyuymda o'lchanadi: 1 dyuym ≈ 2,54 sm.");
  t.c(1, "Fayl va dasturlarni doimiy saqlovchi qurilmani toping.", ["SSD", "RAM", "Protsessor keshi", "Videoxotira"], "SSD (HDD ham) — doimiy xotira: kompyuter o'chsa ham fayllar saqlanib qoladi.");
  t.c(2, "SSD ning HDD dan asosiy afzalligi nima?", ["Ancha tez ishlaydi va ichida aylanuvchi qismlar yo'q", "Doim arzonroq va hajmi kattaroq", "Kompyuter o'chsa ma'lumotni o'chiradi", "Faqat o'qish uchun ishlaydi"], "SSD flesh-xotira asosida ishlaydi: mexanik disk va kallak yo'q, shuning uchun tez, shovqinsiz va zarbaga chidamliroq. HDD esa odatda arzonroq va hajmi katta.", "SSD — «chip», HDD — «aylanuvchi likopcha».");
  t.c(2, "Kompyuter yoqilganda qurilmalarni avtomatik tekshiruvchi jarayon qanday ataladi?", ["POST (Power On Self Test)", "BOOT.INI", "DNS", "Defrag"], "Tok berilgach BIOS/UEFI ishga tushadi va POST dasturi orqali protsessor, xotira, klaviatura kabi asosiy qurilmalarni tekshiradi. Xato bo'lsa, signal (bip) beradi.");
  t.c(2, "Videokartaning (GPU) asosiy vazifasi nima?", ["Tasvir va grafikani qayta ishlab, monitorga chiqarish", "Fayllarni uzoq muddat saqlash", "Internetga ulanish", "Elektr tokini taqsimlash"], "GPU grafik hisob-kitoblarni bajaradi: o'yin, video, 3D tasvirlar. Bugun u sun'iy intellekt hisoblashlarida ham ishlatiladi.");
  t.c(2, "Quvvat bloki (PSU) nima qiladi?", ["Rozetkadagi tokni kompyuter qismlari uchun kerakli kuchlanishga aylantiradi", "Protsessorni sovutadi", "Ma'lumotlarni zaxiralaydi", "Wi-Fi signalini kuchaytiradi"], "PSU (Power Supply Unit) o'zgaruvchan tokni o'zgarmas tokka aylantirib, ona plata, disk va boshqa qismlarga beradi.");
  t.c(2, "Sensorli ekran qanday qurilma hisoblanadi?", ["Ham kiritish, ham chiqarish qurilmasi", "Faqat kiritish qurilmasi", "Faqat chiqarish qurilmasi", "Saqlash qurilmasi"], "Sensorli ekran tasvirni ko'rsatadi (chiqarish) va barmoq teginishini qabul qiladi (kiritish).", "Ikkala vazifa — gibrid qurilma.");
  t.c(2, "Noutbukning planshetdan farqli asosiy xususiyati qaysi?", ["Jismoniy klaviatura va to'liq kompyuter OT", "Sensorli ekrani borligi", "Batareyasi borligi", "Internetga ulana olishi"], "Noutbuk — ko'chma to'liq kompyuter: klaviatura, sensorli panel va odatda Windows/macOS/Linux bilan ishlaydi.");
  t.c(2, "Kompyuter ishlash tamoyilining to'g'ri tartibini ko'rsating.", ["Kiritish → qayta ishlash → saqlash → chiqarish", "Chiqarish → kiritish → saqlash → qayta ishlash", "Saqlash → chiqarish → kiritish → qayta ishlash", "Qayta ishlash → kiritish → chiqarish → saqlash"], "Ma'lumot avval kiritiladi, protsessor uni qayta ishlaydi, natija saqlanadi va foydalanuvchiga chiqariladi.");
  t.c(2, "8 GB RAM va 512 GB SSD dagi «8» va «512» nimani bildiradi?", ["Tezkor xotira va doimiy xotira hajmini", "Protsessor va videokarta tezligini", "Ekran o'lchami va og'irligini", "Batareya quvvatini"], "RAM hajmi bir vaqtda qancha dastur ishlay olishiga, SSD hajmi esa qancha fayl saqlash mumkinligiga ta'sir qiladi.");
  t.c(2, "Protsessorda «4 yadro» degani nimani anglatadi?", ["U bir vaqtda 4 ta vazifa oqimini parallel bajara oladi", "Unda 4 GB xotira bor", "U 4 GHz da ishlaydi", "Unga 4 ta monitor ulash mumkin"], "Har bir yadro alohida hisoblash bloki. Ko'p yadroli protsessor bir nechta ishni bir vaqtda bajaradi.");
  t.c(3, "Kompyuter yoqilganda bir necha marta «bip» signali berib, ekranga hech narsa chiqmayapti. Bu qaysi bosqichdagi muammo?", ["POST tekshiruvida qurilma xatosi topilgan", "Antivirus bazasi eskirgan", "Internet ulanmagan", "Brauzer yangilanmagan"], "Bip signallari POST tekshiruvi biror qurilmada (ko'pincha RAM yoki videokartada) xato topganini bildiradi.");
  t.c(3, "Kompyuter juda sekin ishlayapti, bir vaqtda ko'p dastur ochilganda «qotib» qoladi. Qaysi qismni oshirish ko'proq yordam beradi?", ["RAM (tezkor xotira)", "Monitor diagonali", "Kolonka quvvati", "Klaviatura"], "Ochiq dasturlar RAMda ishlaydi. RAM yetmasa, tizim diskdan foydalanadi va sekinlashadi. RAMni oshirish ko'p vazifali ishni tezlashtiradi.");
  t.c(3, "Qaysi tasdiq NOTO'G'RI?", ["RAM — doimiy xotira, kompyuter o'chsa ham ma'lumot saqlanadi", "SSD — doimiy xotira", "Protsessor hisoblash amallarini bajaradi", "Ona plata qurilmalarni bog'laydi"], "RAM aksincha — vaqtinchalik (uchuvchan) xotira: tok uzilsa ma'lumot o'chadi.");
  t.c(3, "Fon Neyman arxitekturasining asosiy g'oyasi qaysi?", ["Dastur va ma'lumotlar bitta xotirada saqlanadi", "Har bir dastur uchun alohida kompyuter kerak", "Kompyuterda xotira bo'lmaydi", "Faqat sonlar bilan ishlanadi"], "Zamonaviy kompyuterlar fon Neyman tamoyiliga asoslanadi: buyruqlar (dastur) va ma'lumotlar bir xil xotirada turadi, protsessor ularni ketma-ket o'qib bajaradi.");
  t.c(3, "Veb-kamera, mikrofon va skanerning umumiy jihati nimada?", ["Hammasi kiritish qurilmalari", "Hammasi chiqarish qurilmalari", "Hammasi saqlash qurilmalari", "Hammasi tarmoq qurilmalari"], "Uchalasi ham tashqi dunyodan ma'lumotni (tasvir, ovoz, hujjat) kompyuterga kiritadi.");
  t.w(1, "Kompyuterning markaziy hisoblash qurilmasi qisqacha qanday ataladi? (3 ta lotin harfida)", ["CPU"], "CPU — Central Processing Unit, ya'ni markaziy protsessor.");
  t.w(1, "Tezkor (vaqtinchalik) xotira qisqacha qanday ataladi? (3 harf)", ["RAM"], "RAM — Random Access Memory. U ishlayotgan dasturlar uchun vaqtinchalik xotira.");
  t.w(2, "Kompyuter yoqilganda qurilmalarni tekshiruvchi dastur qanday qisqartma bilan ataladi?", ["POST"], "POST — Power On Self Test: yoqilganda o'z-o'zini tekshirish.");
  t.w(2, "Grafik protsessor (videokarta protsessori) qisqacha qanday ataladi? (3 harf)", ["GPU"], "GPU — Graphics Processing Unit.");
  t.w(3, "Kompyuterning barcha qismlari ulanadigan asosiy plata o'zbekcha qanday ataladi? (2 so'z)", ["ona plata", "ona platasi"], "Ona plata (motherboard) — protsessor, RAM, disk va kartalar ulanadigan asosiy plata.");
  t.c(1, "Quyidagilardan qaysi biri saqlash qurilmasi?", ["Fleshka (USB flash)", "Proyektor", "Veb-kamera", "Klaviatura"], "Fleshka fayllarni saqlaydi va ko'chiradi. Proyektor — chiqarish, veb-kamera va klaviatura — kiritish qurilmasi.");
  t.c(2, "Netbuk, subnoutbuk va standart noutbuk bir-biridan asosan nima bilan farq qiladi?", ["Ekran diagonali va o'lchami bilan", "Operatsion tizimi bilan", "Klaviatura tili bilan", "Rangi bilan"], "Noutbuklar o'lchami bo'yicha guruhlanadi: 7–10 dyuym — netbuk, 11–13 — subnoutbuk, 14–16 — standart.");
});

export const os = topic("cs8", "os", (t) => {
  t.c(1, "Operatsion tizim (OT) nima?", ["Kompyuter qurilmalari va dasturlarini boshqaruvchi asosiy dastur", "Matn yozish dasturi", "Internet brauzeri", "Antivirus dasturi"], "OT kompyuter resurslarini (protsessor, xotira, disk, qurilmalar) boshqaradi va boshqa dasturlarga ishlash muhitini beradi.", "OT — kompyuterning «boshqaruvchisi».");
  t.c(1, "Quyidagilardan qaysi biri operatsion tizim EMAS?", ["Google Chrome", "Windows", "Linux", "macOS"], "Google Chrome — brauzer (amaliy dastur). Windows, Linux va macOS — operatsion tizimlar.");
  t.c(1, "Qaysi operatsion tizimlar mobil qurilmalar uchun?", ["Android va iOS", "Windows va Linux", "macOS va Ubuntu", "BIOS va UEFI"], "Android (Google) va iOS (Apple) — smartfon va planshetlar uchun OT lar.");
  t.c(1, "Apple kompyuterlarining operatsion tizimi qanday ataladi?", ["macOS", "Android", "Windows", "Ubuntu"], "Apple kompyuterlari (MacBook, iMac) macOS da, iPhone esa iOS da ishlaydi.");
  t.c(1, "Ochiq kodli va bepul operatsion tizimni toping.", ["Linux", "Windows", "macOS", "iOS"], "Linux ochiq kodli: uning kodini hamma ko'rishi va o'zgartirishi mumkin. Ubuntu, Debian, Fedora — Linux distributivlari.");
  t.c(1, "Windows'da dasturlar ro'yxati va qidiruv qayerdan ochiladi?", ["Start (Пуск) menyusidan", "Korzinadan", "Soatdan", "Ish stoli fonidan"], "Start menyusi — o'rnatilgan dasturlar, qidiruv, sozlamalar va o'chirish tugmasi joylashgan asosiy menyu.");
  t.c(1, "Ekranning pastidagi ochiq dasturlar, Start tugmasi va soat joylashgan panel qanday ataladi?", ["Vazifalar paneli (Taskbar)", "Sarlavha qatori", "Boshqaruv paneli", "Brauzer paneli"], "Taskbar (vazifalar paneli) ochiq oynalar o'rtasida tez o'tish uchun xizmat qiladi.");
  t.c(2, "Windows'da osilib qolgan dasturni majburan yopish uchun qaysi vosita ishlatiladi?", ["Vazifalar dispetcheri (Task Manager)", "Paint", "Kalkulyator", "Disk tozalash"], "Task Manager (Ctrl+Shift+Esc) da jarayonlarni ko'rish va «Vazifani yakunlash» (End task) bilan dasturni yopish mumkin.", "Ctrl+Shift+Esc — Task Manager.");
  t.c(2, "Windows'da fayl va papkalarni ko'rish uchun ishlatiladigan dastur qaysi?", ["Explorer (Provodnik)", "Notepad", "Edge", "Paint"], "File Explorer (Win+E) orqali disklar, papkalar va fayllar bilan ishlanadi.", "Win+E — Explorer.");
  t.c(2, "Windows'da dasturni to'g'ri o'chirish (uninstall) yo'li qaysi?", ["Sozlamalar → Ilovalar (Apps) → dasturni tanlab «O'chirish»", "Ish stolidagi yorliqni Korzinaga tashlash", "Dastur papkasini nomini o'zgartirish", "Kompyuterni qayta yoqish"], "Yorliqni o'chirish dasturni o'chirmaydi — faqat havola o'chadi. To'g'ri yo'l: Sozlamalar → Apps yoki Boshqaruv paneli → Programs.", "Yorliq ≠ dastur.");
  t.c(2, "Ish stolidagi yorliq (shortcut) nima?", ["Fayl yoki dasturga olib boruvchi havola", "Dasturning o'zi", "Faylning zaxira nusxasi", "Virus belgisi"], "Yorliq — faqat havola (strelkali belgi). Uni o'chirsangiz, asl fayl yoki dastur joyida qoladi.");
  t.c(2, "Bir vaqtning o'zida ochiq oynalar orasida almashish uchun qaysi tugmalar ishlatiladi?", ["Alt + Tab", "Ctrl + C", "Shift + Delete", "Ctrl + P"], "Alt+Tab ochiq oynalar ro'yxatini ko'rsatadi va ular orasida tez o'tkazadi.");
  t.c(2, "Windows'da ish stolini darhol ko'rsatish (barcha oynalarni yig'ish) qaysi tugmalar bilan bajariladi?", ["Win + D", "Win + L", "Ctrl + Z", "Alt + F4"], "Win+D (Desktop) barcha oynalarni yig'ib, ish stolini ko'rsatadi; qayta bossangiz — qaytaradi.");
  t.c(2, "Kompyuterni tark etayotganda ekranni tez qulflash uchun qaysi tugmalar ishlatiladi?", ["Win + L", "Win + D", "Alt + Tab", "Ctrl + S"], "Win+L (Lock) — ekranni qulflaydi, ochiq dasturlar yopilmaydi, qayta kirish uchun parol kerak bo'ladi.", "L — Lock (qulf).");
  t.c(2, "Faol oynani yopish uchun qaysi tugmalar birikmasi ishlatiladi?", ["Alt + F4", "Ctrl + F4 + Del", "Shift + F2", "Win + E"], "Alt+F4 faol oyna yoki dasturni yopadi. Ish stolida bossangiz — kompyuterni o'chirish oynasi chiqadi.");
  t.c(3, "Qaysi tasdiq to'g'ri?", ["OT bo'lmasa, oddiy foydalanuvchi kompyuterdan deyarli foydalana olmaydi", "OT faqat internet uchun kerak", "Bir kompyuterga faqat bitta dastur o'rnatish mumkin", "Antivirus — operatsion tizimning turi"], "OT qurilmalarni boshqaradi, fayllar tizimini va dasturlarni ishga tushirish muhitini beradi. Usiz amaliy dasturlar ishlamaydi.");
  t.c(3, "Serverlarning aksariyatida qaysi OT ishlatiladi?", ["Linux", "iOS", "Windows 3.1", "Android"], "Linux bepul, barqaror va xavfsiz bo'lgani uchun serverlarning katta qismi Linux da ishlaydi.");
  t.c(3, "Qaysi biri amaliy (application) dastur?", ["Microsoft Word", "Windows 11", "BIOS", "Drayver"], "Amaliy dasturlar foydalanuvchi vazifasini bajaradi (matn, rasm, o'yin). Windows — tizim dasturi, BIOS — yuklovchi dasturiy ta'minot, drayver — qurilmani boshqaruvchi tizim dasturi.");
  t.c(3, "Drayver (driver) nima?", ["OT ga muayyan qurilma (printer, videokarta) bilan ishlashni o'rgatadigan dastur", "Kompyuterni tezlashtiruvchi qurilma", "Antivirus turi", "Internet provayderi"], "Drayver OT va qurilma o'rtasida «tarjimon» vazifasini bajaradi. Drayver bo'lmasa, qurilma to'g'ri ishlamaydi.");
  t.w(1, "Google kompaniyasining mobil operatsion tizimi qanday ataladi?", ["Android"], "Android — Google ishlab chiqqan, dunyodagi eng keng tarqalgan mobil OT.");
  t.w(1, "Ochiq kodli bepul operatsion tizim qanday ataladi? (Ubuntu ham shunga asoslangan)", ["Linux"], "Linux — ochiq kodli OT. Ubuntu, Debian, Fedora — uning distributivlari.");
  t.w(2, "Windows'da Task Manager (Vazifalar dispetcheri)ni ochuvchi tugmalar birikmasini yozing. (masalan: Ctrl+...)", ["Ctrl+Shift+Esc", "Ctrl + Shift + Esc", "Ctrl+Alt+Del", "Ctrl + Alt + Delete", "Ctrl+Alt+Delete"], "Ctrl+Shift+Esc — Task Manager'ni to'g'ridan-to'g'ri ochadi. Ctrl+Alt+Del menyusidan ham ochish mumkin.");
  t.w(2, "Windows'da fayllar bilan ishlash dasturi (Provodnik) inglizcha qanday ataladi? (2 so'z yoki 1 so'z)", ["File Explorer", "Explorer"], "File Explorer — Windows'ning fayl boshqaruvchisi. Win+E bilan ochiladi.");
  t.w(3, "Qurilmani (masalan, printerni) OT bilan ishlashini ta'minlovchi maxsus dastur qanday ataladi?", ["drayver", "driver", "draiver"], "Drayver — qurilma va OT o'rtasidagi vositachi dastur.");
});

export const files = topic("cs8", "files", (t, rand) => {
  t.c(1, "Axborotning eng kichik o'lchov birligi qaysi?", ["Bit", "Bayt", "Kilobayt", "Simvol"], "Bit faqat ikki qiymatdan birini oladi: 0 yoki 1. Bu eng kichik birlik.", "Bit — bir «chiroq»: yoqiq (1) yoki o'chiq (0).");
  t.c(1, "1 bayt necha bitga teng?", ["8", "10", "16", "1024"], "1 bayt = 8 bit. Bitta oddiy belgi (masalan, harf) odatda 1 bayt joy egallaydi.", "Bayt — 8 ta bitdan iborat «so'z».");
  t.c(1, "1 KB (kilobayt) necha baytga teng?", ["1024 bayt", "1000 bit", "8 bayt", "100 bayt"], "Informatikada 1 KB = 2¹⁰ = 1024 bayt.", "Har bosqich ×1024: bayt → KB → MB → GB → TB.");
  t.c(1, "Quyidagilarning qaysi biri eng katta birlik?", ["TB", "GB", "MB", "KB"], "Tartib: KB < MB < GB < TB. 1 TB = 1024 GB.");
  t.c(1, ".docx kengaytmali fayl qaysi dasturda ochiladi?", ["Microsoft Word", "Microsoft Excel", "Paint", "Media Player"], ".docx — Word hujjati. .xlsx — Excel, .pptx — PowerPoint.");
  t.c(1, "Qaysi kengaytma RASM fayliga tegishli?", [".png", ".mp3", ".xlsx", ".exe"], ".png va .jpg — rasm, .mp3 — audio, .xlsx — jadval, .exe — dastur.");
  t.c(1, "Ctrl + C tugmalari nima qiladi?", ["Belgilanganni nusxalaydi", "Belgilanganni kesadi", "Nusxani qo'yadi", "Amalni bekor qiladi"], "Ctrl+C — Copy (nusxalash). Keyin Ctrl+V bilan qo'yiladi.", "C — Copy, V — qo'yish (Paste), X — qaychi (Cut).");
  t.c(1, "Oxirgi amalni bekor qilish uchun qaysi tugmalar ishlatiladi?", ["Ctrl + Z", "Ctrl + Y", "Ctrl + X", "Ctrl + A"], "Ctrl+Z — Undo (bekor qilish). Ctrl+Y — Redo (qaytarish).");
  t.c(1, "Fayl nomini o'zgartirish uchun qaysi tugma bosiladi?", ["F2", "F5", "F1", "Esc"], "Faylni belgilab F2 bosilsa, nomini tahrirlash rejimi ochiladi.", "F2 — «nomini o'zgartir».");
  t.c(2, "Ctrl + X va Ctrl + C ning farqi nimada?", ["X — faylni asl joyidan olib ko'chiradi, C — asl joyida qoldirib nusxa oladi", "Farqi yo'q", "X — o'chiradi, C — qayta tiklaydi", "X — nusxalaydi, C — kesadi"], "Kesish (Ctrl+X) dan keyin qo'yilsa, fayl yangi joyga ko'chadi (eski joyda qolmaydi). Nusxalashda esa ikkala joyda ham bo'ladi.");
  t.c(2, "Faylni Korzinaga tushirmasdan butunlay o'chirish uchun qaysi tugmalar ishlatiladi?", ["Shift + Delete", "Ctrl + Delete", "Alt + Delete", "Delete"], "Oddiy Delete faylni Korzinaga yuboradi (qayta tiklash mumkin). Shift+Delete esa Korzinasiz butunlay o'chiradi.", "Shift — «so'roqsiz».");
  t.c(2, "Papkadagi barcha fayllarni belgilash uchun qaysi tugmalar ishlatiladi?", ["Ctrl + A", "Ctrl + B", "Ctrl + S", "Ctrl + N"], "Ctrl+A — Select All (hammasini belgilash).");
  t.c(2, "Korzinaga o'chirilgan faylni qanday qaytarish mumkin?", ["Korzinani ochib, faylni tanlab «Qayta tiklash» (Restore)", "Ctrl + S bosib", "Kompyuterni qayta yoqib", "Faylni qaytadan yaratib"], "Korzinadagi fayl «Restore» qilinsa, u o'zi turgan papkaga qaytadi.");
  t.c(2, ".exe kengaytmali fayl nima?", ["Windows'da ishga tushiriladigan dastur", "Matnli hujjat", "Rasm", "Arxiv"], ".exe — executable (bajariladigan) fayl. Notanish .exe fayllarni ochmang — virus bo'lishi mumkin.");
  t.c(2, "Bir nechta faylni siqib, bitta faylga joylash uchun qaysi format ishlatiladi?", [".zip", ".txt", ".mp4", ".pdf"], ".zip (.rar, .7z) — arxiv fayllar: hajmni kamaytiradi va bir nechta faylni bittaga yig'adi.");
  t.c(2, "Yangi papka yaratish uchun Explorer'da qaysi tugmalar birikmasi ishlatiladi?", ["Ctrl + Shift + N", "Ctrl + N", "Alt + N", "Shift + F2"], "Windows Explorer'da Ctrl+Shift+N yangi papka yaratadi.");
  t.c(3, "Fayl nomida qaysi belgidan foydalanib BO'LMAYDI (Windows)?", ["?", "_", "-", "1"], "Windows fayl nomida \\ / : * ? \" < > | belgilari taqiqlangan, chunki ular tizimda maxsus ma'noga ega.");
  t.c(3, "«hisobot.pdf» faylida «pdf» nima?", ["Fayl kengaytmasi — uning turini bildiradi", "Fayl hajmi", "Papka nomi", "Fayl yaratilgan sana"], "Nuqtadan keyingi qism — kengaytma. U OT ga faylni qaysi dastur bilan ochish kerakligini aytadi.");
  t.w(1, "1 bayt necha bitdan iborat? (faqat son)", ["8"], "1 bayt = 8 bit.");
  t.w(2, "Nusxalangan (yoki kesilgan) narsani qo'yish uchun qaysi tugmalar ishlatiladi? (masalan: Ctrl+...)", ["Ctrl+V", "Ctrl + V"], "Ctrl+V — Paste (qo'yish).");
  t.w(2, "Excel jadval fayllarining kengaytmasini yozing. (nuqta bilan)", [".xlsx", "xlsx", ".xls", "xls"], "Excel fayllari .xlsx (eskisi .xls) kengaytmaga ega.");

  // ---------- O'lchov birliklarini hisoblash (generator) ----------
  const units = ["bayt", "KB", "MB", "GB", "TB"];
  const seen = new Set<string>();
  let made = 0;
  let guard = 0;
  while (made < 26 && guard++ < 400) {
    const kind = rint(rand, 0, 3);
    if (kind === 0) {
      // Katta birlikdan kichigiga
      const from = rint(rand, 1, 4);
      const n = pick(rand, [2, 3, 4, 5, 8, 16, 0.5]);
      const ans = n * 1024;
      const prompt = `${n} ${units[from]} necha ${units[from - 1]} ga teng?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const fmt = (x: number) => String(x);
      const opts = distinct(fmt(ans), [fmt(n * 1000), fmt(n * 100), fmt(n * 8), fmt(n * 1024 * 1024)], () => fmt(n * rint(rand, 2, 999)));
      t.c(n === 0.5 ? 2 : 1, prompt, opts, `Har bir qo'shni birlik orasida 1024 marta farq bor: ${n} × 1024 = ${ans} ${units[from - 1]}.`, "Kattadan kichikka — ×1024, kichikdan kattaga — ÷1024.");
    } else if (kind === 1) {
      // Kichikdan kattaga
      const from = rint(rand, 0, 3);
      const k = pick(rand, [1, 2, 3, 4, 8, 16, 32]);
      const value = k * 1024;
      const prompt = `${value} ${units[from]} necha ${units[from + 1]} ga teng?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const opts = distinct(String(k), [String(value / 1000), String(k * 8), String(k * 2), String(value)], () => String(rint(rand, 1, 64)));
      t.c(1, prompt, opts, `${value} ÷ 1024 = ${k}. Kichik birlikdan katta birlikka o'tishda 1024 ga bo'linadi.`);
    } else if (kind === 2) {
      // Bit ↔ bayt
      const b = pick(rand, [2, 3, 4, 5, 6, 10, 12, 16, 32, 64]);
      const toBits = rand() < 0.5;
      const prompt = toBits ? `${b} bayt necha bit?` : `${b * 8} bit necha bayt?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const ans = toBits ? b * 8 : b;
      const opts = distinct(String(ans), toBits ? [String(b * 10), String(b * 1024), String(b * 4)] : [String(b * 64), String(b * 8 * 1024), String(b * 2)], () => String(rint(rand, 2, 512)));
      t.c(1, prompt, opts, toBits ? `1 bayt = 8 bit, demak ${b} × 8 = ${ans} bit.` : `8 bit = 1 bayt, demak ${b * 8} ÷ 8 = ${ans} bayt.`, "Bit → bayt: ÷8; bayt → bit: ×8.");
    } else {
      // Fleshkaga nechta fayl sig'adi
      const cap = pick(rand, [1, 2, 4, 8]);
      const size = pick(rand, [256, 512, 128, 64]);
      const count = (cap * 1024) / size;
      const prompt = `Hajmi ${cap} GB bo'lgan fleshkaga har biri ${size} MB bo'lgan nechta video sig'adi?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      t.w(cap * size > 1000 ? 3 : 2, prompt, String(count), `${cap} GB = ${cap * 1024} MB. ${cap * 1024} ÷ ${size} = ${count} ta video.`, "Avval bir xil birlikka keltiring, keyin bo'ling.");
    }
    made++;
  }
});

export const internet = topic("cs8", "internet", (t) => {
  t.c(1, "Internet nima?", ["Butun dunyo kompyuter tarmoqlarining birlashgan tarmog'i", "Bitta katta kompyuter", "Faqat Google sayti", "Brauzer dasturi"], "Internet — millionlab tarmoqlar va qurilmalarni bog'laydigan global tarmoq.");
  t.c(1, "Quyidagilardan qaysi biri brauzer?", ["Mozilla Firefox", "Google qidiruv tizimi", "Gmail", "Windows"], "Brauzer — veb-sahifalarni ochuvchi dastur: Chrome, Edge, Firefox, Safari, Opera.");
  t.c(1, "Quyidagilardan qaysi biri qidiruv tizimi?", ["Google", "Chrome", "Firefox", "Edge"], "Google, Yandex, Bing — qidiruv tizimlari (saytlar). Chrome, Firefox, Edge — brauzerlar (dasturlar).", "Brauzer — «eshik», qidiruv tizimi — «kutubxonachi».");
  t.c(1, "Elektron pochta manzilining to'g'ri yozilishini toping.", ["ali.valiyev@gmail.com", "ali valiyev@gmail", "www.ali@gmail", "ali@valiyev"], "Pochta manzili: login@domen.zona. Bo'sh joy bo'lmaydi, @ belgisi bitta bo'ladi.");
  t.c(1, "Xatga fayl biriktirish tugmasi odatda qaysi belgi bilan ko'rsatiladi?", ["📎 (qisqich)", "🗑️ (korzina)", "⭐ (yulduzcha)", "🔍 (lupa)"], "Qisqich (paperclip) belgisi — «Ilova qo'shish» (Attach).");
  t.c(2, "Xatning «CC» maydoni nima uchun?", ["Xat nusxasini boshqa qabul qiluvchilarga ham yuborish (hammaga ko'rinadi)", "Xatni yashirin yuborish", "Xatni o'chirish", "Fayl biriktirish"], "CC (Carbon Copy) — nusxa: asosiy qabul qiluvchi ham CC dagilarni ko'radi.");
  t.c(2, "«BCC» maydoniga yozilgan qabul qiluvchilar haqida qaysi tasdiq to'g'ri?", ["Ularni boshqa qabul qiluvchilar ko'rmaydi", "Ular xatni ololmaydi", "Ular faqat mavzuni ko'radi", "Ular xatni tahrirlay oladi"], "BCC (Blind Carbon Copy) — yashirin nusxa: ko'p odamga yuborilganda manzillar sir saqlanadi.");
  t.c(2, "Google'da aynan «Muhammad al-Xorazmiy» iborasini qidirish uchun qanday yoziladi?", ["\"Muhammad al-Xorazmiy\"", "Muhammad + al-Xorazmiy", "-Muhammad al-Xorazmiy", "Muhammad*al*Xorazmiy"], "Qo'shtirnoq ichidagi ibora aynan shu tartibda qidiriladi.");
  t.c(2, "Google'da faqat bitta saytdan qidirish uchun qaysi operator ishlatiladi?", ["site:", "only:", "url=", "#"], "Masalan: python darslari site:uz — faqat .uz saytlaridan qidiradi.");
  t.c(2, "Qidiruvda «-» (minus) belgisi nima qiladi?", ["Shu so'z bor natijalarni chiqarib tashlaydi", "Natijalarni kamaytiradi", "So'zni majburiy qiladi", "Rasmlarni ko'rsatadi"], "Masalan: olma -telefon — «olma» haqida, lekin telefonsiz natijalar.");
  t.c(2, "Brauzerda oxirgi yopilgan tabni qayta ochish uchun qaysi tugmalar ishlatiladi?", ["Ctrl + Shift + T", "Ctrl + T", "Ctrl + W", "Ctrl + H"], "Ctrl+T — yangi tab, Ctrl+W — tabni yopish, Ctrl+Shift+T — yopilgan tabni qaytarish, Ctrl+H — tarix.");
  t.c(2, "Brauzerning «Inkognito» (maxfiy) rejimi nima qiladi?", ["Shu qurilmada tarix va cookie'larni saqlamaydi", "Sizni internetda butunlay ko'rinmas qiladi", "Internetni tezlashtiradi", "Viruslardan himoya qiladi"], "Inkognito faqat SHU qurilmada iz qoldirmaydi. Provayder, sayt va maktab tarmog'i baribir ko'rishi mumkin.");
  t.c(2, "Spam nima?", ["Ruxsatsiz yuboriladigan ommaviy (ko'pincha reklama) xatlar", "Muhim xatlar papkasi", "Yuborilgan xatlar", "Fayl ilovasi"], "Spam — so'ralmagan ommaviy xatlar. Ularda ko'pincha firibgarlik va zararli havolalar bo'ladi.");
  t.c(3, "Notanish odamdan «Sovrin yutdingiz! Ilovani oching» degan xat keldi va unda .exe fayl bor. To'g'ri harakat qaysi?", ["Ochmasdan, spam/phishing deb belgilab o'chirish", "Faylni ochib ko'rish", "Do'stlarga yuborish", "Javob yozib, ma'lumot so'rash"], "Kutilmagan sovrin va .exe ilova — firibgarlik va virus belgilari. Bunday xatlarni ochmang.");
  t.c(3, "URL «https://www.itxiva.uz/lessons» da «lessons» nima?", ["Sayt ichidagi sahifa yo'li (path)", "Domen zonasi", "Protokol", "Server IP manzili"], "https — protokol, www.itxiva.uz — domen, /lessons — sayt ichidagi yo'l.");
  t.c(3, "Qaysi biri brauzer tarixini ochadi?", ["Ctrl + H", "Ctrl + J", "Ctrl + D", "Ctrl + P"], "Ctrl+H — History (tarix), Ctrl+J — yuklab olishlar, Ctrl+D — xatcho'p qo'shish, Ctrl+P — chop etish.");
  t.c(1, "Saytni keyinroq tez ochish uchun saqlab qo'yish qanday ataladi?", ["Xatcho'p (bookmark) qo'shish", "Keshni tozalash", "Saytni yuklab olish", "Saytni bloklash"], "Ctrl+D yoki ⭐ belgisi — xatcho'pga qo'shadi.");
  t.c(3, "Qaysi holatda xatni «Javob berish» emas, «Hammaga javob» (Reply All) bilan yuborish kerak?", ["Javobni xatni olgan barcha odamlar ko'rishi kerak bo'lsa", "Faqat jo'natuvchiga yozmoqchi bo'lsangiz", "Xatni o'chirmoqchi bo'lsangiz", "Spamga belgilamoqchi bo'lsangiz"], "Reply All — jo'natuvchi va barcha CC qabul qiluvchilarga boradi. Keraksiz ishlatish boshqalarni bezovta qiladi.");
  t.w(1, "Elektron pochta manzilida login va domenni ajratib turuvchi belgi qaysi?", ["@"], "@ — «at», o'zbekcha «kuchukcha» deb ham ataladi: login@gmail.com.");
  t.w(2, "Brauzerda yangi tab ochish uchun qaysi tugmalar ishlatiladi? (masalan: Ctrl+...)", ["Ctrl+T", "Ctrl + T"], "Ctrl+T — New Tab.");
  t.w(2, "Yashirin nusxa maydoni qisqacha qanday ataladi? (3 harf)", ["BCC"], "BCC — Blind Carbon Copy, yashirin nusxa.");
  t.w(3, "Google'da faqat PDF fayllarni qidirish uchun qaysi operator ishlatiladi? (masalan: ...:pdf)", ["filetype:pdf", "filetype: pdf", "ext:pdf"], "filetype:pdf (yoki ext:pdf) faqat shu turdagi fayllarni chiqaradi.");
});

export const malware = topic("cs8", "malware", (t) => {
  t.c(1, "Kompyuter virusi nima?", ["O'zidan nusxa ko'paytirib, zarar yetkazadigan dastur", "Kompyuter qismining buzilishi", "Internet tezligi pasayishi", "Monitordagi chang"], "Virus — boshqa fayllarga yopishib tarqaladigan zararli dastur.");
  t.c(1, "Antivirusning vazifasi nima?", ["Zararli dasturlarni aniqlash va zararsizlantirish", "Internetni tezlashtirish", "Fayllarni arxivlash", "Rasmlarni tahrirlash"], "Antivirus fayllarni tekshiradi, zararlilarini karantinga oladi yoki o'chiradi.");
  t.c(1, "Quyidagilardan qaysi biri antivirus dasturi?", ["Kaspersky", "Photoshop", "Excel", "Telegram"], "Kaspersky, ESET NOD32, Avast, Microsoft Defender — antivirus dasturlari.");
  t.c(1, "Windows'ga o'rnatilgan bepul antivirus qanday ataladi?", ["Microsoft Defender", "Windows Media", "Paint", "OneDrive"], "Microsoft (Windows) Defender — Windows 10/11 ichida tayyor keladigan himoya tizimi.");
  t.c(2, "Foydali dastur qiyofasida kirib, yashirin zarar yetkazadigan dastur qanday ataladi?", ["Troyan", "Brauzer", "Drayver", "Arxivator"], "Troyan oti afsonasidagi kabi: tashqaridan foydali ko'rinadi, ichida zararli kod bor.", "Troyan — «sovg'a ichidagi dushman».");
  t.c(2, "Foydalanuvchi ma'lumotlarini yashirincha yig'ib, uchinchi shaxsga yuboradigan dastur?", ["Spyware (josus dastur)", "Antivirus", "Firewall", "Drayver"], "Spyware parollar, yozilgan matnlar va tashrif buyurilgan saytlarni kuzatadi.");
  t.c(2, "Fayllarni shifrlab, ochish uchun pul talab qiladigan zararli dastur?", ["Ransomware", "Adware", "Freeware", "Firmware"], "Ransomware (to'lov talab qiluvchi dastur) — eng xavfli turlardan biri. Himoya: zaxira nusxa (backup) va yangilanishlar.", "Ransom — inglizcha «to'lov».");
  t.c(2, "Ekranda doim reklama chiqaradigan zararli dastur qanday ataladi?", ["Adware", "Spyware", "Ransomware", "Firewall"], "Adware (advertising + software) — keraksiz reklamalar chiqaradi va ko'pincha bepul dasturlar bilan birga o'rnatiladi.");
  t.c(2, "Antivirus bazasini (signaturalarini) nima uchun muntazam yangilash kerak?", ["Yangi paydo bo'lgan viruslarni ham taniy olishi uchun", "Kompyuter chiroyli ko'rinishi uchun", "Internet arzonlashishi uchun", "Fayllar kichrayishi uchun"], "Har kuni yangi viruslar paydo bo'ladi. Eski bazali antivirus ularni tanimaydi.");
  t.c(2, "Karantin (quarantine) nima?", ["Shubhali faylni ishlamaydigan holda ajratib qo'yish joyi", "Faylni ikkiga bo'lish", "Kompyuterni o'chirish", "Internetni uzish"], "Antivirus shubhali faylni karantinga olib, zararsiz holatda saqlaydi; keyin uni o'chirish yoki tiklash mumkin.");
  t.c(2, "Firewall (tarmoqlararo ekran) nima qiladi?", ["Tarmoq orqali kiruvchi va chiquvchi ulanishlarni nazorat qiladi", "Fayllarni tezroq ochadi", "Ekranni yorqinroq qiladi", "Virusni ko'paytiradi"], "Firewall ruxsatsiz tarmoq ulanishlarini bloklaydi.");
  t.c(3, "Fleshkani kompyuterga ulaganda birinchi navbatda nima qilish kerak?", ["Antivirus bilan tekshirish", "Barcha fayllarni darhol ochish", "Fleshkadagi .exe fayllarni ishga tushirish", "Formatlab yuborish"], "Fleshka viruslar tarqaladigan eng keng yo'llardan biri. Ochishdan oldin tekshiring.");
  t.c(3, "Qaysi biri kompyuter zararlanganini BILDIRMAYDI?", ["Klaviaturadagi chang", "Kutilmagan reklama oynalari", "Fayllar o'z-o'zidan shifrlangani", "Kompyuter keskin sekinlashgani"], "Reklama oynalari, shifrlangan fayllar, g'alati sekinlashish — zararli dastur belgilari. Chang — gigiyena masalasi.");
  t.c(3, "Ransomware'dan eng yaxshi himoya qaysi?", ["Muntazam zaxira nusxa (backup) olish va tizimni yangilab turish", "Kompyuterni hech o'chirmaslik", "Faqat bitta brauzerdan foydalanish", "Monitorni almashtirish"], "Zaxira nusxa bo'lsa, fayllar shifrlansa ham ularni tiklab olish mumkin; yangilanishlar esa tizimdagi teshiklarni yopadi.");
  t.c(3, "Qaysi manbadan dastur yuklab olish eng xavfsiz?", ["Ishlab chiqaruvchining rasmiy sayti yoki rasmiy ilovalar do'koni", "Noma'lum forumdagi havola", "«Crack» qilingan pullik dasturlar sayti", "Begona odam yuborgan fleshka"], "Rasmiy manbalarda dasturlar tekshirilgan bo'ladi. «Crack» lar ko'pincha virus bilan keladi.");
  t.w(1, "Fayllarni shifrlab, pul talab qiladigan zararli dastur turi inglizcha qanday ataladi?", ["ransomware"], "Ransomware — to'lov talab qiluvchi zararli dastur.");
  t.w(2, "Foydali dastur qiyofasidagi zararli dastur qanday ataladi?", ["troyan", "trojan", "troyan dastur"], "Troyan — tashqaridan foydali ko'rinuvchi zararli dastur.");
  t.w(2, "Antivirus shubhali faylni ajratib, zararsizlantirib saqlaydigan joy qanday ataladi?", ["karantin", "quarantine"], "Karantin — shubhali fayllar ajratib saqlanadigan xavfsiz joy.");
  t.w(3, "Tarmoq ulanishlarini nazorat qilib, ruxsatsizlarini bloklaydigan himoya vositasi inglizcha qanday ataladi?", ["firewall", "fayrvol"], "Firewall — tarmoqlararo ekran.");
});
