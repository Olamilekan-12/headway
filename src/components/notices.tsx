"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { AlertIcon, CheckIcon, CloseIcon } from "@/components/icons";
import { dismiss, NONE, snapshot, subscribe } from "@/lib/notice";
import { join } from "@/lib/join";

/** Where announcements appear: stacked in a corner, announced politely to a screen reader, each one closable. */
export function Notices() {
  const list = useSyncExternalStore(subscribe, snapshot, () => NONE);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-4 left-4 z-[60] grid gap-2.5 max-sm:inset-x-4">
      <AnimatePresence initial={false}>
        {list.map((n) => (
          <motion.div
            key={n.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={join("pointer-events-auto flex min-w-60 max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-semibold shadow-lift-lg", n.tone === "alarm" ? "bg-alarm text-signal-ink" : "bg-ink text-canvas")}
          >
            {n.tone === "alarm" ? (
              <AlertIcon className="size-5 shrink-0" />
            ) : n.tone === "good" ? (
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-go text-white">
                <CheckIcon className="size-3" strokeWidth={3.4} />
              </span>
            ) : null}
            <span className="min-w-0 flex-1">{n.text}</span>
            {n.action && (
              <button
                type="button"
                onClick={() => {
                  n.action?.run();
                  dismiss(n.id);
                }}
                className="shrink-0 rounded-lg px-2.5 py-1 text-[13px] font-bold underline decoration-2 underline-offset-4 transition-colors hover:bg-white/15"
              >
                {n.action.label}
              </button>
            )}
            <button type="button" onClick={() => dismiss(n.id)} aria-label="Dismiss" className="-mr-1.5 grid size-7 shrink-0 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100">
              <CloseIcon className="size-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
