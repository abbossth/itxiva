"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, AlertTriangle, ArrowDownUp, Check, Copy, GraduationCap, RefreshCw, Settings2, Sparkles, Users } from "lucide-react";
import Link from "@/components/ui/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { practiceGroupAdviceAction, savePracticeSettingsAction } from "@/actions/practice-mentor.actions";
import type { AdviceView, MentorGroupStats, MentorStudentRow, PracticeSettings } from "@/lib/practice/views";
import { AdviceCard } from "./advice-card";
import { QuestionText } from "./question-text";
import { scoreTone } from "./stars";

type GroupOpt = { id: string; name: string; grade: number; course: string | null };

export function MentorGroupPicker({ groups, current }: { groups: GroupOpt[]; current: string | null }) {
  const router = useRouter();
  return (
    <Select value={current ?? ""} onChange={(e) => router.push(`/mentor/practice?group=${e.target.value}`)} className="sm:w-72" aria-label="Guruh">
      {groups.map((g) => (
        <option key={g.id} value={g.id} disabled={!g.course}>
          {g.name} · {g.grade}-sinf{g.course ? "" : " (testlar yo'q)"}
        </option>
      ))}
    </Select>
  );
}

type SortKey = "readiness" | "name" | "week" | "accuracy" | "last" | "exam";

export function MentorStats({ stats }: { stats: MentorGroupStats }) {
  const [sort, setSort] = useState<SortKey>("readiness");
  const s = stats.summary;
  const rows = [...stats.students].sort((a, b) => cmp(a, b, sort));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile icon={Users} label="Faol (7 kun)" value={`${s.activeWeek}/${s.students}`} hint="o'quvchi mashq qildi" />
        <Tile icon={GraduationCap} label="O'rtacha tayyorlik" value={`${s.avgReadiness}%`} hint={stats.course.examTitle} />
        <Tile icon={Activity} label="Haftalik javoblar" value={String(s.answersWeek)} hint="savol ishlandi" />
        <Tile icon={GraduationCap} label="Imtihon sinovlari" value={s.avgExam !== null ? `${s.avgExam} ball` : "—"} hint={`${s.examsTaken} ta sinov · o'rtacha`} />
      </div>

      <AttentionCard stats={stats} />

      <GroupAdvice groupId={stats.group.id} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <h3 className="font-bold mb-1">Mavzular bo&apos;yicha guruh natijasi</h3>
          <p className="text-xs text-slate-500 mb-3">To&apos;g&apos;ri javoblar ulushi (shu mavzuni ishlagan o&apos;quvchilar orasida)</p>
          <div className="space-y-2">
            {stats.topicStats.map((t) => (
              // Telefonda: 1-qatorda mavzu nomi to'liq va foiz, 2-qatorda chiziq va o'quvchilar soni
              <div key={t.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_2.5rem] items-center gap-x-2.5 gap-y-1 text-sm sm:grid-cols-[1.5rem_minmax(0,1fr)_3.5rem_8rem_2.5rem]">
                <span className="text-center">{t.emoji}</span>
                <span className="min-w-0 truncate" title={t.title}>
                  {t.title}
                </span>
                <span className="col-start-3 row-start-1 text-right tabular-nums font-semibold sm:col-start-5">{t.accuracy !== null ? `${t.accuracy}%` : "—"}</span>
                <span className="col-start-2 row-start-2 flex items-center gap-2 sm:contents">
                  <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:order-2 sm:col-start-4 sm:row-start-1 sm:h-2.5">
                    {t.accuracy !== null && <span className={cn("block h-full rounded-full", scoreTone(t.accuracy).split(" ")[0])} style={{ width: `${Math.max(4, t.accuracy)}%` }} />}
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-400 tabular-nums sm:order-1 sm:col-start-3 sm:row-start-1 sm:text-right" title="Ishlagan o'quvchilar">
                    👤 {t.students}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <h3 className="font-bold mb-1 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" /> Ko&apos;p xato qilinayotgan savollar
          </h3>
          <p className="text-xs text-slate-500 mb-3">Darsda qayta tushuntirishga arziydi. Savolni bosib tahrirlash mumkin.</p>
          {stats.hardQuestions.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Hali yetarli ma&apos;lumot yo&apos;q</p>
          ) : (
            <ul className="space-y-2">
              {stats.hardQuestions.map((q) => {
                const topic = stats.topics.find((t) => t.id === q.topic);
                return (
                  <li key={q.id}>
                    <Link href={`/mentor/practice/questions?course=${stats.course.id}&id=${q.id}`} className="block rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 hover:bg-slate-100 dark:hover:bg-slate-800">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mb-1">
                        <span>
                          {topic?.emoji} {topic?.short}
                        </span>
                        <span className="ml-auto text-rose-600 dark:text-rose-400">
                          {q.pct}% xato · {q.wrong}/{q.seen}
                        </span>
                      </div>
                      <QuestionText text={q.prompt.length > 300 ? `${q.prompt.slice(0, 300)}…` : q.prompt} compact className="text-sm line-clamp-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4 pb-3">
          <h3 className="font-bold flex-1 min-w-0">O&apos;quvchilar × mavzular</h3>
          <label className="flex items-center gap-1.5 text-xs text-slate-500">
            <ArrowDownUp className="w-3.5 h-3.5" />
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="bg-transparent font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer">
              <option value="readiness">Tayyorlik</option>
              <option value="accuracy">Aniqlik</option>
              <option value="week">Haftalik faollik</option>
              <option value="last">Oxirgi faollik</option>
              <option value="exam">Imtihon sinovi</option>
              <option value="name">Ism</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead>
              <tr className="text-[11px] text-slate-500">
                <th className="sticky left-0 z-10 bg-white dark:bg-surface text-left font-semibold px-3 sm:px-4 py-2 border-b border-slate-100 dark:border-slate-800 min-w-32 sm:min-w-40">O&apos;quvchi</th>
                <th className="px-2 py-2 font-semibold border-b border-slate-100 dark:border-slate-800">Tayyorlik</th>
                <th className="px-2 py-2 font-semibold border-b border-slate-100 dark:border-slate-800" title="Ishlangan turli savollar / aniqlik">Savol · %</th>
                <th className="px-2 py-2 font-semibold border-b border-slate-100 dark:border-slate-800" title="Oxirgi 7 kundagi javoblar">Hafta</th>
                <th className="px-2 py-2 font-semibold border-b border-slate-100 dark:border-slate-800" title="Imtihon sinovi: eng yaxshi / oxirgi">Imtihon</th>
                {stats.topics.map((t) => (
                  <th key={t.id} className="px-1 py-2 font-semibold border-b border-slate-100 dark:border-slate-800 whitespace-nowrap" title={t.title}>
                    <span className="block text-base leading-none">{t.emoji}</span>
                    <span className="block mt-0.5">{t.short}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="group">
                  <td className="sticky left-0 z-10 bg-white dark:bg-surface group-hover:bg-slate-50 dark:group-hover:bg-slate-800/60 px-3 sm:px-4 py-2 border-b shadow-[1px_0_0_0_rgb(241_245_249)] dark:shadow-[1px_0_0_0_rgb(30_41_59)] border-slate-100 dark:border-slate-800">
                    <Link href={`/mentor/practice/students/${r.id}`} className="font-semibold whitespace-nowrap hover:text-teal-600 hover:underline">
                      {r.name}
                    </Link>
                    <span className="block text-[11px] text-slate-400" suppressHydrationWarning>{r.lastAt ? ago(r.lastAt) : "hali boshlamagan"}</span>
                  </td>
                  <td className="px-2 py-2 border-b border-slate-100 dark:border-slate-800 text-center">
                    <span className={cn("inline-block min-w-12 rounded-lg px-1.5 py-1 text-xs font-black tabular-nums", scoreTone(r.seen > 0 ? r.readiness : null))}>{r.readiness}%</span>
                  </td>
                  <td className="px-2 py-2 border-b border-slate-100 dark:border-slate-800 text-center tabular-nums text-xs whitespace-nowrap">
                    {r.seen > 0 ? (
                      <>
                        <b>{r.seen}</b> · {r.accuracy}%
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-2 py-2 border-b border-slate-100 dark:border-slate-800 text-center tabular-nums text-xs">{r.week || "—"}</td>
                  <td className="px-2 py-2 border-b border-slate-100 dark:border-slate-800 text-center tabular-nums text-xs whitespace-nowrap">
                    {r.bestExam !== null ? (
                      <>
                        <b className={r.bestExam >= 60 ? "text-emerald-600" : "text-rose-600"}>{r.bestExam}</b>
                        {r.lastExam !== null && r.lastExam !== r.bestExam && <span className="text-slate-400"> / {r.lastExam}</span>}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  {stats.topics.map((t) => {
                    const v = r.topics[t.id];
                    return (
                      <td key={t.id} className="px-1 py-2 border-b border-slate-100 dark:border-slate-800 text-center">
                        <span className={cn("inline-flex w-10 h-7 items-center justify-center rounded-md text-[11px] font-bold tabular-nums", scoreTone(v ?? null))} title={`${t.title}: ${v ?? "ishlanmagan"}`}>
                          {v ?? "·"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 px-4 py-3 flex flex-wrap gap-x-3 gap-y-1">
          <span>Mavzu ko&apos;rsatkichi (0–100):</span>
          <Legend tone={scoreTone(85)} label="80+" />
          <Legend tone={scoreTone(65)} label="60–79" />
          <Legend tone={scoreTone(45)} label="40–59" />
          <Legend tone={scoreTone(20)} label="40 dan past" />
          <Legend tone={scoreTone(null)} label="ishlanmagan" />
        </p>
      </Card>
    </div>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("w-3 h-3 rounded", tone)} /> {label}
    </span>
  );
}

function cmp(a: MentorStudentRow, b: MentorStudentRow, k: SortKey): number {
  if (k === "name") return a.name.localeCompare(b.name, "uz");
  if (k === "week") return b.week - a.week;
  if (k === "accuracy") return b.accuracy - a.accuracy || b.seen - a.seen;
  if (k === "exam") return (b.bestExam ?? -1) - (a.bestExam ?? -1) || b.readiness - a.readiness;
  if (k === "last") return (b.lastAt ? Date.parse(b.lastAt) : 0) - (a.lastAt ? Date.parse(a.lastAt) : 0);
  return b.readiness - a.readiness || b.seen - a.seen;
}

function ago(iso: string): string {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (min < 2) return "hozirgina";
  if (min < 60) return `${min} daqiqa oldin`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} soat oldin`;
  const d = Math.round(h / 24);
  return `${d} kun oldin`;
}

/**
 * E'tibor talab qiladigan o'quvchilar: hali boshlamagan, bir haftadan beri mashq qilmagan, imtihon sinovidan o'tolmagan,
 * aniqligi past — har guruh alohida, ism bosilsa o'quvchi sahifasi. Haftaning eng faollari — maqtash uchun.
 * Ro'yxatni nusxalab ota-onalar yoki guruh chatiga yuborish mumkin.
 */
function AttentionCard({ stats }: { stats: MentorGroupStats }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const rows = stats.students;
  type Bucket = { id: string; icon: string; title: string; hint: string; tone: string; list: MentorStudentRow[]; note: (r: MentorStudentRow) => string };
  const all: Bucket[] = [
    { id: "none", icon: "😴", title: "Hali boshlamagan", hint: "bitta ham savol ishlamagan", tone: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", list: rows.filter((r) => r.seen === 0), note: () => "" },
    { id: "idle", icon: "⏸️", title: "7 kundan beri mashq qilmagan", hint: "boshlagan, lekin to'xtab qolgan", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300", list: rows.filter((r) => r.seen > 0 && r.week === 0), note: (r) => `${r.readiness}%` },
    { id: "exam", icon: "📉", title: "Imtihon sinovidan o'tolmagan", hint: "oxirgi sinov 60 balldan past", tone: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300", list: rows.filter((r) => r.lastExam !== null && r.lastExam < 60), note: (r) => `${r.lastExam} ball` },
    { id: "acc", icon: "🎯", title: "Aniqligi past", hint: "30+ savol, to'g'ri javoblar 50% dan kam", tone: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300", list: rows.filter((r) => r.seen >= 30 && r.accuracy < 50), note: (r) => `${r.accuracy}%` },
  ];
  const groups = all.filter((g) => g.list.length > 0);
  const stars = [...rows].filter((r) => r.week > 0).sort((a, b) => b.week - a.week).slice(0, 3);
  if (groups.length === 0 && stars.length === 0) return null;

  async function copy() {
    const lines = [`${stats.group.name} · Testlar (${stats.course.examTitle})`];
    for (const g of groups) lines.push("", `${g.icon} ${g.title} (${g.list.length}):`, ...g.list.map((r) => `— ${r.name}${g.note(r) ? ` (${g.note(r)})` : ""}`));
    if (stars.length) lines.push("", "🏅 Haftaning eng faollari:", ...stars.map((r) => `— ${r.name}: ${r.week} ta javob`));
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Nusxalab bo'lmadi");
    }
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <h3 className="flex flex-1 items-center gap-2 font-bold">
          <AlertTriangle className="h-4 w-4 text-amber-500" /> E&apos;tibor talab qiladi
        </h3>
        <Button size="sm" variant="outline" onClick={copy}>
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />} {copied ? "Nusxalandi" : "Ro'yxatni nusxalash"}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {groups.map((g) => (
          <div key={g.id} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <p className="flex items-center gap-1.5 text-sm font-bold">
              <span aria-hidden>{g.icon}</span> <span className="min-w-0 flex-1">{g.title}</span>
              <span className={cn("rounded-full px-2 text-xs font-black tabular-nums", g.tone)}>{g.list.length}</span>
            </p>
            <p className="mb-2 text-[11px] text-slate-500">{g.hint}</p>
            <ul className="flex flex-wrap gap-1.5">
              {g.list.slice(0, 12).map((r) => (
                <li key={r.id}>
                  <Link href={`/mentor/practice/students/${r.id}`} className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs font-semibold hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800">
                    {r.name.split(" ").slice(0, 2).join(" ")}
                    {g.note(r) && <span className="tabular-nums text-slate-400">{g.note(r)}</span>}
                  </Link>
                </li>
              ))}
              {g.list.length > 12 && <li className="px-1 py-1 text-xs text-slate-400">+{g.list.length - 12}</li>}
            </ul>
          </div>
        ))}
        {stars.length > 0 && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
            <p className="text-sm font-bold">🏅 Haftaning eng faollari</p>
            <p className="mb-2 text-[11px] text-slate-500">darsda maqtab qo&apos;ying</p>
            <ol className="space-y-1">
              {stars.map((r, k) => (
                <li key={r.id} className="flex items-center gap-2 text-xs">
                  <span className="w-4 text-center font-black text-emerald-700 dark:text-emerald-400">{k + 1}</span>
                  <Link href={`/mentor/practice/students/${r.id}`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                    {r.name}
                  </Link>
                  <span className="tabular-nums text-slate-500">{r.week} ta</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Card>
  );
}

function Tile({ icon: Icon, label, value, hint }: { icon: typeof Users; label: string; value: string; hint: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" /> {label}
      </p>
      <p className="text-2xl font-black tabular-nums mt-1">{value}</p>
      <p className="text-[11px] text-slate-400 truncate">{hint}</p>
    </Card>
  );
}

function GroupAdvice({ groupId }: { groupId: string }) {
  const [advice, setAdvice] = useState<AdviceView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(fresh: boolean) {
    setLoading(true);
    setError(null);
    const r = await practiceGroupAdviceAction(groupId, fresh);
    setLoading(false);
    if (r.data) setAdvice(r.data);
    if (!r.success) setError(r.message || "AI javob bera olmadi");
  }

  if (!advice) {
    return (
      <Card className="p-4 flex flex-wrap items-center gap-3 bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-500/10 dark:to-fuchsia-500/10 border-violet-200/60 dark:border-violet-500/20">
        <span className="shrink-0 w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm">AI xulosa: guruh qaysi mavzularda qiynalyapti</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">Mavzular natijasi va ko&apos;p xato qilingan savollar tahlil qilinadi (o&apos;quvchi ismlari AI&apos;ga yuborilmaydi).</p>
          {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
        </div>
        <Button size="sm" onClick={() => load(false)} isLoading={loading} className="shrink-0">
          {loading ? "10–20 soniya…" : "Tahlil qilish"}
        </Button>
      </Card>
    );
  }
  return (
    <div className="relative">
      <AdviceCard advice={advice} title="AI xulosa: guruh uchun" error={error} />
      <button type="button" onClick={() => load(true)} disabled={loading} className="absolute top-4 right-16 text-slate-400 hover:text-violet-600" title="Yangilash" aria-label="AI xulosani yangilash">
        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
      </button>
    </div>
  );
}

export function PracticeSettingsCard({ initial }: { initial: PracticeSettings }) {
  const { toast } = useToast();
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);

  async function save() {
    setSaving(true);
    const r = await savePracticeSettingsAction(s);
    setSaving(false);
    if (!r.success || !r.data) {
      toast.error(r.message || "Saqlanmadi");
      return;
    }
    setS(r.data);
    toast.success("Sozlamalar saqlandi");
    router.refresh();
  }

  const num = (k: "coinsPerStar" | "examCoins" | "dailyCoinCap", label: string, hint: string) => (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>
      <Input type="number" min={0} max={500} value={s[k]} onChange={(e) => setS({ ...s, [k]: Math.max(0, Math.round(Number(e.target.value) || 0)) })} />
      <span className="text-[11px] text-slate-400 block">{hint}</span>
    </label>
  );

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <h3 className="font-bold flex items-center gap-2">
        <Settings2 className="w-4 h-4" /> Sozlamalar
      </h3>
      <Toggle checked={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} label={s.enabled ? "Testlar bo'limi o'quvchilarga ochiq" : "Testlar bo'limi yopiq"} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {num("coinsPerStar", "Har yangi yulduz uchun coin", "Bosqichda birinchi marta olingan yulduz")}
        {num("examCoins", "Imtihon sinovidan o'tganda", "60+ ball, kuniga bir marta")}
        {num("dailyCoinCap", "Kunlik coin chegarasi", "Yulduzlardan bir kunda ko'pi bilan")}
      </div>
      <label className="block space-y-1 sm:max-w-xs">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Yakuniy nazorat (imtihon) sanasi</span>
        <Input type="date" value={s.examDate} onChange={(e) => setS({ ...s, examDate: e.target.value })} />
        <span className="text-[11px] text-slate-400 block">O&apos;quvchilarga «Imtihonga N kun» sanog&apos;i chiqadi va kunlik reja shu sanaga moslanadi. Bo&apos;sh — sanoqsiz.</span>
      </label>
      <Button onClick={save} isLoading={saving} disabled={!dirty}>
        Saqlash
      </Button>
    </Card>
  );
}
