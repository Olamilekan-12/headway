"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { join } from "@/lib/join";

/**
 * A button that opens a panel beneath it. It is a disclosure, not an ARIA menu: the button says whether the
 * panel is open and which panel it controls, the panel holds ordinary links and buttons that are reached by
 * Tab, and Escape or a press outside closes it and returns focus to the button.
 */
export function Popover({ trigger, label, children, align = "left", className, panelClassName }: { trigger: ReactNode; label: string; children: (close: () => void) => ReactNode; align?: "left" | "right"; className?: string; panelClassName?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={join("relative", className)}>
      <button ref={button} type="button" aria-label={label} aria-expanded={open} aria-controls={open ? panel : undefined} onClick={() => setOpen((o) => !o)} className="rounded-xl outline-offset-2 transition-colors">
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panel}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: align === "right" ? "top right" : "top left" }}
            className={join("absolute top-[calc(100%+8px)] z-40 min-w-64 rounded-2xl bg-surface p-2 shadow-lift-lg ring-1 ring-hair", align === "right" ? "right-0" : "left-0", panelClassName)}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
