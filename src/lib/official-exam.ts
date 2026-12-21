import { dateFromKey } from "@/lib/schedule";
import { groupShortName } from "@/lib/group-name";

// Rasmiy choraklik imtihon («Muhammad al-Xorazmiy vorislari» loyihasi) — maktab grafigi bo'yicha har guruhning
// vaqti va xonasi. O'quvchilar imtihon boshlanishidan 1 soat oldin chaqiriladi. Sof funksiyalar: brauzerda ham ishlaydi.

export interface OfficialSlot {
  code: string;
  grade: number;
  subject: "IT" | "Ingliz tili";
  mentor: string;
  start: string;
  end: string;
  room: string;
}

export const OFFICIAL_EXAM = {
  id: "q1-2026",
  title: "1-chorak rasmiy imtihoni",
  project: "Muhammad al-Xorazmiy vorislari",
  date: "2026-12-23",
  passPct: 60,
  /** Shuncha daqiqa oldin kelish kerak */
  arriveBeforeMin: 60,
  slots: [
    ["XSH-26IT-0801", 8, "IT", "Madrimov Xudayshukur", "10:00", "11:00", "101"],
    ["XSH-26I0810", 8, "IT", "Axmedov Abbosbek", "10:00", "12:00", "103"],
    ["XSH-26IT-0811", 8, "IT", "Jumanazarov Umidbek", "10:00", "13:00", "102"],
    ["XSH-26I0807", 8, "IT", "Ismailov Og'abek", "10:00", "14:00", "325"],
    ["XSH-26I0806", 8, "IT", "Baltayev Rustambek", "10:00", "15:00", "104"],
    ["XSH-26I0805", 8, "IT", "Avezov Zoirjon", "10:00", "16:00", "324"],
    ["XSH-26IT-0802", 8, "IT", "Madrimov Xudayshukur", "11:00", "12:00", "101"],
    ["XSH-25I0802", 8, "IT", "Axmedov Abbosbek", "11:00", "12:00", "103"],
    ["XSH-26I0808", 8, "IT", "Jumanazarov Umidbek", "11:00", "12:00", "102"],
    ["XSHM-25I0804", 8, "IT", "Ismailov Og'abek", "11:00", "12:00", "325"],
    ["XSH-25I0803", 8, "IT", "Baltayev Rustambek", "11:00", "12:00", "104"],
    ["XSH-26IT-0803", 8, "IT", "Madrimov Xudayshukur", "11:00", "12:00", "324"],
    ["XSH-26IT-0804", 8, "IT", "Madrimov Xudayshukur", "12:00", "13:00", "101"],
    ["XSH-24I0903", 9, "IT", "Axmedov Abbosbek", "12:00", "13:00", "103"],
    ["XSH-25I0801", 8, "IT", "Jumanazarov Umidbek", "12:00", "13:00", "102"],
    ["XSH-24I1002", 10, "IT", "Ismailov Og'abek", "12:00", "13:00", "325"],
    ["XSH-24I0905", 9, "IT", "Baltayev Rustambek", "12:00", "13:00", "104"],
    ["XSH-24I1003", 10, "IT", "Avezov Zoirjon", "12:00", "13:00", "324"],
    ["XSH-24I0902", 9, "IT", "Axmedov Abbosbek", "14:00", "15:00", "101"],
    ["XSH-24EN0903", 9, "Ingliz tili", "Xudarganova Mahliyo", "14:00", "15:30", "103"],
    ["XSH-26IT-0809", 8, "IT", "Jumanazarov Umidbek", "14:00", "15:00", "102"],
    ["XSH-24EN1002", 10, "Ingliz tili", "Abdullayeva Ozoda", "14:00", "15:30", "325"],
    ["XSH-24EN0905", 9, "Ingliz tili", "Abdullayeva Ozoda", "14:00", "15:30", "104"],
    ["XSH-24EN1003", 10, "Ingliz tili", "Xudarganova Mahliyo", "14:00", "15:30", "324"],
    ["XSH-24EN0902", 9, "Ingliz tili", "Xajanoyazova Aksana", "15:00", "16:30", "101"],
    ["XSH-24I1101", 11, "IT", "Axmedov Abbosbek", "15:30", "16:30", "103"],
    ["XSH-24EN0904", 9, "Ingliz tili", "Abdullayeva Ozoda", "15:00", "16:30", "102"],
    ["XSH-24I1104", 11, "IT", "Ismailov Og'abek", "15:30", "16:30", "325"],
    ["XSH-24I1007", 10, "IT", "Avezov Zoirjon", "15:30", "16:30", "104"],
    ["XSH-24I1005", 10, "IT", "Avezov Zoirjon", "15:30", "16:30", "324"],
    ["XSH-24I0904", 9, "IT", "Baltayev Rustambek", "16:30", "17:30", "102"],
    ["XSH-24EN1007", 10, "Ingliz tili", "Xudarganova Mahliyo", "16:30", "18:00", "104"],
    ["XSH-24EN1005", 10, "Ingliz tili", "Xudarganova Mahliyo", "16:30", "18:00", "324"],
    ["XSH-24I1102", 11, "IT", "Jumanazarov Umidbek", "16:30", "17:30", "104"],
  ].map(([code, grade, subject, mentor, start, end, room]) => ({ code, grade, subject, mentor, start, end, room }) as OfficialSlot),
};

const UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const WEEKDAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Guruh nomidan grafikdagi qatorni topadi ("XSH-25I0802" — tire va bo'shliqlarsiz solishtiriladi) */
export function officialSlotFor(groupName: string): OfficialSlot | null {
  const n = norm(groupName);
  if (!n) return null;
  return OFFICIAL_EXAM.slots.find((s) => norm(s.code) === n) ?? null;
}

export interface OfficialExamView {
  title: string;
  project: string;
  groupCode: string;
  groupLabel: string;
  /** "23-dekabr, chorshanba" */
  dateLabel: string;
  dateKey: string;
  start: string;
  end: string;
  /** Kelish vaqti: boshlanishdan 1 soat oldin */
  arriveBy: string;
  room: string;
  passPct: number;
  startAt: string;
  endAt: string;
  arriveAt: string;
}

const hhmm = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

export function officialDateLabel(dateKey = OFFICIAL_EXAM.date): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${d}-${UZ_MONTHS[m - 1]}, ${WEEKDAYS[wd]}`;
}

export function officialViewFor(group: { name: string; shortName?: string | null }): OfficialExamView | null {
  const slot = officialSlotFor(group.name);
  if (!slot) return null;
  const startAt = dateFromKey(OFFICIAL_EXAM.date, slot.start);
  const endAt = dateFromKey(OFFICIAL_EXAM.date, slot.end);
  const arriveAt = new Date(startAt.getTime() - OFFICIAL_EXAM.arriveBeforeMin * 60_000);
  return {
    title: OFFICIAL_EXAM.title,
    project: OFFICIAL_EXAM.project,
    groupCode: slot.code,
    groupLabel: groupShortName(group),
    dateLabel: officialDateLabel(),
    dateKey: OFFICIAL_EXAM.date,
    start: slot.start,
    end: slot.end,
    arriveBy: hhmm(arriveAt),
    room: slot.room,
    passPct: OFFICIAL_EXAM.passPct,
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
    arriveAt: arriveAt.toISOString(),
  };
}

/** Imtihon tugaguncha ko'rsatiladi */
export function officialVisible(view: OfficialExamView | null, now = new Date()): view is OfficialExamView {
  return Boolean(view) && now.getTime() < new Date(view!.endAt).getTime();
}

/** Telegram / ITXiva xabari uchun matn bloki */
export function officialExamText(v: OfficialExamView, html: boolean): string {
  const b = (s: string) => (html ? `<b>${s}</b>` : s);
  return [
    `📅 ${b(v.dateLabel)}`,
    `⏰ Imtihon: ${b(`${v.start}–${v.end}`)}`,
    `🚶 Kelish: ${b(`${v.arriveBy} gacha`)} (1 soat oldin)`,
    `🚪 Xona: ${b(v.room)}`,
    `🎯 O'tish uchun: ${b(`${v.passPct}% dan yuqori ball`)}`,
  ].join("\n");
}
