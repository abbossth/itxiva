import { ChatMessage, ChatRead, ChatRoom } from "@/lib/db/models/chat.model";

/** O'quvchilar o'chirgan suhbatlar `cutoff` dan oldin yashirilgan bo'lsa — xona, o'qishlar va qolgan xabarlar o'chadi */
export async function purgeHiddenChatRooms(cutoff: Date): Promise<number> {
  const rooms = await ChatRoom.find({ hiddenAt: { $ne: null, $lt: cutoff } }).select("_id").limit(500).lean();
  if (rooms.length === 0) return 0;
  const ids = rooms.map((r) => r._id);
  await ChatMessage.deleteMany({ roomId: { $in: ids } });
  await ChatRead.deleteMany({ roomId: { $in: ids } });
  await ChatRoom.deleteMany({ _id: { $in: ids } });
  return ids.length;
}
