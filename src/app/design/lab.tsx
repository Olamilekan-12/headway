"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Counter } from "@/components/motion/counter";
import { ArrowRightIcon, PlusIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Entry, EntryArea, EntryChoice } from "@/components/ui/entry";
import { Lever } from "@/components/ui/lever";
import { Switchbar } from "@/components/ui/switchbar";
import { BoardIcon, ListIcon, RouteIcon } from "@/components/icons";

/** The parts of the design page that have state: pressing, typing, switching. */
export function ActionsLab() {
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-6">
      {(["solid", "plate", "quiet", "alarm"] as const).map((look) => (
        <div key={look} className="flex flex-wrap items-center gap-3">
          <span className="w-14 text-[13px] font-bold text-ink-3">{look}</span>
          <Action look={look} size="sm">
            Small
          </Action>
          <Action look={look}>
            <PlusIcon className="size-4" />
            Medium
          </Action>
          <Action look={look} size="lg">
            Large
            <ArrowRightIcon className="size-5" />
          </Action>
          <Action look={look} size="icon" aria-label={`${look} icon action`}>
            <PlusIcon />
          </Action>
          <Action look={look} disabled>
            Disabled
          </Action>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-14 text-[13px] font-bold text-ink-3">busy</span>
        <Action
          look="solid"
          busy={busy}
          onClick={() => {
            setBusy(true);
            setTimeout(() => setBusy(false), 1800);
          }}
        >
          {busy ? "Saving" : "Press to save"}
        </Action>
        <span className="text-[13px] text-ink-3">Keeps its width and its place in the tab order, ignores presses until done.</span>
      </div>
    </div>
  );
}

export function FieldsLab() {
  const [name, setName] = useState("");
  const error = name.length > 0 && name.trim().length < 3 ? "Use at least 3 characters" : undefined;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Entry label="Project name" hint="Shown in the sidebar and on every task key" value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring release" error={error} />
      <Entry label="Project code" hint="Three letters, for task keys like SPR-12" defaultValue="SPR" className="font-mono" />
      <Entry label="Email" type="email" defaultValue="not-an-email" error="Enter a valid email address" />
      <Entry label="Locked" defaultValue="Set by an admin" disabled />
      <EntryChoice label="Line colour" hint="Pick the colour this project runs in" defaultValue="azure">
        <option value="vermilion">Vermilion</option>
        <option value="azure">Azure</option>
        <option value="green">Green</option>
      </EntryChoice>
      <EntryArea label="Description" hint="What is this line for?" placeholder="Ship the spring release without a freeze weekend." />
    </div>
  );
}

export function ControlsLab() {
  const [view, setView] = useState<"board" | "list" | "route">("board");
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <div className="grid gap-7 sm:grid-cols-2">
      <div>
        <p className="mb-3 text-[13px] font-bold text-ink-3">Switchbar</p>
        <Switchbar
          id="lab"
          label="Layout"
          value={view}
          onChange={setView}
          items={[
            { value: "board", label: "Board", icon: <BoardIcon className="size-4" /> },
            { value: "list", label: "List", icon: <ListIcon className="size-4" /> },
            { value: "route", label: "Route", icon: <RouteIcon className="size-4" /> },
          ]}
        />
        <p className="mt-2 text-[13px] text-ink-3">Arrow keys, Home and End move and choose. One stop in the tab order.</p>
      </div>
      <div className="grid gap-4">
        <p className="text-[13px] font-bold text-ink-3">Lever</p>
        <Lever on={a} onChange={setA} label="Email me about mentions" hint="Only when someone names you in a comment." />
        <Lever on={b} onChange={setB} label="Compact rows" />
        <Lever on={false} onChange={() => {}} label="Locked by your plan" disabled />
      </div>
    </div>
  );
}

/** Motion made visible: a counter, a spring, and the easing used everywhere, each with a way to run it again. */
export function MotionLab() {
  const [n, setN] = useState(22);
  const [run, setRun] = useState(0);
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <div className="rounded-2xl bg-surface p-6 shadow-lift ring-1 ring-hair">
        <p className="text-[13px] font-semibold text-ink-3">Counter</p>
        <Counter value={n} suffix="%" className="mt-3 block font-display text-[3.2rem] font-bold leading-none tabular-nums" />
        <div className="mt-5 flex gap-2">
          <Action size="sm" onClick={() => setN((v) => Math.max(0, v - 25))}>
            Down
          </Action>
          <Action size="sm" look="solid" onClick={() => setN((v) => Math.min(100, v + 25))}>
            Up
          </Action>
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-6 shadow-lift ring-1 ring-hair">
        <p className="text-[13px] font-semibold text-ink-3">Spring, for things that move</p>
        <div className="relative mt-6 h-12 rounded-xl bg-sunk">
          <motion.span key={`s-${run}`} initial={{ x: 0 }} animate={{ x: 168 }} transition={{ type: "spring", stiffness: 430, damping: 38 }} className="absolute left-1.5 top-1.5 size-9 rounded-lg bg-signal shadow-lift" />
        </div>
        <div className="mt-5">
          <Action size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Action>
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-6 shadow-lift ring-1 ring-hair">
        <p className="text-[13px] font-semibold text-ink-3">Ease out, for things that arrive</p>
        <div className="relative mt-6 h-12 rounded-xl bg-sunk">
          <motion.span key={`e-${run}`} initial={{ x: 0 }} animate={{ x: 168 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="absolute left-1.5 top-1.5 size-9 rounded-lg bg-line-3 shadow-lift" />
        </div>
        <div className="mt-5">
          <Action size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Action>
        </div>
      </div>
    </div>
  );
}
