"use client";

import { useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { Entry } from "@/components/ui/entry";

/** A password field with a button to show what you typed. The button is named for what it will do, and says whether the password is showing. */
export function PasswordEntry({ label = "Password", error, hint, ...props }: { label?: string; error?: string; hint?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <Entry
      {...props}
      label={label}
      error={error}
      hint={hint}
      type={shown ? "text" : "password"}
      trailing={
        <button type="button" onClick={() => setShown((s) => !s)} aria-pressed={shown} aria-label={shown ? "Hide password" : "Show password"} className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-sunk hover:text-ink">
          {shown ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      }
    />
  );
}
