"use server";

import { markSubmissionOffTopic } from "@/lib/homework-offtopic";
import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { connectToDatabase } from "@/lib/db/connect";
import { Lesson, IHomework, IMaterial } from "@/lib/db/models/lesson.model";
import {
  HomeworkSubmission,
  HomeworkStatus,
  IHomeworkFile,
  IHomeworkIntegrity,
} from "@/lib/db/models/homework-submission.model";
import { PENDING_INTEGRITY, runIntegrityCheck } from "@/lib/homework-integrity";
import { applyHomeworkGrade } from "@/lib/homework-grade";
import { autoGradeHomework } from "@/lib/homework-auto-grade";
import { Group } from "@/lib/db/models/group.model";
import { User } from "@/lib/db/models/user.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { getCurrentUser, requireAuth, requireMentor, requireStudent } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { getDownloadPresignedUrl } from "@/lib/storage/r2";
import {
  homeworkGradeSchema,
  homeworkAppealSchema,
  homeworkAppealRejectSchema,
  homeworkReturnSchema,
  homeworkSubmitSchema,
} from "@/lib/validations/homework.schema";
import { DEFAULT_HOMEWORK_COINS, type HomeworkState } from "@/lib/homework-status";
import { notify, notifyMentors, sendNotifications } from "@/lib/notifications/notify";
import { formatDateTimeUz } from "@/lib/utils";
import { groupShortName } from "@/lib/group-name";
import { ActionResult } from "./auth.actions";
import { compareUz } from "@/lib/sort-uz";

const isObjectId = (id: unknown): id is string => typeof id === "string" && mongoose.isValidObjectId(id);

export interface HomeworkTask {
  instructions: string;
  attachments: IMaterial[];
  dueAt: string | null;
  coinsReward: number;
}

export interface IntegrityMatchView {
  percent: number;
  /** Faqat mentorga: o'quvchiga boshqa o'quvchining ismi ko'rsatilmaydi */
  studentId?: string;
  fullName?: string;
  groupName?: string;
  lessonId?: string;
}

export interface IntegrityView {
  status: IHomeworkIntegrity["status"];
  similarity: number;
  matches: IntegrityMatchView[];
  aiScore: number | null;
  aiSignals: string[];
  checkedAt: string | null;
}

export interface HomeworkSubmissionView {
  _id: string;
  text: string;
  links: string[];
  files: IHomeworkFile[];
  status: HomeworkStatus;
  submittedAt: string;
  isLate: boolean;
  attempt: number;
  score: number | null;
  feedback: string;
  coinsAwarded: number;
  gradedAt: string | null;
  /** null — hali tekshirilmagan (tekshiruv qo'shilishidan oldingi javob) */
  integrity: IntegrityView | null;
  /** Bahoni AI avtomatik qo'ygan */
  autoGraded: boolean;
  /** Faqat mentorga: AI avtomatik bahosining holati va izohi */
  aiGrade: { status: "pending" | "done" | "failed" | "skipped"; note: string } | null;
  /** O'quvchining bahoga e'tirozi */
  appeal: { status: "open" | "accepted" | "rejected"; reason: string; answer: string; at: string } | null;
  /** Yana nechta e'tiroz yuborish mumkin */
  appealsLeft: number;
}

interface SubmissionLean {
  _id: mongoose.Types.ObjectId;
  text?: string;
  links?: string[];
  files?: IHomeworkFile[];
  status: HomeworkStatus;
  submittedAt: Date;
  isLate?: boolean;
  attempt?: number;
  score?: number | null;
  feedback?: string;
  coinsAwarded?: number;
  gradedAt?: Date | null;
  integrity?: IHomeworkIntegrity | null;
  autoGraded?: boolean;
  aiGrade?: { status: "pending" | "done" | "failed" | "skipped"; note?: string } | null;
  appeal?: { status: "open" | "accepted" | "rejected"; reason?: string; answer?: string; at: Date } | null;
  appealCount?: number;
}

function toIntegrityView(i: IHomeworkIntegrity | null | undefined, forMentor: boolean): IntegrityView | null {
  if (!i) return null;
  return {
    status: i.status,
    similarity: i.similarity ?? 0,
    matches: (i.matches ?? []).map((m) =>
      forMentor
        ? {
            percent: m.percent,
            studentId: m.studentId.toString(),
            fullName: m.fullName,
            groupName: m.groupName,
            lessonId: m.lessonId.toString(),
          }
        : { percent: m.percent }
    ),
    aiScore: i.aiScore ?? null,
    aiSignals: i.aiSignals ?? [],
    checkedAt: i.checkedAt ? new Date(i.checkedAt).toISOString() : null,
  };
}

function toSubmissionView(s: SubmissionLean, forMentor: boolean): HomeworkSubmissionView {
  return {
    _id: s._id.toString(),
    text: s.text ?? "",
    links: s.links ?? [],
    files: (s.files ?? []).map((f) => ({ key: f.key, name: f.name, mimeType: f.mimeType, size: f.size })),
    status: s.status,
    submittedAt: new Date(s.submittedAt).toISOString(),
    isLate: Boolean(s.isLate),
    attempt: s.attempt ?? 1,
    score: s.score ?? null,
    feedback: s.feedback ?? "",
    coinsAwarded: s.coinsAwarded ?? 0,
    gradedAt: s.gradedAt ? new Date(s.gradedAt).toISOString() : null,
    integrity: toIntegrityView(s.integrity, forMentor),
    autoGraded: Boolean(s.autoGraded),
    aiGrade: forMentor && s.aiGrade?.status ? { status: s.aiGrade.status, note: s.aiGrade.note ?? "" } : null,
    appeal: s.appeal?.status ? { status: s.appeal.status, reason: s.appeal.reason ?? "", answer: s.appeal.answer ?? "", at: new Date(s.appeal.at).toISOString() } : null,
    appealsLeft: Math.max(0, MAX_APPEALS - (s.appealCount ?? 0)),
  };
}

/** Bitta javob bo'yicha e'tirozlar chegarasi */
const MAX_APPEALS = 2;

function toTask(hw: IHomework): HomeworkTask {
  return {
    instructions: hw.instructions ?? "",
    attachments: JSON.parse(JSON.stringify(hw.attachments ?? [])) as IMaterial[],
    dueAt: hw.dueAt ? new Date(hw.dueAt).toISOString() : null,
    coinsReward: hw.coinsReward ?? DEFAULT_HOMEWORK_COINS,
  };
}

function revalidateHomework(lessonId: string) {
  // Navigatsiyadagi vazifalar soni layout'da hisoblanadi
  revalidatePath("/", "layout");
  revalidatePath(`/lessons/${lessonId}`);
  revalidatePath(`/mentor/homework/${lessonId}`);
}

/* ------------------------------------------------------------------ */
/* O'quvchi                                                             */
/* ------------------------------------------------------------------ */

/** Dars sahifasi uchun: vazifa va o'quvchining o'z javobi */
export async function getHomeworkForStudent(
  lessonId: string
): Promise<{ task: HomeworkTask; submission: HomeworkSubmissionView | null } | null> {
  const session = await requireAuth();
  if (!isObjectId(lessonId)) return null;
  await connectToDatabase();

  const lesson = await Lesson.findById(lessonId).select("groupId isPublished homework").lean();
  if (!lesson?.homework) return null;
  // Mentor yopiq (hali ochilmagan) vazifani ham ko'radi — dars sahifasida uni shu guruh uchun ochadi
  const hasContent = Boolean(lesson.homework.instructions?.trim() || lesson.homework.attachments?.length);
  if (!lesson.homework.isEnabled && (session.role === "student" || !hasContent)) return null;
  if (session.role === "student") {
    if (!lesson.isPublished || lesson.groupId.toString() !== session.groupId) return null;
  }

  const submission =
    session.role === "student"
      ? await HomeworkSubmission.findOne({ lessonId, studentId: session.userId }).lean<SubmissionLean>()
      : null;

  return { task: toTask(lesson.homework), submission: submission ? toSubmissionView(submission, false) : null };
}

export async function submitHomeworkAction(input: unknown): Promise<ActionResult> {
  const session = await requireStudent();
  const parsed = homeworkSubmitSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0].message };
  }
  const { lessonId, text, links, files } = parsed.data;
  const authoring = parsed.data.authoring ?? null;
  if (!isObjectId(lessonId)) return { success: false, message: "Dars topilmadi" };

  const rate = checkRateLimit(`hw_submit_${session.userId}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, message: "Juda ko'p urinish. Birozdan keyin qayta yuboring" };
  }

  await connectToDatabase();
  const lesson = await Lesson.findById(lessonId).select("groupId isPublished homework title").lean();
  if (
    !lesson ||
    !lesson.isPublished ||
    !lesson.homework?.isEnabled ||
    !session.groupId ||
    lesson.groupId.toString() !== session.groupId
  ) {
    return { success: false, message: "Uyga vazifa topilmadi" };
  }

  // Fayl kalitlari faqat shu o'quvchining shu dars uchun yuklagan fayllari bo'lishi mumkin
  const prefix = `homework/${lessonId}/${session.userId}/`;
  if (files.some((f) => !f.key.startsWith(prefix) || f.key.includes(".."))) {
    return { success: false, message: "Fayl noto'g'ri. Qaytadan yuklab ko'ring" };
  }

  const existing = await HomeworkSubmission.findOne({ lessonId, studentId: session.userId });
  if (existing?.status === "graded") {
    return { success: false, message: "Vazifa baholangan — qayta yuborib bo'lmaydi" };
  }

  const now = new Date();
  const dueAt = lesson.homework.dueAt ? new Date(lesson.homework.dueAt) : null;
  // Ustoz qayta ishlashga qaytargan javob: kechikish birinchi topshirilgan vaqt bo'yicha qoladi — muddatdan keyin
  // qaytarilgan bo'lsa ham, o'z vaqtida topshirgan o'quvchi «kechikdi» deb coin'dan 20% yo'qotmaydi
  // (mavzuga aloqasiz deb qaytarilgani bundan mustasno — muddatni «band qilib qo'yish» bo'lmasin)
  const isLate = existing?.status === "returned" && !existing.offTopic ? Boolean(existing.isLate) : Boolean(dueAt && now.getTime() > dueAt.getTime());

  let submissionId: string;
  if (existing) {
    existing.text = text;
    existing.links = links;
    existing.files = files;
    existing.status = "submitted";
    existing.submittedAt = now;
    existing.isLate = isLate;
    existing.attempt = (existing.attempt ?? 1) + 1;
    existing.integrity = { ...PENDING_INTEGRITY };
    existing.authoring = authoring;
    existing.autoGraded = false;
    existing.aiGrade = null;
    existing.offTopic = false;
    // Atomik: shu orada ustoz (yoki AI) baholagan bo'lsa — baho "yuborilgan"ga qaytib ketmaydi
    const saved = await HomeworkSubmission.updateOne({ _id: existing._id, status: { $ne: "graded" } }, existing.$getChanges());
    if (saved.matchedCount === 0) {
      return { success: false, message: "Vazifa baholangan — qayta yuborib bo'lmaydi" };
    }
    submissionId = existing._id.toString();
  } else {
    try {
      const created = await HomeworkSubmission.create({
        lessonId,
        groupId: lesson.groupId,
        studentId: session.userId,
        text,
        links,
        files,
        status: "submitted",
        submittedAt: now,
        isLate,
        integrity: { ...PENDING_INTEGRITY },
        authoring,
      });
      submissionId = created._id.toString();
    } catch (err) {
      // Ikki marta tez bosilganda unikal indeks ikkinchisini rad etadi
      if ((err as { code?: number }).code === 11000) {
        return { success: false, message: "Javob allaqachon yuborilgan. Sahifani yangilang" };
      }
      throw err;
    }
  }

  const group = await Group.findById(lesson.groupId).select("name").lean();
  notifyMentors("homework_submitted", {
    lessonId,
    lessonTitle: lesson.title,
    studentName: session.fullName,
    groupName: group?.name,
    isLate,
    resubmitted: Boolean(existing),
  });

  // Plagiat va AI tekshiruvi, keyin AI avtomatik bahosi — javobdan keyin fonda ishlaydi, o'quvchi kutib qolmaydi
  after(async () => {
    try {
      await runIntegrityCheck(submissionId);
      revalidateHomework(lessonId);
    } catch (error) {
      console.error("Homework integrity check error:", error);
    }
    try {
      if ((await autoGradeHomework(submissionId)) === "graded") revalidateHomework(lessonId);
    } catch (error) {
      console.error("Homework auto-grade error:", error);
    }
  });

  revalidateHomework(lessonId);
  return {
    success: true,
    message: isLate ? "Javob yuborildi (muddatdan keyin)" : "Javob yuborildi",
  };
}

export interface MyHomeworkItem {
  lessonId: string;
  lessonTitle: string;
  quarter: number;
  order: number;
  dueAt: string | null;
  coinsReward: number;
  state: HomeworkState;
  isLate: boolean;
  score: number | null;
  coinsAwarded: number;
}

/** O'quvchining barcha vazifalari (o'z guruhining nashr etilgan darslari bo'yicha) */
export async function getMyHomeworkList(): Promise<MyHomeworkItem[]> {
  const session = await requireStudent();
  if (!session.groupId) return [];
  await connectToDatabase();

  const lessons = await Lesson.find({
    groupId: session.groupId,
    isPublished: true,
    "homework.isEnabled": true,
  })
    .select("title quarter order homework date")
    .sort({ date: -1, order: -1 })
    .lean();
  if (lessons.length === 0) return [];

  const submissions = await HomeworkSubmission.find({
    studentId: session.userId,
    lessonId: { $in: lessons.map((l) => l._id) },
  }).lean<(SubmissionLean & { lessonId: mongoose.Types.ObjectId })[]>();
  const byLesson = new Map(submissions.map((s) => [s.lessonId.toString(), s]));

  return lessons.map((l) => {
    const sub = byLesson.get(l._id.toString());
    return {
      lessonId: l._id.toString(),
      lessonTitle: l.title,
      quarter: l.quarter,
      order: l.order,
      dueAt: l.homework?.dueAt ? new Date(l.homework.dueAt).toISOString() : null,
      coinsReward: l.homework?.coinsReward ?? DEFAULT_HOMEWORK_COINS,
      state: sub ? sub.status : "missing",
      isLate: Boolean(sub?.isLate),
      score: sub?.score ?? null,
      coinsAwarded: sub?.coinsAwarded ?? 0,
    };
  });
}

/** Darslar ro'yxatidagi belgi uchun: darsId -> vazifa holati */
export async function getMyHomeworkStates(lessonIds: string[]): Promise<Record<string, HomeworkState>> {
  const session = await requireStudent();
  const ids = lessonIds.filter(isObjectId);
  if (ids.length === 0) return {};
  await connectToDatabase();
  const submissions = await HomeworkSubmission.find({ studentId: session.userId, lessonId: { $in: ids } })
    .select("lessonId status")
    .lean();
  const result: Record<string, HomeworkState> = {};
  for (const s of submissions) result[s.lessonId.toString()] = s.status;
  return result;
}

/* ------------------------------------------------------------------ */
/* Mentor                                                               */
/* ------------------------------------------------------------------ */

export interface HomeworkOverviewItem {
  lessonId: string;
  lessonTitle: string;
  quarter: number;
  order: number;
  isPublished: boolean;
  groupId: string;
  groupName: string;
  groupShortName: string;
  dueAt: string | null;
  totalStudents: number;
  submitted: number;
  ungraded: number;
  graded: number;
}

/** Vazifasi bor darslar: nechta o'quvchi topshirgan / tekshirilmagan */
export async function getHomeworkOverviewForMentor(groupId?: string): Promise<HomeworkOverviewItem[]> {
  await requireMentor();
  await connectToDatabase();

  const filter: Record<string, unknown> = { "homework.isEnabled": true };
  if (groupId && isObjectId(groupId)) filter.groupId = groupId;

  const lessons = await Lesson.find(filter)
    .select("title quarter order isPublished groupId homework date")
    .sort({ date: -1, order: -1 })
    .limit(200)
    .lean();
  if (lessons.length === 0) return [];

  const groupIds = [...new Set(lessons.map((l) => l.groupId.toString()))];
  const [groups, studentCounts, stats] = await Promise.all([
    Group.find({ _id: { $in: groupIds } }).select("name shortName").lean(),
    User.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { role: "student", groupId: { $in: groupIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
      { $group: { _id: "$groupId", count: { $sum: 1 } } },
    ]),
    HomeworkSubmission.aggregate<{ _id: { lessonId: mongoose.Types.ObjectId; status: HomeworkStatus }; count: number }>([
      { $match: { lessonId: { $in: lessons.map((l) => l._id) } } },
      { $group: { _id: { lessonId: "$lessonId", status: "$status" }, count: { $sum: 1 } } },
    ]),
  ]);

  const groupNames = new Map(groups.map((g) => [g._id.toString(), g.name]));
  const groupShorts = new Map(groups.map((g) => [g._id.toString(), groupShortName(g)]));
  const totals = new Map(studentCounts.map((c) => [c._id.toString(), c.count]));
  const byLesson = new Map<string, Partial<Record<HomeworkStatus, number>>>();
  for (const s of stats) {
    const key = s._id.lessonId.toString();
    byLesson.set(key, { ...byLesson.get(key), [s._id.status]: s.count });
  }

  return lessons.map((l) => {
    const st = byLesson.get(l._id.toString()) ?? {};
    const gid = l.groupId.toString();
    return {
      lessonId: l._id.toString(),
      lessonTitle: l.title,
      quarter: l.quarter,
      order: l.order,
      isPublished: l.isPublished,
      groupId: gid,
      groupName: groupNames.get(gid) ?? "—",
      groupShortName: groupShorts.get(gid) ?? "—",
      dueAt: l.homework?.dueAt ? new Date(l.homework.dueAt).toISOString() : null,
      totalStudents: totals.get(gid) ?? 0,
      submitted: (st.submitted ?? 0) + (st.graded ?? 0) + (st.returned ?? 0),
      ungraded: st.submitted ?? 0,
      graded: st.graded ?? 0,
    };
  });
}

export interface HomeworkInboxItem {
  submissionId: string;
  studentId: string;
  studentName: string;
  groupId: string;
  groupName: string;
  groupShortName: string;
  lessonId: string;
  lessonTitle: string;
  order: number;
  status: HomeworkStatus;
  submittedAt: string;
  isLate: boolean;
  attempt: number;
  score: number | null;
  /** Javob tarkibi: matn bor-yo'qligi, havolalar va fayllar soni */
  hasText: boolean;
  links: number;
  files: number;
  /** Plagiat/AI tekshiruvi; null — tekshirilmagan */
  integrity: IntegrityView | null;
  /** O'quvchi bahoga e'tiroz bildirgan (ko'rib chiqilmagan) */
  appealOpen: boolean;
}

/**
 * Barcha guruhlar bo'yicha javoblar ro'yxati: tekshirilmaganlar (eng eskisi birinchi — navbat tartibida)
 * va so'nggi baholangan/qaytarilganlar. Navigatsiyadagi son aynan shu ro'yxatdagi tekshirilmaganlar soni.
 */
export async function getHomeworkInbox(): Promise<{ pending: HomeworkInboxItem[]; recent: HomeworkInboxItem[] }> {
  await requireMentor();
  await connectToDatabase();

  type Row = Pick<SubmissionLean, "_id" | "status" | "submittedAt" | "isLate" | "attempt" | "score" | "integrity" | "appeal"> & {
    lessonId: mongoose.Types.ObjectId;
    studentId: mongoose.Types.ObjectId;
    hasText: boolean;
    nLinks: number;
    nFiles: number;
  };
  // Ro'yxat uchun javob matni, havolalar va fayllar yuklanmaydi — baza faqat bor-yo'qligi va sonini qaytaradi
  const fields = {
    lessonId: 1,
    studentId: 1,
    status: 1,
    submittedAt: 1,
    isLate: 1,
    attempt: 1,
    score: 1,
    integrity: 1,
    appeal: 1,
    hasText: { $gt: [{ $strLenCP: { $trim: { input: { $ifNull: ["$text", ""] } } } }, 0] },
    nLinks: { $size: { $ifNull: ["$links", []] } },
    nFiles: { $size: { $ifNull: ["$files", []] } },
  };
  const [pendingDocs, recentDocs] = await Promise.all([
    // Navbatda: tekshirilmaganlar va bahosiga e'tiroz bildirilganlar
    HomeworkSubmission.find({ $or: [{ status: "submitted" }, { "appeal.status": "open" }] }).select(fields).sort({ submittedAt: 1 }).limit(500).lean<Row[]>(),
    HomeworkSubmission.find({ status: { $in: ["graded", "returned"] } }).select(fields).sort({ gradedAt: -1, submittedAt: -1 }).limit(50).lean<Row[]>(),
  ]);
  const all = [...pendingDocs, ...recentDocs];
  if (all.length === 0) return { pending: [], recent: [] };

  const [lessons, students] = await Promise.all([
    Lesson.find({ _id: { $in: all.map((s) => s.lessonId) } }).select("title order groupId").lean(),
    User.find({ _id: { $in: all.map((s) => s.studentId) } }).select("fullName").lean(),
  ]);
  const groups = await Group.find({ _id: { $in: lessons.map((l) => l.groupId) } }).select("name shortName").lean();
  const lessonById = new Map(lessons.map((l) => [l._id.toString(), l]));
  const studentById = new Map(students.map((u) => [u._id.toString(), u.fullName]));
  const groupById = new Map(groups.map((g) => [g._id.toString(), g]));

  const toItem = (s: Row): HomeworkInboxItem[] => {
    const lesson = lessonById.get(s.lessonId.toString());
    const studentName = studentById.get(s.studentId.toString());
    // O'chirilgan dars yoki o'quvchining javobini ochib bo'lmaydi
    if (!lesson || !studentName) return [];
    // Javob dars guruhida ko'rinadi (o'quvchi keyin boshqa guruhga ko'chgan bo'lsa ham)
    const group = groupById.get(lesson.groupId.toString());
    return [
      {
        submissionId: s._id.toString(),
        studentId: s.studentId.toString(),
        studentName,
        groupId: lesson.groupId.toString(),
        groupName: group?.name ?? "—",
        groupShortName: group ? groupShortName(group) : "—",
        lessonId: lesson._id.toString(),
        lessonTitle: lesson.title,
        order: lesson.order,
        status: s.status,
        submittedAt: new Date(s.submittedAt).toISOString(),
        isLate: Boolean(s.isLate),
        attempt: s.attempt ?? 1,
        score: s.score ?? null,
        hasText: Boolean(s.hasText),
        links: s.nLinks ?? 0,
        files: s.nFiles ?? 0,
        integrity: toIntegrityView(s.integrity, true),
        appealOpen: s.appeal?.status === "open",
      },
    ];
  };

  return { pending: pendingDocs.flatMap(toItem), recent: recentDocs.flatMap(toItem) };
}

export interface LessonHomeworkStats {
  totalStudents: number;
  /** Javob yuborganlar (tekshirilmagan + baholangan + qaytarilgan) */
  submitted: number;
  ungraded: number;
  graded: number;
  returned: number;
  dueAt: string | null;
}

/** Darslar ro'yxati uchun: har bir vazifali darsning topshirish holati (dars ID -> sonlar) */
export async function getHomeworkStatsForLessons(lessonIds: string[]): Promise<Record<string, LessonHomeworkStats>> {
  await requireMentor();
  const ids = lessonIds.filter(isObjectId).slice(0, 300);
  if (ids.length === 0) return {};
  await connectToDatabase();

  const lessons = await Lesson.find({ _id: { $in: ids }, "homework.isEnabled": true })
    .select("groupId homework.dueAt")
    .lean();
  if (lessons.length === 0) return {};

  const groupIds = [...new Set(lessons.map((l) => l.groupId.toString()))];
  const [studentCounts, stats] = await Promise.all([
    User.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { role: "student", groupId: { $in: groupIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
      { $group: { _id: "$groupId", count: { $sum: 1 } } },
    ]),
    HomeworkSubmission.aggregate<{ _id: { lessonId: mongoose.Types.ObjectId; status: HomeworkStatus }; count: number }>([
      { $match: { lessonId: { $in: lessons.map((l) => l._id) } } },
      { $group: { _id: { lessonId: "$lessonId", status: "$status" }, count: { $sum: 1 } } },
    ]),
  ]);
  const totals = new Map(studentCounts.map((c) => [c._id.toString(), c.count]));
  const byLesson = new Map<string, Partial<Record<HomeworkStatus, number>>>();
  for (const s of stats) {
    const key = s._id.lessonId.toString();
    byLesson.set(key, { ...byLesson.get(key), [s._id.status]: s.count });
  }

  const result: Record<string, LessonHomeworkStats> = {};
  for (const l of lessons) {
    const st = byLesson.get(l._id.toString()) ?? {};
    result[l._id.toString()] = {
      totalStudents: totals.get(l.groupId.toString()) ?? 0,
      submitted: (st.submitted ?? 0) + (st.graded ?? 0) + (st.returned ?? 0),
      ungraded: st.submitted ?? 0,
      graded: st.graded ?? 0,
      returned: st.returned ?? 0,
      dueAt: l.homework?.dueAt ? new Date(l.homework.dueAt).toISOString() : null,
    };
  }
  return result;
}

export interface HomeworkJournal {
  lessons: { _id: string; order: number; title: string; dueAt: string | null; isPublished: boolean }[];
  students: {
    studentId: string;
    fullName: string;
    /** dars ID -> holat (yozuv yo'q bo'lsa — topshirilmagan) */
    cells: Record<string, { state: HomeworkStatus; score: number | null; isLate: boolean }>;
    /** Topshirgan vazifalari soni (qaytarilgani hisobga kirmaydi) */
    done: number;
    avgScore: number | null;
  }[];
}

/** Vazifalar jurnali: guruh o'quvchilari x chorakdagi vazifali darslar */
export async function getHomeworkJournal(groupId: string, quarter: number): Promise<HomeworkJournal | null> {
  await requireMentor();
  if (!isObjectId(groupId) || !Number.isInteger(quarter) || quarter < 1 || quarter > 4) return null;
  await connectToDatabase();

  const lessons = await Lesson.find({ groupId, quarter, "homework.isEnabled": true })
    .select("title order isPublished homework.dueAt")
    .sort({ order: 1 })
    .lean();
  const [students, submissions] = await Promise.all([
    User.find({ groupId, role: "student" }).select("fullName").sort({ fullName: 1 }).lean(),
    HomeworkSubmission.find({ lessonId: { $in: lessons.map((l) => l._id) } })
      .select("lessonId studentId status score isLate")
      .lean(),
  ]);

  const byStudent = new Map<string, HomeworkJournal["students"][number]["cells"]>();
  for (const s of submissions) {
    const key = s.studentId.toString();
    if (!byStudent.has(key)) byStudent.set(key, {});
    byStudent.get(key)![s.lessonId.toString()] = { state: s.status, score: s.score ?? null, isLate: Boolean(s.isLate) };
  }

  return {
    lessons: lessons.map((l) => ({
      _id: l._id.toString(),
      order: l.order,
      title: l.title,
      dueAt: l.homework?.dueAt ? new Date(l.homework.dueAt).toISOString() : null,
      isPublished: l.isPublished,
    })),
    students: students.map((st) => {
      const cells = byStudent.get(st._id.toString()) ?? {};
      const list = Object.values(cells);
      const scores = list.filter((c) => c.state === "graded" && c.score !== null).map((c) => c.score as number);
      return {
        studentId: st._id.toString(),
        fullName: st.fullName,
        cells,
        done: list.filter((c) => c.state !== "returned").length,
        avgScore: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      };
    }),
  };
}

/** Vazifani hali topshirmagan (yoki qayta ishlashga qaytarilgan) o'quvchilarga Telegram eslatmasi */
export async function remindMissingHomeworkAction(lessonId: string): Promise<ActionResult<{ sent: number; pending: number }>> {
  const mentor = await requireMentor();
  if (!isObjectId(lessonId)) return { success: false, message: "Dars topilmadi" };
  await connectToDatabase();

  const lesson = await Lesson.findById(lessonId).select("title groupId isPublished homework").lean();
  if (!lesson?.homework?.isEnabled) return { success: false, message: "Bu darsda uyga vazifa yo'q" };
  if (!lesson.isPublished) return { success: false, message: "Dars qoralamada — o'quvchilar uni hali ko'rmaydi" };

  const [students, done] = await Promise.all([
    User.find({ groupId: lesson.groupId, role: "student" }).select("_id").lean(),
    HomeworkSubmission.find({ lessonId, status: { $in: ["submitted", "graded"] } }).select("studentId").lean(),
  ]);
  const doneIds = new Set(done.map((d) => d.studentId.toString()));
  const pending = students.map((s) => s._id).filter((id) => !doneIds.has(id.toString()));
  if (pending.length === 0) return { success: false, message: "Hamma topshirgan — eslatma kerak emas" };

  // Bir vazifa bo'yicha eslatma tez-tez yuborilmaydi
  const rate = checkRateLimit(`hw_remind_${lessonId}`, 1, 10 * 60_000);
  if (!rate.allowed) {
    return { success: false, message: `Eslatma hozirgina yuborilgan. ${Math.ceil(rate.resetInSeconds / 60)} daqiqadan keyin qayta yuborish mumkin` };
  }

  const sent = await sendNotifications({ ids: pending }, "homework_due", {
    lessonId,
    lessonTitle: lesson.title,
    dueLabel: lesson.homework.dueAt ? formatDateTimeUz(lesson.homework.dueAt) : "belgilanmagan",
    fromMentor: true,
  });
  await AuditLog.create({
    actorId: mentor.userId,
    action: "HOMEWORK_REMINDER",
    details: { lessonId, pending: pending.length, sent },
  });

  return {
    success: true,
    message:
      sent > 0
        ? `${sent} ta o'quvchiga eslatma yuborildi${sent < pending.length ? ` (${pending.length - sent} tasi Telegram'ni ulamagan)` : ""}`
        : "Topshirmaganlarning hech biri Telegram'ni ulamagan — eslatma ketmadi",
    data: { sent, pending: pending.length },
  };
}

export interface HomeworkRosterRow {
  studentId: string;
  fullName: string;
  login: string;
  state: HomeworkState;
  submission: HomeworkSubmissionView | null;
}

export interface HomeworkRoster {
  lesson: { _id: string; title: string; quarter: number; order: number; isPublished: boolean };
  group: { _id: string; name: string; grade: number } | null;
  task: HomeworkTask;
  rows: HomeworkRosterRow[];
}

/** Bitta vazifa: guruhning BARCHA o'quvchilari (topshirmaganlar ham) */
export async function getHomeworkRoster(lessonId: string): Promise<HomeworkRoster | null> {
  await requireMentor();
  if (!isObjectId(lessonId)) return null;
  await connectToDatabase();

  const lesson = await Lesson.findById(lessonId).select("title quarter order isPublished groupId homework").lean();
  if (!lesson?.homework?.isEnabled) return null;

  // Mentor vazifani ochdi: AI ishlamay qolgan (yoki osilib qolgan) javoblar fonda darhol qayta tekshiriladi
  kickAiRetries(lessonId);

  const [group, students, submissions] = await Promise.all([
    Group.findById(lesson.groupId).select("name grade").lean(),
    User.find({ groupId: lesson.groupId, role: "student" }).select("fullName login").lean(),
    HomeworkSubmission.find({ lessonId })
      .populate("studentId", "fullName login")
      .lean<(SubmissionLean & { studentId: { _id: mongoose.Types.ObjectId; fullName: string; login: string } | null })[]>(),
  ]);

  const rows = new Map<string, HomeworkRosterRow>();
  for (const st of students) {
    rows.set(st._id.toString(), {
      studentId: st._id.toString(),
      fullName: st.fullName,
      login: st.login,
      state: "missing",
      submission: null,
    });
  }
  for (const s of submissions) {
    // Keyin boshqa guruhga ko'chirilgan o'quvchining javobi ham ko'rinadi
    if (!s.studentId) continue;
    rows.set(s.studentId._id.toString(), {
      studentId: s.studentId._id.toString(),
      fullName: s.studentId.fullName,
      login: s.studentId.login,
      state: s.status,
      submission: toSubmissionView(s, true),
    });
  }

  return {
    lesson: {
      _id: lesson._id.toString(),
      title: lesson.title,
      quarter: lesson.quarter,
      order: lesson.order,
      isPublished: lesson.isPublished,
    },
    group: group ? { _id: group._id.toString(), name: group.name, grade: group.grade } : null,
    task: toTask(lesson.homework),
    rows: [...rows.values()].sort((a, b) => compareUz(a.fullName, b.fullName)),
  };
}

export async function gradeHomeworkAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const parsed = homeworkGradeSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  const { submissionId, score, feedback, coins } = parsed.data;
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  const r = await applyHomeworkGrade({ submissionId, score, feedback, coins, gradedBy: mentor.userId });
  if (!r.ok) return { success: false, message: r.message };
  // Ochiq e'tiroz bo'lsa — ustoz qayta baholadi: e'tiroz yopiladi (yangi izoh — javob)
  await HomeworkSubmission.updateOne(
    { _id: submissionId, "appeal.status": "open" },
    { $set: { "appeal.status": "accepted", "appeal.answer": feedback, "appeal.resolvedAt": new Date(), "appeal.resolvedBy": mentor.userId } }
  );
  revalidateHomework(r.lessonId);
  return { success: true, message: "Baho saqlandi" };
}

/** Shu vazifadagi AI ishlamay qolgan javoblarni fonda qayta ishga tushiradi (bir vaqtda 3 tagacha, 2 daqiqadan eskilari) */
const AI_KICK_STALE_MS = 2 * 60_000;
function kickAiRetries(lessonId: string) {
  after(async () => {
    try {
      const stale = new Date(Date.now() - AI_KICK_STALE_MS);
      const subs = await HomeworkSubmission.find({
        lessonId,
        status: "submitted",
        $or: [{ "aiGrade.status": "failed", "aiGrade.at": { $lte: stale } }, { "aiGrade.status": "pending", "aiGrade.at": { $lte: new Date(Date.now() - 10 * 60_000) } }],
      })
        .select("_id integrity.status")
        .limit(3)
        .lean();
      for (const s of subs) {
        if (s.integrity?.status === "failed") await runIntegrityCheck(String(s._id)).catch(() => {});
        await autoGradeHomework(String(s._id)).catch(() => {});
      }
      if (subs.length > 0) revalidateHomework(lessonId);
    } catch (error) {
      console.error("AI retry kick error:", error);
    }
  });
}

/** Mentor "Hozir qayta urinish" bosdi: AI tekshiruvi fonda darhol qayta ishga tushadi */
export async function retryHomeworkAiAction(submissionId: string): Promise<ActionResult> {
  await requireMentor();
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  await connectToDatabase();
  const sub = await HomeworkSubmission.findOneAndUpdate(
    { _id: submissionId, status: "submitted", "aiGrade.status": { $ne: "pending" } },
    { $set: { aiGrade: { status: "pending", at: new Date(), note: "" } } },
    { returnDocument: "after" }
  )
    .select("lessonId integrity.status")
    .lean();
  if (!sub) return { success: false, message: "AI hozir tekshirmoqda yoki javob baholangan" };
  after(async () => {
    try {
      if (sub.integrity?.status === "failed") await runIntegrityCheck(submissionId).catch(() => {});
      await autoGradeHomework(submissionId);
    } catch (error) {
      console.error("Manual AI retry error:", error);
    } finally {
      revalidateHomework(sub.lessonId.toString());
    }
  });
  return { success: true, message: "AI qayta tekshirmoqda…" };
}

/** O'quvchi o'z bahosiga e'tiroz bildiradi: ustozlarga xabar boradi, vazifa navbatga qaytadi */
export async function appealHomeworkAction(input: unknown): Promise<ActionResult> {
  const session = await requireStudent();
  const parsed = homeworkAppealSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  const { submissionId, reason } = parsed.data;
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  const rate = checkRateLimit(`hw_appeal_${session.userId}`, 5, 60 * 60 * 1000);
  if (!rate.allowed) return { success: false, message: "Juda ko'p urinish. Keyinroq qayta yuboring" };

  await connectToDatabase();
  // Shart bilan: o'zining, baholangan, ochiq e'tirozi yo'q, chegaradan oshmagan
  const updated = await HomeworkSubmission.findOneAndUpdate(
    {
      _id: submissionId,
      studentId: session.userId,
      status: "graded",
      "appeal.status": { $ne: "open" },
      $or: [{ appealCount: { $lt: MAX_APPEALS } }, { appealCount: { $exists: false } }],
    },
    { $set: { appeal: { status: "open", reason, at: new Date(), answer: "", resolvedAt: null, resolvedBy: null } }, $inc: { appealCount: 1 } },
    { returnDocument: "after" }
  );
  if (!updated) {
    const s = await HomeworkSubmission.findOne({ _id: submissionId, studentId: session.userId }).select("status appeal appealCount").lean();
    if (!s) return { success: false, message: "Javob topilmadi" };
    if (s.status !== "graded") return { success: false, message: "E'tirozni faqat baholangan vazifaga bildirish mumkin" };
    if (s.appeal?.status === "open") return { success: false, message: "E'tirozingiz allaqachon ustozda" };
    return { success: false, message: `Bu vazifa bo'yicha ${MAX_APPEALS} marta e'tiroz bildirgansiz` };
  }
  const lesson = await Lesson.findById(updated.lessonId).select("title groupId").lean();
  const group = lesson ? await Group.findById(lesson.groupId).select("name").lean() : null;
  notifyMentors("homework_submitted", {
    lessonId: updated.lessonId.toString(),
    lessonTitle: lesson?.title ?? "Dars",
    studentName: session.fullName,
    groupName: group?.name,
    appeal: { score: updated.score ?? 0, reason },
  });
  revalidateHomework(updated.lessonId.toString());
  return { success: true, message: "E'tirozingiz ustozga yuborildi" };
}

/** Ustoz e'tirozni ko'rib chiqdi, baho o'zgarmaydi: o'quvchiga sababi yoziladi */
export async function rejectHomeworkAppealAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const parsed = homeworkAppealRejectSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  const { submissionId, answer } = parsed.data;
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  await connectToDatabase();
  const updated = await HomeworkSubmission.findOneAndUpdate(
    { _id: submissionId, "appeal.status": "open" },
    { $set: { "appeal.status": "rejected", "appeal.answer": answer, "appeal.resolvedAt": new Date(), "appeal.resolvedBy": mentor.userId } },
    { returnDocument: "after" }
  );
  if (!updated) return { success: false, message: "Ochiq e'tiroz topilmadi" };
  const lesson = await Lesson.findById(updated.lessonId).select("title").lean();
  await AuditLog.create({
    actorId: mentor.userId,
    targetUserId: updated.studentId,
    action: "REJECT_HOMEWORK_APPEAL",
    details: { submissionId: updated._id, lessonId: updated.lessonId, score: updated.score },
  });
  notify(updated.studentId, "homework_graded", {
    lessonId: updated.lessonId.toString(),
    lessonTitle: lesson?.title ?? "Dars",
    score: updated.score ?? 0,
    feedback: answer,
    appealRejected: true,
  });
  revalidateHomework(updated.lessonId.toString());
  return { success: true, message: "Javob o'quvchiga yuborildi" };
}

export async function returnHomeworkAction(input: unknown): Promise<ActionResult> {
  const mentor = await requireMentor();
  const parsed = homeworkReturnSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  if (!isObjectId(parsed.data.submissionId)) return { success: false, message: "Javob topilmadi" };

  await connectToDatabase();
  // Baholangan javob qaytarilmaydi: berilgan coin bilan chalkashlik bo'lmasligi uchun avval qayta baholanadi
  const submission = await HomeworkSubmission.findOneAndUpdate(
    { _id: parsed.data.submissionId, status: { $ne: "graded" } },
    { $set: { status: "returned", feedback: parsed.data.feedback, gradedAt: new Date(), gradedBy: mentor.userId } },
    { returnDocument: "after" }
  );
  if (!submission) {
    return { success: false, message: "Javob topilmadi yoki allaqachon baholangan" };
  }

  await AuditLog.create({
    actorId: mentor.userId,
    targetUserId: submission.studentId,
    action: "RETURN_HOMEWORK",
    details: { submissionId: submission._id, lessonId: submission.lessonId },
  });

  const returnedLesson = await Lesson.findById(submission.lessonId).select("title").lean();
  notify(submission.studentId, "homework_graded", {
    lessonId: submission.lessonId.toString(),
    lessonTitle: returnedLesson?.title ?? "Dars",
    returned: true,
    feedback: parsed.data.feedback,
  });

  revalidateHomework(submission.lessonId.toString());
  return { success: true, message: "Qayta ishlashga qaytarildi" };
}

/** Mentor: javob vazifaga tegishli emas ("..", boshqa narsa) — topshirilmagan hisoblanadi, jarima tushadi */
export async function markHomeworkOffTopicAction(submissionId: string): Promise<ActionResult> {
  const mentor = await requireMentor();
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  await connectToDatabase();
  const r = await markSubmissionOffTopic(submissionId, { by: mentor.userId });
  if (!r.ok) return { success: false, message: r.message };
  revalidateHomework(r.lessonId);
  return { success: true, message: r.penalized ? "Topshirilmagan deb belgilandi, jarima olindi" : "Topshirilmagan deb belgilandi: muddat o'tganda jarima tushadi" };
}

/** Javob fayli uchun vaqtinchalik havola: faqat mentor yoki javob egasi */
export async function getHomeworkFileUrlAction(params: {
  submissionId: string;
  key: string;
  /** true — ochilmaydi, yuklab olinadi (asl nomi bilan) */
  download?: boolean;
}): Promise<{ success: boolean; downloadUrl?: string; message?: string }> {
  const session = await requireAuth();
  if (!isObjectId(params.submissionId)) return { success: false, message: "Fayl topilmadi" };
  await connectToDatabase();

  const submission = await HomeworkSubmission.findById(params.submissionId).select("studentId files").lean();
  if (!submission) return { success: false, message: "Fayl topilmadi" };
  if (session.role !== "mentor" && submission.studentId.toString() !== session.userId) {
    return { success: false, message: "Ruxsat berilmagan" };
  }
  const file = submission.files?.find((f) => f.key === params.key);
  if (!file) {
    return { success: false, message: "Fayl topilmadi" };
  }

  try {
    return { success: true, downloadUrl: await getDownloadPresignedUrl({ key: params.key, downloadName: params.download ? file.name : undefined }) };
  } catch (error) {
    console.error("Homework file URL error:", error);
    return { success: false, message: "Faylga kirishda xatolik yuz berdi" };
  }
}

/** Navigatsiyadagi son. Mentor: tekshirilmagan javoblar; o'quvchi: topshirilishi kerak bo'lgan vazifalar */
export async function getHomeworkBadgeCount(): Promise<number> {
  const session = await getCurrentUser();
  if (!session) return 0;
  try {
    await connectToDatabase();
    if (session.role === "mentor") {
      return await HomeworkSubmission.countDocuments({ $or: [{ status: "submitted" }, { "appeal.status": "open" }] });
    }
    if (!session.groupId) return 0;
    const lessons = await Lesson.find({
      groupId: session.groupId,
      isPublished: true,
      "homework.isEnabled": true,
    })
      .select("_id")
      .lean();
    if (lessons.length === 0) return 0;
    const done = await HomeworkSubmission.countDocuments({
      studentId: session.userId,
      lessonId: { $in: lessons.map((l) => l._id) },
      status: { $in: ["submitted", "graded"] },
    });
    return Math.max(0, lessons.length - done);
  } catch {
    return 0;
  }
}

/** Mentor: javobni plagiat va AI bo'yicha (qayta) tekshiradi */
export async function checkHomeworkIntegrityAction(submissionId: string): Promise<ActionResult<IntegrityView>> {
  const mentor = await requireMentor();
  if (!isObjectId(submissionId)) return { success: false, message: "Javob topilmadi" };
  const rate = checkRateLimit(`hw_integrity_${mentor.userId}`, 60, 10 * 60 * 1000);
  if (!rate.allowed) return { success: false, message: `Juda ko'p so'rov. ${rate.resetInSeconds} soniyadan keyin urinib ko'ring` };

  await connectToDatabase();
  const exists = await HomeworkSubmission.exists({ _id: submissionId });
  if (!exists) return { success: false, message: "Javob topilmadi" };
  try {
    await runIntegrityCheck(submissionId);
  } catch (error) {
    console.error("Homework integrity check error:", error);
    return { success: false, message: "Tekshiruvda xatolik yuz berdi. Keyinroq urinib ko'ring" };
  }
  const updated = await HomeworkSubmission.findById(submissionId).select("integrity lessonId").lean();
  if (updated) revalidateHomework(updated.lessonId.toString());
  const view = toIntegrityView(updated?.integrity, true);
  return view ? { success: true, data: view } : { success: false, message: "Tekshiruv natijasi saqlanmadi" };
}
