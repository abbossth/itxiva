"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { Pager } from "@/components/ui/pager";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { deletePracticeQuestionAction, listPracticeQuestions, savePracticeQuestionAction, setPracticeQuestionActiveAction } from "@/actions/practice-mentor.actions";
import type { MentorQuestionRow } from "@/lib/practice/views";
import type { PracticeCourseId, PracticeTopic } from "@/lib/practice/types";
import type { QuestionFilter } from "@/lib/practice/mentor-service";
import { QuestionText } from "./question-text";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const COURSE_LABEL: Record<PracticeCourseId, string> = { cs8: "8-sinf · CS", py9: "9-sinf · Python", ux10: "10–11-sinf · UI/UX" };

export type BankOverview = { total: number; byTopic: { id: string; title: string; emoji: string; counts: Record<1 | 2 | 3, number> }[]; mentor: number; edited: number; inactive: number };
type ListData = { rows: MentorQuestionRow[]; total: number; page: number; pages: number };

export function QuestionBank({
  course,
  topics,
  overview,
  initial,
  openId,
}: {
  course: PracticeCourseId;
  topics: PracticeTopic[];
  overview: BankOverview;
  initial: ListData;
  openId: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [filter, setFilter] = useState<QuestionFilter>(() => ({ course, active: openId ? "all" : "active", sort: "default", page: 1, id: openId ?? undefined }));
  const [data, setData] = useState<ListData>(initial);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<MentorQuestionRow | "new" | null>(() => (openId && initial.rows[0]?.id === openId ? initial.rows[0] : null));
  const [deleting, setDeleting] = useState<MentorQuestionRow | null>(null);
  const firstLoad = useRef(true);

  const load = useCallback(
    async (f: QuestionFilter) => {
      setLoading(true);
      const r = await listPracticeQuestions(f);
      setLoading(false);
      if (!r.success || !r.data) {
        toast.error(r.message || "Yuklanmadi");
        return;
      }
      setData(r.data);
    },
    [toast]
  );

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    void load(filter);
  }, [filter, load]);

  // Qidiruv: yozib bo'lgach 350 ms kutib
  useEffect(() => {
    const t = setTimeout(() => setFilter((f) => ((f.q ?? "") === search ? f : { ...f, q: search, page: 1, id: undefined })), 350);
    return () => clearTimeout(t);
  }, [search]);

  const set = (patch: Partial<QuestionFilter>) => setFilter((f) => ({ ...f, ...patch, page: patch.page ?? 1, id: undefined }));
  const topicOf = (id: string) => topics.find((t) => t.id === id);

  async function toggle(row: MentorQuestionRow) {
    const r = await setPracticeQuestionActiveAction(row.id, !row.active);
    if (!r.success) return toast.error(r.message || "O'zgarmadi");
    toast.success(row.active ? "Savol o'chirildi (o'quvchilarga ko'rinmaydi)" : "Savol yoqildi");
    void load(filter);
  }

  async function remove(row: MentorQuestionRow) {
    const r = await deletePracticeQuestionAction(row.id);
    setDeleting(null);
    if (!r.success) return toast.error(r.message || "O'chirilmadi");
    toast.success(r.data?.result === "deleted" ? "Savol o'chirildi" : "Bank savoli nofaol qilindi");
    void load(filter);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <SegmentedControl
        options={(Object.keys(COURSE_LABEL) as PracticeCourseId[]).map((c) => ({ value: c, label: COURSE_LABEL[c] }))}
        value={course}
        onChange={(c) => router.push(`/mentor/practice/questions?course=${c}`)}
        ariaLabel="Kurs"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Mini label="Faol savollar" value={overview.total} />
        <Mini label="Siz qo'shgan" value={overview.mentor} />
        <Mini label="Tahrirlangan" value={overview.edited} />
        <Mini label="O'chirilgan" value={overview.inactive} />
      </div>

      <Card className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Savol yoki variant matnidan qidirish…" className="pl-9" />
          </div>
          <Button onClick={() => setEditing("new")}>
            <Plus className="w-4 h-4" /> Yangi savol
          </Button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2">
          <div className="col-span-2">
          <Select value={filter.topic ?? ""} onChange={(e) => set({ topic: e.target.value || undefined })} aria-label="Mavzu">
            <option value="">Barcha mavzular</option>
            {overview.byTopic.map((t) => (
              <option key={t.id} value={t.id}>
                {t.emoji} {t.title} ({t.counts[1] + t.counts[2] + t.counts[3]})
              </option>
            ))}
          </Select>
          </div>
          <Select value={String(filter.level ?? "")} onChange={(e) => set({ level: e.target.value ? Number(e.target.value) : undefined })} aria-label="Daraja">
            <option value="">Barcha darajalar</option>
            <option value="1">1 — tanishuv</option>
            <option value="2">2 — mustahkamlash</option>
            <option value="3">3 — imtihon</option>
          </Select>
          <Select value={filter.type ?? ""} onChange={(e) => set({ type: (e.target.value || undefined) as QuestionFilter["type"] })} aria-label="Turi">
            <option value="">Test va yozma</option>
            <option value="choice">Test (A/B/C/D)</option>
            <option value="text">Yozma javob</option>
          </Select>
          <Select value={filter.source ?? ""} onChange={(e) => set({ source: (e.target.value || undefined) as QuestionFilter["source"] })} aria-label="Manba">
            <option value="">Hammasi</option>
            <option value="mentor">Siz qo&apos;shganlar</option>
            <option value="edited">Tahrirlanganlar</option>
            <option value="bank">Tayyor bank</option>
          </Select>
          <Select value={`${filter.active}:${filter.sort}`} onChange={(e) => { const [a, s] = e.target.value.split(":"); set({ active: a as QuestionFilter["active"], sort: s as QuestionFilter["sort"] }); }} aria-label="Holat va tartib">
            <option value="active:default">Faollar</option>
            <option value="inactive:default">O&apos;chirilganlar</option>
            <option value="all:default">Hammasi</option>
            <option value="all:hard">Eng ko&apos;p xato qilinadigan</option>
          </Select>
        </div>
        <p className="text-xs text-slate-500 flex items-center gap-2">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Topildi: <b className="tabular-nums">{data.total}</b>
          {filter.id && (
            <button type="button" className="text-teal-600 font-semibold hover:underline" onClick={() => set({})}>
              · barcha savollarni ko&apos;rsatish
            </button>
          )}
        </p>
      </Card>

      <div className={cn("space-y-2.5 transition-opacity", loading && "opacity-60")}>
        {data.rows.length === 0 && <Card className="p-8 text-center text-slate-500 text-sm">Savol topilmadi</Card>}
        {data.rows.map((q) => {
          const t = topicOf(q.topic);
          return (
            <Card key={q.id} className={cn("p-4 space-y-2.5", !q.active && "opacity-60")}>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">
                  {t?.emoji} {t?.short}
                </span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">{q.level}-daraja</span>
                <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5">{q.type === "choice" ? "Test" : "Yozma"}</span>
                {q.source === "mentor" && <span className="rounded-md bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300 px-1.5 py-0.5">siz qo&apos;shgan</span>}
                {q.edited && q.source === "bank" && <span className="rounded-md bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 px-1.5 py-0.5">tahrirlangan</span>}
                {!q.active && <span className="rounded-md bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 px-1.5 py-0.5">o&apos;chirilgan</span>}
                <span className={cn("ml-auto tabular-nums", q.correctPct !== null && q.correctPct < 50 ? "text-rose-600" : "text-slate-500")} title="O'quvchilar javoblari">
                  {q.seen > 0 ? `${q.seen} javob · ${q.correctPct}% to'g'ri` : "hali ishlanmagan"}
                </span>
              </div>
              <QuestionText text={q.prompt} compact className="text-[15px] font-medium" />
              {q.type === "choice" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((o, i) => (
                    <div key={i} className={cn("flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm", i === q.correctIndex ? "bg-emerald-50 dark:bg-emerald-500/10 font-semibold" : "bg-slate-50 dark:bg-slate-800/50")}>
                      <span className={cn("shrink-0 w-5 h-5 rounded text-[10px] font-black flex items-center justify-center", i === q.correctIndex ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700")}>
                        {i === q.correctIndex ? <Check className="w-3 h-3" /> : LETTERS[i]}
                      </span>
                      <QuestionText text={o} compact className="flex-1" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm">
                  <span className="text-slate-500">Qabul qilinadigan javoblar: </span>
                  {q.answers.map((a, i) => (
                    <code key={i} className="mr-1.5 rounded bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 text-emerald-800 dark:text-emerald-300">
                      {a}
                    </code>
                  ))}
                </p>
              )}
              {q.explanation && <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">💡 {q.explanation}</p>}
              <div className="flex gap-1.5 pt-1">
                <Button size="sm" variant="outline" onClick={() => setEditing(q)}>
                  <Pencil className="w-3.5 h-3.5" /> Tahrirlash
                </Button>
                <Button size="sm" variant="ghost" onClick={() => toggle(q)}>
                  {q.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {q.active ? "O'chirish" : "Yoqish"}
                </Button>
                {q.source === "mentor" && (
                  <Button size="sm" variant="ghost" className="text-rose-600 ml-auto" onClick={() => setDeleting(q)}>
                    <Trash2 className="w-3.5 h-3.5" /> Butunlay o&apos;chirish
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {data.pages > 1 && <Pager page={data.page} total={data.pages} onPage={(p) => { set({ page: p }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

      {editing && (
        <QuestionEditor
          course={course}
          topics={topics}
          row={editing === "new" ? null : editing}
          defaultTopic={filter.topic}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load(filter);
            router.refresh();
          }}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
        title="Savolni butunlay o'chirasizmi?"
        description="Savol va unga berilgan javoblar statistikasi o'chiriladi. Buni qaytarib bo'lmaydi. Faqat yashirish uchun «O'chirish» tugmasidan foydalaning."
        confirmText="O'chirish"
        danger
      />
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-3">
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="text-xl font-black tabular-nums">{value}</p>
    </Card>
  );
}

function QuestionEditor({
  course,
  topics,
  row,
  defaultTopic,
  onClose,
  onSaved,
}: {
  course: PracticeCourseId;
  topics: PracticeTopic[];
  row: MentorQuestionRow | null;
  defaultTopic?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [topic, setTopic] = useState(row?.topic ?? defaultTopic ?? topics[0].id);
  const [level, setLevel] = useState<number>(row?.level ?? 1);
  const [type, setType] = useState<"choice" | "text">(row?.type ?? "choice");
  const [prompt, setPrompt] = useState(row?.prompt ?? "");
  const [options, setOptions] = useState<string[]>(row?.type === "choice" ? [...row.options] : ["", "", "", ""]);
  const [correct, setCorrect] = useState(row?.type === "choice" ? row.correctIndex : 0);
  const [answers, setAnswers] = useState((row?.answers ?? []).join("\n"));
  const [explanation, setExplanation] = useState(row?.explanation ?? "");
  const [tip, setTip] = useState(row?.tip ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    // Bo'sh variantlar tashlanadi, to'g'ri javob raqami shunga moslanadi
    const kept = options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
    const correctIndex = kept.findIndex((x) => x.i === correct);
    if (type === "choice" && correctIndex === -1) {
      setError("To'g'ri variant bo'sh — matnini yozing yoki boshqasini belgilang");
      return;
    }
    setSaving(true);
    const r = await savePracticeQuestionAction(row?.id ?? null, {
      course,
      topic,
      level,
      type,
      prompt,
      options: type === "choice" ? kept.map((x) => x.o) : [],
      correctIndex: Math.max(0, correctIndex),
      answers: type === "text" ? answers.split("\n").map((a) => a.trim()).filter(Boolean) : [],
      explanation,
      tip,
    });
    setSaving(false);
    if (!r.success) {
      setError(r.message || "Saqlanmadi");
      return;
    }
    toast.success(row ? "Savol saqlandi" : "Savol qo'shildi");
    onSaved();
  }

  return (
    <Modal isOpen onClose={onClose} title={row ? "Savolni tahrirlash" : "Yangi savol"} maxWidth="2xl">
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1 -mr-1">
        {row?.source === "bank" && <p className="text-xs rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 p-2.5">Bu tayyor bank savoli. Saqlasangiz, sizning variantingiz qoladi — bank yangilanganda ustidan yozilmaydi.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="sm:col-span-3 space-y-1">
            <span className="text-xs font-semibold">Mavzu</span>
            <Select value={topic} onChange={(e) => setTopic(e.target.value)}>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.emoji} {t.title}
                </option>
              ))}
            </Select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold">Daraja</span>
            <Select value={String(level)} onChange={(e) => setLevel(Number(e.target.value))}>
              <option value="1">1 — tanishuv</option>
              <option value="2">2 — mustahkamlash</option>
              <option value="3">3 — imtihon</option>
            </Select>
          </label>
          <label className="sm:col-span-2 space-y-1">
            <span className="text-xs font-semibold">Turi</span>
            <Select value={type} onChange={(e) => setType(e.target.value as "choice" | "text")}>
              <option value="choice">Test — A/B/C/D variantli</option>
              <option value="text">Yozma — o&apos;quvchi javobni yozadi</option>
            </Select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold">Savol</span>
          <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} placeholder={"Savol matni. Kod uchun:\n```\nprint(2 + 3)\n```"} className="font-mono text-sm" />
        </label>

        {type === "choice" ? (
          <div className="space-y-2">
            <span className="text-xs font-semibold">Variantlar — to&apos;g&apos;risini belgilang</span>
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCorrect(i)}
                  className={cn("shrink-0 w-9 h-9 rounded-lg text-xs font-black border-2 transition-colors", correct === i ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 dark:border-slate-700 text-slate-500 hover:border-emerald-400")}
                  aria-label={`${LETTERS[i]} — to'g'ri javob`}
                  aria-pressed={correct === i}
                >
                  {correct === i ? <Check className="w-4 h-4 mx-auto" /> : LETTERS[i]}
                </button>
                <Input value={o} onChange={(e) => setOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`${LETTERS[i]} variant`} />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOptions((list) => list.filter((_, j) => j !== i));
                      setCorrect((c) => (c === i ? 0 : c > i ? c - 1 : c));
                    }}
                    className="shrink-0 w-9 h-9 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center"
                    aria-label="Variantni olib tashlash"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {options.length < 4 && (
              <Button size="sm" variant="ghost" onClick={() => setOptions((l) => [...l, ""])}>
                <Plus className="w-3.5 h-3.5" /> Variant qo&apos;shish
              </Button>
            )}
            <p className="text-[11px] text-slate-500">O&apos;quvchiga variantlar har safar aralashtirib ko&apos;rsatiladi.</p>
          </div>
        ) : (
          <label className="block space-y-1">
            <span className="text-xs font-semibold">To&apos;g&apos;ri javoblar (har biri yangi qatordan)</span>
            <Textarea value={answers} onChange={(e) => setAnswers(e.target.value)} rows={3} placeholder={"git commit\ncommit"} className="font-mono text-sm" />
            <span className="text-[11px] text-slate-500 block">Katta-kichik harf, ortiqcha bo&apos;shliq va apostrof turlari farq qilmaydi. Birinchi javob o&apos;quvchiga «to&apos;g&apos;ri javob» sifatida ko&apos;rsatiladi.</span>
          </label>
        )}

        <label className="block space-y-1">
          <span className="text-xs font-semibold">Izoh — o&apos;quvchi xato qilsa ko&apos;radi</span>
          <Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} placeholder="Nega aynan shu javob to'g'ri?" />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-semibold">🧠 Eslab qolish usuli (ixtiyoriy)</span>
          <Input value={tip} onChange={(e) => setTip(e.target.value)} placeholder="Qisqa qoida yoki assotsiatsiya" />
        </label>

        {error && <p className="text-sm text-rose-600">{error}</p>}
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button variant="ghost" onClick={onClose}>
          Bekor qilish
        </Button>
        <Button onClick={save} isLoading={saving}>
          Saqlash
        </Button>
      </div>
    </Modal>
  );
}
