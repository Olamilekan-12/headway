"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { CheckIcon } from "@/components/icons";
import { join } from "@/lib/join";
import { lineColor, type Line } from "@/lib/lines";
import { routeState, type Stop } from "@/lib/route";
import { STATUS_LABEL } from "@/lib/status";
import { StopGlyph } from "./glyphs";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * A project drawn as a route: one station per task, track between them. Track already travelled fills in
 * the line's colour, the stretch to where the work is now runs, and the rest is faint. When a task moves,
 * the track fills or empties to match and the station you are at swells. The words under each stop carry
 * the same information, so the picture is a convenience and not the only copy.
 */
export function RouteTrack({ stops, line, className }: { stops: readonly Stop[]; line: Line; className?: string }) {
  const { positions, segments } = routeState(stops);
  const reduce = useReducedMotion();
  return (
    <ol aria-label="Route of tasks" style={{ "--stripe": lineColor(line) } as CSSProperties} className={join("relative flex snap-x items-start overflow-x-auto px-1 pb-4 pt-2", className)}>
      {stops.map((stop, i) => {
        const before = i > 0 ? segments[i - 1] : null;
        const after = i < stops.length - 1 ? segments[i] : null;
        return (
          <motion.li
            key={stop.key}
            aria-current={positions[i] === "here" ? "step" : undefined}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduce ? 0 : 0.6, delay: reduce ? 0 : i * 0.07, ease: EASE }}
            className="min-w-[9rem] flex-1 snap-start first:min-w-[7rem] last:min-w-[8rem] last:flex-none"
          >
            <div aria-hidden className="flex h-9 items-center">
              <Track state={before} delay={i * 0.07} hidden={i === 0} />
              <Station position={positions[i]} />
              <Track state={after} delay={i * 0.07 + 0.1} hidden={i === stops.length - 1} />
            </div>
            <div className="mt-2.5 pr-3">
              <p className="font-mono text-[11px] text-ink-3">{stop.key}</p>
              <p className="mt-0.5 line-clamp-2 text-[13.5px] font-semibold leading-snug">{stop.title}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-2">
                <StopGlyph status={stop.status} className="size-3.5" />
                {STATUS_LABEL[stop.status]}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

function Track({ state, delay, hidden }: { state: "travelled" | "next" | "ahead" | null; delay: number; hidden: boolean }) {
  return (
    <div className={join("relative h-1.5 flex-1 overflow-hidden rounded-full bg-hair", hidden && "invisible")}>
      <motion.span initial={false} animate={{ scaleX: state === "travelled" ? 1 : 0 }} transition={{ duration: 0.7, delay, ease: EASE }} style={{ originX: 0 }} className="absolute inset-0 rounded-full bg-[var(--stripe)]" />
      {state === "next" && <span className="running absolute inset-0 text-[var(--stripe)]" />}
    </div>
  );
}

function Station({ position }: { position: "passed" | "here" | "ahead" }) {
  return (
    <motion.span
      layout
      animate={{ scale: position === "here" ? 1.12 : 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className={join(
        "relative grid size-7 shrink-0 place-items-center rounded-full",
        position === "passed" && "bg-[var(--stripe)] text-ink shadow-[0_0_0_3px_var(--surface)]",
        position === "here" && "bg-surface shadow-[0_0_0_3px_var(--surface),0_0_0_6px_var(--stripe)] ping",
        position === "ahead" && "bg-surface shadow-[inset_0_0_0_2px_var(--edge)]",
      )}
    >
      {position === "passed" && <CheckIcon className="size-3.5" strokeWidth={3.2} />}
      {position === "here" && <span className="size-2.5 rounded-full bg-[var(--stripe)]" />}
    </motion.span>
  );
}
