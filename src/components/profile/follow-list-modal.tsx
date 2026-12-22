"use client";

import { useCallback, useEffect, useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { CharacterSvg } from "@/components/character/character-svg";
import { getFollowListAction, setFollowAction, type FollowPerson } from "@/actions/follow.actions";
import { cn } from "@/lib/utils";

export type FollowKind = "followers" | "following";

/** Obunachilar / obunalar ro'yxati: profilga o'tish va shu yerning o'zida obuna bo'lish */
export function FollowListModal({
  userId,
  name,
  kind,
  counts,
  onClose,
  onKind,
}: {
  userId: string;
  name: string;
  kind: FollowKind | null;
  counts: { followers: number; following: number };
  onClose: () => void;
  onKind: (k: FollowKind) => void;
}) {
  const { toast } = useToast();
  const [list, setList] = useState<{ kind: FollowKind; people: FollowPerson[]; total: number; more: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(
    async (k: FollowKind, offset: number) => {
      setLoading(true);
      const r = await getFollowListAction(userId, k, offset);
      setLoading(false);
      if (!r.success) return setError(r.error);
      setError(null);
      setList((prev) => (offset > 0 && prev?.kind === k ? { kind: k, people: [...prev.people, ...r.data.people], total: r.data.total, more: r.data.more } : { kind: k, ...r.data }));
    },
    [userId]
  );

  useEffect(() => {
    if (!kind) return;
    const t = setTimeout(() => void load(kind, 0), 0);
    return () => clearTimeout(t);
  }, [kind, load]);

  const toggle = async (p: FollowPerson) => {
    setBusy(p.id);
    const r = await setFollowAction(p.id, !p.viewerFollows);
    setBusy(null);
    if (!r.success) return toast.error(r.error);
    setList((l) => (l ? { ...l, people: l.people.map((x) => (x.id === p.id ? { ...x, viewerFollows: r.data.following } : x)) } : l));
  };

  const first = name.split(" ")[0];
  const people = list && list.kind === kind ? list.people : null;
  return (
    <Modal isOpen={kind !== null} onClose={onClose} title={first} maxWidth="md">
      <div className="space-y-3">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              ["followers", "Obunachilar", counts.followers],
              ["following", "Obunalar", counts.following],
            ] as const
          ).map(([k, label, n]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => onKind(k)}
              className={cn(
                "cursor-pointer rounded-xl px-3 py-2 text-sm font-bold transition-colors",
                kind === k ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              {label} <span className="tabular-nums text-slate-400">{n}</span>
            </button>
          ))}
        </div>

        {error ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-slate-800/60">🔒 {error}</p>
        ) : !people ? (
          <ul className="space-y-2" aria-busy>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="h-14 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
            ))}
          </ul>
        ) : people.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-slate-800/60">
            {kind === "followers" ? "Hali obunachi yo'q" : "Hali hech kimga obuna bo'lmagan"}
          </p>
        ) : (
          <ul className="max-h-[55vh] space-y-1.5 overflow-y-auto pr-1">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <a href={`/u/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  {p.look ? (
                    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-teal-500/10" aria-hidden>
                      <CharacterSvg look={p.look} size={38} headOnly still pedestal={false} />
                    </span>
                  ) : (
                    <Avatar name={p.name} size="sm" variant={p.role === "mentor" ? "gold" : "primary"} />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {p.name}
                      {p.isMe && <span className="ml-1 text-xs font-normal text-slate-400">(siz)</span>}
                    </span>
                    <span className="block truncate text-xs text-slate-500">{p.role === "mentor" ? "Ustoz" : p.group ? `${p.group} guruhi` : "O'quvchi"}</span>
                  </span>
                </a>
                {!p.isMe && (
                  <Button
                    type="button"
                    size="sm"
                    variant={p.viewerFollows ? "outline" : "primary"}
                    isLoading={busy === p.id}
                    onClick={() => void toggle(p)}
                    className="shrink-0 gap-1"
                    aria-label={p.viewerFollows ? `${p.name}: obunani bekor qilish` : `${p.name}ga obuna bo'lish`}
                  >
                    {p.viewerFollows ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{p.viewerFollows ? "Obunasiz" : "Obuna"}</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        {list?.more && list.kind === kind && !error && (
          <Button type="button" variant="ghost" className="w-full" isLoading={loading} onClick={() => kind && void load(kind, list.people.length)}>
            Yana ko&apos;rsatish
          </Button>
        )}
      </div>
    </Modal>
  );
}
