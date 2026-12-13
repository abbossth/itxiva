import { code, pairQuestions, pick, rint, sample, topic, type Pair } from "./helpers";
import { out, outW, pyList } from "./py-helpers";

// 9-sinf · Python (qo'shimcha, 1): atamalar, asoslar, operatorlar, shartlar, sikllar.
// Har bir kod savolining javobi Python'da ishga tushirib tekshirilgan (scripts: verify.py).

const TERMS: Pair[] = [
  { a: "Algoritm", b: "masalani yechish uchun aniq qadamlar ketma-ketligi" },
  { a: "Dastur", b: "algoritmning dasturlash tilida yozilgan ko'rinishi" },
  { a: "Kompilyator", b: "butun kodni oldindan mashina kodiga o'giruvchi dastur" },
  { a: "Interpretator", b: "kodni qatorma-qator o'qib darhol bajaruvchi dastur" },
  { a: "IDE", b: "kod yozish, ishga tushirish va xato tuzatish uchun muhit (PyCharm, VS Code)" },
  { a: "Sintaksis", b: "tilning yozilish qoidalari" },
  { a: "Bug", b: "dasturdagi xato" },
  { a: "Debugging", b: "dasturdagi xatoni topish va tuzatish jarayoni" },
  { a: "Izoh (comment)", b: "# bilan yoziladigan, bajarilmaydigan tushuntirish" },
  { a: "pip", b: "Python kutubxonalarini o'rnatuvchi paket menejeri" },
  { a: "Kalit so'z", b: "tilning o'zi band qilgan so'z (if, for, def) — o'zgaruvchi nomi bo'la olmaydi" },
  { a: "Mashina kodi", b: "protsessor bevosita bajaradigan 0 va 1 lardan iborat buyruqlar" },
];

export const introMore = topic("py9", "intro", (t, rand) => {
  pairQuestions(t, rand, TERMS, { fwd: (p) => `«${p.a}» nima?`, back: (p) => `Qaysi atama: ${p.b}?`, levels: [1, 2] });
  t.c(1, "Python kodini ishga tushirish uchun terminalda qaysi buyruq yoziladi?", ["python main.py", "run main.py", "open main.py", "start python"], "python fayl.py — interpretator faylni o'qib bajaradi.");
  t.c(2, "Python'da kod bloklari nima bilan ajratiladi?", ["Chekinish (indentation, odatda 4 ta bo'sh joy)", "{ } qavslar", "begin/end so'zlari", "Nuqtali vergul"], "Python'da chekinish sintaksisning bir qismi; noto'g'ri chekinish — IndentationError.");
  t.c(2, "Quyidagilardan qaysi biri interpretatsiyalanuvchi til?", ["Python", "C++", "Go", "Rust"], "C++, Go, Rust — kompilyatsiya qilinadi; Python — interpretator orqali bajariladi.");
  t.c(3, "Dastur ishlab, lekin «o'rtacha ball» noto'g'ri chiqdi. Bu qanday xato?", ["Mantiqiy xato", "Sintaksis xatosi", "IndentationError", "Kompyuter nosozligi"], "Dastur to'xtamadi — demak sintaksis to'g'ri; natija xato bo'lsa — mantiqiy xato.");
  t.c(3, "Nima uchun Python yangi boshlovchilar uchun qulay?", ["Sintaksisi sodda va ingliz tiliga yaqin", "Faqat bitta buyrug'i bor", "Xato qilib bo'lmaydi", "Kompyutersiz ishlaydi"], "print(\"Salom\") — bitta qator; boshqa tillarda bunga bir necha qator kerak.");
  t.w(2, "Python kutubxonalarini o'rnatuvchi buyruq nomi (3 harf).", ["pip"], "pip install requests — kutubxona o'rnatish.");
  t.w(3, "Noto'g'ri chekinishda Python qanday xato beradi? (inglizcha, 1 so'z)", ["IndentationError"], "IndentationError — chekinish xatosi.");
});

export const basicsMore = topic("py9", "basics", (t, rand) => {
  // sep va end
  const words = [["olma", "nok", "gilos"], ["a", "b", "c"], ["1", "2", "3"], ["Python", "zo'r"]];
  for (const ws of words) {
    for (const sep of ["-", ", ", ""]) {
      const args = ws.map((w) => `"${w}"`).join(", ");
      const ans = ws.join(sep);
      out(t, rand, sep === "" ? 2 : 1, `print(${args}, sep="${sep}")`, ans, [ws.join(" "), ws.join(sep) + sep, ws.join(sep === "-" ? ", " : "-")], `sep="${sep}" — qiymatlar orasiga «${sep}» qo'yiladi${sep === "" ? " (ya'ni hech narsa)" : ""}: ${ans}.`, "sep — orasiga, end — oxiriga.");
    }
  }
  for (const [a, b, e] of [["Salom", "dunyo", " "], ["1", "2", "-"], ["A", "B", "!"]] as const) {
    out(t, rand, 2, `print("${a}", end="${e}")\nprint("${b}")`, `${a}${e}${b}`, [`${a} ${b}`, `${a} (yangi qatorda) ${b}`, `${a}${b}${e}`], `Birinchi print oxiriga yangi qator o'rniga «${e}» qo'yadi, ikkinchisi shu qatordan davom etadi.`);
  }
  // type()
  const vals: [string, string][] = [["7", "int"], ["7.0", "float"], ["'7'", "str"], ["7 > 3", "bool"], ["10 / 2", "float"], ["10 // 2", "int"], ["\"\"", "str"], ["3 + 2.0", "float"], ["int('8')", "int"], ["str(8)", "str"], ["None", "NoneType"], ["2 ** 3", "int"]];
  for (const [v, ty] of vals) {
    const others = ["int", "float", "str", "bool", "NoneType"].filter((x) => x !== ty);
    out(t, rand, v.includes("/") || v.includes("+") || v === "None" ? 2 : 1, `print(type(${v}).__name__)`, ty, sample(rand, others, 3), ({
      int: `${v} — butun son (int).`,
      float: `${v} natijasi kasr ko'rinishidagi son — float${v.includes("/") && !v.includes("//") ? " (/ doim float beradi)" : v.includes("+") ? " (int + float → float)" : ""}.`,
      str: `${v} — matn (str).`,
      bool: `${v} taqqoslash — natijasi True/False, ya'ni bool.`,
      NoneType: "None — «hech narsa» qiymati, turi NoneType.",
    } as Record<string, string>)[ty]);
  }
  // Konversiya
  const conv: [string, string, string[], string][] = [
    ["int('42') + 8", "50", ["428", "'42'8", "TypeError"], "int('42') → 42, keyin 42 + 8 = 50."],
    ["'42' + '8'", "428", ["50", "TypeError", "42 8"], "Ikki matn + bilan ulanadi: '428'."],
    ["float('2.5') * 2", "5.0", ["5", "2.52.5", "TypeError"], "float('2.5') → 2.5; 2.5 × 2 = 5.0 (float)."],
    ["str(5) * 3", "555", ["15", "5 5 5", "TypeError"], "str(5) → '5'; matn × 3 = '555'."],
    ["int(7.99)", "7", ["8", "7.99", "ValueError"], "int() kasr qismini tashlaydi, yaxlitlamaydi."],
    ["round(7.6)", "8", ["7", "7.6", "8.0"], "round() eng yaqin butun songa yaxlitlaydi: 8."],
    ["bool(0)", "False", ["True", "0", "None"], "0 — «bo'sh» son, shuning uchun False."],
    ["bool(' ')", "True", ["False", "' '", "None"], "Bo'sh joy ham belgi — satr bo'sh emas, shuning uchun True."],
    ["int(True) + 1", "2", ["1", "True1", "TypeError"], "True butun son sifatida 1 ga teng: 1 + 1 = 2."],
    ["len(str(12345))", "5", ["12345", "1", "TypeError"], "str(12345) → '12345' — 5 ta belgi."],
  ];
  for (const [e, a, w, why] of conv) out(t, rand, 2, `print(${e})`, a, w, why, "Turlarni aralashtirishdan oldin int()/str() bilan bir xil turga keltiring.");
  // f-string
  for (const [n, p] of [[3, 2500], [4, 1200], [2, 7000], [5, 3000]] as const) {
    out(t, rand, 2, `soni = ${n}\nnarx = ${p}\nprint(f"Jami: {soni * narx} so'm")`, `Jami: ${n * p} so'm`, [`Jami: {soni * narx} so'm`, `Jami: ${n}${p} so'm`, `Jami: soni * narx so'm`], `f-string ichidagi {…} ifoda hisoblanadi: ${n} × ${p} = ${n * p}.`, "f\"...\" ichida {} — ifoda o'rni.");
  }
  for (const x of [3.14159, 2.71828, 1.41421]) {
    outW(t, 3, `x = ${x}\nprint(f"{x:.2f}")`, x.toFixed(2), `:.2f — nuqtadan keyin 2 ta raqam qoldiradi (yaxlitlab): ${x.toFixed(2)}.`);
  }
});

export const operatorsMore = topic("py9", "operators", (t, rand) => {
  // Qisqartirilgan o'zlashtirish
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 12 && guard++ < 400) {
    const x = rint(rand, 2, 12);
    const a = rint(rand, 2, 6);
    const b = rint(rand, 2, 4);
    const c = rint(rand, 1, 5);
    const src = `x = ${x}\nx += ${a}\nx *= ${b}\nx -= ${c}\nprint(x)`;
    if (seen.has(src)) continue;
    seen.add(src);
    const ans = (x + a) * b - c;
    out(t, rand, 2, src, String(ans), [String(x + a * b - c), String((x + a) * (b - c)), String(ans + c)], `x: ${x} → +${a} = ${x + a} → ×${b} = ${(x + a) * b} → −${c} = ${ans}.`, "x += a bu x = x + a degani.");
  }
  // Zanjirli taqqoslash
  for (const [a, b, c] of [[1, 5, 9], [3, 3, 7], [8, 2, 10], [0, 0, 0], [4, 6, 5]] as const) {
    const r = a < b && b < c;
    const T = (v: boolean) => (v ? "True" : "False");
    out(t, rand, 3, `a, b, c = ${a}, ${b}, ${c}\nprint(a < b < c)`, T(r), [T(!r), "Xato", "None"], `a < b < c — bu (a < b) and (b < c): ${a} < ${b} → ${T(a < b)}, ${b} < ${c} → ${T(b < c)}. Natija ${T(r)}.`, "Python'da zanjirli taqqoslash — matematikadagi kabi.");
  }
  // divmod, abs, pow, min, max
  const bi: [string, string, string[], string][] = [
    ["divmod(17, 5)", "(3, 2)", ["(2, 3)", "3.4", "(3, 5)"], "divmod(a, b) → (a // b, a % b) = (3, 2)."],
    ["divmod(20, 6)", "(3, 2)", ["(2, 3)", "3.33", "(3, 6)"], "20 // 6 = 3, 20 % 6 = 2."],
    ["abs(-15) + abs(4)", "19", ["-11", "11", "-19"], "abs — modul: 15 + 4 = 19."],
    ["pow(2, 5)", "32", ["10", "25", "7"], "pow(2, 5) = 2 ** 5 = 32."],
    ["max(3, 9, 4) - min(3, 9, 4)", "6", ["5", "12", "-6"], "max = 9, min = 3, ayirma 6."],
    ["10 % 3 ** 2", "1", ["1.0", "9", "0"], "** birinchi: 3 ** 2 = 9; keyin 10 % 9 = 1."],
    ["-7 // 2", "-4", ["-3", "-3.5", "3"], "// pastga (kichik tomonga) yaxlitlaydi: −3.5 → −4."],
    ["-7 % 3", "2", ["-1", "1", "-2"], "Python'da % natijasi bo'luvchi ishorasida: −7 = 3 × (−3) + 2."],
    ["2 ** 3 ** 2", "512", ["64", "36", "12"], "** o'ngdan chapga: 3 ** 2 = 9, keyin 2 ** 9 = 512."],
    ["(2 ** 3) ** 2", "64", ["512", "36", "12"], "Qavs birinchi: 8 ** 2 = 64."],
    ["7 / 2 * 2", "7.0", ["7", "6", "6.0"], "/ float beradi: 3.5 × 2 = 7.0."],
    ["7 // 2 * 2", "6", ["7", "7.0", "6.0"], "7 // 2 = 3; 3 × 2 = 6."],
    ["not 5 > 3 or 2 == 2", "True", ["False", "None", "Xato"], "not (5 > 3) → False; False or True → True."],
    ["5 > 3 and 2 > 4", "False", ["True", "None", "2"], "and — ikkalasi True bo'lishi kerak; 2 > 4 False."],
    ["0 or 7", "7", ["0", "True", "False"], "or birinchi «rost» qiymatni qaytaradi: 0 — yolg'on, shuning uchun 7."],
    ["3 and 0", "0", ["3", "True", "False"], "and birinchi «yolg'on» qiymatni qaytaradi: 0."],
  ];
  for (const [e, a, w, why] of bi) out(t, rand, e.includes("**") || e.includes("or") || e.includes("and") || e.includes("-7") ? 3 : 2, `print(${e})`, a, w, why);
  // Sonning raqamlari
  for (const n of [482, 905, 137]) {
    outW(t, 2, `n = ${n}\nprint(n // 100, n // 10 % 10, n % 10)`, `${Math.floor(n / 100)} ${Math.floor(n / 10) % 10} ${n % 10}`, `${n} // 100 = ${Math.floor(n / 100)} (yuzlik), ${n} // 10 % 10 = ${Math.floor(n / 10) % 10} (o'nlik), ${n} % 10 = ${n % 10} (birlik).`, "// 10 — oxirgi raqamni olib tashlash, % 10 — oxirgi raqamni olish.");
  }
});

export const ifelseMore = topic("py9", "ifelse", (t, rand) => {
  // Fasl
  for (const m of [1, 4, 7, 10, 12, 3, 6, 9]) {
    const s = [12, 1, 2].includes(m) ? "qish" : m <= 5 ? "bahor" : m <= 8 ? "yoz" : "kuz";
    out(t, rand, 2, `oy = ${m}\nif oy in (12, 1, 2):\n    print("qish")\nelif oy <= 5:\n    print("bahor")\nelif oy <= 8:\n    print("yoz")\nelse:\n    print("kuz")`, s, ["qish", "bahor", "yoz", "kuz"].filter((x) => x !== s), `${m} ${[12, 1, 2].includes(m) ? "(12, 1, 2) ichida" : "(12, 1, 2) ichida emas"}; birinchi rost shart → «${s}».`, "elif zanjirida birinchi rost shart ishlaydi.");
  }
  // Kabisa yili
  for (const y of [2024, 2023, 1900, 2000, 2100, 2028]) {
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    out(t, rand, 3, `yil = ${y}\nif (yil % 4 == 0 and yil % 100 != 0) or yil % 400 == 0:\n    print("kabisa")\nelse:\n    print("oddiy")`, leap ? "kabisa" : "oddiy", [leap ? "oddiy" : "kabisa", "Xato", "None"], `${y} % 4 = ${y % 4}, ${y} % 100 = ${y % 100}, ${y} % 400 = ${y % 400}. ${leap ? "Shart rost — kabisa yili." : "Shart yolg'on — oddiy yil."}`, "4 ga bo'linsa kabisa, lekin 100 ga bo'linsa — faqat 400 ga ham bo'linsagina.");
  }
  // Ternar ifoda
  for (const x of [7, -3, 0, 12]) {
    const r = x >= 0 ? "musbat yoki nol" : "manfiy";
    out(t, rand, 2, `x = ${x}\nnatija = "musbat yoki nol" if x >= 0 else "manfiy"\nprint(natija)`, r, [r === "manfiy" ? "musbat yoki nol" : "manfiy", "None", "Xato"], `${x} >= 0 — ${x >= 0 ? "True" : "False"}, shuning uchun «${r}».`, "A if shart else B — bir qatorli if.");
  }
  // Ichma-ich if
  for (const [a, b] of [[5, 3], [5, 8], [-2, 4], [-1, -6]] as const) {
    const r = a > 0 ? (b > 0 ? "I" : "IV") : b > 0 ? "II" : "III";
    out(t, rand, 3, `x, y = ${a}, ${b}\nif x > 0:\n    if y > 0:\n        print("I")\n    else:\n        print("IV")\nelse:\n    if y > 0:\n        print("II")\n    else:\n        print("III")`, r, ["I", "II", "III", "IV"].filter((q) => q !== r), `x = ${a} ${a > 0 ? "> 0" : "≤ 0"}, y = ${b} ${b > 0 ? "> 0" : "≤ 0"} → ${r}-chorak.`);
  }
  // in operatori
  for (const [ch, s] of [["a", "Salom"], ["z", "Python"], ["P", "python"], ["on", "Python"]] as const) {
    const r = s.includes(ch);
    out(t, rand, 2, `if "${ch}" in "${s}":\n    print("bor")\nelse:\n    print("yo'q")`, r ? "bor" : "yo'q", [r ? "yo'q" : "bor", "True", "Xato"], `"${ch}" ${r ? "" : "ham "}«${s}» ichida ${r ? "bor" : "yo'q"}${ch === "P" ? " — katta va kichik harf farq qiladi" : ""}.`, "in — ichida bormi? (katta-kichik harf farqlanadi)");
  }
  // Ikki shartdagi xato: if-if va if-elif
  for (const n of [15, 9, 4, 2]) {
    const lines: string[] = [];
    if (n > 3) lines.push("A");
    if (n > 8) lines.push("B");
    const ans = lines.join(" ") || "hech narsa chiqmaydi";
    out(t, rand, 3, `n = ${n}\nif n > 3:\n    print("A", end=" ")\nif n > 8:\n    print("B", end=" ")`, ans, ["A", "B", "A B", "hech narsa chiqmaydi"].filter((x) => x !== ans), lines.length ? `Ikkita alohida if — ikkalasi ham tekshiriladi: ${n} > 3 → ${n > 3 ? "True" : "False"}, ${n} > 8 → ${n > 8 ? "True" : "False"}. Chiqadi: ${ans}.${lines.length === 2 ? " (elif bo'lganda faqat A chiqardi.)" : ""}` : `${n} > 3 ham, ${n} > 8 ham False — hech narsa chiqmaydi.`, "if + if — ikkalasi tekshiriladi; if + elif — faqat bittasi.");
  }
  t.w(2, "Shart yolg'on bo'lganda bajariladigan blok kalit so'zi.", ["else"], "else — boshqa hollarda.");
  t.w(3, `Natijani yozing:\n${code(`x = 0\nif x:\n    print("ha")\nelse:\n    print("yo'q")`)}`, ["yo'q"], "0 shartda False deb hisoblanadi.");
});

export const loopsMore = topic("py9", "loops", (t, rand) => {
  // range → list
  const ranges: [number, number, number][] = [[0, 5, 1], [2, 10, 2], [1, 10, 3], [10, 0, -2], [5, 1, -1], [3, 4, 1], [0, 20, 5], [7, 3, 1]];
  for (const [a, b, s] of ranges) {
    const xs: number[] = [];
    if (s > 0) for (let i = a; i < b; i += s) xs.push(i);
    else for (let i = a; i > b; i += s) xs.push(i);
    const inclusive: number[] = [];
    if (s > 0) for (let i = a; i <= b; i += s) inclusive.push(i);
    else for (let i = a; i >= b; i += s) inclusive.push(i);
    const args = s === 1 ? `${a}, ${b}` : `${a}, ${b}, ${s}`;
    out(t, rand, s < 0 || xs.length === 0 ? 3 : 2, `print(list(range(${args})))`, pyList(xs), [pyList(inclusive), pyList(xs.slice(1)), pyList([...xs].reverse())], xs.length === 0 ? `range(${args}) — ${a} dan ${b} gacha musbat qadam bilan borib bo'lmaydi: ro'yxat bo'sh.` : `range ${a} dan boshlanadi, ${s} qadam bilan boradi va ${b} ni o'z ichiga OLMAYDI: ${pyList(xs)}.`, "range(start, stop, step) — stop kirmaydi.");
  }
  // Shartli yig'indi
  for (const [n, d] of [[10, 3], [20, 4], [15, 5], [12, 2]] as const) {
    let s = 0;
    for (let i = 1; i <= n; i++) if (i % d === 0) s += i;
    out(t, rand, 2, `s = 0\nfor i in range(1, ${n + 1}):\n    if i % ${d} == 0:\n        s += i\nprint(s)`, String(s), [String(Math.floor(n / d)), String(s + n), String(s - d)], `1..${n} oralig'idagi ${d} ga karralilar: ${Array.from({ length: Math.floor(n / d) }, (_, k) => (k + 1) * d).join(" + ")} = ${s}.`);
  }
  // break va continue
  for (const k of [3, 5, 4]) {
    const xs = Array.from({ length: k - 1 }, (_, i) => i + 1);
    out(t, rand, 2, `for i in range(1, 10):\n    if i == ${k}:\n        break\n    print(i, end=" ")`, xs.join(" "), [[...xs, k].join(" "), Array.from({ length: 9 }, (_, i) => i + 1).filter((x) => x !== k).join(" "), String(k)], `i = ${k} bo'lganda break siklni butunlay to'xtatadi — ${k} chiqmaydi: ${xs.join(" ")}.`, "break — sikldan chiqish; continue — keyingi qadamga o'tish.");
    const ys = Array.from({ length: 6 }, (_, i) => i + 1).filter((x) => x !== k);
    out(t, rand, 2, `for i in range(1, 7):\n    if i == ${k}:\n        continue\n    print(i, end=" ")`, ys.join(" "), [xs.join(" "), Array.from({ length: 6 }, (_, i) => i + 1).join(" "), String(k)], `continue faqat i = ${k} qadamini o'tkazib yuboradi, sikl davom etadi: ${ys.join(" ")}.`);
  }
  // while
  for (const [n, d] of [[100, 2], [81, 3], [64, 4], [1000, 10]] as [number, number][]) {
    let x = n;
    let c = 0;
    while (x > 1) {
      x = Math.floor(x / d);
      c++;
    }
    out(t, rand, 3, `x = ${n}\nc = 0\nwhile x > 1:\n    x //= ${d}\n    c += 1\nprint(c)`, String(c), [String(c + 1), String(c - 1), String(n / d)], `x: ${n}${(() => { let y = n; const s: number[] = []; while (y > 1) { y = Math.floor(y / d); s.push(y); } return s.map((v) => ` → ${v}`).join(""); })()}. ${c} qadam.`);
  }
  // Ichma-ich sikl
  for (const [a, b] of [[3, 4], [2, 5], [4, 4]] as const) {
    out(t, rand, 2, `c = 0\nfor i in range(${a}):\n    for j in range(${b}):\n        c += 1\nprint(c)`, String(a * b), [String(a + b), String(a * b + 1), String(b)], `Tashqi sikl ${a} marta, har birida ichki ${b} marta: ${a} × ${b} = ${a * b}.`);
  }
  for (const n of [3, 4]) {
    out(t, rand, 3, `for i in range(1, ${n + 1}):\n    print("*" * i, end=" ")`, Array.from({ length: n }, (_, i) => "*".repeat(i + 1)).join(" "), [Array.from({ length: n }, () => "*").join(" "), Array.from({ length: n }, (_, i) => "*".repeat(n - i)).join(" "), "*".repeat(n)], `i = 1..${n}: har qadamda i ta yulduzcha chiqadi.`);
  }
  // match-case
  for (const [cmd, res] of [["start", "Boshlandi"], ["stop", "To'xtadi"], ["pauza", "Noma'lum"]] as const) {
    out(t, rand, 3, `buyruq = "${cmd}"\nmatch buyruq:\n    case "start":\n        print("Boshlandi")\n    case "stop":\n        print("To'xtadi")\n    case _:\n        print("Noma'lum")`, res, ["Boshlandi", "To'xtadi", "Noma'lum", "Xato"].filter((x) => x !== res), res === "Noma'lum" ? "Hech bir case mos kelmadi — `case _` (boshqa hollar) ishlaydi." : `«${cmd}» mos keladigan case ishlaydi: ${res}.`, "case _ — default (else) vazifasini bajaradi.");
  }
  // for-else
  for (const [xs, k] of [[[1, 3, 5], 3], [[2, 4, 6], 5]] as const) {
    const found = (xs as readonly number[]).includes(k);
    out(t, rand, 3, `for x in ${pyList([...xs])}:\n    if x == ${k}:\n        print("topildi")\n        break\nelse:\n    print("yo'q")`, found ? "topildi" : "yo'q", [found ? "yo'q" : "topildi", "topildi yo'q", "hech narsa"], found ? "break ishladi — for-else dagi else bajarilmaydi." : "Sikl break'siz tugadi — shuning uchun else bloki bajariladi.", "for … else: else faqat break bo'lmasa ishlaydi.");
  }
  t.w(1, "Sikldan darhol chiqish uchun kalit so'z.", ["break"], "break — siklni to'xtatadi.");
  t.w(2, "Joriy qadamni o'tkazib, keyingisiga o'tuvchi kalit so'z.", ["continue"], "continue — keyingi iteratsiyaga.");
  const n = pick(rand, [6, 7, 8]);
  outW(t, 3, `s = 0\ni = 1\nwhile i <= ${n}:\n    s += i\n    i += 2\nprint(s)`, String(Array.from({ length: n }, (_, k) => k + 1).filter((x) => x % 2 === 1).reduce((a, b) => a + b, 0)), `i 1, 3, 5, … (toq sonlar) ${n} gacha: ${Array.from({ length: n }, (_, k) => k + 1).filter((x) => x % 2 === 1).join(" + ")}.`);
});
