import { DEFAULT_STYLE, nameStyleOf, type NameStyle, type PremiumStyle } from "@/lib/premium";

/**
 * «ITXiva» — tizim yuboruvchisi (hech qaysi foydalanuvchi emas): yangiliklar, eslatmalar va boshqa tizim xabarlari.
 * Shaxsiy suhbati faqat o'qish uchun, ismi yonida ko'k galochka.
 */
export const SYSTEM_SENDER_ID = "000000000000000000000a11";
export const SYSTEM_SENDER_NAME = "ITXiva";
export const SYSTEM_AVATAR = "/icons/icon-192.png";
export const SYSTEM_FULL_STYLE: PremiumStyle = { ...DEFAULT_STYLE, badge: "v:blue", bubble: "none" };
export const SYSTEM_STYLE: NameStyle = nameStyleOf(SYSTEM_FULL_STYLE);

export const isSystemId = (id: unknown) => String(id) === SYSTEM_SENDER_ID;
