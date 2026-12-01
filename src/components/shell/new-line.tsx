"use client";

import { usePathname } from "next/navigation";
import { useActionState, useState } from "react";
import { createProject } from "@/app/workspace-actions";
import { AlertIcon, PlusIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Dialog } from "@/components/ui/dialog";
import { Entry, EntryArea } from "@/components/ui/entry";
import { LinePicker } from "@/components/ui/line-picker";
import type { FormState } from "@/lib/form";
import { nextLine, type Line } from "@/lib/lines";
import { suggestCode } from "@/lib/workspace";

function Form({ slug, workspaceId, used, onCancel }: { slug: string; workspaceId: string; used: number[]; onCancel: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createProject, null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [edited, setEdited] = useState(false);
  const [line, setLine] = useState<Line>(() => nextLine(used));
  const shown = edited ? code : suggestCode(name);
  return (
    <form action={action} noValidate className="grid gap-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="workspaceId" value={workspaceId} />
      {state?.error && (
        <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-alarm-wash px-4 py-3 text-[14px] font-semibold text-alarm">
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {state.error}
        </p>
      )}
      <Entry name="name" label="Name" autoFocus autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} error={state?.problems?.name} placeholder="Spring release" />
      <div className="grid gap-5 sm:grid-cols-[9rem_1fr]">
        <Entry
          name="code"
          label="Code"
          autoComplete="off"
          spellCheck={false}
          maxLength={5}
          value={shown}
          onChange={(e) => {
            setEdited(true);
            setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""));
          }}
          error={state?.problems?.code}
          hint={shown ? `Tasks read ${shown}-1, ${shown}-2` : "Two to five letters"}
          className="font-mono"
        />
        <LinePicker name="line" label="Line colour" value={line} onChange={setLine} error={state?.problems?.line} />
      </div>
      <EntryArea name="description" label="What is it for? (optional)" rows={3} defaultValue={state?.values?.description} error={state?.problems?.description} />
      <div className="flex justify-end gap-2.5 pt-1">
        <Action look="quiet" onClick={onCancel}>
          Cancel
        </Action>
        <Action type="submit" look="solid" busy={pending}>
          {pending ? "Creating" : "Create line"}
        </Action>
      </div>
    </form>
  );
}

/** The button and the sheet for starting a new project. It closes itself when the page changes, which is what a successful create does. */
export function NewLine({ slug, workspaceId, used, look = "quiet", children }: { slug: string; workspaceId: string; used: number[]; look?: "quiet" | "solid" | "plate"; children?: React.ReactNode }) {
  const pathname = usePathname();
  // Open belongs to the page it was opened on: navigating away closes it with no effect needed.
  const [opened, setOpened] = useState<{ at: string; n: number } | null>(null);
  const open = opened?.at === pathname;
  return (
    <>
      <Action look={look} size="sm" onClick={() => setOpened({ at: pathname, n: (opened?.n ?? 0) + 1 })}>
        <PlusIcon className="size-4" />
        {children ?? "New line"}
      </Action>
      <Dialog open={open} onClose={() => setOpened(null)} title="Start a new line" description="A line is a project. Give it a name and a colour, and its tasks will carry its code.">
        {open && <Form key={opened!.n} slug={slug} workspaceId={workspaceId} used={used} onCancel={() => setOpened(null)} />}
      </Dialog>
    </>
  );
}
