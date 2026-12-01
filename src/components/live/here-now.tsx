"use client";

import { AnimatePresence, motion } from "motion/react";
import { Avatar } from "@/components/ui/avatar";
import { crowd, whereIs } from "@/lib/presence";
import { useLive } from "./live-provider";

/** The people who are here right now, as a stack of roundels, and whether the connection that keeps them current is up. */
export function HereNow({ lines }: { lines: Record<string, string> }) {
  const { here, status } = useLive();
  const names = new Map(Object.entries(lines));
  const { shown, more } = crowd(here, 4);
  return (
    <div className="flex items-center gap-2">
      {status === "reconnecting" && (
        <span role="status" className="rounded-lg bg-hold-wash px-2 py-1 text-[12px] font-semibold text-hold">
          Reconnecting
        </span>
      )}
      <ul aria-label={here.length ? "Here now" : "Nobody else is here"} className="flex items-center -space-x-2">
        <AnimatePresence initial={false}>
          {shown.map((p) => (
            <motion.li key={p.id} layout initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 24 }}>
              <span role="img" aria-label={whereIs(p, names)} title={whereIs(p, names)}>
                <Avatar id={p.id} name={p.name} size="sm" />
              </span>
            </motion.li>
          ))}
          {more > 0 && (
            <motion.li key="more" layout className="grid size-7 place-items-center rounded-full bg-sunk font-mono text-[11px] font-semibold text-ink-2 shadow-[0_0_0_2px_var(--surface)]" aria-label={`${more} more here`}>
              +{more}
            </motion.li>
          )}
        </AnimatePresence>
      </ul>
      <span
        title={status === "live" ? "Changes arrive as they happen" : status === "connecting" ? "Connecting" : "Reconnecting"}
        className={`size-2 rounded-full ${status === "live" ? "bg-go" : "bg-hold motion-safe:animate-pulse"}`}
      >
        <span className="sr-only">{status === "live" ? "Live" : status === "connecting" ? "Connecting" : "Reconnecting"}</span>
      </span>
    </div>
  );
}
