"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { CheckIcon } from "@/components/icons";
import { join } from "@/lib/join";

/** An on/off switch whose knob springs across and shows a tick when on, so the state is not only a colour. Label and hint are read with it. */
export function Lever({ on, onChange, label, hint, disabled, className }: { on: boolean; onChange: (on: boolean) => void; label: string; hint?: string; disabled?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={join("flex items-start gap-3", className)}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby={hint ? `${id}-hint` : undefined}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={join("relative mt-0.5 h-7 w-12 shrink-0 rounded-full shadow-[inset_0_1px_3px_oklch(0.2_0.05_268/0.25)] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50", on ? "bg-signal" : "bg-sunk ring-1 ring-inset ring-edge")}
      >
        <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} style={{ left: on ? 24 : 3 }} className="absolute top-[3px] grid size-[22px] place-items-center rounded-full bg-surface text-signal shadow-[0_1px_3px_oklch(0.2_0.05_268/0.4)]">
          {on && <CheckIcon className="size-3" strokeWidth={3.2} />}
        </motion.span>
      </button>
      <div className="text-sm leading-6">
        <label htmlFor={id} className="cursor-pointer font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-[13px] leading-snug text-ink-3">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
