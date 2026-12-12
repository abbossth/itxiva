import { code, distinct, pick, rint, topic } from "./helpers";

// 9-sinf · Python asoslari (2): satrlar, list/tuple, set/dict, funksiyalar, istisnolar va fayllar.

const WORDS = ["Python", "Dastur", "Algoritm", "Kompyuter", "Xorazm", "Telegram", "Backend", "Matematika", "Informatika", "Funksiya"];
const pyList = (xs: (number | string)[]) => `[${xs.map((x) => (typeof x === "string" ? `'${x}'` : String(x))).join(", ")}]`;

export const strings = topic("py9", "strings", (t, rand) => {
  t.c(1, "s = \"Python\" bo'lsa, s[0] nima?", ["'P'", "'y'", "'n'", "Xato"], "Indekslash 0 dan boshlanadi.", "Birinchi element — 0-indeks.");
  t.c(1, "s = \"Python\" bo'lsa, s[-1] nima?", ["'n'", "'P'", "'o'", "Xato"], "Manfiy indeks oxiridan sanaydi: -1 — oxirgi belgi.");
  t.c(1, "len(\"Salom\") natijasi?", ["5", "4", "6", "Xato"], "len() — belgilar soni.");
  t.c(1, "\"salom\".upper() natijasi?", ["'SALOM'", "'Salom'", "'salom'", "Xato"], "upper() — hamma harfni katta qiladi; lower() — kichik.");
  t.c(1, "\"  salom  \".strip() natijasi?", ["'salom'", "'  salom'", "'salom  '", "'  salom  '"], "strip() boshidagi va oxiridagi bo'sh joylarni olib tashlaydi.");
  t.c(2, "\"a,b,c\".split(\",\") natijasi?", ["['a', 'b', 'c']", "'abc'", "('a', 'b', 'c')", "['a,b,c']"], "split(ajratuvchi) matnni bo'laklarga bo'lib, list qaytaradi.");
  t.c(2, "\"-\".join([\"2026\", \"12\", \"13\"]) natijasi?", ["'2026-12-13'", "['2026-12-13']", "'-2026-12-13'", "'20261213'"], "join — list elementlarini ajratuvchi bilan ulaydi.", "split — bo'ladi, join — ulaydi.");
  t.c(2, "\"banana\".count(\"a\") natijasi?", ["3", "2", "1", "6"], "count() — qism satr necha marta uchrashini sanaydi.");
  t.c(2, "\"banana\".find(\"n\") natijasi?", ["2", "3", "1", "-1"], "find() birinchi uchragan joy indeksini qaytaradi: b(0) a(1) n(2).");
  t.c(2, "\"banana\".find(\"z\") natijasi?", ["-1", "0", "Xato (ValueError)", "None"], "find() topmasa -1 qaytaradi. index() esa topmasa ValueError beradi.");
  t.c(2, "\"salom dunyo\".title() natijasi?", ["'Salom Dunyo'", "'Salom dunyo'", "'SALOM DUNYO'", "'salom Dunyo'"], "title() — har so'zning birinchi harfini katta qiladi. capitalize() — faqat butun matnning birinchi harfini.");
  t.c(2, "\"Python\"[1:4] natijasi?", ["'yth'", "'Pyt'", "'ytho'", "'yth' va 'o'"], "Kesim [1:4] — 1, 2, 3-indekslar; 4 kirmaydi.");
  t.c(2, "\"Python\"[::-1] natijasi?", ["'nohtyP'", "'Python'", "'P'", "Xato"], "Qadam -1 — teskari tartib.", "[::-1] — teskari aylantirish.");
  t.c(2, "\"py\" in \"Python\" natijasi?", ["False", "True", "Xato", "-1"], "Katta-kichik harf farqlanadi: \"Py\" bor, \"py\" yo'q.");
  t.c(3, "s = \"salom\"; s[0] = \"S\" bajarilsa nima bo'ladi?", ["TypeError — satr o'zgarmas (immutable)", "s = \"Salom\" bo'ladi", "s = \"S\" bo'ladi", "Hech narsa"], "Satrni joyida o'zgartirib bo'lmaydi. Yangi satr yaratiladi: s = \"S\" + s[1:].");
  t.c(3, "\"abc\" * 0 natijasi?", ["'' (bo'sh satr)", "'abc'", "0", "Xato"], "Satrni 0 ga ko'paytirish bo'sh satr beradi.");
  t.c(3, "f\"{3.14159:.2f}\" natijasi?", ["'3.14'", "'3.1'", "'3.142'", "'3'"], ".2f — verguldan keyin 2 ta raqam (yaxlitlab).");
  t.c(3, "\"Salom\".replace(\"a\", \"o\", 1) natijasi?", ["'Solom'", "'Solom' va 'Salom'", "'Salom'", "'Sooom'"], "Uchinchi argument — nechta almashtirish: faqat birinchi \"a\".");
  t.c(3, "\"a b  c\".split() natijasi?", ["['a', 'b', 'c']", "['a', 'b', '', 'c']", "['a b  c']", "['a', ' ', 'b', ' ', ' ', 'c']"], "Argumentsiz split() har qanday bo'sh joylar ketma-ketligi bo'yicha bo'ladi va bo'sh bo'laklarni tashlaydi.");
  t.c(1, "\"Py\" + \"thon\" natijasi?", ["'Python'", "'Py thon'", "Xato", "'Py+thon'"], "+ satrlarni ulaydi (konkatenatsiya).");
  t.w(1, "Natijani yozing: print(\"salom\".upper())", ["SALOM"], "upper() — katta harflar.");
  t.w(2, "Natijani yozing: print(\"Informatika\"[2:6])", ["form"], "Indekslar 2, 3, 4, 5: f-o-r-m.");
  t.w(2, "Natijani yozing: print(len(\"Xiva shahri\"))", ["11"], "Bo'sh joy ham belgi: 4 + 1 + 6 = 11.");
  t.w(3, "Natijani yozing: print(\"-\".join(\"abc\"))", ["a-b-c"], "Satr ham ketma-ketlik: har bir harf orasiga \"-\" qo'yiladi.");

  const seen = new Set<string>();
  const add = (level: 1 | 2 | 3, expr: string, ans: string, wrongs: string[], why: string, tip?: string) => {
    const prompt = `Natija qanday?\n${code(`s = "${expr.split("|")[0]}"\nprint(${expr.split("|")[1]})`)}`;
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, distinct(ans, wrongs.filter((w) => w !== ans), () => String(rint(rand, 0, 20))), why, tip);
  };
  let guard = 0;
  while (seen.size < 34 && guard++ < 900) {
    const w = pick(rand, WORDS);
    const kind = rint(rand, 0, 6);
    if (kind === 0) {
      const a = rint(rand, 0, w.length - 3), b = rint(rand, a + 2, w.length);
      add(2, `${w}|s[${a}:${b}]`, w.slice(a, b), [w.slice(a, b + 1), w.slice(a + 1, b + 1), w.slice(a - 1 < 0 ? 0 : a - 1, b)], `s[${a}:${b}] — ${a}-indeksdan ${b - 1}-indeksgacha (${b} kirmaydi): "${w.slice(a, b)}".`, "Kesimda oxirgi indeks kirmaydi.");
    } else if (kind === 1) {
      const k = rint(rand, 2, 4);
      add(1, `${w}|s[-${k}:]`, w.slice(-k), [w.slice(0, k), w.slice(-k - 1), w.slice(-k + 1)], `s[-${k}:] — oxirgi ${k} ta belgi: "${w.slice(-k)}".`);
    } else if (kind === 2) {
      const k = rint(rand, 2, 5);
      add(1, `${w}|s[:${k}]`, w.slice(0, k), [w.slice(0, k + 1), w.slice(k), w.slice(1, k + 1)], `s[:${k}] — boshidan ${k} ta belgi (0..${k - 1}): "${w.slice(0, k)}".`);
    } else if (kind === 3) {
      const ev = w.split("").filter((_, i) => i % 2 === 0).join("");
      add(3, `${w}|s[::2]`, ev, [w.split("").filter((_, i) => i % 2 === 1).join(""), w.slice(0, 2), ev.slice(0, -1)], `Qadam 2: 0, 2, 4, … indekslardagi belgilar → "${ev}".`);
    } else if (kind === 4) {
      add(1, `${w}|len(s)`, String(w.length), [String(w.length - 1), String(w.length + 1), String(w.length * 2)], `"${w}" da ${w.length} ta belgi bor.`);
    } else if (kind === 5) {
      const i = rint(rand, 1, w.length - 2);
      add(1, `${w}|s[${i}]`, w[i], [w[i - 1], w[i + 1], w[w.length - 1 - i] === w[i] ? w[0] : w[w.length - 1 - i]], `Indekslar 0 dan boshlanadi: s[${i}] = "${w[i]}".`);
    } else {
      const lower = w.toLowerCase();
      const ch = pick(rand, [...new Set(lower.split(""))]);
      const c = lower.split("").filter((x) => x === ch).length;
      add(2, `${w}|s.lower().count("${ch}")`, String(c), [String(c + 1), String(c - 1 < 0 ? 2 : c - 1 || 3), String(lower.indexOf(ch))], `Kichik harfga o'tkazilgach "${lower}" da "${ch}" ${c} marta uchraydi.`);
    }
  }
});

export const lists = topic("py9", "lists", (t, rand) => {
  t.c(1, "Bo'sh list qanday yaratiladi?", ["[] yoki list()", "{}", "()", "\"\""], "{} — bo'sh dict, () — bo'sh tuple.");
  t.c(1, "List oxiriga element qo'shuvchi metod?", ["append()", "add()", "insert()", "push()"], "append(x) — bitta elementni oxiriga qo'shadi.");
  t.c(1, "a = [10, 20, 30]; a[1] nima?", ["20", "10", "30", "Xato"], "Indeks 0 dan: a[0] = 10, a[1] = 20.");
  t.c(1, "list va tuple ning asosiy farqi?", ["list o'zgaruvchan, tuple o'zgarmas", "tuple tezroq o'zgaradi", "list faqat sonlar uchun", "Farqi yo'q"], "tuple yaratilgach uning elementlarini o'zgartirib bo'lmaydi.");
  t.c(1, "len([3, 5, 7, 9]) natijasi?", ["4", "3", "9", "24"], "len — elementlar soni.");
  t.c(2, "a = [1, 2, 3]; a.insert(0, 9); print(a)", ["[9, 1, 2, 3]", "[1, 2, 3, 9]", "[9, 2, 3]", "[1, 9, 2, 3]"], "insert(i, x) — x ni i-o'ringa qo'yadi, qolganlari suriladi.");
  t.c(2, "a = [1, 2, 3]; x = a.pop(); print(x, a)", ["3 [1, 2]", "1 [2, 3]", "3 [1, 2, 3]", "None [1, 2]"], "pop() oxirgi elementni olib tashlaydi va QAYTARADI.");
  t.c(2, "a = [5, 3, 5, 1]; a.remove(5); print(a)", ["[3, 5, 1]", "[3, 1]", "[5, 3, 1]", "Xato"], "remove(x) faqat BIRINCHI uchragan x ni o'chiradi.");
  t.c(2, "a = [1, 2]; a.append([3, 4]); print(a)", ["[1, 2, [3, 4]]", "[1, 2, 3, 4]", "[3, 4, 1, 2]", "Xato"], "append listni bitta element sifatida qo'shadi. Elementlarini qo'shish uchun extend().", "append — bitta quti, extend — qutining ichidagilar.");
  t.c(2, "a = [1, 2]; a.extend([3, 4]); print(a)", ["[1, 2, 3, 4]", "[1, 2, [3, 4]]", "[3, 4]", "Xato"], "extend() har bir elementni alohida qo'shadi.");
  t.c(2, "sorted([3, 1, 2], reverse=True) natijasi?", ["[3, 2, 1]", "[1, 2, 3]", "[2, 1, 3]", "None"], "reverse=True — kamayish tartibida.");
  t.c(2, "Bitta elementli tuple to'g'ri yozilishi?", ["(5,)", "(5)", "[5]", "tuple 5"], "(5) — bu shunchaki 5 soni (qavs ichida). Vergul tuple yaratadi.");
  t.c(2, "[x * 2 for x in range(4)] natijasi?", ["[0, 2, 4, 6]", "[2, 4, 6, 8]", "[0, 1, 2, 3]", "[0, 2, 4, 6, 8]"], "range(4) = 0, 1, 2, 3; har biri 2 ga ko'paytiriladi.");
  t.c(3, "a = [3, 1, 2]; print(a.sort())", ["None", "[1, 2, 3]", "[3, 1, 2]", "Xato"], "sort() listni JOYIDA tartiblaydi va None qaytaradi. Yangi list kerak bo'lsa — sorted(a).", "sort() → None, sorted() → yangi list.");
  t.c(3, "a = [1, 2, 3]; b = a; b.append(4); print(a)", ["[1, 2, 3, 4]", "[1, 2, 3]", "[4]", "Xato"], "b = a nusxa emas — ikkalasi BITTA listga ishora qiladi. Nusxa: b = a.copy() yoki a[:].");
  t.c(3, "t = (1, 2, 3); t[0] = 10 nima beradi?", ["TypeError", "(10, 2, 3)", "(1, 2, 3, 10)", "None"], "tuple o'zgarmas — element qiymatini o'zgartirib bo'lmaydi.");
  t.c(3, "[x for x in range(10) if x % 3 == 0] natijasi?", ["[0, 3, 6, 9]", "[3, 6, 9]", "[0, 3, 6]", "[1, 4, 7]"], "Shartli comprehension: faqat 3 ga bo'linadiganlar.");
  t.c(3, "a, b = 1, 2; a, b = b, a; print(a, b)", ["2 1", "1 2", "2 2", "Xato"], "Python'da tuple orqali qiymatlarni bir qatorda almashtirish mumkin.");
  t.c(2, "[1, 2] * 2 natijasi?", ["[1, 2, 1, 2]", "[2, 4]", "[1, 2, 2]", "Xato"], "List × son — takrorlash (satrdagi kabi).");
  t.w(1, "Natijani yozing: print([4, 8, 15][-1])", ["15"], "-1 — oxirgi element.");
  t.w(2, "Natijani yozing: print(sum([2, 4, 6]) / len([2, 4, 6]))", ["4.0"], "12 / 3 = 4.0 (/ — float).");
  t.w(2, "Natijani yozing: print(max([7, 21, 3]))", ["21"], "max — eng katta element.");
  t.w(3, "Natijani yozing: print(type((5)).__name__)", ["int"], "(5) — tuple emas, oddiy son. Tuple uchun (5,) kerak.");

  const seen = new Set<string>();
  const add = (level: 1 | 2 | 3, src: string, ans: string, wrongs: string[], why: string, tip?: string) => {
    const prompt = `Natija qanday?\n${code(src)}`;
    if (seen.has(prompt)) return;
    seen.add(prompt);
    t.c(level, prompt, distinct(ans, wrongs, () => pyList([rint(rand, 0, 9), rint(rand, 0, 9)])), why, tip);
  };
  let guard = 0;
  while (seen.size < 32 && guard++ < 900) {
    const kind = rint(rand, 0, 5);
    const n = rint(rand, 3, 6);
    const xs = Array.from({ length: n }, () => rint(rand, 1, 20));
    if (kind === 0) {
      const v = rint(rand, 21, 40);
      add(1, `a = ${pyList(xs)}\na.append(${v})\nprint(a)`, pyList([...xs, v]), [pyList([v, ...xs]), pyList(xs), pyList([...xs.slice(0, -1), v])], `append(${v}) elementni oxiriga qo'shadi.`);
    } else if (kind === 1) {
      add(1, `a = ${pyList(xs)}\nprint(sum(a), len(a))`, `${xs.reduce((s, x) => s + x, 0)} ${n}`, [`${xs.reduce((s, x) => s + x, 0)} ${n - 1}`, `${Math.max(...xs)} ${n}`, `${xs.reduce((s, x) => s + x, 0) - xs[0]} ${n}`], `Yig'indi: ${xs.join(" + ")} = ${xs.reduce((s, x) => s + x, 0)}; elementlar soni ${n}.`);
    } else if (kind === 2) {
      const i = rint(rand, 0, n - 2);
      add(2, `a = ${pyList(xs)}\nprint(a[${i}:])`, pyList(xs.slice(i)), [pyList(xs.slice(i + 1)), pyList(xs.slice(0, i)), pyList(xs.slice(i, -1))], `a[${i}:] — ${i}-indeksdan oxirigacha.`);
    } else if (kind === 3) {
      const k = rint(rand, 2, 4);
      add(2, `print([x * ${k} for x in range(${n})])`, pyList(Array.from({ length: n }, (_, i) => i * k)), [pyList(Array.from({ length: n }, (_, i) => (i + 1) * k)), pyList(Array.from({ length: n + 1 }, (_, i) => i * k)), pyList(Array.from({ length: n }, (_, i) => i + k))], `range(${n}) = 0..${n - 1}; har biri ${k} ga ko'paytiriladi.`, "range(n) — 0 dan boshlanadi.");
    } else if (kind === 4) {
      const ys = [...xs];
      const popped = ys.pop()!;
      add(3, `a = ${pyList(xs)}\nx = a.pop()\nprint(x + a[0])`, String(popped + xs[0]), [String(xs[0] + xs[1]), String(popped), String(xs[n - 2] + xs[0])], `pop() oxirgi element ${popped} ni oladi; a[0] = ${xs[0]}; ${popped} + ${xs[0]} = ${popped + xs[0]}.`);
    } else {
      const sorted = [...xs].sort((a, b) => a - b);
      add(2, `a = ${pyList(xs)}\na.sort()\nprint(a[0], a[-1])`, `${sorted[0]} ${sorted[n - 1]}`, [`${xs[0]} ${xs[n - 1]}`, `${sorted[n - 1]} ${sorted[0]}`, `${sorted[1]} ${sorted[n - 2]}`], `Tartiblangach: ${pyList(sorted)} — birinchisi eng kichik, oxirgisi eng katta.`);
    }
  }
});

export const setdict = topic("py9", "setdict", (t, rand) => {
  t.c(1, "{1, 2, 2, 3} natijasi?", ["{1, 2, 3}", "{1, 2, 2, 3}", "[1, 2, 3]", "Xato"], "set takrorlanuvchi elementlarni saqlamaydi.", "set — faqat noyob elementlar.");
  t.c(1, "Bo'sh set qanday yaratiladi?", ["set()", "{}", "[]", "()"], "{} — bo'sh DICT. Bo'sh set faqat set() bilan.");
  t.c(1, "Dict qanday tuzilmada ma'lumot saqlaydi?", ["Kalit: qiymat juftliklarida", "Faqat qiymatlar ro'yxatida", "Tartiblangan raqamlar", "Faqat matnlar"], "{\"ism\": \"Ali\", \"yosh\": 15}.");
  t.c(1, "d = {\"a\": 1, \"b\": 2}; d[\"b\"] nima?", ["2", "1", "'b'", "Xato"], "Kalit bo'yicha qiymat olinadi.");
  t.c(2, "d = {\"a\": 1}; d[\"c\"] nima beradi?", ["KeyError", "None", "0", "''"], "Yo'q kalitga [] bilan murojaat — KeyError. Xavfsiz usul: d.get(\"c\").");
  t.c(2, "d = {\"a\": 1}; d.get(\"c\", 0) nima?", ["0", "None", "KeyError", "1"], "get(kalit, standart) — kalit bo'lmasa standart qiymat qaytadi.");
  t.c(2, "{1, 2, 3} & {2, 3, 4} natijasi?", ["{2, 3}", "{1, 2, 3, 4}", "{1, 4}", "{1}"], "& — kesishma (ikkalasida ham bor).");
  t.c(2, "{1, 2, 3} | {3, 4} natijasi?", ["{1, 2, 3, 4}", "{3}", "{1, 2}", "{1, 2, 3, 3, 4}"], "| — birlashma.");
  t.c(2, "{1, 2, 3} - {2} natijasi?", ["{1, 3}", "{2}", "{1, 2, 3}", "Xato"], "- — ayirma: birinchisida bor, ikkinchisida yo'q.");
  t.c(2, "len(set(\"kitob\")) va len(set(\"aaaa\")) natijalari?", ["5 va 1", "5 va 4", "1 va 1", "5 va 0"], "set(\"aaaa\") = {'a'} — bitta noyob harf.");
  t.c(2, "d = {\"a\": 1}; d[\"a\"] = 5; print(d)", ["{'a': 5}", "{'a': 1, 'a': 5}", "{'a': 1}", "Xato"], "Mavjud kalitga yozish uning qiymatini yangilaydi; kalit takrorlanmaydi.");
  t.c(2, "\"a\" in {\"a\": 1, \"b\": 2} natijasi?", ["True", "False", "1", "Xato"], "in dict'da KALITLAR orasidan qidiradi.");
  t.c(3, "1 in {\"a\": 1, \"b\": 2} natijasi?", ["False", "True", "Xato", "None"], "1 — qiymat, kalit emas. Qiymatlardan qidirish: 1 in d.values().");
  t.c(3, "{\"a\": 1, \"a\": 2} natijasi?", ["{'a': 2}", "{'a': 1}", "{'a': 1, 'a': 2}", "Xato"], "Takror kalitda oxirgi qiymat qoladi.");
  t.c(3, "Qaysi biri dict kaliti bo'la OLMAYDI?", ["[1, 2] (list)", "\"ism\"", "42", "(1, 2) (tuple)"], "Kalit o'zgarmas (hashable) bo'lishi kerak. list o'zgaruvchan — TypeError.");
  t.c(3, "{x: x * x for x in range(3)} natijasi?", ["{0: 0, 1: 1, 2: 4}", "{1: 1, 2: 4, 3: 9}", "[0, 1, 4]", "{0, 1, 4}"], "Dict comprehension: kalit — x, qiymat — x².");
  t.c(3, "s = {1, 2}; s.remove(5) va s.discard(5) farqi?", ["remove KeyError beradi, discard jim o'tadi", "Ikkalasi ham xato beradi", "Ikkalasi ham jim o'tadi", "discard xato beradi"], "Element bo'lmasa: remove → KeyError, discard → hech narsa.");
  t.c(2, "d.items() nima qaytaradi?", ["(kalit, qiymat) juftliklari", "Faqat kalitlar", "Faqat qiymatlar", "Elementlar soni"], "for k, v in d.items(): — eng ko'p ishlatiladigan usul.");
  t.c(3, "{1, 2, 3} ^ {2, 3, 4} natijasi?", ["{1, 4}", "{2, 3}", "{1, 2, 3, 4}", "{}"], "^ — simmetrik ayirma: faqat bittasida bor elementlar.");
  t.c(2, "d = {\"x\": 10}; print(d.pop(\"x\"), d)", ["10 {}", "x {}", "10 {'x': 10}", "None {}"], "pop(kalit) qiymatni qaytaradi va juftlikni o'chiradi.");
  t.w(1, "Natijani yozing: print(len({\"a\": 1, \"b\": 2, \"c\": 3}))", ["3"], "Juftliklar soni — 3.");
  t.w(2, "Natijani yozing: print(sorted({3, 1, 3, 2}))", ["[1, 2, 3]"], "set takrorlarni olib tashlaydi, sorted — tartiblangan list.");
  t.w(2, "Natijani yozing: d = {\"a\": 1}; print(d.get(\"b\"))", ["None"], "Kalit yo'q va standart berilmagan — None.");
  t.w(3, "Natijani yozing: print(len({1, 2} | {2, 3} | {3, 4}))", ["4"], "Birlashma {1, 2, 3, 4} — 4 ta element.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 14 && guard++ < 400) {
    const a = Array.from({ length: rint(rand, 3, 5) }, () => rint(rand, 1, 9));
    const b = Array.from({ length: rint(rand, 3, 5) }, () => rint(rand, 1, 9));
    const A = [...new Set(a)].sort((x, y) => x - y), B = [...new Set(b)].sort((x, y) => x - y);
    const op = pick(rand, ["&", "|", "-"] as const);
    const R = op === "&" ? A.filter((x) => B.includes(x)) : op === "|" ? [...new Set([...A, ...B])].sort((x, y) => x - y) : A.filter((x) => !B.includes(x));
    const prompt = `Natija qanday?\n${code(`a = {${a.join(", ")}}\nb = {${b.join(", ")}}\nprint(sorted(a ${op} b))`)}`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    const other = (o: string) => (o === "&" ? A.filter((x) => B.includes(x)) : o === "|" ? [...new Set([...A, ...B])].sort((x, y) => x - y) : A.filter((x) => !B.includes(x)));
    const wrongs = ["&", "|", "-"].filter((o) => o !== op).map((o) => pyList(other(o)));
    t.c(2, prompt, distinct(pyList(R), [...wrongs, pyList(B.filter((x) => !A.includes(x)))], () => pyList([rint(rand, 1, 9)])), `a = {${A.join(", ")}}, b = {${B.join(", ")}} (takrorlar olib tashlanadi). ${op === "&" ? "& — ikkalasida ham bor" : op === "|" ? "| — hammasi birga" : "- — a da bor, b da yo'q"}: ${pyList(R)}.`, "& — kesishma, | — birlashma, - — ayirma.");
  }
});

export const functions = topic("py9", "functions", (t, rand) => {
  t.c(1, "Python'da funksiya qaysi kalit so'z bilan e'lon qilinadi?", ["def", "function", "func", "fn"], "def nom(parametrlar): ...");
  t.c(1, "DRY tamoyili nimani anglatadi?", ["Don't Repeat Yourself — kodni takrorlamang", "Do Run Yourself", "Data Read Yes", "Dasturni yozmang"], "Takrorlanadigan kod funksiyaga chiqariladi — xatoni bitta joyda tuzatasiz.");
  t.c(1, "Funksiyadan natija qaytaruvchi kalit so'z?", ["return", "print", "yield", "output"], "return natijani chaqirgan joyga qaytaradi va funksiyani tugatadi.");
  t.c(1, "return yozilmagan funksiya nima qaytaradi?", ["None", "0", "''", "Xato"], "Python avtomatik None qaytaradi.");
  t.c(2, "Parametr bilan argumentning farqi?", ["Parametr — ta'rifdagi nom, argument — chaqirishda beriladigan qiymat", "Farqi yo'q", "Argument — ta'rifda, parametr — chaqiruvda", "Parametr faqat son bo'ladi"], "def f(x): — x parametr; f(5) — 5 argument.");
  t.c(2, "Natija qanday?\n" + code(`def salom(ism="Mehmon"):\n    return "Salom, " + ism\n\nprint(salom())`), ["Salom, Mehmon", "Salom, ", "Xato", "None"], "Argument berilmasa, default qiymat ishlatiladi.");
  t.c(2, "Natija qanday?\n" + code(`def f(a, b):\n    return a - b\n\nprint(f(b=2, a=10))`), ["8", "-8", "Xato", "12"], "Nomlangan argumentlarda tartib muhim emas: a = 10, b = 2.");
  t.c(2, "Natija qanday?\n" + code(`def f(x):\n    print(x * 2)\n\nnatija = f(3)\nprint(natija)`), ["6\nNone", "6\n6", "None", "6"], "f print qiladi, lekin return qilmaydi — natija None.", "print ≠ return!");
  t.c(2, "kv = lambda x: x ** 2; print(kv(5)) natijasi?", ["25", "10", "x ** 2", "Xato"], "lambda — qisqa, nomsiz funksiya.");
  t.c(2, "*args parametri funksiya ichida qanday tur bo'ladi?", ["tuple", "list", "dict", "set"], "*args — istalgan sondagi pozitsion argumentlar tuple'i.");
  t.c(2, "**kwargs parametri funksiya ichida qanday tur bo'ladi?", ["dict", "tuple", "list", "str"], "**kwargs — nomlangan argumentlar lug'ati.");
  t.c(3, "Natija qanday?\n" + code(`def f(*args):\n    return sum(args)\n\nprint(f(1, 2, 3, 4))`), ["10", "(1, 2, 3, 4)", "Xato", "4"], "args = (1, 2, 3, 4), yig'indisi 10.");
  t.c(3, "Natija qanday?\n" + code(`x = 5\ndef f():\n    x = 10\n\nf()\nprint(x)`), ["5", "10", "Xato", "None"], "Funksiya ichidagi x — lokal, global x ni o'zgartirmaydi. O'zgartirish uchun global x kerak.");
  t.c(3, "Natija qanday?\n" + code(`def f():\n    return 1\n    print("salom")\n\nprint(f())`), ["1", "salom\n1", "salom", "None"], "return dan keyingi kod bajarilmaydi.");
  t.c(3, "Natija qanday?\n" + code(`def bo_lish(a, b):\n    return a // b, a % b\n\nq, r = bo_lish(17, 5)\nprint(q, r)`), ["3 2", "(3, 2)", "2 3", "Xato"], "Funksiya bir nechta qiymatni tuple qilib qaytaradi; ular q va r ga ochiladi.");
  t.c(3, "Natija qanday?\n" + code(`def f(n):\n    if n == 0:\n        return 1\n    return n * f(n - 1)\n\nprint(f(4))`), ["24", "10", "4", "Xato"], "Rekursiya: 4 × 3 × 2 × 1 × 1 = 24 (faktorial).");
  t.c(3, "Natija qanday?\n" + code(`sonlar = [3, 1, 2]\nprint(list(map(lambda x: x * 10, sonlar)))`), ["[30, 10, 20]", "[10, 20, 30]", "[3, 1, 2]", "60"], "map funksiyani har bir elementga qo'llaydi; tartib saqlanadi.");
  t.c(1, "Funksiyani chaqirish qaysi?", ["hisobla()", "def hisobla", "call hisobla", "hisobla"], "Qavs bilan chaqiriladi. Qavssiz nom — funksiya obyektining o'zi.");
  t.w(1, "Funksiya e'lon qilish kalit so'zini yozing.", ["def"], "def — define (aniqlash).");
  t.w(2, "Natijani yozing:\n" + code(`def f(a, b=3):\n    return a * b\nprint(f(4))`), ["12"], "b berilmagan — default 3: 4 × 3 = 12.");
  t.w(2, "Natijani yozing:\n" + code(`f = lambda a, b: a + b\nprint(f("Py", "thon"))`), ["Python"], "Matnlar ulanadi.");
  t.w(3, "Natijani yozing:\n" + code(`def f(x):\n    x.append(1)\na = []\nf(a)\nf(a)\nprint(a)`), ["[1, 1]"], "List funksiyaga havola sifatida uzatiladi — o'zgarishlar tashqarida ham ko'rinadi.");

  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 16 && guard++ < 500) {
    const k = rint(rand, 2, 5), c = rint(rand, 1, 9), a = rint(rand, 1, 12);
    const kind = rint(rand, 0, 2);
    let prompt: string, ans: number, wrongs: number[], why: string;
    if (kind === 0) {
      prompt = `Natija qanday?\n${code(`def f(x, y=${k}):\n    return x * y + ${c}\n\nprint(f(${a}))`)}`;
      ans = a * k + c;
      wrongs = [a * (k + c), a + k + c, a * k];
      why = `y berilmagan, default ${k}: ${a} × ${k} + ${c} = ${ans}.`;
    } else if (kind === 1) {
      const b = rint(rand, 2, 9);
      prompt = `Natija qanday?\n${code(`def f(x, y=${k}):\n    return x * y + ${c}\n\nprint(f(${a}, ${b}))`)}`;
      ans = a * b + c;
      wrongs = [a * k + c, a * (b + c), a + b + c];
      why = `y = ${b} berildi (default ${k} ishlatilmaydi): ${a} × ${b} + ${c} = ${ans}.`;
    } else {
      prompt = `Natija qanday?\n${code(`g = lambda n: n * ${k} - ${c}\nprint(g(g(${a})))`)}`;
      const g = (n: number) => n * k - c;
      ans = g(g(a));
      wrongs = [g(a), g(a) * 2, a * k * k];
      why = `Ichkisi: g(${a}) = ${g(a)}; tashqisi: g(${g(a)}) = ${ans}.`;
    }
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    t.c(2, prompt, distinct(String(ans), wrongs.map(String), () => String(ans + rint(rand, 1, 9))), why);
  }
});

export const errors = topic("py9", "errors", (t) => {
  t.c(1, "Xatolarni ushlash uchun qaysi tuzilma ishlatiladi?", ["try / except", "if / else", "for / in", "def / return"], "try ichidagi kod xato bersa, except bloki ishlaydi va dastur to'xtab qolmaydi.");
  t.c(1, "10 / 0 qaysi xatoni beradi?", ["ZeroDivisionError", "ValueError", "TypeError", "IndexError"], "Nolga bo'lish — ZeroDivisionError.");
  t.c(1, "int(\"abc\") qaysi xatoni beradi?", ["ValueError", "TypeError", "NameError", "KeyError"], "Turi to'g'ri (str), lekin qiymat songa aylanmaydi — ValueError.");
  t.c(1, "\"5\" + 5 qaysi xatoni beradi?", ["TypeError", "ValueError", "SyntaxError", "ZeroDivisionError"], "str va int ni qo'shib bo'lmaydi — tur mos emas.");
  t.c(1, "Ro'yxatda yo'q indeksga murojaat ([1, 2][5]) qaysi xato?", ["IndexError", "KeyError", "ValueError", "NameError"], "Indeks chegaradan tashqarida — IndexError.");
  t.c(2, "E'lon qilinmagan o'zgaruvchidan foydalanish qaysi xato?", ["NameError", "TypeError", "ValueError", "IndexError"], "print(ism) — ism hali yaratilmagan bo'lsa NameError.");
  t.c(2, "finally bloki qachon bajariladi?", ["Har doim — xato bo'lsa ham, bo'lmasa ham", "Faqat xato bo'lganda", "Faqat xato bo'lmaganda", "Hech qachon"], "finally — resurslarni yopish (fayl, ulanish) uchun.");
  t.c(2, "try ... except ... else dagi else qachon ishlaydi?", ["try da xato bo'lmasa", "Har doim", "Xato bo'lganda", "finally dan keyin"], "else — muvaffaqiyatli holat uchun.");
  t.c(2, "Xatoni o'zimiz chiqarish uchun qaysi kalit so'z?", ["raise", "throw", "error", "except"], "raise ValueError(\"Yosh manfiy bo'lmaydi\").");
  t.c(2, "Natija qanday?\n" + code(`try:\n    x = int("12a")\nexcept ValueError:\n    print("Xato son")\nelse:\n    print("OK")\nfinally:\n    print("Tamom")`), ["Xato son\nTamom", "OK\nTamom", "Xato son", "Tamom"], "int(\"12a\") ValueError beradi → except; else o'tkazib yuboriladi; finally har doim.");
  t.c(2, "Faylni o'qish uchun ochish rejimi?", ["\"r\"", "\"w\"", "\"a\"", "\"x\""], "\"r\" — read (standart rejim).");
  t.c(2, "\"w\" rejimida mavjud faylni ochsak nima bo'ladi?", ["Eski mazmuni o'chib, fayl bo'sh holda yoziladi", "Oxiriga qo'shiladi", "Xato beradi", "Faqat o'qiladi"], "\"w\" faylni tozalaydi. Oxiriga qo'shish uchun \"a\" (append).", "w — qaytadan yoz, a — oxiriga qo'sh.");
  t.c(2, "with open(\"f.txt\") as f: dan foydalanishning afzalligi?", ["Blokdan chiqqanda fayl avtomatik yopiladi", "Fayl tezroq o'qiladi", "Fayl o'chiriladi", "Fayl shifrlanadi"], "with — xato bo'lsa ham faylni to'g'ri yopadi (f.close() shart emas).");
  t.c(3, "Mavjud bo'lmagan faylni \"r\" rejimida ochish qaysi xato?", ["FileNotFoundError", "IOError emas, ValueError", "KeyError", "Fayl avtomatik yaratiladi"], "O'qish uchun fayl bo'lishi shart. \"w\" va \"a\" rejimlari esa yo'q faylni yaratadi.");
  t.c(3, "f.readlines() nima qaytaradi?", ["Qatorlar ro'yxatini (list)", "Bitta qatorni", "Butun matnni bitta satr qilib", "Qatorlar sonini"], "read() — butun matn (str), readline() — bitta qator, readlines() — list.");
  t.c(3, "Natija qanday?\n" + code(`def f():\n    try:\n        return "try"\n    finally:\n        print("finally")\n\nprint(f())`), ["finally\ntry", "try\nfinally", "try", "finally"], "return bo'lsa ham finally avval bajariladi, keyin qiymat qaytadi.");
  t.c(3, "Bir nechta xatoni bitta except da ushlash to'g'ri yozilishi?", ["except (ValueError, TypeError):", "except ValueError, TypeError:", "except ValueError or TypeError:", "except [ValueError, TypeError]:"], "Xato turlari tuple ichida beriladi.");
  t.c(3, "\"x\" rejimi nima qiladi?", ["Faqat yangi fayl yaratadi; fayl mavjud bo'lsa FileExistsError", "Faylni o'chiradi", "Faylni o'qiydi", "Oxiriga qo'shadi"], "\"x\" — exclusive creation: tasodifan eski faylni o'chirib yubormaslik uchun.");
  t.c(2, "except Exception as e: dagi e nima?", ["Yuz bergan xato obyekti (uning xabarini ko'rish mumkin)", "Fayl nomi", "Xato raqami", "Funksiya"], "print(e) — xato matnini chiqaradi.");
  t.c(3, "{\"a\": 1}[\"b\"] qaysi xatoni beradi?", ["KeyError", "IndexError", "ValueError", "NameError"], "Dict'da yo'q kalit — KeyError.");
  t.w(1, "Nolga bo'lishda chiqadigan xato nomini yozing.", ["ZeroDivisionError"], "ZeroDivisionError.");
  t.w(2, "Faylning oxiriga yozish rejimi harfini yozing.", ["a", "\"a\"", "'a'"], "\"a\" — append.");
  t.w(2, "Xato bo'lsa ham, bo'lmasa ham doim bajariladigan blok nomi?", ["finally"], "finally — har doim.");
  t.w(3, "int(\"salom\") qanday xato beradi? (nomini yozing)", ["ValueError"], "Qiymat songa aylanmaydi — ValueError.");
});
