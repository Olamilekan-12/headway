"use client";

import { useState, useTransition } from "react";
import { deleteProject, updateProject } from "@/app/workspace-actions";
import { EditIcon, TrashIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Dialog } from "@/components/ui/dialog";
import { Entry, EntryArea } from "@/components/ui/entry";
import { LinePicker } from "@/components/ui/line-picker";
import type { Project } from "@/lib/data/queries";
import type { Line } from "@/lib/lines";
import { announce } from "@/lib/notice";

function Form({ slug, project, canDelete, onDone }: { slug: string; project: Project; canDelete: boolean; onDone: () => void }) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [line, setLine] = useState<Line>(project.line as Line);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, save] = useTransition();
  const [removing, remove] = useTransition();
  const changed = name.trim() !== project.name || description.trim() !== project.description || line !== project.line;

  return (
    <div className="grid gap-5">
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          save(async () => {
            const r = await updateProject(slug, project.id, { name, line, description });
            if (!r.ok) return setError(r.message);
            announce("Line updated", "good");
            onDone();
          });
        }}
      >
        <Entry label="Name" value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        <p className="-mt-2 text-[13px] text-ink-3">
          The code <span className="font-mono font-semibold text-ink-2">{project.code}</span> stays as it is, since it is part of every task key.
        </p>
        <LinePicker name="line" label="Line colour" value={line} onChange={setLine} />
        <EntryArea label="What is it for?" rows={3} value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} />
        {error && (
          <p role="alert" className="rounded-xl bg-alarm-wash px-4 py-3 text-[14px] font-semibold text-alarm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <Action look="quiet" onClick={onDone}>
            Cancel
          </Action>
          <Action type="submit" look="solid" busy={saving} disabled={!changed || !name.trim()}>
            Save
          </Action>
        </div>
      </form>
      {canDelete && (
        <div className="border-t border-hair pt-5">
          {confirming ? (
            <div role="group" aria-label="Confirm deleting this line" className="flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 basis-60 text-[14px] font-semibold">Delete {project.name} and every task in it?</p>
              <Action
                look="alarm"
                size="sm"
                busy={removing}
                onClick={() =>
                  remove(async () => {
                    const r = await deleteProject(slug, project.id);
                    if (r && !r.ok) setError(r.message);
                  })
                }
              >
                Delete it
              </Action>
              <Action look="quiet" size="sm" onClick={() => setConfirming(false)}>
                Keep it
              </Action>
            </div>
          ) : (
            <Action look="quiet" size="sm" onClick={() => setConfirming(true)}>
              <TrashIcon className="size-4" />
              Delete this line
            </Action>
          )}
        </div>
      )}
    </div>
  );
}

/** The button and sheet for changing a line. It is not drawn at all for someone who may not edit, rather than drawn and refused. */
export function EditLine({ slug, project, canDelete }: { slug: string; project: Project; canDelete: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Action look="plate" size="sm" onClick={() => setOpen(true)}>
        <EditIcon className="size-4" />
        Edit line
      </Action>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit this line" description="Change how it looks and what it says. Its tasks keep their keys.">
        {open && <Form slug={slug} project={project} canDelete={canDelete} onDone={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}
