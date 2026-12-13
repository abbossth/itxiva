// Chat reaksiyalari: tezkor qator (xabar menyusi va hover tugmasi) va «+» bilan ochiladigan to'liq ro'yxat.
// Brauzer va server uchun umumiy — server faqat shu ro'yxatdagi emojini qabul qiladi.
import { PREMIUM_STICKERS, isPremiumSticker } from "./media-catalog";

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥", "🎉", "👏"];

export const REACTION_GROUPS: { title: string; emojis: string[] }[] = [
  { title: "Kayfiyat", emojis: ["😍", "🥰", "😎", "🤩", "🥳", "😁", "🤣", "😅", "😇", "🤗", "🤔", "🙄", "😴", "🤯", "😱", "😡", "😭", "💔"] },
  { title: "Qo'l va belgilar", emojis: ["🙏", "💪", "🤝", "🙌", "👌", "✌️", "👀", "💯", "✅", "❌", "⭐", "🏆", "💡", "📚", "🚀", "🎯", "☕", "🍀"] },
];

/** Premium reaksiyalar — animatsiyali stikerlar (id "a:fire" kabi), faqat IT Xiva Premium egalari qo'ya oladi */
export const PREMIUM_REACTIONS: string[] = PREMIUM_STICKERS.map((s) => s.id);
export const isPremiumReaction = (emoji: string) => isPremiumSticker(emoji);

/** Bir xabarga bitta odam nechta reaksiya qo'ya oladi */
export const REACTION_LIMIT = 1;
export const PREMIUM_REACTION_LIMIT = 3;

const ALL = new Set([...QUICK_REACTIONS, ...REACTION_GROUPS.flatMap((g) => g.emojis), ...PREMIUM_REACTIONS]);

export function isReaction(emoji: string): boolean {
  return ALL.has(emoji);
}

/**
 * Foydalanuvchining shu xabardagi reaksiyalari (qo'yilgan tartibda) bitta bosishdan keyin qanday bo'ladi:
 * bor emoji — olib tashlanadi; yangisi — qo'shiladi, limitdan oshsa eng eskisi tushib qoladi.
 */
export function nextReactions(mine: string[], emoji: string, premium: boolean): string[] {
  if (mine.includes(emoji)) return mine.filter((e) => e !== emoji);
  return [...mine, emoji].slice(-(premium ? PREMIUM_REACTION_LIMIT : REACTION_LIMIT));
}
