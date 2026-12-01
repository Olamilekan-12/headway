"use client";

import { motion } from "motion/react";
import { lineColor, type Line } from "@/lib/lines";

/** A bar that fills to a percentage in the line's colour, once, when it scrolls into view. */
export function ProgressBar({ percent, line, className }: { percent: number; line: Line; className?: string }) {
  return (
    <div role="img" aria-label={`${percent} percent done`} className={`h-2 overflow-hidden rounded-full bg-hair ${className ?? ""}`}>
      <motion.div initial={{ width: 0 }} whileInView={{ width: `${percent}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }} style={{ background: lineColor(line) }} className="h-full rounded-full" />
    </div>
  );
}
