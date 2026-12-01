"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Content that rises into place the first time it scrolls into view. For anyone who prefers less motion the same transition takes no time. The starting styles never depend on that setting, so server and browser always agree. */
export function Reveal({ children, delay = 0, y = 22, className, as = "div" }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: "div" | "li" | "section" | "p" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -12% 0px" }} transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : delay, ease: EASE }} className={className}>
      {children}
    </Tag>
  );
}

/** A heading that comes up line by line from behind a mask. Each line is its own span so the line breaks stay in the markup. */
export function Lines({ lines, className, delay = 0 }: { lines: string[]; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <span className={className}>
      {lines.map((line, i) => (
        <span key={line} className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
          <motion.span className="block" initial={{ y: "108%" }} animate={{ y: 0 }} transition={{ duration: reduce ? 0 : 0.95, delay: reduce ? 0 : delay + i * 0.11, ease: EASE }}>
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
