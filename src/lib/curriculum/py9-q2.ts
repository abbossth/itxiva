import { buildPlan } from "./build";
import type { TopicDraft } from "./types";

// 9-sinf · Advanced Back-end va DevOps (Python) — 2-chorak (7 hafta, 21 mashg'ulot), qo'llanmaning dars soatlari jadvali bo'yicha.
// Testlar darsning o'zida (bank «Testlar» bo'limi 1-chorakniki bo'lib qoladi).

const CH2 = "II bob. Pythonda obyektga yo'naltirilgan dasturlash";
const CH3 = "III bob. PostgreSQL ma'lumotlar bazasini boshqarish tizimi";

const PY_DOCS = { title: "Python rasmiy qo'llanmasi — Klasslar", url: "https://docs.python.org/3/tutorial/classes.html" };
const AIOGRAM = { title: "Aiogram 3 hujjatlari", url: "https://docs.aiogram.dev/en/latest/" };
const PG_DOCS = { title: "PostgreSQL Tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html" };
const SUBMIT_PY = "dastur kodini (.py fayl yoki matn) va ishlagan natija skrinshotini yuboring.";
const SUBMIT_SQL = "SQL so'rovlarini (.sql fayl yoki matn) va natija skrinshotlarini (pgAdmin yoki psql) yuboring.";

const TOPICS: TopicDraft[] = [
  {
    chapter: CH2,
    topic: "Merosxo'rlik va polimorfizm",
    practice: [],
    lessons: [
      {
        title: "Merosxo'rlik: asosiy va hosila klasslar, super()",
        goal: "mavjud klass asosida yangi klass yaratish va umumiy kodni qayta ishlatishni o'rganish.",
        points: [
          "Merosxo'rlik (inheritance) — hosila klass asosiy klassning atribut va metodlarini oladi: class Talaba(Inson).",
          "Asosiy (ota, parent) klassda umumiy narsalar, hosila (bola, child) klassda o'ziga xos narsalar yoziladi — kod takrorlanmaydi (DRY).",
          "super().__init__(...) — ota klass konstruktorini chaqiradi; bola o'z atributlarini qo'shadi.",
          "Metodni qayta yozish (overriding): bola klass ota metodini o'zicha yozadi; kerak bo'lsa super().metod() bilan ota versiyasini ham chaqiradi.",
          "isinstance(obj, Klass) va issubclass(Bola, Ota) — tekshirish. Barcha klasslar object klassidan meros oladi.",
        ],
        example: `class Inson:
    def __init__(self, ism, yosh):
        self.ism = ism
        self.yosh = yosh

    def tanishtir(self):
        return f"Men {self.ism}, {self.yosh} yoshdaman"

class Talaba(Inson):
    def __init__(self, ism, yosh, sinf):
        super().__init__(ism, yosh)
        self.sinf = sinf

    def tanishtir(self):
        return super().tanishtir() + f", {self.sinf}-sinfda o'qiyman"

print(Talaba("Ali", 15, 9).tanishtir())`,
        terms: ["merosxo'rlik", "ota klass", "bola klass", "super()", "overriding", "isinstance"],
        homework: [
          "Transport klassini yozing (nomi, tezligi, harakatlan() metodi). Undan Avtomobil va Velosiped klasslarini meros qilib oling.",
          "Har bir bola klassga o'ziga xos atribut qo'shing (masalan, yoqilg'i turi, g'ildiraklar soni) va super() ishlating.",
          "harakatlan() metodini har bir bola klassda qayta yozing va 3 ta obyekt uchun natijani chiqaring.",
        ],
        submit: SUBMIT_PY,
        links: [PY_DOCS],
        quiz: [
          ["Talaba klassi Inson'dan meros olishi qanday yoziladi?", "class Talaba(Inson):", "class Talaba extends Inson:", "class Talaba -> Inson:", "class Inson(Talaba):"],
          ["super().__init__() nima qiladi?", "Ota klass konstruktorini chaqiradi", "Yangi bo'sh klass yaratadi", "Obyektni xotiradan o'chiradi", "Ota metodlarini yashiradi"],
          ["Bola klass ota metodini o'zicha yozishi nima deyiladi?", "Overriding (qayta yozish)", "Inkapsulyatsiya", "Konstruktor chaqiruvi", "Modul import qilish"],
          ["isinstance(t, Inson) qachon True qaytaradi?", "t Inson yoki uning bolasi obyekti bo'lsa", "Faqat t matn (str) turida bo'lganda", "Har doim, obyekt turidan qat'i nazar", "Faqat t butun son (int) bo'lganda"],
          ["Merosxo'rlikning asosiy foydasi:", "Umumiy kod qayta yozilmaydi", "Dastur sekinlashadi", "O'zgaruvchilar yo'qoladi", "Fayllar shifrlanadi"],
          ["Python'da barcha klasslar qaysi klassdan meros oladi?", "object", "main", "class", "type_base"],
        ],
      },
      {
        title: "Polimorfizm va ko'p darajali meros",
        goal: "bir xil nomli metodning turli klasslarda turlicha ishlashini va meros zanjirlarini tushunish.",
        points: [
          "Polimorfizm — «ko'p shakllilik»: har xil klass obyektlari bir xil metodga ega, lekin har biri o'zicha bajaradi.",
          "Amaliy foydasi: ro'yxatdagi turli obyektlarga bitta sikl bilan murojaat qilish mumkin — for h in hayvonlar: h.ovoz().",
          "Duck typing: Python obyekt turiga emas, kerakli metodi borligiga qaraydi.",
          "Maxsus metodlar ham polimorf: __str__, __len__, __add__ — print(), len(), + har klassda o'zicha ishlaydi.",
          "Ko'p darajali meros: A → B → C (nevara klass). Ko'p merosxo'rlik: class C(A, B) — metod qidirish tartibi MRO (C.__mro__).",
        ],
        example: `class Hayvon:
    def ovoz(self):
        return "..."

class Mushuk(Hayvon):
    def ovoz(self):
        return "Miyov"

class It(Hayvon):
    def ovoz(self):
        return "Vov"

for h in [Mushuk(), It(), Hayvon()]:
    print(type(h).__name__, "→", h.ovoz())`,
        terms: ["polimorfizm", "duck typing", "__str__", "ko'p darajali meros", "MRO"],
        homework: [
          "Shakl klassi va undan Doira, Tortburchak, Uchburchak klasslarini yozing; har birida yuza() va perimetr() metodlari bo'lsin.",
          "Turli shakllar ro'yxatini tuzib, bitta sikl bilan yuzalarini chiqaring (polimorfizm).",
          "Har bir klassga __str__ yozing — print(shakl) chiroyli ma'lumot chiqarsin.",
        ],
        submit: SUBMIT_PY,
        links: [PY_DOCS],
        quiz: [
          ["Polimorfizm nima?", "Bir xil metod turli klasslarda turlicha ishlashi", "Klass ma'lumotlarini tashqaridan yashirish usuli", "Bitta klassdan bir nechta obyekt yaratish", "Dastur natijalarini faylga yozib saqlash"],
          ["print(obj) chiqaradigan matnni qaysi metod belgilaydi?", "__str__", "__init__", "__len__", "__print__"],
          ["Duck typing'ga ko'ra Python nimaga qaraydi?", "Kerakli metod borligiga", "Faqat klass nomiga", "O'zgaruvchi uzunligiga", "Fayl kengaytmasiga"],
          ["class C(A, B) — bu nima?", "Ko'p merosxo'rlik", "Inkapsulyatsiya", "Abstraksiya", "Polimorfizm emas, xato"],
          ["Metod qidirish tartibini qanday ko'rish mumkin?", "C.__mro__", "C.order()", "C.find()", "mro(C, all)"],
          ["len(obj) klassda ishlashi uchun qaysi metod kerak?", "__len__", "__size__", "__count__", "__str__"],
        ],
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Abstraksiya",
    practice: [],
    lessons: [
      {
        title: "Abstraksiya: abstrakt klasslar va abc moduli",
        goal: "keraksiz tafsilotlarni yashirib, klasslar uchun majburiy «shartnoma» (interfeys) belgilashni o'rganish.",
        points: [
          "Abstraksiya — muhim narsani ko'rsatib, ichki tafsilotlarni yashirish. Masalan, mashina haydash uchun dvigatel qurilishini bilish shart emas.",
          "Abstrakt klass — to'liq bo'lmagan «andoza»: undan obyekt yaratib bo'lmaydi, faqat meros olinadi.",
          "from abc import ABC, abstractmethod; class Tolov(ABC) va @abstractmethod bilan belgilangan metod.",
          "Bola klass barcha abstrakt metodlarni yozmasa — undan ham obyekt yaratib bo'lmaydi (TypeError).",
          "OOP'ning 4 tamoyili: inkapsulyatsiya, merosxo'rlik, polimorfizm, abstraksiya.",
        ],
        example: `from abc import ABC, abstractmethod

class Tolov(ABC):
    @abstractmethod
    def tola(self, summa): ...

class Karta(Tolov):
    def tola(self, summa):
        return f"Karta orqali {summa} so'm to'landi"

class Naqd(Tolov):
    def tola(self, summa):
        return f"Naqd {summa} so'm qabul qilindi"

for usul in [Karta(), Naqd()]:
    print(usul.tola(50_000))
# Tolov()  →  TypeError: abstrakt klassdan obyekt yaratib bo'lmaydi`,
        terms: ["abstraksiya", "abstrakt klass", "ABC", "@abstractmethod", "TypeError"],
        homework: [
          "Xodim abstrakt klassini yozing: maosh() va lavozim() abstrakt metodlari bo'lsin.",
          "Undan Dasturchi, Dizayner va Menejer klasslarini yarating va metodlarni to'ldiring.",
          "Xodim() dan obyekt yaratishga urinib ko'ring va chiqqan xatoni izoh bilan yozing.",
        ],
        submit: SUBMIT_PY,
        links: [{ title: "Python — abc moduli", url: "https://docs.python.org/3/library/abc.html" }],
        quiz: [
          ["Abstrakt klass yaratish uchun qaysi moduldan foydalaniladi?", "abc", "math", "os", "random"],
          ["Abstrakt metod qaysi dekorator bilan belgilanadi?", "@abstractmethod", "@staticmethod", "@property", "@classmethod"],
          ["Abstrakt klassdan obyekt yaratilsa nima bo'ladi?", "TypeError xatosi chiqadi", "Bo'sh obyekt yaratiladi", "Dastur tezlashadi", "Hech narsa"],
          ["Abstraksiyaning mohiyati:", "Tafsilotlarni yashirib, muhimini ko'rsatish", "Bir xil kodni bir necha joyga nusxalash", "Keraksiz fayllarni avtomatik o'chirish", "Har bir amal uchun alohida sikl yozish"],
          ["Bola klass abstrakt metodni yozmasa:", "Undan ham obyekt yaratib bo'lmaydi", "Metod avtomatik paydo bo'ladi", "Ota klass xotiradan o'chadi", "Xato bo'lmaydi, odatdagidek ishlaydi"],
          ["Qaysi biri OOP'ning 4 tamoyilidan biri emas?", "Kompilyatsiya", "Inkapsulyatsiya", "Polimorfizm", "Abstraksiya"],
        ],
      },
      {
        title: "OOP amaliyoti: abstraksiya bilan mini loyiha",
        goal: "OOP'ning to'rt tamoyilini bitta kichik loyihada birga qo'llash.",
        points: [
          "Loyiha: «Onlayn do'kon savatchasi» — Mahsulot (abstrakt), Kitob, Telefon, Kiyim klasslari.",
          "Inkapsulyatsiya: narx yopiq atribut (_narx) va @property orqali o'qiladi; manfiy narx berilmaydi.",
          "Merosxo'rlik va abstraksiya: har bir mahsulot turida chegirma() abstrakt metodi o'zicha yoziladi.",
          "Polimorfizm: Savatcha klassi mahsulot turini bilmasdan jami() ni hisoblaydi.",
          "Yaxshi amaliyot: har klass bitta vazifani bajaradi, nomlar tushunarli, metodlar qisqa.",
        ],
        example: `class Savatcha:
    def __init__(self):
        self._mahsulotlar = []

    def qosh(self, m: "Mahsulot"):
        self._mahsulotlar.append(m)

    def jami(self):
        return sum(m.narx - m.chegirma() for m in self._mahsulotlar)`,
        terms: ["@property", "inkapsulyatsiya", "abstrakt metod", "kompozitsiya"],
        homework: [
          "Darsdagi «Onlayn do'kon savatchasi» loyihasini oxiriga yetkazing: kamida 3 ta mahsulot turi, chegirma qoidalari har xil.",
          "Savatchaga mahsulotni olib tashlash va eng qimmat mahsulotni topish metodlarini qo'shing.",
          "Natijani chek ko'rinishida chiroyli chiqaring (nomi, narxi, chegirma, jami).",
        ],
        submit: SUBMIT_PY,
        links: [PY_DOCS],
        quiz: [
          ["@property nima uchun ishlatiladi?", "Metodni atribut kabi o'qish uchun", "Klassni butunlay o'chirish uchun", "Cheksiz sikl yozish uchun", "Boshqa modulni import qilish uchun"],
          ["_narx kabi pastki chiziqli nom nimani bildiradi?", "Ichki (yopiq) atribut ekanini", "Global o'zgaruvchi ekanini", "O'zgarmas konstanta ekanini", "Noto'g'ri, xato nom ekanini"],
          ["Savatcha mahsulot turini bilmasdan jami() ni hisoblashi qaysi tamoyil?", "Polimorfizm", "Abstraksiya emas, meros", "Kompilyatsiya", "Rekursiya"],
          ["Bitta klass bitta vazifani bajarishi nima uchun yaxshi?", "Kod tushunarli va o'zgartirish oson", "Dastur hajmi kattaroq bo'ladi", "Xatolar soni ko'payib ketadi", "Bunga hech qanday ehtiyoj yo'q"],
          ["sum(m.narx for m in royxat) nima qaytaradi?", "Barcha narxlar yig'indisini", "Eng katta narxning o'zini", "Ro'yxatdagi narxlar sonini", "Narxlar ro'yxatining nusxasini"],
          ["Savatcha ichida mahsulotlar ro'yxatini saqlash qaysi munosabat?", "Kompozitsiya (obyekt ichida obyektlar)", "Merosxo'rlik (ota va bola klasslar)", "Abstrakt metodni qayta chaqirish", "Polimorfizm (metodni qayta yozish)"],
        ],
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Aiogram kutubxonasi yordamida telegram bot dasturini tuzish",
    practice: [],
    lessons: [
      {
        title: "Telegram bot tushunchasi, BotFather va bot API",
        goal: "Telegram bot qanday ishlashini tushunish va birinchi botni ro'yxatdan o'tkazish.",
        points: [
          "Telegram bot — foydalanuvchi bilan xabarlar orqali ishlaydigan dastur: buyurtma, test, ma'lumot berish, eslatmalar.",
          "Bot API: Telegram serverlari botingiz kodiga yangi xabarlarni (update) beradi, kod javob yuboradi.",
          "Ikki usul: polling (kod Telegram'dan doimiy so'raydi — o'rganish uchun qulay) va webhook (Telegram o'zi serverga yuboradi).",
          "@BotFather: /newbot → nom va username (…bot bilan tugaydi) → token beriladi.",
          "Token — botning paroli. Uni hech kimga bermang, GitHub'ga yuklamang: .env fayl va os.getenv(\"BOT_TOKEN\").",
          "Aiogram — Python uchun zamonaviy asinxron (async/await) bot kutubxonasi. O'rnatish: pip install aiogram.",
        ],
        terms: ["Telegram bot", "Bot API", "BotFather", "token", "polling", "webhook", "aiogram"],
        homework: [
          "@BotFather orqali o'z botingizni yarating, unga tavsif (description) va rasm qo'ying.",
          "Kompyuteringizda virtual muhit (python -m venv venv) yarating va aiogram'ni o'rnating.",
          "Token'ni .env faylga yozing va .gitignore ga .env qatorini qo'shing (token'ning o'zini yubormang!).",
        ],
        submit: "bot username'ini va pip list natijasi skrinshotini yuboring (token'ni yubormang).",
        links: [AIOGRAM, { title: "Telegram Bot API", url: "https://core.telegram.org/bots/api" }],
        quiz: [
          ["Yangi bot qaysi bot orqali yaratiladi?", "@BotFather", "@TelegramAdmin", "@NewBotMaker", "@PythonBot"],
          ["Bot tokeni nima?", "Botni boshqarish uchun maxfiy kalit", "Botning hammaga ochiq nomi", "Foydalanuvchining telefon raqami", "Botga yuborilgan xabar matni"],
          ["Token'ni saqlashning to'g'ri usuli:", ".env fayl va os.getenv()", "Kod ichida ochiq yozish", "GitHub README'ga yozish", "Guruhga yuborish"],
          ["Kod Telegram'dan yangi xabarlarni doimiy so'rab turishi:", "Polling", "Webhook", "Deploy", "Commit"],
          ["Aiogram'ni o'rnatish buyrug'i:", "pip install aiogram", "npm install aiogram", "apt get aiogram", "python aiogram.py"],
          ["Bot username'i qanday tugashi kerak?", "bot bilan", "py bilan", "uz bilan", "Farqi yo'q"],
        ],
      },
      {
        title: "Aiogram: birinchi bot — /start va echo",
        goal: "aiogram 3 bilan /start buyrug'iga javob beradigan va xabarni qaytaradigan bot yozish.",
        points: [
          "Asosiy obyektlar: Bot (token bilan), Dispatcher (xabarlarni kerakli funksiyaga yo'naltiradi).",
          "Handler — xabarni qayta ishlovchi async funksiya: @dp.message(CommandStart()).",
          "message.answer(\"matn\") — javob yuborish; message.from_user.first_name — foydalanuvchi ismi.",
          "F.text — matnli xabarlar filtri (magic filter). Handlerlar tartibi muhim: aniqrog'i yuqorida bo'lsin.",
          "Ishga tushirish: asyncio.run(main()), main ichida await dp.start_polling(bot).",
        ],
        example: `import asyncio, os
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import Message

bot = Bot(token=os.getenv("BOT_TOKEN"))
dp = Dispatcher()

@dp.message(CommandStart())
async def start(message: Message):
    await message.answer(f"Salom, {message.from_user.first_name}! 👋")

@dp.message(F.text)
async def echo(message: Message):
    await message.answer(message.text)

async def main():
    await dp.start_polling(bot)

asyncio.run(main())`,
        terms: ["Bot", "Dispatcher", "handler", "CommandStart", "F.text", "async/await"],
        homework: [
          "Darsdagi botni ishga tushiring: /start ismingiz bilan salomlashsin, boshqa xabarlar qaytarilsin.",
          "/help buyrug'ini qo'shing — bot nimalar qila olishini yozsin.",
          "Xabar uzunligini hisoblab javob beradigan qiling: «Xabaringizda N ta belgi bor».",
        ],
        submit: SUBMIT_PY + " Token'ni koddan olib tashlang.",
        links: [AIOGRAM],
        quiz: [
          ["Aiogram'da xabarlarni handlerlarga yo'naltiruvchi obyekt:", "Dispatcher", "Router-not", "Bot", "Message"],
          ["/start buyrug'i filtri:", "CommandStart()", "F.start", "StartFilter", "Text(\"start\")"],
          ["Foydalanuvchiga javob yuborish:", "await message.answer(\"...\")", "print(\"...\") chaqirish", "message.send_text(\"...\")", "return \"...\" yozish"],
          ["Handler funksiyasi qanday e'lon qilinadi?", "async def", "def sync", "lambda", "class"],
          ["Botni polling rejimida ishga tushirish:", "await dp.start_polling(bot)", "await bot.run_forever(dp)", "dp.start(bot=bot, mode=1)", "asyncio.start_bot(bot)"],
          ["F.text filtri nimani tanlaydi?", "Matnli xabarlarni", "Faqat rasmlarni", "Faqat stikerlarni", "Faqat buyruqlarni"],
        ],
      },
      {
        title: "Handlerlar, filtrlar va buyruqlar",
        goal: "turli xabarlarga (buyruq, kalit so'z, rasm, kontakt) turlicha javob beradigan bot tuzish.",
        points: [
          "Command(\"help\") — har qanday buyruq; F.text == \"Salom\" — aniq matn; F.text.lower().contains(\"narx\") — so'z qatnashgan matn.",
          "Media filtrlar: F.photo, F.sticker, F.voice, F.contact, F.location.",
          "Router — handlerlarni fayllarga bo'lish: router = Router(); dp.include_router(router). Katta botda tartib saqlanadi.",
          "Rasm, hujjat yuborish: message.answer_photo(photo=...), answer_document(...).",
          "Xatolarni oldini olish: logging.basicConfig(level=logging.INFO) — bot nima qilayotganini konsolda ko'rish.",
        ],
        example: `from aiogram import F, Router
from aiogram.filters import Command
from aiogram.types import Message

router = Router()

@router.message(Command("help"))
async def help_cmd(message: Message):
    await message.answer("Buyruqlar: /start, /help, /narx")

@router.message(F.text.lower().contains("narx"))
async def narx(message: Message):
    await message.answer("Kurs narxi: oyiga 300 000 so'm")

@router.message(F.photo)
async def rasm(message: Message):
    await message.answer("Chiroyli rasm! 📸")`,
        terms: ["Command", "magic filter F", "Router", "include_router", "answer_photo", "logging"],
        homework: [
          "Botingizga kamida 3 ta buyruq qo'shing (/about, /contact, /schedule) va har biriga mos javob yozing.",
          "Rasm, stiker va ovozli xabarga turli javoblar qaytaring.",
          "Handlerlarni handlers.py fayliga Router orqali ko'chiring.",
        ],
        submit: SUBMIT_PY,
        links: [AIOGRAM],
        quiz: [
          ["Rasmli xabarlar filtri:", "F.photo", "F.image", "F.picture", "Photo()"],
          ["Handlerlarni alohida fayllarga bo'lish uchun nima ishlatiladi?", "Router", "Dispatcher2", "Thread", "Lambda"],
          ["Router'ni dispatcherga ulash:", "dp.include_router(router)", "dp.add_router(router)", "router.connect(dp)", "bot.use_router(router)"],
          ["Ichida «narx» so'zi bor matnni ushlash:", "F.text.lower().contains(\"narx\")", "Command(\"narx\") filtri", "F.text.startswith(\"/narx\")", "F.caption == \"narx\""],
          ["Foydalanuvchiga rasm yuborish metodi:", "message.answer_photo()", "message.send_image()", "bot.picture(message)", "message.reply_media()"],
          ["Bot nima qilayotganini konsolda ko'rish uchun:", "logging", "turtle", "tkinter", "random"],
        ],
      },
      {
        title: "Reply va Inline tugmalar",
        goal: "botga menyu tugmalari va xabar ostidagi inline tugmalarni qo'shish.",
        points: [
          "Reply klaviatura — yozish maydoni o'rnida chiqadigan tugmalar: ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text=\"📚 Kurslar\")]], resize_keyboard=True).",
          "Tugma bosilganda uning matni oddiy xabar bo'lib keladi — F.text == \"📚 Kurslar\" bilan ushlanadi.",
          "Inline klaviatura — xabar ostidagi tugmalar: InlineKeyboardButton(text=…, url=… yoki callback_data=…).",
          "callback_data bosilganda CallbackQuery keladi: @dp.callback_query(F.data == \"like\"); call.answer() — soat belgisini o'chiradi.",
          "call.message.edit_text(...) — xabarni yangisi bilan almashtirish (sahifalash, menyu ichida yurish).",
          "Klaviaturani olib tashlash: ReplyKeyboardRemove().",
        ],
        example: `from aiogram.types import (ReplyKeyboardMarkup, KeyboardButton,
                           InlineKeyboardMarkup, InlineKeyboardButton, CallbackQuery)

menu = ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text="📚 Kurslar"), KeyboardButton(text="📞 Aloqa")]],
                           resize_keyboard=True)
like = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="❤️ Yoqdi", callback_data="like")]])

@dp.message(F.text == "📚 Kurslar")
async def kurslar(message: Message):
    await message.answer("Python, Front-end, UI/UX", reply_markup=like)

@dp.callback_query(F.data == "like")
async def liked(call: CallbackQuery):
    await call.answer("Rahmat! ❤️")`,
        terms: ["ReplyKeyboardMarkup", "InlineKeyboardMarkup", "callback_data", "CallbackQuery", "edit_text"],
        homework: [
          "/start bosilganda kamida 4 ta tugmali asosiy menyu chiqsin (Reply klaviatura).",
          "Har bir menyu bo'limiga javob ostida inline tugmalar qo'shing (masalan, «Batafsil», «Saytga o'tish» — url).",
          "callback_data bilan «Orqaga» tugmasini yozing — xabar edit_text bilan menyuga qaytsin.",
        ],
        submit: SUBMIT_PY,
        links: [AIOGRAM],
        quiz: [
          ["Xabar ostida chiqadigan tugmalar:", "Inline klaviatura", "Reply klaviatura", "Command", "Sticker"],
          ["Inline tugma bosilganda keladigan obyekt:", "CallbackQuery", "Message", "Photo", "Contact"],
          ["Reply tugma bosilganda bot nimani oladi?", "Tugma matnini oddiy xabar sifatida", "Tugmaning callback_data qiymatini", "Hech narsa, faqat bildirishnoma", "Tugma rasmini fayl sifatida"],
          ["Tugmalar ixcham chiqishi uchun:", "resize_keyboard=True", "compact_keyboard=True", "small_buttons=True", "keyboard_size=\"mini\""],
          ["call.answer() nima uchun chaqiriladi?", "Tugmadagi kutish belgisini o'chirish uchun", "Botni butunlay to'xtatish uchun", "Foydalanuvchi xabarini o'chirish uchun", "Yangi token olish uchun"],
          ["Saytni ochadigan inline tugma uchun qaysi parametr?", "url", "callback_data", "link_text", "href"],
        ],
      },
      {
        title: "Mini loyiha: savol-javob (quiz) bot",
        goal: "o'rganilganlarni birlashtirib, foydalanuvchi bilan bosqichma-bosqich ishlaydigan foydali bot yaratish.",
        points: [
          "Loyiha: savollarni ketma-ket beradigan, javoblarni inline tugmalar bilan qabul qiladigan va oxirida natijani ko'rsatadigan bot.",
          "Savollar ro'yxati: lug'atlar (savol, variantlar, to'g'ri javob) — kod va ma'lumot ajratiladi.",
          "Holatni saqlash: oddiy usul — dict (user_id → joriy savol va ball); murakkabroq — aiogram FSM (StatesGroup, State).",
          "OOP bilan: QuizSession klassi (savol berish, tekshirish, natija) — kod tartibli bo'ladi.",
          "Bot to'xtasa xotiradagi ma'lumot yo'qoladi — keyingi mavzularda natijalarni ma'lumotlar bazasida saqlaymiz.",
        ],
        terms: ["holat (state)", "FSM", "StatesGroup", "user_id", "QuizSession"],
        homework: [
          "Kamida 5 ta savolli quiz botni yakunlang: /quiz bosilganda boshlansin, oxirida ball va foiz chiqsin.",
          "To'g'ri/noto'g'ri javobdan keyin qisqa izoh ko'rsating.",
          "/top buyrug'i — eng yaxshi 3 natijani (xotiradagi) ko'rsatsin.",
        ],
        submit: SUBMIT_PY + " Bot username'ini ham yozing.",
        links: [AIOGRAM, { title: "Aiogram — FSM", url: "https://docs.aiogram.dev/en/latest/dispatcher/finite_state_machine/index.html" }],
        quiz: [
          ["Foydalanuvchining joriy bosqichini eslab qolish nima deyiladi?", "Holat (state)", "Token", "Webhook", "Commit"],
          ["Aiogram'da holatlar mashinasi:", "FSM", "ORM", "API", "CSS"],
          ["Har bir foydalanuvchini ajratish uchun nima ishlatiladi?", "user_id", "Bot nomi", "Xabar uzunligi", "Vaqt zonasi"],
          ["Bot o'chib yonsa dict'dagi natijalar:", "Yo'qoladi", "Telegram'da saqlanadi", "Faylga o'zi yoziladi", "Ko'payadi"],
          ["Savollarni kod ichida emas, alohida ro'yxatda saqlash foydasi:", "Savollarni oson o'zgartirish mumkin", "Bot ancha sekin ishlaydi", "Token umuman kerak bo'lmaydi", "Xatolar soni ko'payadi"],
          ["Natijalarni doimiy saqlash uchun keyin nima ishlatamiz?", "Ma'lumotlar bazasi", "print() funksiyasi", "Stikerlar to'plami", "Inline tugmalar"],
        ],
      },
    ],
  },
  {
    chapter: CH2,
    topic: "Linuxda ishlash",
    practice: [],
    lessons: [
      {
        title: "Linux fayl tizimi, terminal va asosiy buyruqlar",
        goal: "Linux terminalida fayl va kataloglar bilan ishlashni o'rganish (serverlar asosan Linux'da ishlaydi).",
        points: [
          "Linux — bepul, ochiq kodli OT; serverlarning ko'pchiligi Linux (Ubuntu, Debian). Windows'da WSL orqali ham ishlatish mumkin.",
          "Fayl tizimi bitta ildizdan (/) boshlanadi: /home (foydalanuvchilar), /etc (sozlamalar), /var/log (loglar), /usr/bin (dasturlar).",
          "Navigatsiya: pwd (qayerdaman), ls -la (ro'yxat), cd papka, cd .. (yuqoriga), cd ~ (uy papka).",
          "Fayl/papka: mkdir, touch, cp, mv (ko'chirish/nomini o'zgartirish), rm, rm -r (papkani o'chirish — ehtiyot bo'ling!).",
          "Ko'rish: cat, less, head, tail -f (log oxirini kuzatish); qidirish: grep \"so'z\" fayl, find . -name \"*.py\".",
          "Yordam: man buyruq yoki buyruq --help; Tab — avtomatik to'ldirish, ↑ — oldingi buyruq.",
        ],
        example: `pwd
mkdir -p loyiha/src && cd loyiha
touch src/main.py README.md
ls -la src
echo "print('Salom')" > src/main.py
cat src/main.py
grep -rn "print" .`,
        terms: ["terminal", "/ (root)", "pwd", "ls", "cd", "mkdir", "rm", "grep", "WSL"],
        homework: [
          "Linux (yoki WSL / onlayn terminal) da loyiha papkalari tuzilmasini buyruqlar bilan yarating: src, tests, docs va ichida fayllar.",
          "Ishlatgan barcha buyruqlaringizni izohi bilan yozing (kamida 12 ta buyruq).",
          "grep va find bilan papkangizdan .py fayllar va ulardagi «print» so'zini toping.",
        ],
        submit: "buyruqlar ro'yxatini izohlari bilan va terminal skrinshotlarini yuboring.",
        links: [{ title: "Ubuntu — terminal uchun qo'llanma", url: "https://ubuntu.com/tutorials/command-line-for-beginners" }],
        quiz: [
          ["Hozirgi papkani ko'rsatuvchi buyruq:", "pwd", "ls", "cd", "whoami-dir"],
          ["Yashirin fayllar bilan batafsil ro'yxat:", "ls -la", "ls -x", "dir /a", "show all"],
          ["Bir papka yuqoriga chiqish:", "cd ..", "cd /", "cd ~", "up"],
          ["Linux'da sozlama fayllari odatda qayerda?", "/etc", "/home", "/tmp", "/bin/games"],
          ["Fayl ichidan so'z qidirish:", "grep", "find-text", "cat -s", "search"],
          ["Log fayl oxirini jonli kuzatish:", "tail -f", "head -n", "cat -live", "less +"],
        ],
      },
      {
        title: "Ruxsatlar, foydalanuvchilar, paketlar, jarayonlar va bash skript",
        goal: "Linux serverni boshqarishning asosiy ko'nikmalari: ruxsatlar, dastur o'rnatish, jarayonlar va oddiy skript.",
        points: [
          "Ruxsatlar: r (o'qish), w (yozish), x (bajarish) — egasi, guruh, boshqalar uchun. ls -l da -rwxr-xr-- ko'rinishida.",
          "chmod 755 skript.sh yoki chmod +x skript.sh — bajariladigan qilish; chown — egasini almashtirish.",
          "sudo — administrator (root) huquqi bilan bajarish. root bilan doimiy ishlash xavfli.",
          "Paketlar (Ubuntu): sudo apt update, sudo apt install python3-pip, apt remove.",
          "Jarayonlar: ps aux, top/htop (yuklama), kill PID; tarmoq: ping, curl, ip a; resurslar: df -h, free -h.",
          "Bash skript: birinchi qator #!/bin/bash, o'zgaruvchilar, if va for — takroriy ishlarni avtomatlashtiradi.",
        ],
        example: `#!/bin/bash
# backup.sh — loyiha papkasini sanali arxivga saqlash
SANA=$(date +%Y-%m-%d)
mkdir -p ~/backup
tar -czf ~/backup/loyiha-$SANA.tar.gz ~/loyiha
echo "Tayyor: loyiha-$SANA.tar.gz"`,
        terms: ["chmod", "rwx", "sudo", "root", "apt", "ps", "kill", "bash skript", "#!/bin/bash"],
        homework: [
          "Yuqoridagi backup.sh skriptini yozing, chmod +x bilan bajariladigan qiling va ishga tushiring.",
          "Skriptga tekshiruv qo'shing: ~/loyiha papkasi bo'lmasa xabar chiqarib to'xtasin (if [ ! -d ... ]).",
          "df -h, free -h va top natijalarini skrinshot qilib, nimani bildirishini 1–2 gapda yozing.",
        ],
        submit: "skript faylini (.sh) va terminal skrinshotlarini yuboring.",
        links: [{ title: "Bash qo'llanmasi (GNU)", url: "https://www.gnu.org/software/bash/manual/bash.html" }],
        quiz: [
          ["Faylni bajariladigan qilish:", "chmod +x fayl", "chown +x fayl", "run fayl", "exec +x"],
          ["chmod 755 da egasining ruxsati:", "rwx (o'qish, yozish, bajarish)", "faqat r (faqat o'qish)", "faqat x (faqat bajarish)", "ruxsat yo'q (taqiqlangan)"],
          ["Ubuntu'da dastur o'rnatish:", "sudo apt install", "pip apt", "get install", "apt-make"],
          ["Ishlayotgan jarayonni to'xtatish:", "kill PID", "stop PID", "rm PID", "exit PID"],
          ["Diskdagi bo'sh joyni ko'rish:", "df -h", "free -h", "ps aux", "ls -h"],
          ["Bash skriptning birinchi qatori:", "#!/bin/bash", "import bash", "<?bash", "// bash"],
        ],
      },
    ],
  },
  {
    chapter: CH3,
    topic: "Ma'lumotlar bazasi va uning turlari. MBBT. SQL – strukturalangan so'rovlar tili. MB ni loyihalash",
    practice: [],
    lessons: [
      {
        title: "Ma'lumotlar bazasi, uning turlari va MBBT",
        goal: "ma'lumotlar bazasi nima uchun kerakligini, uning turlari va MBBT vazifasini tushunish.",
        points: [
          "Ma'lumotlar bazasi (MB) — tartibli saqlanadigan, tez qidiriladigan va ko'p foydalanuvchi bir vaqtda ishlay oladigan ma'lumotlar to'plami.",
          "Fayl yoki Excel'dan farqi: millionlab yozuvlarda tez qidiruv, bir vaqtda ko'p murojaat, xavfsizlik, yaxlitlik.",
          "MB turlari: relatsion (jadvallar — PostgreSQL, MySQL, SQLite), NoSQL (hujjat — MongoDB, kalit-qiymat — Redis).",
          "Relatsion model: jadval (table) → qator (row, yozuv) → ustun (column, maydon). Jadvallar kalitlar orqali bog'lanadi.",
          "MBBT (DBMS) — MB'ni boshqaradigan dastur: saqlash, so'rovlarni bajarish, foydalanuvchilar va zaxira nusxa.",
          "Mijoz–server: ilova (Python, bot) MBBT serveriga ulanib SQL so'rov yuboradi.",
        ],
        terms: ["ma'lumotlar bazasi", "MBBT (DBMS)", "relatsion MB", "NoSQL", "jadval", "qator", "ustun"],
        homework: [
          "Kundalik hayotdan MB ishlatadigan 5 ta tizimni yozing (masalan, maktab kundaligi) va ularda qanday jadvallar bo'lishi mumkinligini taxmin qiling.",
          "Relatsion va NoSQL MB farqini jadval ko'rinishida yozing (kamida 4 ta farq).",
          "«Maktab» MB uchun 3 ta jadval (o'quvchilar, sinflar, fanlar) ustunlarini qog'ozda chizing.",
        ],
        submit: "javoblarni matn yoki rasm (qo'lda chizilgan sxema) ko'rinishida yuboring.",
        links: [PG_DOCS],
        quiz: [
          ["Relatsion MB'da ma'lumot qanday ko'rinishda saqlanadi?", "Jadvallarda", "Faqat rasmlarda", "Bitta matn faylda", "Audio fayllarda"],
          ["Qaysi biri relatsion MBBT?", "PostgreSQL", "MongoDB", "Redis", "Figma"],
          ["Jadvaldagi bitta yozuv nima deyiladi?", "Qator (row)", "Ustun", "Jadval", "Indeks"],
          ["MBBT nima?", "MB'ni boshqaradigan dastur", "Brauzerning bir turi", "Yangi dasturlash tili", "Kompyuterning ichki qismi"],
          ["MongoDB qaysi turdagi MB?", "NoSQL (hujjatli)", "Relatsion", "Grafik dizayn", "Operatsion tizim"],
          ["MB'ning Excel'dan asosiy afzalligi:", "Katta hajmda tez va bir vaqtda ko'p murojaat", "Ranglar, shriftlar va jadval bezaklari ko'proq", "Hujjatni qog'ozga chop etish ancha osonroq", "Formulalar va hisob-kitob umuman kerak emas"],
        ],
      },
      {
        title: "SQL bilan tanishuv va MB'ni loyihalash",
        goal: "SQL buyruqlari turlarini bilish va jadvallar orasidagi bog'lanishlarni loyihalash.",
        points: [
          "SQL — MB bilan «gaplashish» tili. Buyruqlar guruhlari: DDL (CREATE, ALTER, DROP), DML (INSERT, UPDATE, DELETE), DQL (SELECT), DCL (GRANT).",
          "Birlamchi kalit (PRIMARY KEY) — har yozuvni yagona aniqlovchi ustun (id). Tashqi kalit (FOREIGN KEY) — boshqa jadvaldagi id'ga havola.",
          "Bog'lanishlar: bittaga-bitta (1:1), bittaga-ko'p (1:N — sinf va o'quvchilar), ko'pga-ko'p (N:M — o'quvchilar va to'garaklar, oraliq jadval orqali).",
          "Loyihalash bosqichlari: obyektlarni aniqlash → atributlar → kalitlar → bog'lanishlar → ER-diagramma.",
          "Normalizatsiya — takrorlanishni yo'qotish: bir ma'lumot bir joyda saqlanadi (masalan, sinf nomi har o'quvchida takrorlanmaydi).",
        ],
        example: `-- Bittaga-ko'p: bir sinfda ko'p o'quvchi
sinflar(id PK, nomi)
oquvchilar(id PK, ism, familiya, sinf_id FK → sinflar.id)

-- Ko'pga-ko'p: oraliq jadval
togaraklar(id PK, nomi)
azolik(oquvchi_id FK, togarak_id FK)`,
        terms: ["SQL", "DDL", "DML", "PRIMARY KEY", "FOREIGN KEY", "1:N", "N:M", "ER-diagramma", "normalizatsiya"],
        homework: [
          "«Kutubxona» MB'ni loyihalang: kitoblar, mualliflar, o'quvchilar, ijaralar jadvallari — ustunlar, PK va FK bilan.",
          "Jadvallar orasidagi bog'lanish turlarini (1:N, N:M) yozing.",
          "ER-diagrammani dbdiagram.io yoki qog'ozda chizing.",
        ],
        submit: "ER-diagramma rasmini yoki dbdiagram.io havolasini va izohlarni yuboring.",
        links: [PG_DOCS, { title: "dbdiagram.io", url: "https://dbdiagram.io/" }],
        quiz: [
          ["Har yozuvni yagona aniqlovchi ustun:", "PRIMARY KEY", "FOREIGN KEY", "INDEX", "DEFAULT"],
          ["Boshqa jadval yozuviga havola qiluvchi ustun:", "FOREIGN KEY", "PRIMARY KEY", "UNIQUE", "CHECK"],
          ["SELECT qaysi guruhga kiradi?", "DQL (so'rov)", "DDL (tuzilma)", "DCL (ruxsat)", "TCL (tranzaksiya)"],
          ["CREATE TABLE qaysi guruh buyrug'i?", "DDL", "DML", "DQL", "DCL"],
          ["O'quvchilar va to'garaklar orasidagi bog'lanish turi:", "Ko'pga-ko'p (N:M)", "Bittaga-bitta", "Bog'lanish yo'q", "Faqat 1:1"],
          ["Normalizatsiyaning maqsadi:", "Ma'lumot takrorlanishini yo'qotish", "Jadvallar sonini ko'paytirish", "Parollarni shifrlab saqlash", "Jadvallarga rang berish"],
        ],
      },
    ],
  },
  {
    chapter: CH3,
    topic: "PostgreSQL: o'rnatish, MB va jadvallar yaratish, ma'lumotlarning asosiy toifalari",
    practice: [],
    lessons: [
      {
        title: "PostgreSQL o'rnatish, pgAdmin va psql",
        goal: "PostgreSQL'ni o'rnatib, ma'lumotlar bazasi yaratish va unga ulanishni o'rganish.",
        points: [
          "PostgreSQL — kuchli, bepul, ochiq kodli relatsion MBBT; katta kompaniyalar va startaplar ishlatadi.",
          "Windows: postgresql.org dan o'rnatuvchi (pgAdmin bilan birga); Linux: sudo apt install postgresql.",
          "O'rnatishda postgres foydalanuvchisi uchun parol beriladi — esda saqlang; port sukutda 5432.",
          "pgAdmin — grafik oyna; psql — terminal mijoz: psql -U postgres.",
          "psql buyruqlari: \\l (bazalar), \\c baza (ulanish), \\dt (jadvallar), \\d jadval (tuzilishi), \\q (chiqish).",
          "CREATE DATABASE maktab; DROP DATABASE — o'chirish (ehtiyot bo'ling!).",
        ],
        example: `psql -U postgres
postgres=# CREATE DATABASE maktab;
postgres=# \\l
postgres=# \\c maktab
maktab=# \\dt`,
        terms: ["PostgreSQL", "pgAdmin", "psql", "port 5432", "CREATE DATABASE", "\\c", "\\dt"],
        homework: [
          "PostgreSQL va pgAdmin'ni o'rnating (yoki onlayn: onecompiler.com/postgresql).",
          "«kutubxona» nomli MB yarating va psql'da \\l bilan ko'ring.",
          "pgAdmin va psql orqali ulanish skrinshotlarini oling.",
        ],
        submit: SUBMIT_SQL,
        links: [{ title: "PostgreSQL yuklab olish", url: "https://www.postgresql.org/download/" }, PG_DOCS],
        quiz: [
          ["PostgreSQL'ning sukut bo'yicha porti:", "5432", "8080", "3306", "443"],
          ["PostgreSQL'ning terminal mijozi:", "psql", "pgsh", "sqlcmd", "mysql"],
          ["psql'da bazalar ro'yxati:", "\\l", "\\dt", "\\q", "\\c"],
          ["Boshqa bazaga ulanish:", "\\c baza_nomi", "USE baza_nomi", "\\l baza", "OPEN baza"],
          ["Yangi MB yaratish:", "CREATE DATABASE maktab;", "NEW DATABASE maktab;", "MAKE DB maktab;", "ADD DATABASE maktab;"],
          ["PostgreSQL uchun grafik boshqaruv dasturi:", "pgAdmin", "Figma", "Photoshop", "Excel"],
        ],
      },
      {
        title: "Jadval yaratish (CREATE TABLE) va ma'lumot turlari",
        goal: "to'g'ri ma'lumot turlari bilan jadvallar yaratishni o'rganish.",
        points: [
          "CREATE TABLE nom (ustun turi cheklov, …); jadval va ustun nomlari kichik harfda, so'zlar _ bilan.",
          "Butun sonlar: INTEGER, BIGINT, SMALLINT; avtomatik id: SERIAL yoki GENERATED ALWAYS AS IDENTITY.",
          "Kasr sonlar: NUMERIC(10,2) (pul uchun aniq), REAL / DOUBLE PRECISION (taxminiy).",
          "Matn: VARCHAR(n) (cheklangan), TEXT (cheklanmagan), CHAR(n) (qat'iy uzunlik).",
          "Sana-vaqt: DATE, TIME, TIMESTAMP, TIMESTAMPTZ; mantiqiy: BOOLEAN; boshqalar: UUID, JSONB.",
          "Jadvalni o'chirish: DROP TABLE nom; tuzilishini ko'rish: \\d nom.",
        ],
        example: `CREATE TABLE kitoblar (
    id        SERIAL PRIMARY KEY,
    nomi      VARCHAR(200) NOT NULL,
    muallif   VARCHAR(120),
    yil       SMALLINT,
    narx      NUMERIC(10, 2),
    mavjud    BOOLEAN DEFAULT TRUE,
    qoshilgan TIMESTAMP DEFAULT now()
);`,
        terms: ["CREATE TABLE", "SERIAL", "INTEGER", "NUMERIC", "VARCHAR", "TEXT", "DATE", "BOOLEAN", "TIMESTAMP"],
        homework: [
          "«kutubxona» bazasida mualliflar, kitoblar va oquvchilar jadvallarini mos ma'lumot turlari bilan yarating.",
          "Har bir ustun uchun nima sababdan shu turni tanlaganingizni izohda yozing (-- izoh).",
          "\\d jadval bilan har bir jadval tuzilishini ko'rib skrinshot qiling.",
        ],
        submit: SUBMIT_SQL,
        links: [{ title: "PostgreSQL — ma'lumot turlari", url: "https://www.postgresql.org/docs/current/datatype.html" }],
        quiz: [
          ["Pul summasi uchun eng to'g'ri tur:", "NUMERIC(10,2)", "REAL (taxminiy)", "TEXT (matn)", "BOOLEAN"],
          ["Avtomatik oshib boradigan id uchun:", "SERIAL", "VARCHAR", "DATE", "BOOLEAN"],
          ["Ha/yo'q qiymati uchun tur:", "BOOLEAN", "INTEGER(1)", "CHAR(3)", "TEXT"],
          ["Uzunligi cheklangan matn:", "VARCHAR(100)", "TEXT", "JSONB", "UUID"],
          ["Faqat sana (vaqtsiz) saqlash:", "DATE", "TIMESTAMP", "TIME", "INTERVAL"],
          ["Jadvalni butunlay o'chirish:", "DROP TABLE nom;", "DELETE TABLE nom;", "REMOVE nom;", "CLEAR TABLE nom;"],
        ],
      },
    ],
  },
  {
    chapter: CH3,
    topic: "CRUD amallarni bajarish. Cheklovlar va shartlar (constraints)",
    practice: [],
    lessons: [
      {
        title: "CRUD: INSERT INTO — ma'lumot qo'shish",
        goal: "CRUD tushunchasini bilish va jadvallarga ma'lumot qo'shishni o'rganish.",
        points: [
          "CRUD — Create (INSERT), Read (SELECT), Update (UPDATE), Delete (DELETE): har qanday ilovaning asosiy amallari.",
          "INSERT INTO jadval (ustunlar) VALUES (qiymatlar); — matn va sana bitta tirnoqda: 'Ali', '2027-01-15'.",
          "Bir so'rovda bir nechta qator: VALUES (...), (...), (...).",
          "SERIAL id va DEFAULT ustunlarni yozish shart emas — o'zi to'ladi.",
          "RETURNING id — qo'shilgan yozuv id'sini qaytaradi (ilovada kerak bo'ladi).",
          "Tirnoq ichidagi tutuq belgisi ikki marta yoziladi: 'O''zbekiston'.",
        ],
        example: `INSERT INTO mualliflar (ism) VALUES ('Abdulla Qodiriy'), ('Cho''lpon');

INSERT INTO kitoblar (nomi, muallif, yil, narx)
VALUES ('O''tkan kunlar', 'Abdulla Qodiriy', 1926, 45000.00)
RETURNING id;`,
        terms: ["CRUD", "INSERT INTO", "VALUES", "RETURNING", "DEFAULT"],
        homework: [
          "Kutubxona bazasiga kamida 5 ta muallif, 10 ta kitob va 5 ta o'quvchi qo'shing.",
          "Bitta INSERT bilan bir nechta qator qo'shishdan foydalaning.",
          "RETURNING bilan qo'shilgan kitob id'sini chiqaring.",
        ],
        submit: SUBMIT_SQL,
        links: [PG_DOCS],
        quiz: [
          ["CRUD'dagi C qaysi SQL buyrug'iga mos?", "INSERT", "SELECT", "UPDATE", "DELETE"],
          ["Ma'lumot qo'shish sintaksisi:", "INSERT INTO t (a) VALUES (1);", "ADD INTO t VALUES (1);", "PUT INTO t (a) = (1);", "INSERT t SET a = 1 ;"],
          ["SQL'da matn qanday yoziladi?", "Bitta tirnoqda: 'Ali'", "Qavsda: (Ali)", "Tirnoqsiz: Ali", "Burchakda: <Ali>"],
          ["Qo'shilgan yozuv id'sini qaytarish:", "RETURNING id", "OUTPUT id faqat", "GET id", "RETURN id()"],
          ["'O''zbekiston' da ikki tutuq nima uchun?", "Tirnoq ichida tutuq belgisini yozish uchun", "Bu xato, bitta tutuq yetadi", "Ikki alohida so'z ekanini bildiradi", "Matnni kursiv qilib ko'rsatadi"],
          ["SERIAL id ustuni INSERT'da:", "Yozilmasa ham o'zi to'ladi", "Albatta qo'lda yoziladi", "Har doim 0 bo'ladi", "Xato beradi"],
        ],
      },
      {
        title: "READ: SELECT, WHERE, ORDER BY, LIMIT",
        goal: "jadvaldan kerakli ma'lumotni shart bilan tanlab, saralab olishni o'rganish.",
        points: [
          "SELECT ustunlar FROM jadval; SELECT * — barcha ustunlar (amalda kerakli ustunlarni yozgan ma'qul).",
          "WHERE — shart: =, <>, >, <, >=, <=; AND, OR, NOT; BETWEEN 2000 AND 2020; IN ('a', 'b').",
          "Matn bo'yicha qidiruv: LIKE 'O%' (O bilan boshlanadi), ILIKE — katta-kichik harfsiz; IS NULL — bo'sh qiymat.",
          "ORDER BY narx DESC — kamayish tartibida; ASC — o'sish (sukut).",
          "LIMIT 5 — birinchi 5 ta; OFFSET 10 — 10 tasini tashlab (sahifalash).",
          "AS — ustunga taxallus: SELECT nomi AS kitob.",
        ],
        example: `SELECT nomi, yil, narx
FROM kitoblar
WHERE yil BETWEEN 1920 AND 1990 AND narx < 60000
ORDER BY narx DESC
LIMIT 5;

SELECT nomi FROM kitoblar WHERE nomi ILIKE '%kun%';`,
        terms: ["SELECT", "WHERE", "LIKE / ILIKE", "BETWEEN", "IN", "ORDER BY", "LIMIT", "OFFSET"],
        homework: [
          "Kutubxona bazasi uchun 8 ta SELECT so'rov yozing: eng arzon 3 kitob, ma'lum yildan keyingilar, nomida so'z qatnashganlar va h.k.",
          "Har bir so'rov oldidan izohda nima qidirayotganingizni yozing.",
          "LIMIT va OFFSET bilan kitoblarni 3 tadan «sahifalab» chiqaring.",
        ],
        submit: SUBMIT_SQL,
        links: [PG_DOCS],
        quiz: [
          ["Narx bo'yicha kamayish tartibida saralash:", "ORDER BY narx DESC", "ORDER BY narx ASC", "SORT narx DOWN", "GROUP BY narx"],
          ["Faqat birinchi 5 ta qatorni olish:", "LIMIT 5", "TOP 5 FROM", "FIRST 5", "ROWS 5"],
          ["«A» harfi bilan boshlanadigan nomlar:", "LIKE 'A%'", "LIKE '%A'", "= 'A*'", "START 'A'"],
          ["Bo'sh (NULL) qiymatni tekshirish:", "IS NULL", "= NULL", "== ''", "EMPTY()"],
          ["Ikki qiymat oralig'i (chegaralar bilan):", "BETWEEN 10 AND 20", "FROM 10 TO 20", "IN 10..20", "RANGE(10,20)"],
          ["Katta-kichik harfga qaramay qidirish:", "ILIKE", "LIKE", "SIMILAR", "MATCH"],
        ],
      },
      {
        title: "UPDATE va DELETE — o'zgartirish va o'chirish",
        goal: "mavjud yozuvlarni xavfsiz o'zgartirish va o'chirishni o'rganish.",
        points: [
          "UPDATE jadval SET ustun = qiymat WHERE shart; — bir nechta ustun: SET narx = 50000, mavjud = FALSE.",
          "Hisob bilan o'zgartirish: SET narx = narx * 1.1 (10% oshirish).",
          "DELETE FROM jadval WHERE shart; — shartga mos qatorlar o'chadi.",
          "WHERE'siz UPDATE/DELETE butun jadvalni o'zgartiradi! Avval xuddi shu shart bilan SELECT qilib tekshiring.",
          "Tranzaksiya: BEGIN; … ROLLBACK; (bekor qilish) yoki COMMIT; (tasdiqlash) — xavfsiz sinab ko'rish.",
          "TRUNCATE — jadvalni to'liq tozalash (tez, lekin qaytarib bo'lmaydi).",
        ],
        example: `BEGIN;
SELECT * FROM kitoblar WHERE yil < 1950;      -- avval tekshiramiz
UPDATE kitoblar SET narx = narx * 0.9 WHERE yil < 1950;
DELETE FROM kitoblar WHERE mavjud = FALSE;
COMMIT;   -- yoki ROLLBACK;`,
        terms: ["UPDATE", "SET", "DELETE", "tranzaksiya", "BEGIN", "COMMIT", "ROLLBACK", "TRUNCATE"],
        homework: [
          "Kutubxona bazasida 4 ta UPDATE (narx o'zgartirish, mavjudlik, muallif ismini tuzatish) va 2 ta DELETE so'rov yozing.",
          "Har biridan oldin xuddi shu shartli SELECT bilan tekshiring.",
          "BEGIN … ROLLBACK bilan o'chirishni sinab ko'ring va ma'lumot qaytganini ko'rsating.",
        ],
        submit: SUBMIT_SQL,
        links: [PG_DOCS],
        quiz: [
          ["WHERE'siz UPDATE nima qiladi?", "Jadvaldagi barcha qatorlarni o'zgartiradi", "Hech narsa qilmaydi, o'tkazib yuboradi", "Faqat birinchi qatorni o'zgartiradi", "Sintaksis xatosi berib to'xtaydi"],
          ["Narxni 10% oshirish:", "SET narx = narx * 1.1", "SET narx = narx + 10%", "SET narx = 10% * 1", "UPDATE narx ADD 10;"],
          ["Shartga mos qatorlarni o'chirish:", "DELETE FROM t WHERE ...", "REMOVE t WHERE ...", "DROP t WHERE ...", "ERASE FROM t"],
          ["Tranzaksiyani bekor qilish:", "ROLLBACK", "COMMIT", "UNDO", "CANCEL"],
          ["O'zgarishlarni tasdiqlash:", "COMMIT", "SAVE", "ROLLBACK", "END ALL"],
          ["Xavfsiz ish tartibi:", "Avval shu shart bilan SELECT qilib tekshirish", "Darhol DELETE qilib, keyin ko'rish", "WHERE shartini umuman yozmaslik", "Avval zaxira nusxani o'chirish"],
        ],
      },
      {
        title: "Cheklovlar (constraints): PRIMARY KEY, NOT NULL, UNIQUE, CHECK, FOREIGN KEY",
        goal: "noto'g'ri ma'lumot kiritilishining oldini oluvchi cheklovlarni qo'llash.",
        points: [
          "Cheklov — MB darajasidagi qoida: ilovada xato bo'lsa ham noto'g'ri ma'lumot saqlanmaydi.",
          "PRIMARY KEY — yagona va bo'sh bo'lmagan; NOT NULL — bo'sh qoldirib bo'lmaydi; UNIQUE — takrorlanmaydi (email, login).",
          "CHECK (narx >= 0), CHECK (yosh BETWEEN 6 AND 18) — shart; DEFAULT — qiymat berilmasa.",
          "FOREIGN KEY (muallif_id) REFERENCES mualliflar(id) — mavjud bo'lmagan muallifga havola qilib bo'lmaydi.",
          "ON DELETE CASCADE (ota o'chsa bolalari ham), ON DELETE SET NULL, RESTRICT (o'chirishni taqiqlash).",
          "Mavjud jadvalga qo'shish: ALTER TABLE kitoblar ADD CONSTRAINT narx_musbat CHECK (narx >= 0);",
        ],
        example: `CREATE TABLE oquvchilar (
    id      SERIAL PRIMARY KEY,
    ism     VARCHAR(60) NOT NULL,
    email   VARCHAR(120) UNIQUE,
    yosh    SMALLINT CHECK (yosh BETWEEN 6 AND 18)
);
CREATE TABLE ijaralar (
    id          SERIAL PRIMARY KEY,
    oquvchi_id  INTEGER NOT NULL REFERENCES oquvchilar(id) ON DELETE CASCADE,
    kitob_id    INTEGER NOT NULL REFERENCES kitoblar(id),
    olingan     DATE DEFAULT CURRENT_DATE
);`,
        terms: ["constraint", "NOT NULL", "UNIQUE", "CHECK", "DEFAULT", "REFERENCES", "ON DELETE CASCADE"],
        homework: [
          "Kutubxona jadvallariga cheklovlar qo'shing: NOT NULL, UNIQUE, CHECK (narx, yil, yosh) va FOREIGN KEY'lar.",
          "Har bir cheklovni buzadigan INSERT yozib, chiqqan xato xabarini skrinshot qiling.",
          "ijaralar jadvalini yarating va ON DELETE qoidasini tanlab, sababini izohda yozing.",
        ],
        submit: SUBMIT_SQL,
        links: [{ title: "PostgreSQL — cheklovlar", url: "https://www.postgresql.org/docs/current/ddl-constraints.html" }],
        quiz: [
          ["Email takrorlanmasligi uchun cheklov:", "UNIQUE", "NOT NULL", "DEFAULT", "CHECK (email)"],
          ["Ustunni bo'sh qoldirib bo'lmasligi:", "NOT NULL", "UNIQUE", "NULLABLE", "EMPTY NO"],
          ["Narx manfiy bo'lmasligi:", "CHECK (narx >= 0)", "UNIQUE (narx)", "NOT NULL narx", "DEFAULT 0 faqat"],
          ["Ota yozuv o'chsa bog'liq yozuvlar ham o'chishi:", "ON DELETE CASCADE", "ON DELETE RESTRICT", "ON DELETE SET NULL", "DROP CASCADE ALL"],
          ["Tashqi kalit qanday yoziladi?", "REFERENCES jadval(id)", "LINK TO jadval", "FOREIGN jadval.id = ", "CONNECT jadval"],
          ["Cheklovlarning asosiy foydasi:", "Noto'g'ri ma'lumot saqlanishining oldini oladi", "So'rovlarni chiroyliroq ko'rsatadi", "Parollarni foydalanuvchidan yashiradi", "Eski jadvallarni avtomatik o'chiradi"],
        ],
      },
      {
        title: "SQL amaliyoti: «Kutubxona» bazasi bilan to'liq CRUD",
        goal: "loyihalashdan to so'rovlargacha bo'lgan bilimlarni bitta amaliy bazada mustahkamlash.",
        points: [
          "Bosqichlar: jadvallar va cheklovlar → test ma'lumotlari → turli so'rovlar → o'zgartirish va o'chirish.",
          "Bog'langan jadvallardan o'qish (kirish): SELECT k.nomi, m.ism FROM kitoblar k JOIN mualliflar m ON m.id = k.muallif_id;",
          "Hisobotlar uchun oddiy funksiyalar: COUNT(*), MIN, MAX, AVG — keyingi chorakda chuqurroq o'rganamiz.",
          "Skript fayl: barcha so'rovlarni kutubxona.sql ga yozib, \\i kutubxona.sql bilan bir martada bajarish.",
          "Python bilan bog'lanishni oldindan ko'rish: psycopg kutubxonasi orqali bot yoki dastur MB'ga yozadi.",
        ],
        example: `SELECT o.ism, k.nomi, i.olingan
FROM ijaralar i
JOIN oquvchilar o ON o.id = i.oquvchi_id
JOIN kitoblar   k ON k.id = i.kitob_id
ORDER BY i.olingan DESC;

SELECT COUNT(*) AS jami_kitob FROM kitoblar;`,
        terms: ["JOIN", "ON", "COUNT", "skript (.sql)", "\\i", "psycopg"],
        homework: [
          "kutubxona.sql skriptini yozing: jadvallar, cheklovlar, kamida 20 ta yozuv va 10 ta turli so'rov (CRUD'ning har biridan).",
          "JOIN bilan «kim qaysi kitobni olgan» ro'yxatini chiqaring.",
          "Skriptni yangi bazada \\i bilan boshidan oxirigacha xatosiz bajaring.",
        ],
        submit: SUBMIT_SQL,
        links: [PG_DOCS],
        quiz: [
          ["Ikki jadvalni bog'lab o'qish:", "JOIN ... ON ...", "MERGE ... TO ...", "LINK ... WITH ...", "UNION ... BY ..."],
          ["Jadvaldagi qatorlar soni:", "SELECT COUNT(*) FROM t;", "SELECT SUM(*) FROM t;", "SELECT LEN(t);", "COUNT t;"],
          ["psql'da .sql skript faylni bajarish:", "\\i fayl.sql", "\\run fayl.sql", "EXEC fayl.sql", "source.sql"],
          ["FROM kitoblar k — bu yerda k nima?", "Jadval taxallusi", "Ustun nomi", "Agregat funksiya", "Sintaksis xatosi"],
          ["Python'dan PostgreSQL'ga ulanish kutubxonasi:", "psycopg", "aiogram", "turtle", "numpy-sql"],
          ["Eng qimmat kitob narxini topish:", "SELECT MAX(narx) FROM kitoblar;", "SELECT TOP(narx) FROM kitoblar;", "SELECT HIGH(narx) FROM kitoblar;", "SELECT LAST narx IN kitoblar;"],
        ],
      },
      {
        title: "Nazorat ishi: OOP, Telegram bot, Linux va SQL",
        goal: "chorak davomida o'rganilgan mavzular bo'yicha bilim va ko'nikmalarni tekshirish.",
        points: [
          "Nazariy qism: merosxo'rlik, polimorfizm, abstraksiya, aiogram handler va tugmalari, Linux buyruqlari, SQL va cheklovlar.",
          "Amaliy qism: berilgan masala bo'yicha klasslar yozish yoki SQL jadval va so'rovlar tuzish.",
          "Baholash: to'g'rilik, kod tozaligi, izohlar va o'z vaqtida topshirish.",
        ],
        homework: [],
        quiz: [
          ["class B(A): — bu nima?", "B klassi A'dan meros oladi", "A klassi B'dan meros oladi", "Xato yozuv", "Ikki klass birlashadi"],
          ["Abstrakt metod dekoratori:", "@abstractmethod", "@property", "@staticmethod", "@dataclass"],
          ["Aiogram'da /start filtri:", "CommandStart()", "F.photo", "Text()", "StartBot()"],
          ["Inline tugma bosilganda keladigan obyekt:", "CallbackQuery", "Message", "Update.text", "Photo"],
          ["Linux'da faylni bajariladigan qilish:", "chmod +x", "chown +x", "sudo run", "apt +x"],
          ["PostgreSQL'da jadval yaratish:", "CREATE TABLE", "NEW TABLE", "MAKE TABLE", "ADD TABLE"],
          ["Ma'lumot qo'shish:", "INSERT INTO", "SELECT INTO faqat", "PUT INTO", "ADD ROW"],
          ["Takrorlanmas qiymat cheklovi:", "UNIQUE", "NOT NULL", "DEFAULT", "SERIAL"],
          ["WHERE'siz DELETE:", "Barcha qatorlarni o'chiradi", "Hech narsa qilmaydi", "Faqat birinchisini o'chiradi", "Jadvalni qayta yaratadi"],
          ["Tranzaksiyani bekor qilish:", "ROLLBACK", "COMMIT", "BEGIN", "END"],
        ],
      },
    ],
  },
];

export const PY9_Q2_PLAN = buildPlan("py9", "Advanced Back-end (Python): OOP, Telegram bot, Linux, PostgreSQL", TOPICS, 2);
