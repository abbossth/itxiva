// Sovg'alar katalogi (brauzerda ham ishlatiladi): coin evaziga boshqa o'quvchiga yuboriladi.
// Coin faqat yuboruvchidan yechiladi — oluvchiga coin o'tmaydi (coinni bir-biriga o'tkazib bo'lmaydi).

export interface GiftDef {
  id: string;
  emoji: string;
  title: string;
  price: number;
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
];

export const giftOf = (id: unknown): GiftDef | null => (typeof id === "string" ? GIFTS.find((g) => g.id === id) ?? null : null);

/** Bir kunda ko'pi bilan shuncha sovg'a yuborish mumkin */
export const GIFTS_PER_DAY = 20;
export const GIFT_MESSAGE_MAX = 80;
