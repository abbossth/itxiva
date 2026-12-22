// Sovg'alar katalogi (brauzerda ham ishlatiladi), Telegramdagidek: coin evaziga sovg'a sotib olinadi va boshqaga
// (yoki o'ziga) beriladi. Oddiy sovg'a — coin emas: oluvchiga coin o'tmaydi va qaytarib bo'lmaydi.
// Unikal va noyob sovg'ani (1–10 nusxa) esa «Sovg'a bozori»da boshqa o'quvchiga sotish mumkin (sotuvchiga 80%, 20% — komissiya).
// Sanoqli (limited) sovg'alar cheklangan sonda chiqariladi va har biri raqamlanadi (#12 / 300).
// Qimmat sovg'alar — maxsus chizilgan rasm (art) va nodirlik (rarity) bilan: porlaydi va yaltiraydi.
// Unvonli (honor) sovg'a profilda ism ostida yaltiroq unvon bo'lib ko'rinadi (profilda yashirilmagan bo'lsa).

/** mythic — «Noyob»: 1–2 nusxali antikvar sovg'alar */
export type GiftRarity = "common" | "rare" | "epic" | "legendary" | "mythic";
export type GiftCollection = "classic" | "newyear" | "birthday" | "chess" | "unique" | "antique" | "luxury";
export type GiftArt =
  | "chess-crown"
  | "chess-knight"
  | "chess-queen"
  | "snow-globe"
  | "gold-box"
  | "star-2027"
  | "fireworks"
  | "royal-cake"
  | "party-crown"
  | "dragon"
  | "phoenix"
  | "crystal-castle"
  | "ringed-planet"
  | "astrolabe"
  | "jewel-egg"
  | "minaret"
  | "pocket-watch"
  | "golden-jug"
  | "lux-watch"
  | "hypercar"
  | "supercar-red"
  | "supercar-yellow"
  | "flagship-phone"
  | "private-jet"
  | "yacht"
  | "rose"
  | "juice"
  | "chocolate"
  | "star"
  | "teddy"
  | "cake"
  | "rocket"
  | "trophy"
  | "diamond"
  | "crown"
  | "xmas-tree"
  | "snowman"
  | "balloons";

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
  { id: "rose", emoji: "🌹", title: "Atirgul", price: 15, art: "rose" },
  { id: "juice", emoji: "🧃", title: "Sharbat", price: 20, art: "juice" },
  { id: "chocolate", emoji: "🍫", title: "Shokolad", price: 30, art: "chocolate" },
  { id: "star", emoji: "⭐", title: "Yulduz", price: 40, art: "star" },
  { id: "teddy", emoji: "🧸", title: "Ayiqcha", price: 60, art: "teddy" },
  { id: "cake", emoji: "🎂", title: "Tort", price: 100, collection: "birthday", art: "cake" },
  { id: "rocket", emoji: "🚀", title: "Raketa", price: 150, rarity: "rare", art: "rocket" },
  { id: "trophy", emoji: "🏆", title: "Kubok", price: 250, rarity: "rare", art: "trophy" },
  { id: "diamond", emoji: "💎", title: "Olmos", price: 500, rarity: "epic", art: "diamond" },
  { id: "crown", emoji: "👑", title: "Toj", price: 1000, rarity: "epic", art: "crown" },

  // 🎄 Yangi yil to'plami
  { id: "xmas-tree", emoji: "🎄", title: "Yangi yil archasi", price: 120, limit: 300, rarity: "rare", collection: "newyear", art: "xmas-tree" },
  { id: "snowman", emoji: "☃️", title: "Qorbobo do'sti", price: 300, limit: 100, rarity: "rare", collection: "newyear", art: "snowman" },
  { id: "ny-fireworks", emoji: "🎆", title: "Bayram mushagi", price: 400, rarity: "epic", collection: "newyear", art: "fireworks", note: "Osmonni yoritadi" },
  { id: "ny-snow-globe", emoji: "🔮", title: "Sehrli qor shari", price: 700, rarity: "epic", collection: "newyear", art: "snow-globe", note: "Ichida qor yog'adi" },
  { id: "unicorn", emoji: "🦄", title: "Yagona shox", price: 800, limit: 30, rarity: "epic", collection: "newyear" },
  { id: "ny-gold-box", emoji: "🎁", title: "Oltin sovg'a qutisi", price: 1200, rarity: "legendary", collection: "newyear", art: "gold-box", honor: "🎁 Saxiy Qorbobo", note: "Unvon: Saxiy Qorbobo" },
  { id: "ny-2027", emoji: "🌟", title: "2027 yulduzi", price: 1500, limit: 27, rarity: "legendary", collection: "newyear", art: "star-2027", honor: "🌟 2027 yulduzi", note: "Atigi 27 ta · unvon" },

  // 🎂 Tug'ilgan kun
  { id: "bd-balloons", emoji: "🎈", title: "Sharlar to'plami", price: 80, collection: "birthday", art: "balloons" },
  { id: "bd-royal-cake", emoji: "🎂", title: "Uch qavatli tort", price: 450, rarity: "epic", collection: "birthday", art: "royal-cake", note: "Shamlari yonib turadi" },
  { id: "bd-party-crown", emoji: "👑", title: "Tug'ilgan kun toji", price: 900, rarity: "legendary", collection: "birthday", art: "party-crown", honor: "🎉 Kun qahramoni", note: "Unvon: Kun qahramoni" },

  // ♛ Shaxmat ishqibozlari uchun
  { id: "chess-knight", emoji: "♞", title: "Oltin ot", price: 350, rarity: "epic", collection: "chess", art: "chess-knight", note: "Kutilmagan yurish ustasi" },
  { id: "chess-queen", emoji: "♛", title: "Farzin", price: 800, rarity: "epic", collection: "chess", art: "chess-queen", honor: "♛ Shaxmat ustasi", note: "Unvon: Shaxmat ustasi" },
  { id: "chess-crown", emoji: "♔", title: "Shaxmat toji", price: 1100, limit: 50, rarity: "legendary", collection: "chess", art: "chess-crown", honor: "♔ Shaxmat qiroli", note: "Atigi 50 ta · unvon" },

  // 💠 Unikal dizayn — 7–10 nusxa
  { id: "u-ringed-planet", emoji: "🪐", title: "Oltin sayyora", price: 1200, limit: 10, rarity: "legendary", collection: "unique", art: "ringed-planet", note: "Atigi 10 ta" },
  { id: "u-crystal-castle", emoji: "🏰", title: "Billur qasr", price: 1400, limit: 9, rarity: "legendary", collection: "unique", art: "crystal-castle", note: "Atigi 9 ta" },
  { id: "u-phoenix", emoji: "🔥", title: "Olovli feniks", price: 1700, limit: 8, rarity: "legendary", collection: "unique", art: "phoenix", honor: "🔥 Feniks", note: "Atigi 8 ta · unvon" },
  { id: "u-dragon", emoji: "🐉", title: "Oltin ajdar", price: 1900, limit: 7, rarity: "legendary", collection: "unique", art: "dragon", honor: "🐉 Ajdar sohibi", note: "Atigi 7 ta · unvon" },

  // 🏺 Antikvar — noyob, 1–2 nusxa
  { id: "a-golden-jug", emoji: "🏺", title: "Antikvar oltin ko'za", price: 2400, limit: 2, rarity: "mythic", collection: "antique", art: "golden-jug", honor: "🏺 Antikvar ko'za", note: "Atigi 2 ta · unvon" },
  { id: "a-pocket-watch", emoji: "⌚", title: "Antikvar cho'ntak soati", price: 2700, limit: 2, rarity: "mythic", collection: "antique", art: "pocket-watch", honor: "⏳ Vaqt sohibi", note: "Atigi 2 ta · unvon" },
  { id: "a-minaret", emoji: "🕌", title: "Xiva minorasi", price: 3100, limit: 2, rarity: "mythic", collection: "antique", art: "minaret", honor: "🕌 Xiva merosi", note: "Atigi 2 ta · unvon" },
  { id: "a-jewel-egg", emoji: "🥚", title: "Zargar tuxumi", price: 3700, limit: 1, rarity: "mythic", collection: "antique", art: "jewel-egg", honor: "💎 Zargar xazinasi", note: "Yagona · unvon" },
  { id: "a-astrolabe", emoji: "✴️", title: "Xorazmiy usturlobi", price: 4500, limit: 1, rarity: "mythic", collection: "antique", art: "astrolabe", honor: "✦ Xorazmiy vorisi", note: "Yagona · unvon" },

  // 💎 Hashamat — juda cheklangan (1–3 nusxa)
  { id: "x-phone", emoji: "📱", title: "Flagman smartfon Pro Max", price: 2200, limit: 3, rarity: "legendary", collection: "luxury", art: "flagship-phone", note: "Atigi 3 ta" },
  { id: "x-watch", emoji: "⌚", title: "Oltin xronograf", price: 2800, limit: 3, rarity: "legendary", collection: "luxury", art: "lux-watch", honor: "⌚ Hashamat soati", note: "Atigi 3 ta · unvon" },
  { id: "x-supercar-yellow", emoji: "🏎️", title: "Sariq superkar", price: 4100, limit: 2, rarity: "mythic", collection: "luxury", art: "supercar-yellow", honor: "🏎️ Superkar egasi", note: "Atigi 2 ta · unvon" },
  { id: "x-supercar-red", emoji: "🏎️", title: "Qizil superkar", price: 4100, limit: 2, rarity: "mythic", collection: "luxury", art: "supercar-red", honor: "🏁 Poyga qiroli", note: "Atigi 2 ta · unvon" },
  { id: "x-yacht", emoji: "🛥️", title: "Shaxsiy yaxta", price: 5200, limit: 1, rarity: "mythic", collection: "luxury", art: "yacht", honor: "🛥️ Dengiz sultoni", note: "Yagona · unvon" },
  { id: "x-jet", emoji: "✈️", title: "Shaxsiy samolyot", price: 5600, limit: 1, rarity: "mythic", collection: "luxury", art: "private-jet", honor: "✈️ Osmon egasi", note: "Yagona · unvon" },
  { id: "x-hypercar", emoji: "🚘", title: "Giperkar", price: 6000, limit: 1, rarity: "mythic", collection: "luxury", art: "hypercar", honor: "👑 Giperkar egasi", note: "Yagona · eng qimmati" },
];

export const GIFT_COLLECTIONS: { id: GiftCollection | "all"; label: string }[] = [
  { id: "all", label: "Hammasi" },
  { id: "luxury", label: "💎 Hashamat" },
  { id: "antique", label: "🏺 Antikvar" },
  { id: "unique", label: "💠 Unikal" },
  { id: "newyear", label: "🎄 Yangi yil" },
  { id: "birthday", label: "🎂 Tug'ilgan kun" },
  { id: "chess", label: "♛ Shaxmat" },
  { id: "classic", label: "🎁 Klassik" },
];

export const RARITY_LABEL: Record<GiftRarity, string> = { common: "Oddiy", rare: "Nodir", epic: "Epik", legendary: "Afsonaviy", mythic: "Noyob" };

export const giftOf = (id: unknown): GiftDef | null => (typeof id === "string" ? GIFTS.find((g) => g.id === id) ?? null : null);
export const collectionOf = (g: GiftDef): GiftCollection => g.collection ?? "classic";
export const rarityOf = (g: GiftDef): GiftRarity => g.rarity ?? "common";

/** Bir kunda ko'pi bilan shuncha sovg'a yuborish mumkin */
export const GIFTS_PER_DAY = 20;
export const GIFT_MESSAGE_MAX = 150;

/** Profil tepasidagi «Noyob kolleksiya»: sanoqli afsonaviy va noyob sovg'alar */
export const isTreasure = (g: GiftDef): boolean => Boolean(g.limit) && (g.rarity === "legendary" || g.rarity === "mythic");
export const TREASURE_IDS: readonly string[] = GIFTS.filter(isTreasure).map((g) => g.id);

// ── Sovg'a bozori ──
/** Bozorda faqat unikal va noyob sovg'alar sotiladi: 1–10 nusxali, afsonaviy yoki noyob */
export const MARKET_MAX_COPIES = 10;
export const isSellable = (g: GiftDef): boolean => Boolean(g.limit) && g.limit! <= MARKET_MAX_COPIES && (g.rarity === "legendary" || g.rarity === "mythic");
/** Tizim komissiyasi: 20% (xaridor to'liq narxni to'laydi, sotuvchiga 80%) */
export const MARKET_FEE = 0.2;
export const sellerShare = (price: number): number => Math.floor(price * (1 - MARKET_FEE));
/** Sovg'ani olgandan keyin shuncha vaqt sotuvga qo'yib bo'lmaydi */
export const MARKET_HOLD_MS = 3 * 86_400_000;
/** Bir kunda ko'pi bilan nechta sovg'ani sotuvga qo'yish mumkin */
export const MARKET_LISTINGS_PER_DAY = 3;
