import { code, distinct, pairQuestions, pick, rint, topic, type Pair } from "./helpers";

// 8-sinf: jadval va generatorlardan tuzilgan qo'shimcha savollar (hisoblash, iz kuzatish, moslashtirish).

const EXTENSIONS: Pair[] = [
  { a: ".docx", b: "Word matn hujjati" },
  { a: ".xlsx", b: "Excel jadvali" },
  { a: ".pptx", b: "PowerPoint taqdimoti" },
  { a: ".pdf", b: "o'zgarmas ko'rinishdagi hujjat (PDF)" },
  { a: ".txt", b: "oddiy matn (formatsiz)" },
  { a: ".jpg", b: "rasm (siqilgan fotosurat)" },
  { a: ".png", b: "rasm (shaffof fon bo'lishi mumkin)" },
  { a: ".mp3", b: "audio (musiqa)" },
  { a: ".mp4", b: "video" },
  { a: ".exe", b: "Windows dasturi (ishga tushadigan fayl)" },
  { a: ".zip", b: "arxiv (siqilgan fayllar to'plami)" },
  { a: ".html", b: "veb-sahifa" },
];

const SHORTCUTS: Pair[] = [
  { a: "Ctrl+C", b: "nusxalash" },
  { a: "Ctrl+X", b: "kesib olish" },
  { a: "Ctrl+V", b: "qo'yish" },
  { a: "Ctrl+Z", b: "oxirgi amalni bekor qilish" },
  { a: "Ctrl+Y", b: "bekor qilingan amalni qaytarish" },
  { a: "Ctrl+A", b: "hammasini belgilash" },
  { a: "Ctrl+S", b: "saqlash" },
  { a: "Ctrl+P", b: "chop etish (print)" },
  { a: "Ctrl+F", b: "matndan qidirish" },
  { a: "Alt+Tab", b: "ochiq oynalar orasida o'tish" },
  { a: "Win+D", b: "ish stolini ko'rsatish" },
  { a: "Win+L", b: "kompyuterni qulflash" },
  { a: "Win+E", b: "Explorer (Provodnik)ni ochish" },
  { a: "F2", b: "fayl nomini o'zgartirish" },
  { a: "Shift+Delete", b: "Korzinaga tushirmay butunlay o'chirish" },
];

export const filesGen = topic("cs8", "files", (t, rand) => {
  pairQuestions(t, rand, EXTENSIONS, {
    fwd: (p) => `«${p.a}» kengaytmali fayl nima?`,
    back: (p) => `Qaysi kengaytma — ${p.b}?`,
    levels: [1, 2],
    tip: "Kengaytma — nuqtadan keyingi qism; u fayl turini bildiradi.",
  });
  pairQuestions(t, rand, SHORTCUTS, {
    fwd: (p) => `${p.a} tugmalari nima qiladi?`,
    back: (p) => `Qaysi tugma(lar) — ${p.b}?`,
    levels: [1, 2],
  });
  // Bayt ↔ bit
  for (const n of [2, 3, 5, 6, 10, 16, 25, 64]) {
    t.c(1, `${n} bayt necha bit?`, distinct(String(n * 8), [String(n * 1024), String(n), String(n * 10)], () => String(n * 4)), `1 bayt = 8 bit, shuning uchun ${n} × 8 = ${n * 8} bit.`, "Bayt → bit: ×8; bit → bayt: ÷8.");
  }
  for (const n of [16, 24, 40, 56, 80, 128, 256]) {
    t.c(2, `${n} bit necha bayt?`, distinct(String(n / 8), [String(n * 8), String(n / 2), String(n / 4)], () => String(n / 8 + 1)), `8 bit = 1 bayt: ${n} ÷ 8 = ${n / 8} bayt.`);
  }
  // Fleshkaga nechta fayl sig'adi
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 12 && guard++ < 300) {
    const g = pick(rand, [1, 2, 4, 8, 16]);
    const m = pick(rand, [128, 256, 512, 300, 700, 400]);
    const key = `${g}-${m}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const total = g * 1024;
    const ans = Math.floor(total / m);
    t.c(3, `Fleshka hajmi ${g} GB. Har biri ${m} MB bo'lgan videodan eng ko'pi bilan nechtasi sig'adi?`, distinct(String(ans), [String(Math.floor((g * 1000) / m)), String(ans + 1), String(Math.round(total / m) + 2)], () => String(ans - 1)), `${g} GB = ${g} × 1024 = ${total} MB. ${total} ÷ ${m} = ${(total / m).toFixed(2)} → butun qismi ${ans} ta (qoldiq sig'maydi).`, "Avval bir xil birlikka keltiring: GB → MB (×1024).");
  }
  // Yuklab olish vaqti
  for (const [f, s] of [[120, 4], [300, 10], [450, 15], [64, 8], [900, 30], [250, 5], [1024, 16], [720, 12]] as const) {
    t.c(2, `Hajmi ${f} MB fayl ${s} MB/s tezlikda yuklanmoqda. Necha sekundda yuklanadi?`, distinct(String(f / s), [String(f * s), String(f - s), String(Math.round(f / s / 2))], () => String(f / s + 3)), `Vaqt = hajm ÷ tezlik = ${f} ÷ ${s} = ${f / s} sekund.`);
  }
  // Birliklar yig'indisi
  for (const [a, b] of [[2, 512], [1, 256], [3, 512], [1, 768], [4, 256]] as const) {
    const ans = a * 1024 + b;
    t.w(3, `${a} MB va ${b} KB fayllarning jami hajmi necha KB? (faqat son)`, String(ans), `${a} MB = ${a} × 1024 = ${a * 1024} KB; ${a * 1024} + ${b} = ${ans} KB.`);
  }
});

const DEVICES: [string, "Kiritish" | "Chiqarish" | "Xotira (saqlash)" | "Ishlov berish"][] = [
  ["Klaviatura", "Kiritish"], ["Sichqoncha", "Kiritish"], ["Skaner", "Kiritish"], ["Mikrofon", "Kiritish"], ["Veb-kamera", "Kiritish"], ["Joystik", "Kiritish"],
  ["Monitor", "Chiqarish"], ["Printer", "Chiqarish"], ["Kolonka", "Chiqarish"], ["Proyektor", "Chiqarish"], ["Quloqchin", "Chiqarish"],
  ["SSD", "Xotira (saqlash)"], ["HDD", "Xotira (saqlash)"], ["Fleshka", "Xotira (saqlash)"], ["Xotira kartasi (microSD)", "Xotira (saqlash)"],
  ["Protsessor (CPU)", "Ishlov berish"], ["Videokarta (GPU)", "Ishlov berish"],
];

export const hardwareGen = topic("cs8", "hardware", (t) => {
  const why: Record<string, string> = {
    Kiritish: "ma'lumotni kompyuterga kiritadi",
    Chiqarish: "natijani odamga ko'rsatadi yoki eshittiradi",
    "Xotira (saqlash)": "ma'lumotni o'chirilganda ham saqlaydi",
    "Ishlov berish": "ma'lumotlarni hisoblaydi va qayta ishlaydi",
  };
  DEVICES.forEach(([d, kind], i) => {
    const others = (["Kiritish", "Chiqarish", "Xotira (saqlash)", "Ishlov berish"] as const).filter((k) => k !== kind);
    t.c(i % 3 === 0 ? 2 : 1, `${d} qaysi turdagi qurilma?`, [kind, others[0], others[1], others[2]], `${d} — ${kind.toLowerCase()} qurilmasi: u ${why[kind]}.`, "Kiritish → qayta ishlash → saqlash → chiqarish.");
  });
});

export const varsGen = topic("cs8", "vars", (t, rand) => {
  const types: [string, string, string][] = [
    ["25", "Integer", "Butun son, nuqtasiz — Integer."],
    ["-7", "Integer", "Manfiy bo'lsa ham butun son — Integer."],
    ["3.5", "Real", "Kasr qismi bor son — Real."],
    ["0.25", "Real", "Nuqtali son — Real."],
    ["\"Toshkent\"", "String", "Qo'shtirnoq ichidagi matn — String."],
    ["\"42\"", "String", "Qo'shtirnoqda yozilgani uchun bu son emas, matn — String."],
    ["true", "Boolean", "Rost/yolg'on qiymat — Boolean."],
    ["false", "Boolean", "Yolg'on qiymati ham Boolean."],
    ["\"false\"", "String", "Qo'shtirnoq ichida — bu oddiy matn, Boolean emas."],
    ["100.0", "Real", "Nuqta bilan yozilgan son Real turida saqlanadi."],
  ];
  for (const [v, ty, why] of types) {
    const others = ["Integer", "Real", "String", "Boolean"].filter((x) => x !== ty);
    t.c(v.includes("\"") || v.includes(".0") ? 2 : 1, `${v} qiymati Flowgorithm'da qaysi turga mos keladi?`, [ty, others[0], others[1], others[2]], why, "Qo'shtirnoq → String; nuqta → Real; butun → Integer; true/false → Boolean.");
  }
  // Ketma-ket o'zlashtirish
  const seen = new Set<string>();
  let guard = 0;
  const perKind = [0, 0, 0];
  while (seen.size < 21 && guard++ < 600) {
    const x = rint(rand, 2, 15);
    const k = rint(rand, 2, 9);
    const m = rint(rand, 2, 4);
    const kind = rint(rand, 0, 2);
    if (perKind[kind] >= 7) continue;
    let lines: string[];
    let ans: number;
    let why: string;
    let wrong: number[];
    if (kind === 0) {
      lines = [`x = ${x}`, `x = x + ${k}`, `x = x * ${m}`, "Output x"];
      ans = (x + k) * m;
      why = `x = ${x} → x + ${k} = ${x + k} → × ${m} = ${ans}.`;
      wrong = [x + k * m, x * m + k, x + k];
    } else if (kind === 1) {
      lines = [`a = ${x}`, `b = ${k}`, "a = a + b", "b = a - b", "Output b"];
      ans = x;
      why = `a = ${x} + ${k} = ${x + k}; b = ${x + k} − ${k} = ${x}. b endi a ning eski qiymatiga teng.`;
      wrong = [k, x + k, x - k];
    } else {
      lines = [`s = ${x}`, `s = ${k}`, `s = s * ${m}`, "Output s"];
      ans = k * m;
      why = `s ga avval ${x}, keyin ${k} berildi — eski qiymat (${x}) o'chdi. ${k} × ${m} = ${ans}.`;
      wrong = [x * m, (x + k) * m, x * k * m];
    }
    const prompt = `Natija qanday?\n${code(lines.join("\n"))}`;
    if (seen.has(prompt)) continue;
    seen.add(prompt);
    perKind[kind]++;
    t.c(kind === 0 ? 1 : kind === 2 ? 2 : 3, prompt, distinct(String(ans), wrong.map(String), () => String(ans + rint(rand, 1, 9))), why, "Har qatordan keyin o'zgaruvchi qiymatini yozib boring (iz kuzatish).");
  }
  for (const [ism, yosh] of [["Ali", 14], ["Malika", 13], ["Jasur", 15], ["Nodira", 14]] as const) {
    t.c(2, `Nima chiqadi?\n${code(`ism = "${ism}"\nyosh = ${yosh}\nOutput ism & " " & yosh & " yoshda"`)}`, [`${ism} ${yosh} yoshda`, `ism yosh yoshda`, `${ism}${yosh}yoshda`, `${ism} & ${yosh} & yoshda`], `& matn va qiymatlarni ulaydi; qo'shtirnoq ichidagi bo'sh joylar ham saqlanadi: «${ism} ${yosh} yoshda».`, "& — matnlarni yopishtirish; bo'sh joyni o'zingiz qo'shasiz.");
  }
});

export const linearGen = topic("cs8", "linear", (t, rand) => {
  // Sekundlarni daqiqa va sekundga ajratish
  for (const s of [75, 130, 200, 245, 310, 3605, 500, 125]) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    t.c(3, `Natija qanday?\n${code(`s = ${s}\nm = s div 60\nr = s mod 60\nOutput m & " daqiqa " & r & " sekund"`)}`, distinct(`${m} daqiqa ${r} sekund`, [`${m + 1} daqiqa ${r} sekund`, `${m} daqiqa ${s - m * 50} sekund`, `${r} daqiqa ${m} sekund`], () => `${m} daqiqa ${r + 10} sekund`), `${s} ÷ 60: butun qismi (div) ${m}, qoldig'i (mod) ${r}. ${m} × 60 + ${r} = ${s}.`, "div — butun bo'linma, mod — qoldiq.");
  }
  // Ikki xonali sonning raqamlari
  for (const n of [47, 83, 29, 65, 91, 38, 74]) {
    const a = Math.floor(n / 10);
    const b = n % 10;
    t.c(2, `Natija qanday?\n${code(`n = ${n}\na = n div 10\nb = n mod 10\nOutput a + b`)}`, distinct(String(a + b), [String(a * b), String(n), `${a}${b}`, String(a - b)], () => String(a + b + 1)), `${n} div 10 = ${a} (o'nliklar), ${n} mod 10 = ${b} (birliklar). ${a} + ${b} = ${a + b} — raqamlar yig'indisi.`, "n mod 10 — oxirgi raqam; n div 10 — oxirgi raqamsiz son.");
  }
  // Uch xonali sonning raqamlari
  for (const n of [358, 702, 914, 246]) {
    const yuz = Math.floor(n / 100);
    t.c(3, `Natija qanday?\n${code(`n = ${n}\nOutput n div 100`)}`, distinct(String(yuz), [String(n % 100), String(n % 10), String(Math.floor(n / 10))], () => String(yuz + 1)), `${n} ÷ 100 = ${(n / 100).toFixed(2)}; div faqat butun qismini oladi: ${yuz} — yuzliklar raqami.`);
  }
  // Tezlik, masofa, vaqt
  for (const [v, h] of [[60, 3], [45, 2], [80, 4], [12, 5], [90, 2]] as const) {
    t.c(1, `Mashina ${v} km/soat tezlikda ${h} soat yurdi. Masofa qancha?\n${code(`v = ${v}\nt = ${h}\ns = v * t\nOutput s`)}`, distinct(String(v * h), [String(v + h), String(v / h), String(v * h * 2)], () => String(v * h + 10)), `s = v × t = ${v} × ${h} = ${v * h} km.`);
  }
  // Selsiy → Farengeyt
  for (const c of [0, 10, 20, 25, 100, 30]) {
    const f = (c * 9) / 5 + 32;
    t.c(3, `Harorat ${c}°C. Farengeytda qancha?\n${code(`c = ${c}\nf = c * 9 / 5 + 32\nOutput f`)}`, distinct(String(f), [String(c * 9 / 5), String(c + 32), String((c + 32) * 9 / 5)], () => String(f + 5)), `Avval ko'paytirish va bo'lish: ${c} × 9 / 5 = ${c * 9 / 5}, keyin + 32 = ${f}.`, "Amallar tartibi: * va / → keyin + va −.");
  }
  // Kvadrat va uchburchak
  for (const a of [4, 7, 9, 12, 15]) {
    t.c(1, `Tomoni ${a} sm bo'lgan kvadrat perimetri qancha?\n${code(`a = ${a}\nP = 4 * a\nOutput P`)}`, distinct(String(4 * a), [String(a * a), String(2 * a), String(a + 4)], () => String(4 * a + 2)), `P = 4 × ${a} = ${4 * a} sm.`);
    t.c(2, `Tomoni ${a} sm bo'lgan kvadrat yuzasi qancha?\n${code(`a = ${a}\nS = a * a\nOutput S`)}`, distinct(String(a * a), [String(4 * a), String(2 * a), String(a * a * 2)], () => String(a * a + 1)), `S = ${a} × ${a} = ${a * a} sm².`);
  }
  for (const [a, b, c] of [[3, 4, 5], [6, 7, 8], [10, 12, 15], [5, 5, 8]] as const) {
    t.w(1, `Uchburchak tomonlari ${a}, ${b}, ${c}. Perimetri P = a + b + c nechaga teng? (son)`, String(a + b + c), `P = ${a} + ${b} + ${c} = ${a + b + c}.`);
  }
  for (const p of [10, 20, 25, 50]) {
    const n = pick(rand, [200, 400, 800, 1200]);
    t.w(2, `Narxi ${String(n * 1000).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'mlik mahsulotga ${p}% chegirma. Chegirmadan keyingi narx necha ming so'm? (faqat son)`, String(n - (n * p) / 100), `Chegirma: ${n} × ${p} / 100 = ${(n * p) / 100} ming; yangi narx: ${n} − ${(n * p) / 100} = ${n - (n * p) / 100} ming so'm.`);
  }
});

export const branchGen = topic("cs8", "branch", (t, rand) => {
  // Son ishorasi
  for (const n of [-8, 0, 15, -1, 3, -20]) {
    const ans = n > 0 ? "Musbat" : n < 0 ? "Manfiy" : "Nol";
    t.c(2, `n = ${n} bo'lsa, nima chiqadi?\n${code(`If n > 0\n    Output "Musbat"\nElse If n < 0\n    Output "Manfiy"\nElse\n    Output "Nol"`)}`, [ans, ...["Musbat", "Manfiy", "Nol"].filter((x) => x !== ans), "Hech narsa"] as [string, string, string, string], `${n} > 0 — ${n > 0 ? "rost" : "yolg'on"}${n > 0 ? "" : `; ${n} < 0 — ${n < 0 ? "rost" : "yolg'on"}`}. Natija: «${ans}».`, "Uch holat: > 0, < 0 va qolgani (= 0).");
  }
  // Modul (absolyut qiymat)
  for (const n of [-12, 7, -3, 0, -25]) {
    const ans = Math.abs(n);
    t.c(2, `Natija qanday?\n${code(`n = ${n}\nIf n < 0\n    n = -n\nOutput n`)}`, distinct(String(ans), [String(n), String(-ans), String(ans * 2)], () => String(ans + 1)), `${n} < 0 — ${n < 0 ? `rost, shuning uchun n = −(${n}) = ${ans}` : "yolg'on, n o'zgarmaydi"}. Bu sonning modulini topish.`);
  }
  // Uchburchak mavjudligi
  for (const [a, b, c] of [[3, 4, 5], [1, 2, 3], [5, 5, 9], [2, 3, 7], [6, 8, 10], [4, 4, 8]] as const) {
    const ok = a + b > c && a + c > b && b + c > a;
    t.c(3, `a = ${a}, b = ${b}, c = ${c}. Nima chiqadi?\n${code(`If a + b > c AND a + c > b AND b + c > a\n    Output "Uchburchak bor"\nElse\n    Output "Uchburchak yo'q"`)}`, [ok ? "Uchburchak bor" : "Uchburchak yo'q", ok ? "Uchburchak yo'q" : "Uchburchak bor", "Xato", "Hech narsa"], ok ? `Har ikki tomon yig'indisi uchinchisidan katta (${a} + ${b} = ${a + b} > ${c}) — uchburchak bor.` : `${a + b <= c ? `${a} + ${b} = ${a + b}, bu ${c} dan katta emas` : "Shartlardan biri yolg'on"} — AND bo'lgani uchun natija yolg'on.`, "Teng bo'lsa ham (masalan 4 + 4 = 8) uchburchak yasalmaydi.");
  }
  // Yosh toifasi
  for (const y of [5, 12, 17, 18, 30, 65]) {
    const ans = y < 7 ? "Bog'cha" : y < 18 ? "Maktab" : y < 60 ? "Kattalar" : "Nafaqa";
    t.c(2, `yosh = ${y} bo'lsa, nima chiqadi?\n${code(`If yosh < 7\n    Output "Bog'cha"\nElse If yosh < 18\n    Output "Maktab"\nElse If yosh < 60\n    Output "Kattalar"\nElse\n    Output "Nafaqa"`)}`, [ans, ...["Bog'cha", "Maktab", "Kattalar", "Nafaqa"].filter((x) => x !== ans)] as [string, string, string, string], `Yuqoridan birinchi rost shart: ${y} uchun «${ans}». ${y === 18 ? "18 < 18 yolg'on — shuning uchun «Maktab» emas." : ""}`.trim(), "Chegaraviy qiymatda (18) «<» va «<=» farqini tekshiring.");
  }
  // NOT
  for (const [a, b] of [[4, 9], [10, 3], [7, 7]] as const) {
    const res = !(a > b);
    t.c(3, `a = ${a}, b = ${b}. Nima chiqadi?\n${code(`If NOT (a > b)\n    Output "Ha"\nElse\n    Output "Yo'q"`)}`, [res ? "Ha" : "Yo'q", res ? "Yo'q" : "Ha", "Xato", "Hech narsa"], `${a} > ${b} — ${a > b ? "rost" : "yolg'on"}; NOT uni teskarisiga aylantiradi: ${res ? "rost → «Ha»" : "yolg'on → «Yo'q»"}.`, "NOT — teskari: rost ↔ yolg'on.");
  }
  // Kattasini topish (>=)
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < 8 && guard++ < 200) {
    const a = rint(rand, 1, 30);
    const b = rint(rand, 1, 30);
    const key = `${a},${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const out = a % 3 === 0 && b % 3 === 0 ? "Ikkalasi" : a % 3 === 0 || b % 3 === 0 ? "Bittasi" : "Hech biri";
    t.c(3, `a = ${a}, b = ${b}. Nima chiqadi?\n${code(`If a mod 3 == 0 AND b mod 3 == 0\n    Output "Ikkalasi"\nElse If a mod 3 == 0 OR b mod 3 == 0\n    Output "Bittasi"\nElse\n    Output "Hech biri"`)}`, [out, ...["Ikkalasi", "Bittasi", "Hech biri"].filter((x) => x !== out), "Xato"] as [string, string, string, string], `${a} mod 3 = ${a % 3}, ${b} mod 3 = ${b % 3}. Shuning uchun «${out}».`);
  }
});

export const loopsGen = topic("cs8", "loops", (t) => {
  // Raqamlar soni va yig'indisi
  for (const n of [4096, 507, 12, 99999, 1000]) {
    const cnt = String(n).length;
    t.c(3, `Natija qanday?\n${code(`n = ${n}\nc = 0\nWhile n > 0\n    n = n div 10\n    c = c + 1\nOutput c`)}`, distinct(String(cnt), [String(cnt + 1), String(cnt - 1), String(n % 10)], () => String(cnt + 2)), `Har qadamda oxirgi raqam tashlanadi: ${n} → … → 0. Bu ${cnt} marta takrorlanadi — sonning raqamlari soni.`, "n div 10 — oxirgi raqamni olib tashlaydi.");
  }
  for (const n of [123, 405, 999, 2024, 70]) {
    const s = String(n).split("").reduce((x, d) => x + Number(d), 0);
    t.c(3, `Natija qanday?\n${code(`n = ${n}\ns = 0\nWhile n > 0\n    s = s + n mod 10\n    n = n div 10\nOutput s`)}`, distinct(String(s), [String(String(n).length), String(n % 10), String(s + 1)], () => String(s + 2)), `Raqamlar yig'indisi: ${String(n).split("").join(" + ")} = ${s}.`, "mod 10 — oxirgi raqamni oladi, div 10 — uni olib tashlaydi.");
  }
  // Ikkiga ko'paytirish
  for (const lim of [10, 50, 100, 1000, 30]) {
    let x = 1;
    let c = 0;
    while (x < lim) {
      x *= 2;
      c++;
    }
    t.c(3, `Natija qanday?\n${code(`x = 1\nc = 0\nWhile x < ${lim}\n    x = x * 2\n    c = c + 1\nOutput x & " " & c`)}`, distinct(`${x} ${c}`, [`${x / 2} ${c - 1}`, `${x} ${c + 1}`, `${lim} ${c}`], () => `${x * 2} ${c + 1}`), `x: 1 → ${Array.from({ length: c }, (_, i) => 2 ** (i + 1)).join(" → ")}. ${x} < ${lim} yolg'on bo'lganda to'xtaydi; c = ${c}.`);
  }
  // Juft sonlar yig'indisi
  for (const n of [6, 10, 12, 20]) {
    let s = 0;
    for (let i = 2; i <= n; i += 2) s += i;
    t.c(2, `Natija qanday?\n${code(`s = 0\nFor i = 2 to ${n} step 2\n    s = s + i\nOutput s`)}`, distinct(String(s), [String((n * (n + 1)) / 2), String(s - n), String(s + 2)], () => String(s + 4)), `i: ${Array.from({ length: n / 2 }, (_, k) => 2 * (k + 1)).join(" + ")} = ${s}.`, "step 2 — i ikkitadan oshadi.");
  }
  // Teskari sanash
  for (const n of [3, 4, 5]) {
    const seq = Array.from({ length: n }, (_, k) => n - k).join(" ");
    t.c(1, `Nima chiqadi?\n${code(`For i = ${n} to 1 step -1\n    Output i`)}`, [seq, Array.from({ length: n }, (_, k) => k + 1).join(" "), Array.from({ length: n + 1 }, (_, k) => n - k).join(" "), String(n)], `step −1 — i har safar 1 ga kamayadi: ${seq}.`);
  }
  // Do siklida shart darhol yolg'on
  for (const x of [10, 25, 7]) {
    t.c(3, `Natija qanday?\n${code(`x = ${x}\nc = 0\nDo\n    c = c + 1\nLoop While x < 5\nOutput c`)}`, ["1", "0", String(x), "Cheksiz sikl"], `Do avval tanani bajaradi (c = 1), keyin shartni tekshiradi: ${x} < 5 — yolg'on, sikl tugaydi. Do kamida bir marta ishlaydi.`, "Do — avval bajar, keyin tekshir.");
    t.c(2, `Natija qanday?\n${code(`x = ${x}\nc = 0\nWhile x < 5\n    c = c + 1\nOutput c`)}`, ["0", "1", String(x), "Cheksiz sikl"], `While shartni oldin tekshiradi: ${x} < 5 — yolg'on, tana bir marta ham bajarilmaydi. c = 0.`, "While — avval tekshir, keyin bajar.");
  }
  // Ko'paytirish jadvali
  for (const n of [3, 7, 9]) {
    t.w(2, `Sikl oxirida qanday son chiqadi? (faqat son)\n${code(`For i = 1 to 10\n    r = ${n} * i\nOutput r`)}`, String(n * 10), `Sikl tugaganda r oxirgi qiymatni saqlaydi: ${n} × 10 = ${n * 10}.`);
  }
});

export const flowGen = topic("cs8", "flow", (t, rand) => {
  const shapes: Pair[] = [
    { a: "Oval", b: "dastur boshlanishi yoki tugashi", why: "Oval — Main (boshlanish) va End (tugash)." },
    { a: "Parallelogramm", b: "foydalanuvchidan son kiritish (Input)", why: "Kiritish va chiqarish — parallelogramm." },
    { a: "Romb", b: "«ball >= 60» shartini tekshirish", why: "Shart (If) — romb: undan «Ha» va «Yo'q» yo'llari chiqadi." },
    { a: "To'g'ri to'rtburchak", b: "s = a + b hisoblash (Assign)", why: "Hisoblash va qiymat berish — to'g'ri to'rtburchak." },
    { a: "Strelka", b: "keyingi blokka o'tish tartibi", why: "Strelka bajarilish yo'nalishini ko'rsatadi." },
  ];
  pairQuestions(t, rand, shapes, { back: (p) => `Blok-sxemada ${p.b} qaysi shakl bilan ko'rsatiladi?`, fwd: (p) => `Blok-sxemadagi «${p.a}» nimani bildiradi?`, levels: [1, 2] });
  const blocks: Pair[] = [
    { a: "Declare", b: "o'zgaruvchi nomi va turini e'lon qilish" },
    { a: "Input", b: "klaviaturadan qiymat olish" },
    { a: "Output", b: "natijani ekranga chiqarish" },
    { a: "Assign", b: "o'zgaruvchiga hisoblangan qiymat berish" },
    { a: "If", b: "shartga qarab ikki yo'ldan birini tanlash" },
    { a: "While", b: "shart rost ekan takrorlash" },
    { a: "For", b: "hisoblagich bilan belgilangan marta takrorlash" },
  ];
  pairQuestions(t, rand, blocks, { fwd: (p) => `Flowgorithm'dagi «${p.a}» bloki nima qiladi?`, back: (p) => `Flowgorithm'da ${p.b} uchun qaysi blok ishlatiladi?`, levels: [2, 3] });
});

export const projectsGen = topic("cs8", "projects", (t) => {
  // Bankomat amallari ketma-ketligi
  const cases: [number, [string, number][]][] = [
    [100, [["yechish", 30], ["to'ldirish", 50], ["yechish", 200]]],
    [50, [["yechish", 60], ["to'ldirish", 20], ["yechish", 60]]],
    [200, [["yechish", 50], ["yechish", 50], ["yechish", 50]]],
    [0, [["to'ldirish", 70], ["yechish", 70], ["yechish", 10]]],
    [120, [["yechish", 120], ["to'ldirish", 40], ["yechish", 30]]],
  ];
  for (const [start, ops] of cases) {
    let bal = start;
    const steps: string[] = [];
    for (const [op, sum] of ops) {
      if (op === "to'ldirish") {
        bal += sum;
        steps.push(`+${sum} → ${bal}`);
      } else if (sum <= bal) {
        bal -= sum;
        steps.push(`−${sum} → ${bal}`);
      } else steps.push(`−${sum} rad etildi (balans ${bal})`);
    }
    const naive = start + ops.reduce((s, [op, x]) => s + (op === "to'ldirish" ? x : -x), 0);
    t.c(3, `Bankomat dasturi «summa <= balans» bo'lsagina pul beradi. Boshlang'ich balans ${start} ming. Amallar: ${ops.map(([o, x]) => `${o} ${x}`).join(", ")}. Oxirgi balans necha ming?`, distinct(String(bal), [String(naive), String(start), String(bal + 10)], () => String(bal + 20)), `Qadam-baqadam: ${steps.join("; ")}. Yetmagan summa berilmaydi, balans o'zgarmaydi.`, "Har yechishdan oldin «summa <= balans» tekshiriladi.");
  }
  // Login urinishlari
  for (const wrong of [1, 2, 3, 4]) {
    const res = wrong >= 3 ? "Bloklandi" : "Xush kelibsiz";
    t.c(2, `Login dasturi 3 ta xato urinishdan keyin bloklaydi. Foydalanuvchi ketma-ket ${wrong} marta xato parol kiritdi, keyin to'g'ri parolni kiritdi. Natija?`, [res, res === "Bloklandi" ? "Xush kelibsiz" : "Bloklandi", "Parol o'zgartirildi", "Dastur xato berdi"], wrong >= 3 ? "3-xatodan keyin hisoblagich 3 ga yetdi — dastur bloklaydi va keyingi (hatto to'g'ri) urinishni qabul qilmaydi." : `${wrong} ta xato — chegara (3) dan kam, keyingi to'g'ri parol qabul qilinadi.`, "Hisoblagich: xato bo'lsa urinish = urinish + 1; urinish == 3 → blok.");
  }
  // Kalkulyator
  for (const [a, op, b] of [[12, "+", 5], [20, "/", 4], [7, "*", 6], [9, "/", 0], [15, "-", 20]] as const) {
    const ans = op === "/" && b === 0 ? "Nolga bo'lish mumkin emas" : String(op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b);
    const wrongs = op === "/" && b === 0 ? ["0", "9", "Cheksiz"] : [String(a + b), String(a * b), "Nolga bo'lish mumkin emas"];
    t.c(2, `Kalkulyator: a = ${a}, amal = "${op}", b = ${b}. Nima chiqadi?\n${code(`If amal == "/" AND b == 0\n    Output "Nolga bo'lish mumkin emas"\nElse If amal == "+"\n    Output a + b\nElse If amal == "-"\n    Output a - b\nElse If amal == "*"\n    Output a * b\nElse\n    Output a / b`)}`, distinct(ans, wrongs, () => String(a - b)), ans === "Nolga bo'lish mumkin emas" ? "Birinchi shart rost: amal «/» va b = 0 — xabar chiqadi, bo'lish bajarilmaydi." : `Amal «${op}» uchun mos tarmoq ishlaydi: ${a} ${op} ${b} = ${ans}.`, "Nolga bo'lishni eng birinchi tekshiring.");
  }
});
