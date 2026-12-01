"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { STATUS_LABEL, type Status } from "@/lib/status";

/** A quick way to add to the end of a column: press, type, Enter. It stays open for the next one, and Escape puts it away. */
export function AddTask({
  status,
  onAdd,
}: {
  status: Status;
  onAdd: (title: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-semibold text-ink-3 transition-colors hover:bg-surface hover:text-ink"
      >
        <PlusIcon className="size-4" />
        Add a task
        <span className="sr-only"> to {STATUS_LABEL[status]}</span>
      </button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const clean = title.trim();
        if (!clean) return;
        onAdd(clean.slice(0, 200));
        setTitle("");
      }}
    >
      <label className="sr-only" htmlFor={`add-${status}`}>
        New task in {STATUS_LABEL[status]}
      </label>
      <input
        id={`add-${status}`}
        autoFocus
        value={title}
        maxLength={200}
        placeholder="What needs doing?"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && (setTitle(""), setOpen(false))}
        onBlur={() => !title.trim() && setOpen(false)}
        className="w-full rounded-xl bg-surface px-3.5 py-3 text-[14px] font-semibold shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.08)] ring-2 ring-signal outline-none placeholder:font-normal placeholder:text-ink-3"
      />
      <p className="mt-1.5 px-1 text-[12px] text-ink-3">
        Enter to add, Escape to close
      </p>
    </form>
  );
}
