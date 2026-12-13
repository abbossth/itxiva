import { pairQuestions, rint, sample, topic, type Pair } from "./helpers";
import { out, outW, pyList } from "./py-helpers";

// 9-sinf · Python (qo'shimcha, 2): satrlar, list/tuple, set/dict, funksiyalar. Javoblar Python'da tekshirilgan.

const pySlice = (s: string, a?: number, b?: number, st = 1): string => {
  const n = s.length;
  const norm = (x: number | undefined, def: number) => (x === undefined ? def : x < 0 ? Math.max(n + x, st > 0 ? 0 : -1) : Math.min(x, st > 0 ? n : n - 1));
  const out: string[] = [];
  if (st > 0) for (let i = norm(a, 0); i < norm(b, n); i += st) out.push(s[i]);
  else for (let i = norm(a, n - 1); i > norm(b, -1); i += st) out.push(s[i]);
  return out.join("");
};

const STR_METHODS: Pair[] = [
  { a: "upper()", b: "barcha harflarni katta qiladi" },
  { a: "lower()", b: "barcha harflarni kichik qiladi" },
  { a: "title()", b: "har bir so'zning bosh harfini katta qiladi" },
  { a: "strip()", b: "boshidagi va oxiridagi bo'sh joylarni olib tashlaydi" },
  { a: "split()", b: "satrni bo'laklarga ajratib, ro'yxat qaytaradi" },
  { a: "join()", b: "ro'yxat elementlarini bitta satrga ulaydi" },
  { a: "replace()", b: "bir qismni boshqasiga almashtiradi" },
  { a: "find()", b: "qism-satr indeksini qaytaradi (topilmasa −1)" },
  { a: "count()", b: "qism-satr necha marta uchrashini sanaydi" },
  { a: "startswith()", b: "satr berilgan qism bilan boshlanadimi — True/False" },
  { a: "isdigit()", b: "satr faqat raqamlardan iboratmi — True/False" },
];

export const stringsMore = topic("py9", "strings", (t, rand) => {
  pairQuestions(t, rand, STR_METHODS, { fwd: (p) => `Satr metodi ${p.a} nima qiladi?`, back: (p) => `Qaysi satr metodi ${p.b}?`, levels: [1, 2] });
  // Kesish (slicing)
  const words = ["Toshkent", "Samarqand", "dasturlash", "Python", "Xorazm", "algoritm"];
  const slices: [number | undefined, number | undefined, number][] = [[1, 4, 1], [undefined, 3, 1], [-3, undefined, 1], [undefined, undefined, -1], [undefined, undefined, 2], [2, -2, 1]];
  for (const w of words) {
    for (const [a, b, st] of sample(rand, slices, 3)) {
      const expr = `${a ?? ""}:${b ?? ""}${st !== 1 ? `:${st}` : ""}`;
      const ans = pySlice(w, a, b, st);
      const wr = [pySlice(w, a === undefined ? undefined : a + 1, b === undefined ? undefined : b + 1, st), pySlice(w, a, b === undefined ? undefined : b - 1, st), w.slice(0, ans.length + 1)];
      out(t, rand, st !== 1 || (a ?? 0) < 0 || (b ?? 0) < 0 ? 3 : 2, `s = "${w}"\nprint(s[${expr}])`, ans, wr, st === -1 ? `[::-1] satrni teskari o'giradi: ${ans}.` : st === 2 ? `[::2] — 0-dan boshlab har ikkinchi belgi: ${ans}.` : `s[${expr}] — ${a === undefined ? "boshidan" : `${a}-indeksdan`} ${b === undefined ? "oxirigacha" : `${b}-indeksgacha (u kirmaydi)`}: ${ans}.`, "Kesishda oxirgi indeks kirmaydi; manfiy indeks oxiridan sanaladi.");
    }
  }
  // Metodlar natijasi
  const ms: [string, string, string[], string][] = [
    [`"salom dunyo".title()`, "Salom Dunyo", ["SALOM DUNYO", "Salom dunyo", "salom Dunyo"], "title() har bir so'z bosh harfini katta qiladi."],
    [`"  ok  ".strip() + "!"`, "ok!", ["ok !", "ok", "_ok_!"], "strip() ikki chetdagi bo'sh joylarni olib tashlaydi: \"ok\" + \"!\" = \"ok!\"."],
    [`"a-b-c".split("-")`, "['a', 'b', 'c']", ["['a-b-c']", "a b c", "['a', '-', 'b', '-', 'c']"], "split(\"-\") — «-» bo'yicha bo'laklaydi va ro'yxat qaytaradi."],
    [`"-".join(["21", "03", "2026"])`, "21-03-2026", ["['21', '03', '2026']", "21 03 2026", "-21-03-2026"], "join elementlar orasiga «-» qo'yib ulaydi."],
    [`"banan".count("a")`, "2", ["1", "3", "0"], "«banan» da «a» 2 marta uchraydi."],
    [`"banan".find("n")`, "2", ["3", "1", "-1"], "Birinchi «n» indeksi: b(0) a(1) n(2)."],
    [`"banan".find("x")`, "-1", ["0", "None", "ValueError"], "find() topilmasa −1 qaytaradi (xato bermaydi)."],
    [`"kitob".replace("k", "K")`, "Kitob", ["kitob", "KitoB", "K"], "replace birinchi argumentni ikkinchisiga almashtiradi."],
    [`"2026".isdigit()`, "True", ["False", "2026", "None"], "Barcha belgilar raqam — True."],
    [`"20 26".isdigit()`, "False", ["True", "2026", "None"], "Bo'sh joy raqam emas — False."],
    [`"Python".startswith("Py")`, "True", ["False", "Py", "0"], "«Python» «Py» bilan boshlanadi."],
    [`len("Salom, dunyo!")`, "13", ["12", "11", "14"], "Vergul, bo'sh joy va undov ham belgi: 13 ta."],
    [`"ab" * 3 + "c"`, "abababc", ["abcabcabc", "ab3c", "ababab c"], "Avval * (takrorlash), keyin + (ulash)."],
    [`"Salom"[-1]`, "m", ["S", "o", "IndexError"], "−1 — oxirgi belgi."],
    [`"Salom"[10]`, "IndexError", ["m", "''", "None"], "5 ta belgili satrda 10-indeks yo'q — IndexError."],
    [`"Olma" < "anor"`, "True", ["False", "TypeError", "None"], "Satrlar kod bo'yicha solishtiriladi: katta «O» (79) kichik «a» (97) dan kichik."],
    [`"abc".upper().lower()`, "abc", ["ABC", "Abc", "aBC"], "upper() → «ABC», keyin lower() → «abc»."],
    [`"o'quvchi".capitalize()`, "O'quvchi", ["O'Quvchi", "O'QUVCHI", "o'quvchi"], "capitalize() faqat birinchi belgini katta qiladi."],
  ];
  for (const [e, a, w, why] of ms) out(t, rand, a === "IndexError" || e.includes("<") ? 3 : 2, `print(${e})`, a, w, why);
  // Sikl bilan satr
  for (const w of ["kitob", "maktab", "olimpiada"]) {
    const unli = [...w].filter((ch) => "aeiou".includes(ch)).length;
    out(t, rand, 3, `s = "${w}"\nc = 0\nfor ch in s:\n    if ch in "aeiou":\n        c += 1\nprint(c)`, String(unli), [String(w.length - unli), String(w.length), String(unli + 1)], `«${w}» dagi unlilar (a, e, i, o, u): ${[...w].filter((ch) => "aeiou".includes(ch)).join(", ")} — ${unli} ta.`);
  }
  for (const w of ["abc", "kun", "Ali"]) {
    outW(t, 3, `s = "${w}"\nr = ""\nfor ch in s:\n    r = ch + r\nprint(r)`, [...w].reverse().join(""), `Har belgi natijaning BOSHIGA qo'shiladi, shuning uchun satr teskari bo'ladi: ${[...w].reverse().join("")}.`);
  }
  t.w(2, "Satr uzunligini qaytaruvchi funksiya nomi.", ["len", "len()"], "len(\"salom\") → 5.");
});

export const listsMore = topic("py9", "lists", (t, rand) => {
  const ops: [string, string, string[], string][] = [
    ["a = [1, 2, 3]\na.append(4)\nprint(a)", "[1, 2, 3, 4]", ["[4, 1, 2, 3]", "[1, 2, 3]", "[1, 2, 3, [4]]"], "append() elementni ro'yxat OXIRIGA qo'shadi."],
    ["a = [1, 2, 3]\na.insert(0, 9)\nprint(a)", "[9, 1, 2, 3]", ["[1, 2, 3, 9]", "[9, 2, 3]", "[0, 9, 1, 2, 3]"], "insert(0, 9) — 0-o'ringa 9 ni qo'yadi, qolganlar suriladi."],
    ["a = [5, 6, 7]\nx = a.pop()\nprint(x, a)", "7 [5, 6]", ["5 [6, 7]", "7 [5, 6, 7]", "[5, 6] 7"], "pop() oxirgi elementni olib tashlab, uni qaytaradi."],
    ["a = [5, 6, 7]\na.pop(0)\nprint(a)", "[6, 7]", ["[5, 6]", "[5, 7]", "[0, 6, 7]"], "pop(0) — 0-indeksdagi (5) ni olib tashlaydi."],
    ["a = [3, 1, 3, 2]\na.remove(3)\nprint(a)", "[1, 3, 2]", ["[1, 2]", "[3, 1, 2]", "[3, 1, 3]"], "remove(3) — QIYMATI 3 bo'lgan BIRINCHI elementni o'chiradi."],
    ["a = [3, 1, 2]\na.sort()\nprint(a)", "[1, 2, 3]", ["[3, 2, 1]", "[3, 1, 2]", "None"], "sort() ro'yxatning o'zini o'sish tartibida saralaydi."],
    ["a = [3, 1, 2]\nprint(a.sort())", "None", ["[1, 2, 3]", "[3, 1, 2]", "Xato"], "sort() ro'yxatni joyida saralaydi va None qaytaradi. Yangi ro'yxat kerak bo'lsa — sorted(a)."],
    ["a = [3, 1, 2]\nb = sorted(a, reverse=True)\nprint(a, b)", "[3, 1, 2] [3, 2, 1]", ["[3, 2, 1] [3, 2, 1]", "[1, 2, 3] [3, 2, 1]", "[3, 1, 2] [1, 2, 3]"], "sorted() yangi ro'yxat qaytaradi, asl ro'yxat o'zgarmaydi."],
    ["a = [1, 2]\nb = a\nb.append(3)\nprint(a)", "[1, 2, 3]", ["[1, 2]", "[3]", "[1, 2, [3]]"], "b = a — nusxa emas, bitta ro'yxatga ikkinchi nom. b o'zgarsa, a ham o'zgaradi."],
    ["a = [1, 2]\nb = a.copy()\nb.append(3)\nprint(a)", "[1, 2]", ["[1, 2, 3]", "[3]", "None"], "copy() — alohida nusxa; b ning o'zgarishi a ga ta'sir qilmaydi."],
    ["a = [1, 2] + [3]\nprint(a * 2)", "[1, 2, 3, 1, 2, 3]", ["[2, 4, 6]", "[1, 2, 3, 2]", "[[1, 2, 3], [1, 2, 3]]"], "+ ro'yxatlarni ulaydi, * — takrorlaydi (sonlarni ko'paytirmaydi)."],
    ["a = [4, 8, 15, 16]\nprint(a[1:3])", "[8, 15]", ["[8, 15, 16]", "[4, 8, 15]", "[15, 16]"], "[1:3] — 1 va 2 indekslar (3 kirmaydi)."],
    ["a = [4, 8, 15, 16]\nprint(a[-2])", "15", ["8", "16", "IndexError"], "−2 — oxiridan ikkinchisi."],
    ["a = [4, 8, 15, 16]\nprint(a.index(15))", "2", ["15", "3", "1"], "index(15) — 15 ning o'rni: 2."],
    ["a = [2, 4, 6]\nprint(sum(a) / len(a))", "4.0", ["4", "12", "3"], "O'rtacha: 12 / 3 = 4.0 (/ doim float)."],
    ["a = [1, 2, 3]\na[1] = 20\nprint(a)", "[1, 20, 3]", ["[20, 2, 3]", "[1, 2, 20]", "TypeError"], "Ro'yxat o'zgaruvchan (mutable): 1-indeksdagi element almashtirildi."],
    ["t = (1, 2, 3)\nt[0] = 5", "TypeError", ["(5, 2, 3)", "IndexError", "None"], "Tuple o'zgarmas (immutable) — elementni almashtirib bo'lmaydi: TypeError."],
    ["a, b, c = (7, 8, 9)\nprint(b)", "8", ["7", "9", "(7, 8, 9)"], "Tuple ochish (unpacking): a = 7, b = 8, c = 9."],
    ["a, b = 3, 5\na, b = b, a\nprint(a, b)", "5 3", ["3 5", "5 5", "3 3"], "Python'da almashtirish bir qatorda: a, b = b, a."],
    ["a = [1, [2, 3], 4]\nprint(len(a))", "3", ["4", "2", "5"], "Ichki ro'yxat bitta element hisoblanadi: 1, [2, 3], 4 — 3 ta."],
    ["a = [1, [2, 3], 4]\nprint(a[1][0])", "2", ["1", "3", "[2, 3]"], "a[1] — [2, 3]; uning 0-elementi — 2."],
    ["a = [10, 20, 30]\nprint(20 in a, 25 in a)", "True False", ["False True", "True True", "1 0"], "in — element ro'yxatda bormi."],
    ["a = [5, 3, 8]\nprint(max(a) - min(a))", "5", ["8", "3", "11"], "8 − 3 = 5."],
  ];
  for (const [src, a, w, why] of ops) out(t, rand, src.includes("b = a") || src.includes("sort()") || src.includes("t[0]") ? 3 : 2, src, a, w, why, src.includes("b = a") ? "b = a — nusxa emas! Nusxa: a.copy() yoki a[:]" : undefined);
  // List comprehension
  for (const n of [4, 5, 6]) {
    out(t, rand, 3, `print([x * x for x in range(1, ${n + 1})])`, pyList(Array.from({ length: n }, (_, i) => (i + 1) ** 2)), [pyList(Array.from({ length: n }, (_, i) => (i + 1) * 2)), pyList(Array.from({ length: n }, (_, i) => i * i)), pyList(Array.from({ length: n + 1 }, (_, i) => i * i))], `1 dan ${n} gacha har bir sonning kvadrati.`, "[ifoda for x in ...] — list comprehension.");
    const evens = Array.from({ length: 2 * n }, (_, i) => i + 1).filter((x) => x % 2 === 0);
    out(t, rand, 3, `print([x for x in range(1, ${2 * n + 1}) if x % 2 == 0])`, pyList(evens), [pyList(evens.map((x) => x - 1)), pyList(evens.slice(0, -1)), pyList([0, ...evens])], `Faqat juft sonlar (if x % 2 == 0) olinadi.`);
  }
  // Sikl bilan max
  for (const xs of [[4, 9, 2, 7], [12, 5, 18, 3], [-3, -8, -1]]) {
    const m = Math.max(...xs);
    out(t, rand, 2, `a = ${pyList(xs)}\nm = a[0]\nfor x in a:\n    if x > m:\n        m = x\nprint(m)`, String(m), [String(Math.min(...xs)), String(xs[0]), String(xs.at(-1))], `m — «hozircha eng kattasi». Har bir elementni solishtirib, ${m} qoladi.`);
  }
  for (const xs of [[3, 6, 9], [1, 2, 3, 4]]) {
    outW(t, 2, `a = ${pyList(xs)}\nprint(sum(a), len(a))`, `${xs.reduce((p, c) => p + c, 0)} ${xs.length}`, `sum — yig'indi, len — elementlar soni.`);
  }
});

export const setdictMore = topic("py9", "setdict", (t, rand) => {
  // Set amallari (natija sorted bilan chiqariladi)
  const sets: [number[], number[]][] = [[[1, 2, 3, 4], [3, 4, 5]], [[2, 4, 6], [1, 2, 3]], [[5, 6, 7], [7, 8]], [[1, 3, 5, 7], [3, 7, 9]]];
  for (const [a, b] of sets) {
    const or = [...new Set([...a, ...b])].sort((x, y) => x - y);
    const and = a.filter((x) => b.includes(x));
    const minus = a.filter((x) => !b.includes(x));
    const xor = [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))].sort((x, y) => x - y);
    const A = `{${a.join(", ")}}`;
    const B = `{${b.join(", ")}}`;
    out(t, rand, 2, `a = ${A}\nb = ${B}\nprint(sorted(a | b))`, pyList(or), [pyList(and), pyList([...a, ...b]), pyList(minus)], "| — birlashma: ikkala to'plamdagi barcha elementlar (takrorsiz).", "| birlashma, & kesishma, - ayirma, ^ simmetrik ayirma.");
    out(t, rand, 2, `a = ${A}\nb = ${B}\nprint(sorted(a & b))`, pyList(and), [pyList(or), pyList(minus), pyList(xor)], "& — kesishma: ikkala to'plamda ham bor elementlar.");
    out(t, rand, 3, `a = ${A}\nb = ${B}\nprint(sorted(a - b))`, pyList(minus), [pyList(b.filter((x) => !a.includes(x))), pyList(and), pyList(xor)], "a - b — a da bor, lekin b da yo'q elementlar.");
    out(t, rand, 3, `a = ${A}\nb = ${B}\nprint(sorted(a ^ b))`, pyList(xor), [pyList(and), pyList(or), pyList(minus)], "^ — faqat bittasida bor elementlar (umumiylari chiqariladi).");
  }
  for (const xs of [[1, 2, 2, 3, 3, 3], [5, 5, 5], [4, 1, 4, 1, 2]]) {
    out(t, rand, 1, `print(len(set(${pyList(xs)})))`, String(new Set(xs).size), [String(xs.length), String(new Set(xs).size + 1), "1"], `set takrorlarni olib tashlaydi: {${[...new Set(xs)].join(", ")}} — ${new Set(xs).size} ta.`, "set — takrorlanmas elementlar to'plami.");
  }
  // Dict
  const ds: [string, string, string[], string][] = [
    [`d = {"ali": 5, "vali": 4}\nprint(d["vali"])`, "4", ["5", "vali", "KeyError"], "Kalit bo'yicha qiymat olinadi."],
    [`d = {"ali": 5}\nprint(d.get("sami", 0))`, "0", ["None", "KeyError", "5"], "get(kalit, standart) — kalit bo'lmasa standart qiymat qaytaradi."],
    [`d = {"ali": 5}\nprint(d.get("sami"))`, "None", ["0", "KeyError", "5"], "get() kalit topilmasa None qaytaradi (xato bermaydi)."],
    [`d = {"ali": 5}\nprint(d["sami"])`, "KeyError", ["None", "0", "5"], "[] bilan yo'q kalitni so'rash — KeyError."],
    [`d = {"a": 1}\nd["b"] = 2\nd["a"] = 10\nprint(d)`, "{'a': 10, 'b': 2}", ["{'a': 1, 'b': 2}", "{'a': 1, 'b': 2, 'a': 10}", "{'b': 2, 'a': 10}"], "Yangi kalit qo'shiladi; mavjud kalitning qiymati almashtiriladi (kalit takrorlanmaydi)."],
    [`d = {"x": 1, "y": 2, "z": 3}\nprint(list(d.keys()))`, "['x', 'y', 'z']", ["[1, 2, 3]", "[('x', 1), ('y', 2), ('z', 3)]", "['x', 1, 'y', 2]"], "keys() — kalitlar."],
    [`d = {"x": 1, "y": 2, "z": 3}\nprint(sum(d.values()))`, "6", ["3", "xyz", "TypeError"], "values() — qiymatlar: 1 + 2 + 3 = 6."],
    [`d = {"x": 1, "y": 2}\nprint(len(d))`, "2", ["4", "1", "3"], "len(dict) — kalitlar soni."],
    [`d = {"x": 1, "y": 2}\ndel d["x"]\nprint(d)`, "{'y': 2}", ["{'x': 1}", "{}", "{'y': 2, 'x': None}"], "del d[kalit] — juftlikni o'chiradi."],
    [`d = {"x": 1}\nprint("x" in d, 1 in d)`, "True False", ["True True", "False True", "False False"], "in lug'atda KALITLAR orasidan qidiradi, qiymatlardan emas."],
    [`d = {"a": 1, "b": 2}\nfor k, v in d.items():\n    print(k, v, end="; ")`, "a 1; b 2;", ["a; b;", "1; 2;", "('a', 1); ('b', 2);"], "items() — (kalit, qiymat) juftliklari."],
    [`d = {}\nfor ch in "olma":\n    d[ch] = d.get(ch, 0) + 1\nprint(d["o"], len(d))`, "1 4", ["4 1", "1 1", "2 4"], "Har harf bir marta — 4 ta kalit, «o» — 1 marta."],
    [`d = {}\nfor ch in "banan":\n    d[ch] = d.get(ch, 0) + 1\nprint(d)`, "{'b': 1, 'a': 2, 'n': 2}", ["{'b': 1, 'a': 1, 'n': 1}", "{'b': 1, 'a': 2, 'n': 2, 'a': 2}", "{'banan': 5}"], "Belgilarni sanash: get(ch, 0) + 1. Kalitlar birinchi uchragan tartibda."],
    [`s = {3, 1, 2}\ns.add(2)\ns.add(5)\nprint(len(s))`, "4", ["5", "3", "6"], "2 allaqachon bor — qo'shilmaydi; 5 yangi: 4 ta element."],
    [`print({x: x * 2 for x in range(3)})`, "{0: 0, 1: 2, 2: 4}", ["{0: 0, 1: 1, 2: 2}", "[0, 2, 4]", "{1: 2, 2: 4, 3: 6}"], "Dict comprehension: kalit x, qiymat x * 2."],
  ];
  for (const [src, a, w, why] of ds) out(t, rand, src.includes("get(ch") || src.includes("in d,") || src.includes("{x:") ? 3 : 2, src, a, w, why);
  t.c(2, "Qaysi tur lug'at (dict) kaliti bo'la OLMAYDI?", ["list", "str", "int", "tuple"], "Kalit o'zgarmas (hashable) bo'lishi kerak; list o'zgaruvchan — kalit bo'lolmaydi.");
  t.c(2, "Bo'sh set qanday yaratiladi?", ["set()", "{}", "[]", "()"], "{} — bo'sh lug'at (dict)! Bo'sh to'plam faqat set() bilan.", "{} → dict, set() → set.");
  t.w(3, "Lug'atdan kalit topilmasa xato o'rniga None qaytaradigan metod nomi.", ["get", "get()"], "d.get(\"kalit\") — xatosiz o'qish.");
});

export const functionsMore = topic("py9", "functions", (t, rand) => {
  for (const [a, b] of [[3, 4], [10, 2], [7, 7]] as const) {
    out(t, rand, 1, `def yigindi(a, b):\n    return a + b\n\nprint(yigindi(${a}, ${b}))`, String(a + b), [String(a * b), `${a}${b}`, "None"], `Funksiya a + b ni qaytaradi: ${a} + ${b} = ${a + b}.`);
  }
  const fs: [string, string, string[], string][] = [
    ["def salom(ism=\"mehmon\"):\n    return \"Salom, \" + ism\n\nprint(salom(\"Laylo\"))", "Salom, Laylo", ["Salom, mehmon", "Salom, ism", "TypeError"], "Argument berildi — standart qiymat o'rniga \"Laylo\"."],
    ["def daraja(asos, d=2):\n    return asos ** d\n\nprint(daraja(3), daraja(2, d=5))", "9 32", ["6 10", "9 10", "8 25"], "daraja(3) → 3 ** 2 = 9; daraja(2, d=5) → 2 ** 5 = 32."],
    ["def f(*sonlar):\n    return sum(sonlar)\n\nprint(f(1, 2, 3, 4))", "10", ["4", "(1, 2, 3, 4)", "TypeError"], "*sonlar — istalgan sondagi argumentlarni tuple qilib yig'adi."],
    ["def f(**info):\n    return len(info)\n\nprint(f(ism=\"Ali\", yosh=15))", "2", ["1", "4", "TypeError"], "**info — nomlangan argumentlarni lug'atga yig'adi: 2 ta kalit."],
    ["kv = lambda x: x * x\nprint(kv(7))", "49", ["14", "7", "lambda"], "lambda — bir qatorli anonim funksiya."],
    ["print(list(map(lambda x: x + 1, [1, 2, 3])))", "[2, 3, 4]", ["[1, 2, 3]", "[2, 4, 6]", "6"], "map har bir elementga funksiyani qo'llaydi."],
    ["print(list(filter(lambda x: x > 2, [1, 2, 3, 4])))", "[3, 4]", ["[1, 2]", "[True, True]", "[2, 3, 4]"], "filter faqat shart True bo'lgan elementlarni qoldiradi."],
    ["x = 5\ndef f():\n    x = 10\n    return x\n\nf()\nprint(x)", "5", ["10", "None", "NameError"], "Funksiya ichidagi x — lokal o'zgaruvchi; tashqi x o'zgarmaydi."],
    ["x = 5\ndef f():\n    global x\n    x = 10\n\nf()\nprint(x)", "10", ["5", "None", "NameError"], "global x — funksiya tashqi (global) x ni o'zgartiradi."],
    ["def f():\n    y = 3\n\nf()\nprint(y)", "NameError", ["3", "None", "0"], "y faqat funksiya ichida mavjud (lokal) — tashqarida NameError."],
    ["def f(a, b):\n    return a - b\n\nprint(f(b=2, a=10))", "8", ["-8", "12", "TypeError"], "Nomli argumentlar tartibga bog'liq emas: a = 10, b = 2."],
    ["def f(n):\n    if n == 0:\n        return 1\n    return n * f(n - 1)\n\nprint(f(5))", "120", ["15", "24", "RecursionError"], "Rekursiya: 5 × 4 × 3 × 2 × 1 = 120 (faktorial)."],
    ["def f(n):\n    if n <= 1:\n        return n\n    return f(n - 1) + f(n - 2)\n\nprint(f(7))", "13", ["8", "21", "14"], "Fibonachchi: 0, 1, 1, 2, 3, 5, 8, 13 — f(7) = 13."],
    ["def f(n):\n    if n == 0:\n        return 0\n    return n % 10 + f(n // 10)\n\nprint(f(4321))", "10", ["4321", "4", "1234"], "Rekursiv raqamlar yig'indisi: 4 + 3 + 2 + 1 = 10."],
    ["def f(a):\n    a.append(0)\n\nb = [1]\nf(b)\nprint(b)", "[1, 0]", ["[1]", "[0]", "None"], "Ro'yxat havola orqali uzatiladi — funksiya ichidagi o'zgarish tashqarida ham ko'rinadi."],
    ["def f():\n    return 1\n    print(\"salom\")\n\nprint(f())", "1", ["salom", "1 salom", "None"], "return funksiyani darhol tugatadi — undan keyingi qator bajarilmaydi."],
    ["def f(x):\n    return x, x * 2\n\na, b = f(4)\nprint(b)", "8", ["4", "(4, 8)", "TypeError"], "Funksiya tuple (4, 8) qaytaradi; b = 8."],
  ];
  for (const [src, a, w, why] of fs) out(t, rand, src.includes("global") || src.includes("f(n - 1)") || src.includes("**") || src.includes("append(0)") ? 3 : 2, src, a, w, why, src.includes("return") && why.includes("lokal") ? "Funksiya ichidagi o'zgaruvchi — lokal." : undefined);
  t.c(3, `Natija qanday?\n\`\`\`\ndef f(x):\n    print(x * 2)\n\nr = f(5)\nprint(r)\n\`\`\``, ["10 va None (ikki qatorda)", "10 va 10", "faqat 10", "None va 10"], "f ichida print 10 ni chiqaradi, lekin return yo'q — funksiya None qaytaradi. Shuning uchun r = None.", "print — ekranga; return — qiymat qaytarish.");
  const pairs: Pair[] = [
    { a: "def", b: "funksiya e'lon qilish kalit so'zi" },
    { a: "return", b: "funksiyadan qiymat qaytarish" },
    { a: "parametr", b: "funksiya ta'rifidagi o'zgaruvchi nomi (def f(x) dagi x)" },
    { a: "argument", b: "funksiya chaqirilganda beriladigan qiymat (f(5) dagi 5)" },
    { a: "lambda", b: "bir qatorli anonim funksiya" },
    { a: "DRY", b: "«Don't Repeat Yourself» — kodni takrorlamaslik tamoyili" },
    { a: "rekursiya", b: "funksiyaning o'zini o'zi chaqirishi" },
  ];
  pairQuestions(t, rand, pairs, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi atama: ${p.b}?`, levels: [1, 2] });
  const n = rint(rand, 3, 6);
  outW(t, 3, `def kub(x):\n    return x ** 3\n\nprint(kub(${n}))`, String(n ** 3), `${n} ** 3 = ${n ** 3}.`);
});
