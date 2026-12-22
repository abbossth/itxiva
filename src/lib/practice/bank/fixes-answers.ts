// O'quvchilar to'g'ri yozsa ham qabul qilinmagan yozma javoblar: savol kaliti bo'yicha qo'shimcha qabul qilinadigan javoblar.
// Asl javoblar saqlanadi, bular faqat oxiriga qo'shiladi (savol matni va kaliti o'zgarmaydi).

export const EXTRA_ANSWERS: Record<string, string[]> = {
  "cs8.internet.1962e761d7": ["it", "itcha", "kuchukcha belgisi", "sobachka", "at"],
  "cs8.os.5e4a242b5b": ["Ctrl+Alt+Del", "Ctrl+Alt+Delete"],
  "cs8.typing.65ce025e2e": ["J K L", "JKL", "J K L ; '", "J, K, L, ;"],
  "cs8.git.abf559bc11": ["clone", "git clone <havola>"],
  "cs8.loops.5e222cd630": ["parametrli", "parametrli sikl", "for sikli", "for loop"],
  "cs8.loops.b4f64965f4": ["Do-While", "Do While", "do while"],
  "cs8.hardware.9c802b7160": ["motherboard", "ona plata (motherboard)", "asosiy plata"],
  "cs8.linear.8c55522bdc": ["360000", "360 000", "360 ming"],
  "cs8.linear.b3bf62cb35": ["320000", "320 000", "320 ming"],
  "cs8.linear.335ce77415": ["150000", "150 000", "150 ming"],
  "cs8.linear.d77b96ef26": ["600000", "600 000", "600 ming"],
  "ux10.principles.d1f8354c4c": ["4.5 : 1", "4,5"],
  "ux10.principles.f58a18b549": ["4,5:1", "4,5", "4.5 : 1"],
  "ux10.stories.ab92bab3fe": ["toki", "shunda"],
  "ux10.elements.a46c7c486c": ["CTA", "primary button", "call to action", "call-to-action"],
};

// Ikki variant ham to'g'ri deb hisoblash mumkin bo'lgan savollar: chalg'ituvchi (xato) variant boshqasiga almashtiriladi.
// "=" — asl variant saqlanadi. Variantlar soni o'zgarmaydi (fixes.ts dagi qoida).
export const AMBIGUOUS_FIXES: Record<string, string[]> = {
  // «How might we» savolini tuzish — Define oxiri; Ideate ham to'g'ri deb o'ylash mumkin edi
  "ux10.ucd.0807c90012": ["=", "=", "Empathize", "="],
  // Qadamlarni 6 tadan 3 taga qisqartirish — Simplicity ham deyish mumkin edi
  "ux10.principles.b1b23451a8": ["=", "Branding (brend)", "=", "="],
  // Radius yoki oraliqni tokenlar bilan ham boshqarish mumkin — «Dizayn tokenlari» variantini olib tashlaymiz
  "ux10.uikit.0471365dff": ["=", "=", "=", "Smart animate (o'tish)"],
  "ux10.uikit.19c1ca79a0": ["=", "Smart animate (o'tish)", "=", "="],
};
