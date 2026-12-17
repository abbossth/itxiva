// Bildirishnoma turlari. Bu fayl brauzerda ham ishlatiladi (profil sozlamalari), shuning uchun serverga bog'liq emas.

export type NotificationType =
  // O'quvchi
  | "homework_graded"
  | "lesson_new"
  | "material_new"
  | "exam_new"
  | "exam_reminder"
  | "homework_due"
  | "coins_changed"
  | "order_status"
  | "product_new"
  | "level_up"
  | "quest_new"
  | "quest_result"
  | "weekly_result"
  | "live_game"
  // Ikkala rol: chat (shaxsiy xabar va o'z guruhlari)
  | "chat_message"
  // Ikkala rol: coin evaziga sovg'a olindi
  | "gift_received"
  // Ikkala rol: saytdagi yangiliklar («Nima yangi»)
  | "platform_news"
  // Mentor
  | "quest_submitted"
  | "homework_submitted"
  | "order_new"
  | "exam_finished"
  | "student_game_new"
  // Ikkala rol
  | "lesson_reminder";

export interface NotificationOption {
  type: NotificationType;
  label: string;
  description: string;
}

export const STUDENT_NOTIFICATIONS: NotificationOption[] = [
  { type: "lesson_reminder", label: "Dars eslatmasi", description: "Dars boshlanishiga bir soat qolganda" },
  { type: "chat_message", label: "Chat xabarlari", description: "Shaxsiy xabar yoki guruhingizda yangi xabar kelganda (bitta suhbatdan 10 daqiqada ko'pi bilan bittasi)" },
  { type: "gift_received", label: "Sovg'a", description: "Kimdir sizga sovg'a yuborganda" },
  { type: "platform_news", label: "Sayt yangiliklari", description: "Saytga yangi imkoniyat qo'shilganda (bir yangilanishda bitta xabar)" },
  { type: "live_game", label: "Jonli o'yin", description: "Ustoz yoki o'quvchi guruhingiz/sinfingiz uchun jonli o'yin ochganda — sovrinlar va \"Qo'shilish\" tugmasi bilan" },
  { type: "homework_graded", label: "Vazifa tekshirildi", description: "Baho, izoh yoki qayta ishlashga qaytarilgani" },
  { type: "lesson_new", label: "Yangi dars", description: "Guruhingizga yangi dars nashr etilganda" },
  { type: "material_new", label: "Yangi material", description: "Darsga video, fayl yoki havola qo'shilganda" },
  { type: "exam_new", label: "Yangi test yoki imtihon", description: "Test yoki imtihon e'lon qilinganda" },
  { type: "exam_reminder", label: "Imtihon eslatmasi", description: "Ochiq imtihonni hali topshirmagan bo'lsangiz — kuniga 3 marta (08:00, 13:00, 19:00), hammasini topshirguningizcha" },
  { type: "homework_due", label: "Vazifa muddati yaqin", description: "Muddat tugashiga bir kun qolganda eslatma" },
  { type: "coins_changed", label: "Coin o'zgarishi", description: "Coin berilganda yoki olinganda, sababi bilan" },
  { type: "order_status", label: "Buyurtma holati", description: "Buyurtma qabul qilindi, rad etildi yoki topshirildi" },
  { type: "product_new", label: "Do'konda yangi mahsulot", description: "Do'konga yangi sovg'a qo'shilganda" },
  { type: "quest_result", label: "Topshiriq natijasi", description: "Yuborgan ishingiz tasdiqlanganda yoki rad etilganda" },
  { type: "level_up", label: "Yangi daraja", description: "Yangi darajaga chiqqaningizda va bonus berilganda" },
  { type: "quest_new", label: "Yangi topshiriq", description: "Guruhingiz uchun yangi topshiriq e'lon qilinganda" },
  { type: "weekly_result", label: "Haftalik natija", description: "Haftalik masala yakunlari e'lon qilinganda" },
];

export const MENTOR_NOTIFICATIONS: NotificationOption[] = [
  { type: "lesson_reminder", label: "Dars eslatmasi", description: "Har bir guruh darsi boshlanishiga bir soat qolganda" },
  { type: "chat_message", label: "Chat xabarlari", description: "Shaxsiy xabar yoki siz a'zo guruhda yangi xabar kelganda" },
  { type: "gift_received", label: "Sovg'a", description: "O'quvchi sizga sovg'a yuborganda" },
  { type: "platform_news", label: "Sayt yangiliklari", description: "Saytga yangi imkoniyat qo'shilganda (bir yangilanishda bitta xabar)" },
  { type: "homework_submitted", label: "Yangi vazifa javobi", description: "O'quvchi uyga vazifa topshirganda" },
  { type: "order_new", label: "Do'kon so'rovi", description: "O'quvchi do'kondan buyurtma berganda" },
  { type: "exam_finished", label: "Imtihon yakunlandi", description: "Imtihon vaqti tugaganda qisqa statistika" },
  { type: "quest_submitted", label: "Topshiriqqa yangi dalil", description: "O'quvchi topshiriq uchun ish yoki sertifikat yuborganda" },
  { type: "student_game_new", label: "O'quvchi jonli o'yin ochdi", description: "O'quvchi guruhi yoki butun sinf uchun jonli o'yin yaratganda — kim, qaysi tur va kimlar uchun" },
];

export function notificationsForRole(role: "mentor" | "student"): NotificationOption[] {
  return role === "mentor" ? MENTOR_NOTIFICATIONS : STUDENT_NOTIFICATIONS;
}

const ALL_TYPES = new Set<string>([...STUDENT_NOTIFICATIONS, ...MENTOR_NOTIFICATIONS].map((n) => n.type));

export function isNotificationType(value: unknown): value is NotificationType {
  return typeof value === "string" && ALL_TYPES.has(value);
}

/** Sozlamada aniq o'chirilmagan har qanday tur yoqilgan hisoblanadi */
export function isNotificationEnabled(prefs: Record<string, boolean> | null | undefined, type: NotificationType): boolean {
  return prefs?.[type] !== false;
}
