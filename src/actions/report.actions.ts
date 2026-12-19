"use server";

import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { AttendanceSession } from "@/lib/db/models/attendance-session.model";
import { AttendanceRecord, AttendanceStatus } from "@/lib/db/models/attendance-record.model";
import { CoinLedger, CoinTransactionType } from "@/lib/db/models/coin-ledger.model";
import { QuizSubmission } from "@/lib/db/models/quiz-submission.model";
import { HomeworkSubmission, HomeworkStatus } from "@/lib/db/models/homework-submission.model";
import { ExamSubmission } from "@/lib/db/models/exam-submission.model";
import { Exam } from "@/lib/db/models/exam.model";
import { Lesson } from "@/lib/db/models/lesson.model";
import { Order, OrderStatus } from "@/lib/db/models/order.model";
import { requireMentor, requireStudent } from "@/lib/auth/guards";
import { latestAttempts } from "@/lib/exam-attempts";
import { dateFromKey, addDaysToKey, toDateKey } from "@/lib/schedule";
import { compareUz } from "@/lib/sort-uz";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : null);
const isAttended = (s: AttendanceStatus) => s === "present" || s === "late";

export interface ReportData {
  range: { from: string; to: string };
  overview: {
    students: number;
    lessonsHeld: number;
    attendancePercent: number | null;
    coinsEarned: number;
    coinsSpent: number;
    pendingOrders: number;
    /** Uyga vazifalarni topshirish ulushi (barcha guruhlar bo'yicha) */
    homeworkPercent: number | null;
    /** Testlarning o'rtacha natijasi */
    quizAvgPercent: number | null;
  };
  attendanceByGroup: {
    groupId: string;
    name: string;
    lessons: number;
    present: number;
    late: number;
    excused: number;
    absent: number;
    percent: number | null;
  }[];
  attendanceByLesson: { sessionId: string; dateKey: string; groupName: string; percent: number | null; attended: number; total: number }[];
  mostAbsent: { studentId: string; fullName: string; groupName: string; absent: number; total: number; percent: number | null }[];
  quizzesByGroup: { groupId: string; name: string; submissions: number; avgPercent: number | null }[];
  /** Davr ichidagi darslarga berilgan uyga vazifalar: topshirish ulushi va o'rtacha ball */
  homeworkByGroup: {
    groupId: string;
    name: string;
    assigned: number;
    expected: number;
    submitted: number;
    percent: number | null;
    avgScore: number | null;
  }[];
  exams: { examId: string; title: string; submissions: number; avgPercent: number | null; passPercent: number | null }[];
  coinsByType: { type: CoinTransactionType; amount: number }[];
  topEarners: { studentId: string; fullName: string; groupName: string; earned: number }[];
  /** Har bir o'quvchi bo'yicha asosiy ko'rsatkichlar (rangli jadval uchun) */
  studentsTable: {
    studentId: string;
    fullName: string;
    groupName: string;
    attendancePercent: number | null;
    absent: number;
    homeworkSubmitted: number;
    homeworkExpected: number;
    homeworkPercent: number | null;
    homeworkAvg: number | null;
    quizAvgPercent: number | null;
    quizCount: number;
    coinsEarned: number;
  }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  topProducts: { title: string; count: number; coins: number }[];
}

export async function getReportData(params: {
  from: string;
  to: string;
  groupId?: string;
}): Promise<ReportData | null> {
  await requireMentor();
  if (!DATE_RE.test(params.from) || !DATE_RE.test(params.to) || params.from > params.to) return null;
  const groupId = params.groupId && mongoose.isValidObjectId(params.groupId) ? params.groupId : undefined;
  await connectToDatabase();

  const start = dateFromKey(params.from);
  const end = dateFromKey(addDaysToKey(params.to, 1));
  const groupFilter = groupId ? { groupId } : {};

  const [groups, students] = await Promise.all([
    Group.find(groupId ? { _id: groupId } : { isActive: true }).select("name").sort({ name: 1 }).lean(),
    User.find({ role: "student", ...groupFilter }).select("fullName groupId").lean(),
  ]);
  const groupName = new Map(groups.map((g) => [g._id.toString(), g.name]));
  const studentById = new Map(students.map((s) => [s._id.toString(), s]));
  const studentIds = students.map((s) => s._id);
  const nameOfGroup = (id?: unknown) => (id ? groupName.get(String(id)) ?? "—" : "Guruhsiz");

  // Bo'limlar bir-biriga bog'liq emas — bazaga birdaniga (ketma-ket 10 ta so'rov emas)
  const byStudentFilter = groupId ? { studentId: { $in: studentIds } } : {};
  const [{ sessions, records }, ledgerRows, [quizSubs, examSubs], { homeworkLessons, homeworkSubs }, orders, pendingOrders] = await Promise.all([
    (async () => {
      const sessions = await AttendanceSession.find({ status: "closed", date: { $gte: start, $lt: end }, ...groupFilter })
        .select("groupId date")
        .sort({ date: 1 })
        .lean();
      const records = await AttendanceRecord.find({ sessionId: { $in: sessions.map((s) => s._id) } })
        .select("sessionId studentId groupId status")
        .lean();
      return { sessions, records };
    })(),
    // Coinlar: hamma yozuv serverga yuklanmaydi — baza o'zi o'quvchi va tur bo'yicha jamlaydi
    CoinLedger.aggregate<{ _id: { s: mongoose.Types.ObjectId; t: CoinTransactionType; pos: boolean }; sum: number }>([
      { $match: { createdAt: { $gte: start, $lt: end }, type: { $ne: "xp_align" }, ...byStudentFilter } },
      { $group: { _id: { s: "$studentId", t: "$type", pos: { $gt: ["$amount", 0] } }, sum: { $sum: "$amount" } } },
    ]),
    Promise.all([
      QuizSubmission.find({ submittedAt: { $gte: start, $lt: end }, status: { $in: ["submitted", "graded"] }, ...byStudentFilter })
        .select("studentId totalScore maxScore")
        .lean(),
      ExamSubmission.find({ submittedAt: { $gte: start, $lt: end }, status: { $in: ["submitted", "graded"] }, ...groupFilter })
        .select("examId studentId attemptNumber totalScore maxScore isPassed status")
        .lean(),
    ]),
    (async () => {
      const homeworkLessons = await Lesson.find({ "homework.isEnabled": true, isPublished: true, date: { $gte: start, $lt: end }, ...groupFilter })
        .select("groupId")
        .lean();
      const homeworkSubs = await HomeworkSubmission.find({ lessonId: { $in: homeworkLessons.map((l) => l._id) } })
        .select("groupId studentId status score")
        .lean();
      return { homeworkLessons, homeworkSubs };
    })(),
    Order.find({ createdAt: { $gte: start, $lt: end }, ...byStudentFilter }).select("status productTitle price").lean(),
    Order.countDocuments({ status: "pending", ...byStudentFilter }),
  ]);

  // ---------- Davomat ----------

  const bySession = new Map<string, { attended: number; total: number }>();
  const byGroup = new Map<string, { lessons: number; present: number; late: number; excused: number; absent: number }>();
  const byStudent = new Map<string, { absent: number; total: number; attended: number }>();
  for (const s of sessions) {
    const key = s.groupId.toString();
    if (!byGroup.has(key)) byGroup.set(key, { lessons: 0, present: 0, late: 0, excused: 0, absent: 0 });
    byGroup.get(key)!.lessons++;
    bySession.set(s._id.toString(), { attended: 0, total: 0 });
  }
  for (const r of records) {
    const g = byGroup.get(r.groupId.toString());
    if (g) g[r.status]++;
    // Sababli qoldirilgan dars foiz hisobiga kirmaydi
    if (r.status === "excused") continue;
    const sess = bySession.get(r.sessionId.toString());
    if (sess) {
      sess.total++;
      if (isAttended(r.status)) sess.attended++;
    }
    const sid = r.studentId.toString();
    if (!byStudent.has(sid)) byStudent.set(sid, { absent: 0, total: 0, attended: 0 });
    const st = byStudent.get(sid)!;
    st.total++;
    if (isAttended(r.status)) st.attended++;
    else st.absent++;
  }

  let attendedAll = 0;
  let totalAll = 0;
  for (const v of bySession.values()) {
    attendedAll += v.attended;
    totalAll += v.total;
  }

  // ---------- Coinlar ----------
  const coinsByType = new Map<CoinTransactionType, number>();
  const earnedByStudent = new Map<string, number>();
  let coinsEarned = 0;
  let coinsSpent = 0;
  for (const { _id: k, sum } of ledgerRows) {
    coinsByType.set(k.t, (coinsByType.get(k.t) ?? 0) + sum);
    if (k.t === "purchase") coinsSpent += -sum;
    // Xarid va uning qaytarilishi (musbat tuzatish) "topilgan coin" hisoblanmaydi
    else if (k.t !== "adjustment" || !k.pos) {
      coinsEarned += sum;
      const sid = k.s.toString();
      earnedByStudent.set(sid, (earnedByStudent.get(sid) ?? 0) + sum);
    }
  }

  // ---------- Testlar va imtihonlar ----------

  const quizByGroup = new Map<string, { n: number; sum: number }>();
  const quizByStudent = new Map<string, { n: number; sum: number }>();
  for (const q of quizSubs) {
    const st = studentById.get(q.studentId.toString());
    if (!st?.groupId || q.maxScore <= 0) continue;
    const sq = quizByStudent.get(q.studentId.toString()) ?? { n: 0, sum: 0 };
    sq.n++;
    sq.sum += (q.totalScore / q.maxScore) * 100;
    quizByStudent.set(q.studentId.toString(), sq);
    const key = st.groupId.toString();
    if (!quizByGroup.has(key)) quizByGroup.set(key, { n: 0, sum: 0 });
    const g = quizByGroup.get(key)!;
    g.n++;
    g.sum += (q.totalScore / q.maxScore) * 100;
  }

  // ---------- Uyga vazifalar ----------
  const studentsPerGroup = new Map<string, number>();
  for (const s of students) {
    if (s.groupId) studentsPerGroup.set(s.groupId.toString(), (studentsPerGroup.get(s.groupId.toString()) ?? 0) + 1);
  }
  const homeworkAgg = new Map<string, { assigned: number; submitted: number; graded: number; scoreSum: number }>();
  const homeworkOf = (key: string) => {
    if (!homeworkAgg.has(key)) homeworkAgg.set(key, { assigned: 0, submitted: 0, graded: 0, scoreSum: 0 });
    return homeworkAgg.get(key)!;
  };
  for (const l of homeworkLessons) homeworkOf(l.groupId.toString()).assigned++;
  const homeworkByStudent = new Map<string, { submitted: number; graded: number; scoreSum: number }>();
  for (const s of homeworkSubs) {
    const agg = homeworkOf(s.groupId.toString());
    agg.submitted++;
    const sid = s.studentId.toString();
    const mine = homeworkByStudent.get(sid) ?? { submitted: 0, graded: 0, scoreSum: 0 };
    mine.submitted++;
    if (s.status === "graded" && typeof s.score === "number") {
      agg.graded++;
      agg.scoreSum += s.score;
      mine.graded++;
      mine.scoreSum += s.score;
    }
    homeworkByStudent.set(sid, mine);
  }

  const examAgg = new Map<string, { n: number; sum: number; graded: number; passed: number }>();
  // Bir necha urinish bo'lsa, faqat oxirgisi hisobga kiradi
  for (const e of latestAttempts(examSubs)) {
    const key = e.examId.toString();
    if (!examAgg.has(key)) examAgg.set(key, { n: 0, sum: 0, graded: 0, passed: 0 });
    const a = examAgg.get(key)!;
    a.n++;
    if (e.status === "graded" && e.maxScore > 0) {
      a.graded++;
      a.sum += (e.totalScore / e.maxScore) * 100;
      if (e.isPassed) a.passed++;
    }
  }
  const examDocs = await Exam.find({ _id: { $in: [...examAgg.keys()] } }).select("title").lean();
  const examTitle = new Map(examDocs.map((e) => [e._id.toString(), e.title]));

  // ---------- Do'kon ----------
  const ordersByStatus = new Map<OrderStatus, number>();
  const products = new Map<string, { count: number; coins: number }>();
  for (const o of orders) {
    ordersByStatus.set(o.status, (ordersByStatus.get(o.status) ?? 0) + 1);
    if (o.status === "rejected" || o.status === "cancelled") continue;
    if (!products.has(o.productTitle)) products.set(o.productTitle, { count: 0, coins: 0 });
    const p = products.get(o.productTitle)!;
    p.count++;
    p.coins += o.price;
  }

  const studentRow = (sid: string) => {
    const st = studentById.get(sid);
    return st ? { studentId: sid, fullName: st.fullName, groupName: nameOfGroup(st.groupId) } : null;
  };

  let homeworkExpectedAll = 0;
  let homeworkSubmittedAll = 0;
  for (const [gid, h] of homeworkAgg) {
    homeworkExpectedAll += h.assigned * (studentsPerGroup.get(gid) ?? 0);
    homeworkSubmittedAll += h.submitted;
  }
  let quizN = 0;
  let quizSum = 0;
  for (const q of quizByGroup.values()) {
    quizN += q.n;
    quizSum += q.sum;
  }

  return {
    range: { from: params.from, to: params.to },
    overview: {
      homeworkPercent: homeworkExpectedAll > 0 ? Math.min(100, Math.round((homeworkSubmittedAll / homeworkExpectedAll) * 100)) : null,
      quizAvgPercent: quizN > 0 ? Math.round(quizSum / quizN) : null,
      students: students.length,
      lessonsHeld: sessions.length,
      attendancePercent: pct(attendedAll, totalAll),
      coinsEarned,
      coinsSpent,
      pendingOrders,
    },
    attendanceByGroup: groups.map((g) => {
      const a = byGroup.get(g._id.toString()) ?? { lessons: 0, present: 0, late: 0, excused: 0, absent: 0 };
      return {
        groupId: g._id.toString(),
        name: g.name,
        ...a,
        percent: pct(a.present + a.late, a.present + a.late + a.absent),
      };
    }),
    attendanceByLesson: sessions.map((s) => {
      const v = bySession.get(s._id.toString())!;
      return {
        sessionId: s._id.toString(),
        dateKey: toDateKey(s.date),
        groupName: nameOfGroup(s.groupId),
        percent: pct(v.attended, v.total),
        attended: v.attended,
        total: v.total,
      };
    }),
    mostAbsent: [...byStudent.entries()]
      .filter(([, v]) => v.absent > 0)
      .sort((a, b) => b[1].absent - a[1].absent)
      .slice(0, 10)
      .flatMap(([sid, v]) => {
        const row = studentRow(sid);
        return row ? [{ ...row, absent: v.absent, total: v.total, percent: pct(v.attended, v.total) }] : [];
      }),
    quizzesByGroup: groups.map((g) => {
      const q = quizByGroup.get(g._id.toString());
      return {
        groupId: g._id.toString(),
        name: g.name,
        submissions: q?.n ?? 0,
        avgPercent: q && q.n > 0 ? Math.round(q.sum / q.n) : null,
      };
    }),
    homeworkByGroup: groups.flatMap((g) => {
      const h = homeworkAgg.get(g._id.toString());
      if (!h || h.assigned === 0) return [];
      const expected = h.assigned * (studentsPerGroup.get(g._id.toString()) ?? 0);
      return [
        {
          groupId: g._id.toString(),
          name: g.name,
          assigned: h.assigned,
          expected,
          submitted: h.submitted,
          percent: expected > 0 ? Math.min(100, Math.round((h.submitted / expected) * 100)) : null,
          avgScore: h.graded > 0 ? Math.round(h.scoreSum / h.graded) : null,
        },
      ];
    }),
    exams: [...examAgg.entries()].map(([examId, a]) => ({
      examId,
      title: examTitle.get(examId) ?? "O'chirilgan imtihon",
      submissions: a.n,
      avgPercent: a.graded > 0 ? Math.round(a.sum / a.graded) : null,
      passPercent: pct(a.passed, a.graded),
    })),
    coinsByType: [...coinsByType.entries()].map(([type, amount]) => ({ type, amount })),
    topEarners: [...earnedByStudent.entries()]
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .flatMap(([sid, earned]) => {
        const row = studentRow(sid);
        return row ? [{ ...row, earned }] : [];
      }),
    studentsTable: students
      .map((st) => {
        const sid = st._id.toString();
        const att = byStudent.get(sid);
        const hw = homeworkByStudent.get(sid);
        const quiz = quizByStudent.get(sid);
        const expected = st.groupId ? homeworkAgg.get(st.groupId.toString())?.assigned ?? 0 : 0;
        return {
          studentId: sid,
          fullName: st.fullName,
          groupName: nameOfGroup(st.groupId),
          attendancePercent: att ? pct(att.attended, att.total) : null,
          absent: att?.absent ?? 0,
          homeworkSubmitted: hw?.submitted ?? 0,
          homeworkExpected: expected,
          homeworkPercent: expected > 0 ? Math.min(100, Math.round(((hw?.submitted ?? 0) / expected) * 100)) : null,
          homeworkAvg: hw && hw.graded > 0 ? Math.round(hw.scoreSum / hw.graded) : null,
          quizAvgPercent: quiz && quiz.n > 0 ? Math.round(quiz.sum / quiz.n) : null,
          quizCount: quiz?.n ?? 0,
          coinsEarned: earnedByStudent.get(sid) ?? 0,
        };
      })
      .sort((a, b) => compareUz(a.fullName, b.fullName)),
    ordersByStatus: [...ordersByStatus.entries()].map(([status, count]) => ({ status, count })),
    topProducts: [...products.entries()]
      .map(([title, v]) => ({ title, ...v }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
  };
}

export interface StudentReport {
  student: {
    _id: string;
    fullName: string;
    login: string;
    groupName: string | null;
    totalCoins: number;
    spendableBalance: number;
    xp: number;
    lastLoginAt: string | null;
  };
  attendance: {
    percent: number | null;
    counts: Record<AttendanceStatus, number>;
    records: { sessionId: string; date: string; status: AttendanceStatus; notes: string }[];
  };
  quizzes: { title: string; totalScore: number; maxScore: number; status: string; submittedAt: string | null }[];
  homework: { lessonId: string; title: string; status: HomeworkStatus; score: number | null; isLate: boolean; submittedAt: string | null }[];
  /** `hidden` — natija o'quvchilarga hali e'lon qilinmagan (o'quvchining o'z hisobotida ball va o'tdi/o'tmadi berilmaydi) */
  exams: { title: string; attemptNumber: number; isMain: boolean; totalScore: number; maxScore: number; status: string; isPassed: boolean; submittedAt: string | null; hidden: boolean }[];
  ledger: {
    id: string;
    amount: number;
    xp: number;
    type: CoinTransactionType;
    description: string;
    balanceAfter: number | null;
    createdAt: string | null;
    /** Mentor bekor qilgan / summasini o'zgartirgan (oxirgi tuzatish) */
    voided: boolean;
    edit: { fromCoin: number; fromXp: number; reason: string; at: string | null } | null;
  }[];
  /** XP harakati (gamifikatsiyadan keyingi yozuvlar; "xp_align" — oldingi coinlardan boshlang'ich XP) */
  xpHistory: { xp: number; type: CoinTransactionType; description: string; createdAt: string | null }[];
  orders: { productTitle: string; price: number; status: OrderStatus; createdAt: string | null }[];
}

const iso = (d?: Date | string | null) => (d ? new Date(d).toISOString() : null);

/** Bitta o'quvchi bo'yicha to'liq hisobot (mentor uchun) */
export async function getStudentReport(studentId: string): Promise<StudentReport | null> {
  await requireMentor();
  if (typeof studentId !== "string" || !mongoose.isValidObjectId(studentId)) return null;
  return loadStudentReport(studentId);
}

/** O'quvchining o'z hisoboti (profil sahifasi): faqat o'ziniki */
export async function getMyReport(): Promise<StudentReport | null> {
  const session = await requireStudent();
  const report = await loadStudentReport(session.userId);
  if (!report) return null;
  // Mentorning davomatga yozgan izohlari o'quvchiga ko'rsatilmaydi; e'lon qilinmagan imtihon natijalari — ham
  return {
    ...report,
    attendance: { ...report.attendance, records: report.attendance.records.map((r) => ({ ...r, notes: "" })) },
    exams: report.exams.map((e) => (e.hidden ? { ...e, totalScore: 0, maxScore: 0, isPassed: false, status: "submitted" } : e)),
  };
}

async function loadStudentReport(studentId: string): Promise<StudentReport | null> {
  await connectToDatabase();

  const student = await User.findOne({ _id: studentId, role: "student" }).select("-passwordHash").lean();
  if (!student) return null;

  const [group, records, quizSubs, examSubs, ledger, orders, homeworkSubs, xpRows] = await Promise.all([
    student.groupId ? Group.findById(student.groupId).select("name").lean() : null,
    AttendanceRecord.find({ studentId }).select("sessionId status notes").lean(),
    QuizSubmission.find({ studentId }).select("lessonId totalScore maxScore status submittedAt").sort({ submittedAt: -1 }).lean(),
    ExamSubmission.find({ studentId, status: { $ne: "in_progress" } })
      .select("examId studentId attemptNumber totalScore maxScore status isPassed submittedAt")
      .sort({ submittedAt: -1 })
      .lean(),
    CoinLedger.find({ studentId, type: { $ne: "xp_align" } }).sort({ createdAt: -1 }).limit(300).lean(),
    Order.find({ studentId }).sort({ createdAt: -1 }).limit(50).lean(),
    HomeworkSubmission.find({ studentId })
      .select("lessonId status score isLate submittedAt")
      .sort({ submittedAt: -1 })
      .limit(100)
      .lean(),
    CoinLedger.find({ studentId, xp: { $exists: true, $ne: 0 } })
      .select("xp type description createdAt")
      .sort({ createdAt: -1 })
      .limit(300)
      .lean(),
  ]);

  const [sessionDocs, lessonDocs, examDocs] = await Promise.all([
    AttendanceSession.find({ _id: { $in: records.map((r) => r.sessionId) } }).select("date").lean(),
    Lesson.find({ _id: { $in: [...quizSubs.map((q) => q.lessonId), ...homeworkSubs.map((h) => h.lessonId)] } })
      .select("title")
      .lean(),
    Exam.find({ _id: { $in: examSubs.map((e) => e.examId) } }).select("title isResultsPublished").lean(),
  ]);
  const sessionDate = new Map(sessionDocs.map((s) => [s._id.toString(), s.date]));
  const lessonTitle = new Map(lessonDocs.map((l) => [l._id.toString(), l.title]));
  const examTitle = new Map(examDocs.map((e) => [e._id.toString(), e.title]));
  const examPublished = new Set(examDocs.filter((e) => e.isResultsPublished).map((e) => e._id.toString()));
  const mainExamIds = new Set(latestAttempts(examSubs).map((e) => e._id.toString()));

  const counts: Record<AttendanceStatus, number> = { present: 0, late: 0, excused: 0, absent: 0 };
  for (const r of records) counts[r.status]++;

  return {
    student: {
      _id: student._id.toString(),
      fullName: student.fullName,
      login: student.login,
      groupName: group?.name ?? null,
      totalCoins: student.totalCoins ?? 0,
      spendableBalance: student.spendableBalance ?? 0,
      xp: student.xp ?? 0,
      lastLoginAt: iso(student.lastLoginAt),
    },
    attendance: {
      percent: pct(counts.present + counts.late, counts.present + counts.late + counts.absent),
      counts,
      records: records
        .flatMap((r) => {
          const date = sessionDate.get(r.sessionId.toString());
          return date
            ? [{ sessionId: r.sessionId.toString(), date: new Date(date).toISOString(), status: r.status, notes: r.notes ?? "" }]
            : [];
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    },
    quizzes: quizSubs.map((q) => ({
      title: lessonTitle.get(q.lessonId.toString()) ?? "O'chirilgan dars",
      totalScore: q.totalScore,
      maxScore: q.maxScore,
      status: q.status,
      submittedAt: iso(q.submittedAt),
    })),
    homework: homeworkSubs.map((h) => ({
      lessonId: h.lessonId.toString(),
      title: lessonTitle.get(h.lessonId.toString()) ?? "O'chirilgan dars",
      status: h.status,
      score: h.score ?? null,
      isLate: Boolean(h.isLate),
      submittedAt: iso(h.submittedAt),
    })),
    exams: examSubs.map((e) => ({
      title: examTitle.get(e.examId.toString()) ?? "O'chirilgan imtihon",
      attemptNumber: e.attemptNumber ?? 1,
      isMain: mainExamIds.has(e._id.toString()),
      totalScore: e.totalScore,
      maxScore: e.maxScore,
      status: e.status,
      isPassed: e.isPassed,
      submittedAt: iso(e.submittedAt),
      hidden: !examPublished.has(e.examId.toString()),
    })),
    ledger: ledger.map((l) => {
      const last = l.edits?.at(-1);
      // Birinchi tuzatishdan oldingi asl qiymat
      const first = l.edits?.[0];
      return {
        id: l._id.toString(),
        amount: l.amount,
        xp: l.xp ?? 0,
        type: l.type,
        description: l.description,
        balanceAfter: typeof l.balanceAfter === "number" ? l.balanceAfter : null,
        createdAt: iso(l.createdAt),
        voided: Boolean(l.voidedAt),
        edit: last && first ? { fromCoin: first.fromCoin, fromXp: first.fromXp, reason: last.reason, at: iso(last.at) } : null,
      };
    }),
    xpHistory: xpRows.map((l) => ({
      xp: l.xp ?? 0,
      type: l.type,
      description: l.type === "xp_align" ? "Boshlang'ich XP: gamifikatsiyagacha yig'ilgan coinlar" : l.description,
      createdAt: iso(l.createdAt),
    })),
    orders: orders.map((o) => ({ productTitle: o.productTitle, price: o.price, status: o.status, createdAt: iso(o.createdAt) })),
  };
}
