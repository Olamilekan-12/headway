"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/(access)/actions";
import { AlertIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/reveal";
import { Action } from "@/components/ui/action";
import { Entry } from "@/components/ui/entry";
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

export function SignInForm({ back }: { back?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} noValidate className="grid gap-5">
      <input type="hidden" name="back" value={back ?? ""} />
      <FormNote state={state} />
      <Reveal delay={0.05} y={14}>
        <Entry name="email" type="email" label="Email" autoComplete="email" autoFocus defaultValue={state?.values?.email} error={state?.problems?.email} />
      </Reveal>
      <Reveal delay={0.12} y={14}>
        <PasswordEntry name="password" autoComplete="current-password" error={state?.problems?.password} />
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
