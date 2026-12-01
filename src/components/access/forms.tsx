"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, signUp } from "@/app/(access)/actions";
import { AlertIcon, CheckIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/reveal";
import { Action } from "@/components/ui/action";
import { Entry } from "@/components/ui/entry";
import { DEMO_ACCOUNTS, demoPassword } from "@/lib/demo";
import { join } from "@/lib/join";
import type { FormState } from "@/lib/form";
import { PasswordEntry } from "./password-entry";

/** One sentence at the top of a form that failed as a whole, announced to a screen reader the moment it appears. */
function FormNote({ state }: { state: FormState }) {
  const message = state?.error ?? state?.notice;
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p key={message} role={state?.error ? "alert" : "status"} initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={`flex items-start gap-2.5 overflow-hidden rounded-xl px-4 py-3 text-[14px] font-semibold ${state?.error ? "bg-alarm-wash text-alarm" : "bg-go-wash text-go"}`}>
          {state?.error && <AlertIcon className="mt-0.5 size-4 shrink-0" />}
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/**
 * Four ways in to the demo workspace, one per role, for anyone who wants to look around. Choosing one fills
 * the email and password below; nothing is signed in until the button is pressed. Not drawn at all unless
 * this build carries a demo password.
 */
function DemoAccounts({ email, onPick }: { email: string; onPick: (e: string) => void }) {
  const chosen = DEMO_ACCOUNTS.find((a) => a.email === email);
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2.5 p-0 text-[13px] font-semibold text-ink-2">Looking around? Try a demo account</legend>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {DEMO_ACCOUNTS.map((a) => {
          const on = a.email === email;
          return (
            <button
              key={a.email}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(a.email)}
              className={join(
                "relative rounded-[14px] px-3.5 py-3 text-left shadow-lift ring-1 transition-[background,box-shadow,transform] duration-150 hover:-translate-y-0.5",
                on ? "bg-signal-wash ring-2 ring-signal" : "bg-surface ring-hair hover:ring-edge",
              )}
            >
              <span className={join("block text-[14px] font-bold leading-tight", on && "text-signal")}>{a.role}</span>
              <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{a.name.split(" ")[0]}</span>
              {on && (
                <span aria-hidden className="absolute right-2.5 top-2.5 grid size-4 place-items-center rounded-full bg-signal text-signal-ink">
                  <CheckIcon className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 min-h-5 text-[13.5px] leading-snug text-ink-2">{chosen ? `${chosen.name} can do ${chosen.can}.` : "Type your own email and password below."}</p>
    </fieldset>
  );
}

export function SignInForm({ back }: { back?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  const password = demoPassword();
  // With a demo password the form opens filled in as the owner; without one it is an ordinary empty form.
  const [email, setEmail] = useState(state?.values?.email ?? (password ? DEMO_ACCOUNTS[0].email : ""));
  const [typed, setTyped] = useState(password ?? "");
  return (
    <form action={action} noValidate className="grid gap-5">
      <input type="hidden" name="back" value={back ?? ""} />
      <FormNote state={state} />
      {password && (
        <Reveal delay={0.02} y={14}>
          <DemoAccounts
            email={email}
            onPick={(e) => {
              setEmail(e);
              setTyped(password);
            }}
          />
        </Reveal>
      )}
      <Reveal delay={0.05} y={14}>
        <Entry name="email" type="email" label="Email" autoComplete="email" autoFocus={!password} value={email} onChange={(e) => setEmail(e.target.value)} error={state?.problems?.email} />
      </Reveal>
      <Reveal delay={0.12} y={14}>
        <PasswordEntry name="password" autoComplete="current-password" value={typed} onChange={(e) => setTyped(e.target.value)} error={state?.problems?.password} />
      </Reveal>
      <Reveal delay={0.2} y={14}>
        <Action type="submit" look="solid" size="lg" busy={pending} className="w-full">
          {pending ? "Signing in" : "Sign in"}
        </Action>
      </Reveal>
      <p className="text-center text-[14px] text-ink-2">
        New to Headway?{" "}
        <Link href={back ? `/sign-up?back=${encodeURIComponent(back)}` : "/sign-up"} className="font-semibold text-ink underline decoration-2 underline-offset-4 hover:decoration-signal">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ back }: { back?: string }) {
  const [state, action, pending] = useActionState(signUp, null);
  return (
    <form action={action} noValidate className="grid gap-5">
      <input type="hidden" name="back" value={back ?? ""} />
      <FormNote state={state} />
      <Reveal delay={0.05} y={14}>
        <Entry name="name" label="Your name" autoComplete="name" autoFocus defaultValue={state?.values?.name} error={state?.problems?.name} hint="Teammates see this next to your work." />
      </Reveal>
      <Reveal delay={0.12} y={14}>
        <Entry name="email" type="email" label="Email" autoComplete="email" defaultValue={state?.values?.email} error={state?.problems?.email} />
      </Reveal>
      <Reveal delay={0.19} y={14}>
        <PasswordEntry name="password" autoComplete="new-password" error={state?.problems?.password} hint="At least 8 characters." />
      </Reveal>
      <Reveal delay={0.26} y={14}>
        <Action type="submit" look="solid" size="lg" busy={pending} className="w-full">
          {pending ? "Creating your account" : "Create account"}
        </Action>
      </Reveal>
      <p className="text-center text-[14px] text-ink-2">
        Already have an account?{" "}
        <Link href={back ? `/sign-in?back=${encodeURIComponent(back)}` : "/sign-in"} className="font-semibold text-ink underline decoration-2 underline-offset-4 hover:decoration-signal">
          Sign in
        </Link>
      </p>
    </form>
  );
}
