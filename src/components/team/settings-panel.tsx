"use client";

import { useState, useTransition } from "react";
import { deleteWorkspace, renameWorkspace } from "@/app/workspace-actions";
import { Action } from "@/components/ui/action";
import { Entry } from "@/components/ui/entry";
import { announce } from "@/lib/notice";
import { can, type Role } from "@/lib/roles";

/** Rename, and the one irreversible thing. Each is shown to everyone, but only works for those whose role allows it; the rest are told why. */
export function SettingsPanel({ slug, workspaceId, name, role }: { slug: string; workspaceId: string; name: string; role: Role }) {
  const [value, setValue] = useState(name);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, saveStart] = useTransition();
  const [removing, removeStart] = useTransition();
  const mayRename = can(role, "renameWorkspace");
  const mayDelete = can(role, "deleteWorkspace");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-2 lg:gap-16">
      <section aria-labelledby="rename-title">
        <h2 id="rename-title" className="mb-1 font-display text-[1.5rem] font-bold tracking-[-0.02em]">
          Name
        </h2>
        <p className="mb-5 text-[15px] text-ink-2">{mayRename ? "What your team sees in the corner and in the switcher. The address stays the same." : "Only an owner or an admin can rename the workspace."}</p>
        <form
          className="flex max-w-lg flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            saveStart(async () => {
              const r = await renameWorkspace(slug, workspaceId, value);
              if (!r.ok) return void announce(r.message, "alarm");
              announce("Workspace renamed", "good");
            });
          }}
        >
          <div className="min-w-0 flex-1 basis-56">
            <Entry label="Workspace name" value={value} maxLength={60} disabled={!mayRename} onChange={(e) => setValue(e.target.value)} />
          </div>
          <Action type="submit" look="solid" busy={saving} disabled={!mayRename || value.trim() === name || !value.trim()} className="mb-px">
            Save name
          </Action>
        </form>
      </section>

      <section aria-labelledby="danger-title" className="rounded-[22px] bg-alarm-wash/60 p-6 ring-1 ring-alarm/25 sm:p-8">
        <h2 id="danger-title" className="mb-1 font-display text-[1.5rem] font-bold tracking-[-0.02em] text-alarm">
          Delete this workspace
        </h2>
        <p className="mb-5 max-w-xl text-[15px] leading-relaxed text-ink-2">
          {mayDelete ? "This removes every line, task and comment, and everyone loses access. It cannot be undone." : "Only the owner can delete the workspace."}
        </p>
        {mayDelete && (
          <form
            className="grid max-w-lg gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              removeStart(async () => {
                const r = await deleteWorkspace(slug, workspaceId, typed);
                // On success the action redirects, so a result only ever comes back for a refusal.
                if (r && !r.ok) setError(r.message);
              });
            }}
          >
            <Entry label={`Type ${slug} to confirm`} value={typed} autoComplete="off" spellCheck={false} onChange={(e) => setTyped(e.target.value)} error={error ?? undefined} className="font-mono" />
            <div>
              <Action type="submit" look="alarm" busy={removing} disabled={typed.trim() !== slug}>
                Delete the workspace
              </Action>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
