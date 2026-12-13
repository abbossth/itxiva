"use client";

import { groupShortName } from "@/lib/group-name";
import { useState } from "react";
import Link from "@/components/ui/link";
import {
  UserPlus,
  KeyRound,
  ArrowRightLeft,
  Trash2,
  Search,
  Clock,
  ChevronRight,
  UserRound,
  Coins,
  Undo2,
} from "lucide-react";
import { IGroupData } from "@/lib/db/models/group.model";
import { IUserData } from "@/lib/db/models/user.model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { CoinBadge } from "@/components/ui/coin-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { StudentImportModal } from "@/components/mentor/student-import-modal";
import { ResetPasswordModal } from "@/components/mentor/reset-password-modal";
import { CredentialsExport } from "@/components/mentor/credentials-export";
import { BulkVoidDialog, GrantCoinsDialog } from "@/components/mentor/coin-admin-dialogs";
import { moveStudentAction, deleteStudentAction } from "@/actions/student.actions";
import { formatDateUz } from "@/lib/utils";
import { ColumnHeader, TableFilterBar, useTableControls, type ColumnDef } from "@/components/ui/table-controls";

const COLUMNS: ColumnDef<IUserData>[] = [
  { key: "fullName", label: "O'quvchi", value: (s) => s.fullName, filter: "text" },
  { key: "login", label: "Login", value: (s) => s.login, filter: "text" },
  { key: "coins", label: "Balans", value: (s) => s.spendableBalance ?? 0 },
  { key: "lastLogin", label: "Oxirgi kirish", value: (s) => (s.lastLoginAt ? new Date(s.lastLoginAt).toISOString() : null), filter: false },
];

interface GroupStudentsViewProps {
  group: IGroupData;
  initialStudents: IUserData[];
  allGroups: IGroupData[];
  /** Rasmi bor o'quvchilar: id → rasm havolasi */
  photoUrls?: Record<string, string>;
}

export function GroupStudentsView({
  group,
  initialStudents,
  allGroups,
  photoUrls = {},
}: GroupStudentsViewProps) {
  const [students, setStudents] = useState<IUserData[]>(initialStudents);
  const [search, setSearch] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selectedStudentForReset, setSelectedStudentForReset] = useState<IUserData | null>(null);

  // Move modal state
  const [studentToMove, setStudentToMove] = useState<IUserData | null>(null);
  const [targetGroupId, setTargetGroupId] = useState<string>(
    allGroups.find((g) => g._id.toString() !== group._id.toString())?._id.toString() || ""
  );
  const [isMoving, setIsMoving] = useState(false);

  // Delete modal state
  const [studentToDelete, setStudentToDelete] = useState<IUserData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Coin berish: bitta o'quvchi yoki belgilanganlar
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [grantFor, setGrantFor] = useState<{ id: string; name: string }[] | null>(null);
  const [voidOpen, setVoidOpen] = useState(false);
  const onVoided = (byStudent: Record<string, number>) =>
    setStudents((list) => list.map((s) => {
      const d = byStudent[s._id.toString()];
      return d ? { ...s, totalCoins: Math.max(0, (s.totalCoins ?? 0) + d), spendableBalance: Math.max(0, (s.spendableBalance ?? 0) + d) } : s;
    }));
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const onGranted = ({ coin, ids }: { coin: number; ids: string[] }) => {
    // Ro'yxatdagi coinlar darhol yangilanadi (faqat haqiqatda yozilganlar)
    setStudents((list) => list.map((s) =>
        ids.includes(s._id.toString()) ? { ...s, totalCoins: Math.max(0, (s.totalCoins ?? 0) + coin), spendableBalance: Math.max(0, (s.spendableBalance ?? 0) + coin) } : s
      ));
    setSelected(new Set());
  };

  const { toast } = useToast();

  const searched = students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.login.toLowerCase().includes(search.toLowerCase())
  );
  // Ustun sarlavhasidan saralash va filtr
  const table = useTableControls(searched, COLUMNS);
  const filtered = table.rows;

  const handleMove = async () => {
    if (!studentToMove || !targetGroupId) return;
    try {
      setIsMoving(true);
      const res = await moveStudentAction({
        userId: studentToMove._id.toString(),
        newGroupId: targetGroupId,
      });
      if (res.success) {
        setStudents(students.filter((s) => s._id.toString() !== studentToMove._id.toString()));
        toast.success(`${studentToMove.fullName} boshqa guruhga muvaffaqiyatli ko'chirildi`);
        setStudentToMove(null);
      } else {
        toast.error(res.message || "Ko'chirishda xatolik");
      }
    } catch {
      toast.error("O'quvchini ko'chirib bo'lmadi");
    } finally {
      setIsMoving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!studentToDelete) return;
    try {
      setIsDeleting(true);
      const res = await deleteStudentAction(studentToDelete._id.toString());
      if (res.success) {
        setStudents(students.filter((s) => s._id.toString() !== studentToDelete._id.toString()));
        toast.success(`${studentToDelete.fullName} tizimdan o'chirildi`);
        setStudentToDelete(null);
      } else {
        toast.error(res.message || "O'chirishda xatolik yuz berdi");
      }
    } catch {
      toast.error("O'quvchini o'chirib bo'lmadi");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-3 page-enter">
      {/* Search Input Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ism yoki login bo'yicha qidirish..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {search ? `${filtered.length} ta natija topildi` : `Jami ${students.length} ta o'quvchi`}
          </span>
          <Button variant="primary" onClick={() => setIsImportOpen(true)} className="gap-2 shrink-0 font-semibold">
            <UserPlus className="w-4 h-4" />
            Import qilish
          </Button>
        </div>
      </div>

      <TableFilterBar table={table} />

      {/* Belgilanganlarga coin */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-600"
            checked={filtered.length > 0 && filtered.every((s) => selected.has(s._id.toString()))}
            onChange={(e) => setSelected(e.target.checked ? new Set(filtered.map((s) => s._id.toString())) : new Set())}
          />
          Hammasini belgilash
        </label>
        <Button variant="secondary" size="sm" className="gap-1.5 min-h-[40px] ml-auto" onClick={() => setVoidOpen(true)}>
          <Undo2 className="w-4 h-4" /> Xato coinlarni bekor qilish
        </Button>
        {selected.size > 0 && (
          <>
            <Button
              variant="gold"
              size="sm"
              className="gap-1.5 min-h-[40px]"
              onClick={() => setGrantFor(students.filter((s) => selected.has(s._id.toString())).map((s) => ({ id: s._id.toString(), name: s.fullName })))}
            >
              <Coins className="w-4 h-4" /> Belgilanganlarga coin ({selected.size})
            </Button>
            <Button variant="ghost" size="sm" className="min-h-[40px]" onClick={() => setSelected(new Set())}>
              Tozalash
            </Button>
          </>
        )}
      </div>

      {/* === DESKTOP TABLE VIEW (md and up) === */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-surface">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
            <tr>
              <th className="px-4 py-2.5 font-bold w-12">#</th>
              <th className="px-4 py-2.5 font-bold"><ColumnHeader table={table} column="fullName">O&apos;quvchi</ColumnHeader></th>
              <th className="px-4 py-2.5 font-bold"><ColumnHeader table={table} column="login">Login</ColumnHeader></th>
              <th className="px-4 py-2.5 font-bold text-center"><ColumnHeader table={table} column="coins" align="center">Balans</ColumnHeader></th>
              <th className="px-4 py-2.5 font-bold"><ColumnHeader table={table} column="lastLogin">Oxirgi kirish</ColumnHeader></th>
              <th className="px-4 py-2.5 font-bold text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-800 dark:text-slate-200">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-500 dark:text-slate-400">
                  O&apos;quvchilar topilmadi
                </td>
              </tr>
            ) : (
              filtered.map((s, idx) => (
                <tr
                  key={s._id.toString()}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-4 py-2 text-slate-500 dark:text-slate-400 font-mono text-xs">
                    <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-teal-600"
                        checked={selected.has(s._id.toString())}
                        onChange={() => toggle(s._id.toString())}
                        aria-label={`${s.fullName} ni belgilash`}
                      />
                      {idx + 1}
                    </label>
                  </td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/mentor/students/${s._id}`}
                      title="O'quvchi profilini ochish"
                      className="group/name flex items-center gap-3 rounded-lg focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500"
                    >
                      <Avatar src={photoUrls[s._id.toString()]} name={s.fullName} size="sm" />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 group-hover/name:text-teal-700 dark:group-hover/name:text-teal-300 group-hover/name:underline">
                        {s.fullName}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-2 font-mono text-teal-600 dark:text-teal-400 text-xs sm:text-sm">
                    @{s.login}
                  </td>
                  <td className="px-4 py-2 text-center">
                    <CoinBadge amount={s.spendableBalance || 0} size="sm" animate={false} />
                  </td>
                  <td className="px-4 py-2 text-slate-500 dark:text-slate-400 text-xs">
                    {s.lastLoginAt ? formatDateUz(s.lastLoginAt) : "Hali kirmagan"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGrantFor([{ id: s._id.toString(), name: s.fullName }])}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer flex items-center justify-center"
                        aria-label={`${s.fullName} ga coin berish`}
                        title="Coin berish"
                      >
                        <Coins className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/mentor/students/${s._id}`}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors flex items-center justify-center"
                        aria-label={`${s.fullName} profili`}
                        title="Profil: shaxsiy ma'lumotlar, coinlar, davomat"
                      >
                        <UserRound className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSelectedStudentForReset(s)}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer flex items-center justify-center"
                        aria-label={`${s.fullName} parolini tiklash`}
                        title="Parolni tiklash"
                      >
                        <KeyRound className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentToMove(s)}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors cursor-pointer flex items-center justify-center"
                        aria-label={`${s.fullName} ni boshqa guruhga ko'chirish`}
                        title="Boshqa guruhga ko'chirish"
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentToDelete(s)}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer flex items-center justify-center"
                        aria-label={`${s.fullName} ni tizimdan o'chirish`}
                        title="O'quvchini o'chirish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* === MOBILE CARD VIEW (< md, fixes K1) === */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400">
            O&apos;quvchilar topilmadi
          </div>
        ) : (
          filtered.map((s, idx) => (
            <div
              key={s._id.toString()}
              className="p-4 rounded-2xl bg-white dark:bg-surface border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-3"
            >
              {/* Card top: Avatar, Name, Login, Index */}
              <div className="flex items-start justify-between gap-3">
                <Link href={`/mentor/students/${s._id}`} className="flex items-center gap-3 min-w-0 min-h-[44px]">
                  <Avatar src={photoUrls[s._id.toString()]} name={s.fullName} size="md" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate flex items-center gap-1">
                      <span className="truncate">{s.fullName}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
                    </div>
                    <div className="text-xs font-mono text-teal-600 dark:text-teal-400">
                      @{s.login}
                    </div>
                  </div>
                </Link>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-teal-600"
                    checked={selected.has(s._id.toString())}
                    onChange={() => toggle(s._id.toString())}
                    aria-label={`${s.fullName} ni belgilash`}
                  />
                  #{idx + 1}
                </label>
              </div>

              {/* Card middle: Coins & Last Login */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                <div className="flex items-center gap-1.5">
                  <CoinBadge amount={s.spendableBalance || 0} size="sm" animate={false} />
                </div>
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{s.lastLoginAt ? formatDateUz(s.lastLoginAt) : "Hali kirmagan"}</span>
                </div>
              </div>

              {/* Kartaning pastida 4 ta amal (44px dan kichik emas); telefonda ikonka matn ustida — sig'adi */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setGrantFor([{ id: s._id.toString(), name: s.fullName }])}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:py-2.5 sm:px-2 sm:text-xs text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-900/40 border border-amber-300/60 dark:border-amber-800/60 min-h-[44px] cursor-pointer active:scale-95 transition-transform"
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  <span>Coin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStudentForReset(s)}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:py-2.5 sm:px-2 sm:text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/60 min-h-[44px] cursor-pointer active:scale-95 transition-transform"
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>Parol</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentToMove(s)}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:py-2.5 sm:px-2 sm:text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border border-teal-200/60 dark:border-teal-900/60 min-h-[44px] cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Ko&apos;chirish</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStudentToDelete(s)}
                  className="flex min-w-0 flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold sm:flex-row sm:gap-1.5 sm:py-2.5 sm:px-2 sm:text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/60 min-h-[44px] cursor-pointer active:scale-95 transition-transform"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>O&apos;chirish</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <BulkVoidDialog groupId={group._id.toString()} open={voidOpen} onOpenChange={setVoidOpen} onDone={onVoided} />
      <GrantCoinsDialog students={grantFor ?? []} open={Boolean(grantFor)} onOpenChange={(o) => !o && setGrantFor(null)} onDone={onGranted} />

      {/* Move Student Modal */}
      <Dialog open={Boolean(studentToMove)} onOpenChange={(open) => !open && setStudentToMove(null)}>
        <DialogContent className="max-w-md p-4 sm:p-6">
          <DialogHeader className="space-y-1 mb-4">
            <DialogTitle>O&apos;quvchini ko&apos;chirish</DialogTitle>
            <DialogDescription>
              {studentToMove?.fullName} (@{studentToMove?.login}) ni boshqa guruhga o&apos;tkazish
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Field htmlFor="target-group" label="Yangi guruhni tanlang" required>
              <select
                id="target-group"
                value={targetGroupId}
                onChange={(e) => setTargetGroupId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-bg text-slate-900 dark:text-slate-100 text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-teal-500 min-h-[44px]"
              >
                {allGroups
                  .filter((g) => g._id.toString() !== group._id.toString())
                  .map((g) => (
                    <option key={g._id.toString()} value={g._id.toString()}>
                      {groupShortName(g)} — {g.name}
                    </option>
                  ))}
              </select>
            </Field>

            <DialogFooter className="pt-2">
              <Button
                variant="secondary"
                onClick={() => setStudentToMove(null)}
                disabled={isMoving}
              >
                Bekor qilish
              </Button>
              <Button
                variant="primary"
                onClick={handleMove}
                isLoading={isMoving}
              >
                Ko&apos;chirish
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog for Deleting Student */}
      <ConfirmDialog
        isOpen={Boolean(studentToDelete)}
        onClose={() => setStudentToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="O'quvchini tizimdan o'chirish"
        danger
        confirmText="Ha, o'chirish"
        isLoading={isDeleting}
        description={
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <p>
              Haqiqatan ham <strong>{studentToDelete?.fullName}</strong> (@{studentToDelete?.login}) o&apos;quvchisini o&apos;chirmoqchimisiz?
            </p>
            <p>
              O&apos;quvchi tizimga kira olmay qoladi va reyting hamda hisobotlardan chiqadi. Uning shaxsiy ma&apos;lumotlari,
              davomati, vazifalari, natijalari va coin tarixi arxivda saqlanadi. Sozlamalar → Arxiv bo&apos;limidan istalgan payt tiklash mumkin.
            </p>
          </div>
        }
      />

      {/* Password Reset Modal */}
      <ResetPasswordModal
        isOpen={Boolean(selectedStudentForReset)}
        onClose={() => setSelectedStudentForReset(null)}
        student={
          selectedStudentForReset
            ? {
                _id: selectedStudentForReset._id.toString(),
                fullName: selectedStudentForReset.fullName,
                login: selectedStudentForReset.login,
              }
            : null
        }
      />

      {/* Student Import Modal */}
      <StudentImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        groupId={group._id.toString()}
        groupName={group.name}
      />

      <CredentialsExport groupId={group._id.toString()} groupName={group.name} />
    </div>
  );
}
