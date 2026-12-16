// Sovg'alar katalogi (brauzerda ham ishlatiladi), Telegramdagidek: coin evaziga sovg'a sotib olinadi va boshqaga
// (yoki o'ziga) beriladi. Sovg'a — coin emas: oluvchiga coin o'tmaydi va sovg'ani coinga qaytarib bo'lmaydi.
// Sanoqli (limited) sovg'alar cheklangan sonda chiqariladi va har biri raqamlanadi (#12 / 300).

export interface GiftDef {
  id: string;
  emoji: string;
  title: string;
  price: number;
  /** Sanoqli sovg'a: jami chiqariladigan soni */
  limit?: number;
}

export const GIFTS: GiftDef[] = [
  { id: "rose", emoji: "🌹", title: "Atirgul", price: 15 },
  { id: "juice", emoji: "🧃", title: "Sharbat", price: 20 },
  { id: "chocolate", emoji: "🍫", title: "Shokolad", price: 30 },
  { id: "star", emoji: "⭐", title: "Yulduz", price: 40 },
  { id: "teddy", emoji: "🧸", title: "Ayiqcha", price: 60 },
  { id: "cake", emoji: "🎂", title: "Tort", price: 100 },
  { id: "rocket", emoji: "🚀", title: "Raketa", price: 150 },
  { id: "trophy", emoji: "🏆", title: "Kubok", price: 250 },
  { id: "diamond", emoji: "💎", title: "Olmos", price: 500 },
  { id: "crown", emoji: "👑", title: "Toj", price: 1000 },
  // Sanoqli (Yangi yil to'plami)
  { id: "xmas-tree", emoji: "🎄", title: "Yangi yil archasi", price: 120, limit: 300 },
  { id: "snowman", emoji: "☃️", title: "Qorbobo do'sti", price: 300, limit: 100 },
  { id: "unicorn", emoji: "🦄", title: "Yagona shox", price: 800, limit: 30 },
];

export const giftOf = (id: unknown): GiftDef | null => (typeof id === "string" ? GIFTS.find((g) => g.id === id) ?? null : null);

/** Bir kunda ko'pi bilan shuncha sovg'a yuborish mumkin */
export const GIFTS_PER_DAY = 20;
export const GIFT_MESSAGE_MAX = 150;
