"use client";

import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";
import { createWorkspace, joinWithCode } from "@/app/workspace-actions";
import { AlertIcon, PlusIcon, UserIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { LineBullet } from "@/components/ui/bullet";
import { Entry } from "@/components/ui/entry";
import { Switchbar, switchPanelId, switchTabId } from "@/components/ui/switchbar";
import type { FormState } from "@/lib/form";
import { LINES } from "@/lib/lines";
import { slugify } from "@/lib/workspace";

type Way = "create" | "join";
const WAYS = [
  { value: "create", label: "Start a workspace", icon: <PlusIcon className="size-4" /> },
  { value: "join", label: "Join with a code", icon: <UserIcon className="size-4" /> },
] as const;

const Problem = ({ state }: { state: FormState }) =>
  state?.error ? (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-alarm-wash px-4 py-3 text-[14px] font-semibold text-alarm">
      <AlertIcon className="mt-0.5 size-4 shrink-0" />
      {state.error}
    </p>
  ) : null;

/** A workspace takes shape as you name it: its bullet, its address and its name, redrawn with every letter. */
function Preview({ name, slug }: { name: string; slug: string }) {
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  // The colour follows the name, so the same name always looks the same.
  const line = LINES[[...name.trim().toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % LINES.length];
  return (
    <div aria-hidden className="flex items-center gap-4 rounded-2xl bg-sunk p-4">
      <div className="relative size-14 shrink-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={`${letter}-${line}`} initial={{ scale: 0.4, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 24 }} className="absolute inset-0 grid place-items-center">
            <LineBullet line={line} letter={letter} size="lg" className="!size-14 !text-[26px]" />
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="min-w-0">
        <p className="truncate font-display text-[1.25rem] font-bold leading-tight tracking-[-0.02em]">{name.trim() || "Your workspace"}</p>
        <p className="truncate font-mono text-[12px] text-ink-3">headway.app/w/{slug || "your-address"}</p>
      </div>
    </div>
  );
}

function CreateForm() {
  const [state, action, pending] = useActionState(createWorkspace, null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [edited, setEdited] = useState(false);
  const shown = edited ? slug : slugify(name);
  return (
    <form action={action} noValidate className="grid gap-5">
      <Problem state={state} />
      <Preview name={name} slug={shown} />
      <Entry name="name" label="Workspace name" autoFocus autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} error={state?.problems?.name} hint="Usually your team or company." />
      <Entry
        name="slug"
        label="Address"
        autoComplete="off"
        spellCheck={false}
        value={shown}
        onChange={(e) => {
          setEdited(true);
          setSlug(e.target.value.toLowerCase());
        }}
        error={state?.problems?.slug}
        hint="Lowercase letters, digits and dashes. It is part of every link."
        className="font-mono"
      />
      <Action type="submit" look="solid" size="lg" busy={pending} className="w-full">
        {pending ? "Creating" : "Create workspace"}
      </Action>
    </form>
  );
}

function JoinForm() {
  const [state, action, pending] = useActionState(joinWithCode, null);
  return (
    <form action={action} noValidate className="grid gap-5">
      <Problem state={state} />
      <Entry name="code" label="Invite code or link" autoFocus autoComplete="off" spellCheck={false} defaultValue={state?.values?.code} error={state?.problems?.code} hint="Paste the link someone sent you, or just the code from the end of it." className="font-mono" />
      <Action type="submit" look="solid" size="lg" busy={pending} className="w-full">
        {pending ? "Joining" : "Join workspace"}
      </Action>
    </form>
  );
}

export function Onboarding() {
  const [way, setWay] = useState<Way>("create");
  return (
    <div>
      <Switchbar id="onboard" label="How would you like to begin" items={WAYS} value={way} onChange={setWay} className="mb-7" />
      <div id={switchPanelId("onboard")} role="tabpanel" aria-labelledby={switchTabId("onboard", way)}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={way} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}>
            {way === "create" ? <CreateForm /> : <JoinForm />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
