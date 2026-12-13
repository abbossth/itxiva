// Chat reaksiyalari: tezkor qator (xabar menyusi va hover tugmasi) va «+» bilan ochiladigan to'liq ro'yxat.
// Brauzer va server uchun umumiy — server faqat shu ro'yxatdagi emojini qabul qiladi.

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🔥", "🎉", "👏"];

export const REACTION_GROUPS: { title: string; emojis: string[] }[] = [
  { title: "Kayfiyat", emojis: ["😍", "🥰", "😎", "🤩", "🥳", "😁", "🤣", "😅", "😇", "🤗", "🤔", "🙄", "😴", "🤯", "😱", "😡", "😭", "💔"] },
  { title: "Qo'l va belgilar", emojis: ["🙏", "💪", "🤝", "🙌", "👌", "✌️", "👀", "💯", "✅", "❌", "⭐", "🏆", "💡", "📚", "🚀", "🎯", "☕", "🍀"] },
];

const ALL = new Set([...QUICK_REACTIONS, ...REACTION_GROUPS.flatMap((g) => g.emojis)]);

export function isReaction(emoji: string): boolean {
  return ALL.has(emoji);
}
