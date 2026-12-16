// Sovg'alar katalogi (brauzerda ham ishlatiladi), Telegramdagidek: coin evaziga sovg'a sotib olinadi va boshqaga
// (yoki o'ziga) beriladi. Sovg'a — coin emas: oluvchiga coin o'tmaydi va sovg'ani coinga qaytarib bo'lmaydi.
// Sanoqli (limited) sovg'alar cheklangan sonda chiqariladi va har biri raqamlanadi (#12 / 300).
// Qimmat sovg'alar — maxsus chizilgan rasm (art) va nodirlik (rarity) bilan: porlaydi va yaltiraydi.
// Unvonli (honor) sovg'a profilda ism ostida yaltiroq unvon bo'lib ko'rinadi (profilda yashirilmagan bo'lsa).

export type GiftRarity = "common" | "rare" | "epic" | "legendary";
export type GiftCollection = "classic" | "newyear" | "birthday" | "chess";
export type GiftArt = "chess-crown" | "chess-knight" | "chess-queen" | "snow-globe" | "gold-box" | "star-2027" | "fireworks" | "royal-cake" | "party-crown";

export interface GiftDef {
  id: string;
  emoji: string;
  title: string;
  price: number;
  /** Sanoqli sovg'a: jami chiqariladigan soni */
  limit?: number;
  rarity?: GiftRarity;
  collection?: GiftCollection;
  /** Maxsus chizilgan rasm (bo'lmasa — emoji) */
  art?: GiftArt;
  /** Profilda ko'rinadigan unvon */
  honor?: string;
  /** Qisqa tavsif (tanlash oynasida) */
  note?: string;
}

export const GIFTS: GiftDef[] = [
  { id: "rose", emoji: "🌹", title: "Atirgul", price: 15 },
  { id: "juice", emoji: "🧃", title: "Sharbat", price: 20 },
  { id: "chocolate", emoji: "🍫", title: "Shokolad", price: 30 },
  { id: "star", emoji: "⭐", title: "Yulduz", price: 40 },
  { id: "teddy", emoji: "🧸", title: "Ayiqcha", price: 60 },
  { id: "cake", emoji: "🎂", title: "Tort", price: 100, collection: "birthday" },
  { id: "rocket", emoji: "🚀", title: "Raketa", price: 150, rarity: "rare" },
  { id: "trophy", emoji: "🏆", title: "Kubok", price: 250, rarity: "rare" },
  { id: "diamond", emoji: "💎", title: "Olmos", price: 500, rarity: "epic" },
  { id: "crown", emoji: "👑", title: "Toj", price: 1000, rarity: "epic" },

  // 🎄 Yangi yil to'plami
  { id: "xmas-tree", emoji: "🎄", title: "Yangi yil archasi", price: 120, limit: 300, rarity: "rare", collection: "newyear" },
  { id: "snowman", emoji: "☃️", title: "Qorbobo do'sti", price: 300, limit: 100, rarity: "rare", collection: "newyear" },
  { id: "ny-fireworks", emoji: "🎆", title: "Bayram mushagi", price: 400, rarity: "epic", collection: "newyear", art: "fireworks", note: "Osmonni yoritadi" },
  { id: "ny-snow-globe", emoji: "🔮", title: "Sehrli qor shari", price: 700, rarity: "epic", collection: "newyear", art: "snow-globe", note: "Ichida qor yog'adi" },
  { id: "unicorn", emoji: "🦄", title: "Yagona shox", price: 800, limit: 30, rarity: "epic", collection: "newyear" },
  { id: "ny-gold-box", emoji: "🎁", title: "Oltin sovg'a qutisi", price: 1200, rarity: "legendary", collection: "newyear", art: "gold-box", honor: "🎁 Saxiy Qorbobo", note: "Unvon: Saxiy Qorbobo" },
  { id: "ny-2027", emoji: "🌟", title: "2027 yulduzi", price: 2027, limit: 27, rarity: "legendary", collection: "newyear", art: "star-2027", honor: "🌟 2027 yulduzi", note: "Atigi 27 ta · unvon" },

  // 🎂 Tug'ilgan kun
  { id: "bd-balloons", emoji: "🎈", title: "Sharlar to'plami", price: 80, collection: "birthday" },
  { id: "bd-royal-cake", emoji: "🎂", title: "Uch qavatli tort", price: 450, rarity: "epic", collection: "birthday", art: "royal-cake", note: "Shamlari yonib turadi" },
  { id: "bd-party-crown", emoji: "👑", title: "Tug'ilgan kun toji", price: 900, rarity: "legendary", collection: "birthday", art: "party-crown", honor: "🎉 Kun qahramoni", note: "Unvon: Kun qahramoni" },

  // ♛ Shaxmat ishqibozlari uchun
  { id: "chess-knight", emoji: "♞", title: "Oltin ot", price: 350, rarity: "epic", collection: "chess", art: "chess-knight", note: "Kutilmagan yurish ustasi" },
  { id: "chess-queen", emoji: "♛", title: "Farzin", price: 800, rarity: "epic", collection: "chess", art: "chess-queen", honor: "♛ Shaxmat ustasi", note: "Unvon: Shaxmat ustasi" },
  { id: "chess-crown", emoji: "♔", title: "Shaxmat toji", price: 1500, limit: 50, rarity: "legendary", collection: "chess", art: "chess-crown", honor: "♔ Shaxmat qiroli", note: "Atigi 50 ta · unvon" },
];

export const GIFT_COLLECTIONS: { id: GiftCollection | "all"; label: string }[] = [
  { id: "all", label: "Hammasi" },
  { id: "newyear", label: "🎄 Yangi yil" },
  { id: "birthday", label: "🎂 Tug'ilgan kun" },
  { id: "chess", label: "♛ Shaxmat" },
  { id: "classic", label: "🎁 Klassik" },
];

export const RARITY_LABEL: Record<GiftRarity, string> = { common: "Oddiy", rare: "Nodir", epic: "Epik", legendary: "Afsonaviy" };

export const giftOf = (id: unknown): GiftDef | null => (typeof id === "string" ? GIFTS.find((g) => g.id === id) ?? null : null);
export const collectionOf = (g: GiftDef): GiftCollection => g.collection ?? "classic";
export const rarityOf = (g: GiftDef): GiftRarity => g.rarity ?? "common";

/** Bir kunda ko'pi bilan shuncha sovg'a yuborish mumkin */
export const GIFTS_PER_DAY = 20;
export const GIFT_MESSAGE_MAX = 150;
