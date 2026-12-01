"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import { changeRole, createInvite, removeMember, revokeInvite } from "@/app/workspace-actions";
import { CopyIcon, TrashIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Dialog } from "@/components/ui/dialog";
import { Entry } from "@/components/ui/entry";
import type { InviteRow, MemberRow } from "@/lib/data/queries";
import { EXPIRY_CHOICES, inviteLink, timeLeft } from "@/lib/invite";
import { announce } from "@/lib/notice";
import { INVITE_ROLES, ROLES, ROLE_LABEL, can, canRemove, type Role } from "@/lib/roles";
import { useMinute } from "@/lib/use-minute";

const EASE = [0.16, 1, 0.3, 1] as const;
const select = "h-9 rounded-lg bg-surface px-2.5 text-[13.5px] font-semibold shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.08)] ring-1 ring-edge transition-shadow hover:ring-ink-3 focus-visible:outline-2";

async function copy(code: string) {
  try {
    await navigator.clipboard.writeText(inviteLink(window.location.origin, code));
    announce("Invite link copied", "good");
  } catch {
    announce("Could not copy. Select the link and copy it by hand.", "alarm");
  }
}

function Left({ iso }: { iso: string }) {
  const now = useMinute();
  return <>{now === -1 ? `until ${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}` : `${timeLeft(iso, now * 60_000)} left`}</>;
}

export function TeamPanel({ slug, workspaceId, meId, role, members, invites }: { slug: string; workspaceId: string; meId: string; role: Role; members: MemberRow[]; invites: InviteRow[] }) {
  const [pending, start] = useTransition();
  const [leaving, setLeaving] = useState<MemberRow | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [form, setForm] = useState({ role: "member", days: 7, maxUses: 1 });

  const run = (work: () => Promise<{ ok: boolean; message?: string }>, success: string) =>
    start(async () => {
      const result = await work();
      if (!result.ok) return void announce(result.message ?? "That did not work.", "alarm");
      announce(success, "good");
    });

  return (
    <div className="grid gap-14">
      <section aria-labelledby="members-title">
        <h2 id="members-title" className="mb-1 font-display text-[1.7rem] font-bold tracking-[-0.02em]">
          People
        </h2>
        <p className="mb-6 text-[15px] text-ink-2">{members.length === 1 ? "Just you, for now." : `${members.length} people work in this workspace.`}</p>
        <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
          {members.map((m) => {
            const self = m.user_id === meId;
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-hair px-4 py-3.5 last:border-0 sm:px-5">
                <Avatar id={m.user_id} name={m.name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">
                    {m.name} {self && <span className="ml-1 text-[12px] font-medium text-ink-3">you</span>}
                  </p>
                </div>
                {can(role, "changeRole") ? (
                  <select aria-label={`Role for ${m.name}`} value={m.role} disabled={pending} className={select} onChange={(e) => run(() => changeRole(slug, workspaceId, m.user_id, e.target.value), `${m.name} is now ${ROLE_LABEL[e.target.value as Role].toLowerCase()}`)}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Chip tone={m.role === "owner" ? "signal" : "plain"}>{ROLE_LABEL[m.role]}</Chip>
                )}
                {canRemove(role, m.role, self) ? (
                  <Action look="quiet" size="sm" onClick={() => setLeaving(m)} aria-label={self ? "Leave this workspace" : `Remove ${m.name}`}>
                    {self ? "Leave" : <TrashIcon className="size-4" />}
                  </Action>
                ) : (
                  <span className="w-9" />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="invites-title">
        <h2 id="invites-title" className="mb-1 font-display text-[1.7rem] font-bold tracking-[-0.02em]">
          Invites
        </h2>
        {!can(role, "createInvite") ? (
          <p className="text-[15px] leading-relaxed text-ink-2">Ask an owner or an admin to invite someone. They will send a link that opens straight into this workspace.</p>
        ) : (
          <>
            <p className="mb-6 text-[15px] text-ink-2">Make a link, send it to someone, and they join with the role you choose.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const result = await createInvite(slug, workspaceId, form);
                  if (!result.ok) return void announce(result.message, "alarm");
                  setFresh(result.value.code);
                });
              }}
              className="grid items-end gap-4 rounded-[20px] bg-sunk p-5 sm:grid-cols-[1fr_1fr_7rem_auto]"
            >
              <label className="grid gap-1.5 text-[13px] font-semibold text-ink-2">
                Role
                <select className={select + " w-full"} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {INVITE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABEL[r]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-[13px] font-semibold text-ink-2">
                Lasts
                <select className={select + " w-full"} value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}>
                  {EXPIRY_CHOICES.map((c) => (
                    <option key={c.days} value={c.days}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-[13px] font-semibold text-ink-2">
                People
                <input type="number" min={1} max={100} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} className={select + " w-full"} />
              </label>
              <Action type="submit" look="solid" busy={pending}>
                Make a link
              </Action>
            </form>

            <AnimatePresence>
              {fresh && (
                <motion.div initial={{ opacity: 0, y: 10, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                  <div className="mt-4 flex flex-wrap items-end gap-3 rounded-[20px] bg-go-wash p-5">
                    <div className="min-w-0 flex-1">
                      <Entry label="Your new link" readOnly value={typeof window === "undefined" ? "" : inviteLink(window.location.origin, fresh)} onFocus={(e) => e.currentTarget.select()} className="font-mono text-[13px]" />
                    </div>
                    <Action look="solid" onClick={() => copy(fresh)}>
                      <CopyIcon className="size-4" />
                      Copy
                    </Action>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {invites.length > 0 && (
              <ul aria-label="Open invites" className="mt-6 grid gap-2.5">
                {invites.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-surface px-4 py-3 shadow-lift ring-1 ring-hair">
                    <Chip>{ROLE_LABEL[i.role as Role]}</Chip>
                    <span className="flex-1 text-[13.5px] text-ink-2">
                      {i.uses} of {i.max_uses} used, <Left iso={i.expires_at} />
                    </span>
                    <Action look="quiet" size="sm" onClick={() => copy(i.code)}>
                      <CopyIcon className="size-4" />
                      Copy link
                    </Action>
                    <Action look="alarm" size="sm" disabled={pending} onClick={() => run(() => revokeInvite(slug, i.id), "Invite revoked")}>
                      Revoke
                    </Action>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <Dialog open={leaving !== null} onClose={() => setLeaving(null)} title={leaving?.user_id === meId ? "Leave this workspace?" : `Remove ${leaving?.name ?? ""}?`} description={leaving?.user_id === meId ? "You will lose access to its projects. Your tasks and comments stay, with no one assigned." : "They will lose access to this workspace. Their tasks and comments stay, with no one assigned."}>
        <div className="flex justify-end gap-2.5">
          <Action look="quiet" onClick={() => setLeaving(null)}>
            Keep
          </Action>
          <Action
            look="alarm"
            busy={pending}
            onClick={() => {
              const target = leaving;
              if (!target) return;
              start(async () => {
                const result = await removeMember(slug, workspaceId, target.user_id, target.user_id === meId);
                if (result && !result.ok) return void announce(result.message, "alarm");
                setLeaving(null);
                announce(`${target.name} removed`, "good");
              });
            }}
          >
            {leaving?.user_id === meId ? "Leave" : "Remove"}
          </Action>
        </div>
      </Dialog>
    </div>
  );
}
