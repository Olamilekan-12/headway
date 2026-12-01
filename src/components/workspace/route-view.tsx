"use client";

import { motion } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { Avatar } from "@/components/ui/avatar";
import { StopGlyph } from "@/components/ui/glyphs";
import type { Project } from "@/lib/data/queries";
import type { BoardTask } from "@/lib/data/tasks";
import { colourOf, firstName } from "@/lib/people";
import { lineColor } from "@/lib/lines";
import { STATUS_LABEL } from "@/lib/status";
import { isLate } from "@/lib/tasks";
import { daysBetween, lanes, packLabels, span, weeks } from "@/lib/timeline";
import { shortDay } from "@/lib/when";

const EASE = [0.16, 1, 0.3, 1] as const;
/** Pixels per day, and the width a label may take before the next one in its lane has to drop a level. */
const DAY = 46;
const LABEL_W = 132;
const STATION_Y = 30;

/**
 * The work as a journey through time. Each person is a track in their own colour, each dated task a station
 * on it at its due date, and today is a line across all of them. Stations keep the shapes the board uses, a
 * late one is ringed in red, and any of them opens the same drawer. Work with no date has no place on a
 * calendar, so it waits in a tray beneath instead of being guessed at.
 */
export function RouteView({ project, tasks, names, today, onOpen }: { project: Project; tasks: BoardTask[]; names: Map<string, string>; today: string; onOpen: (t: BoardTask) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const placed = lanes(tasks, names);
  const { start, days } = span(
    placed.lanes.flatMap((l) => l.stops.map((t) => t.due_on!)),
    today,
  );
  const todayX = (daysBetween(start, today) + 0.5) * DAY;
  const late = tasks.filter((t) => isLate({ due: t.due_on, status: t.status }, today)).length;

  // Open with today in the middle of the view, since that is where the next decisions are.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = Math.max(0, todayX - (el.clientWidth - LABEL_W) / 2);
  }, [todayX]);

  if (placed.lanes.length === 0 && placed.unscheduled.length === 0)
    return <p className="rounded-[24px] border-2 border-dashed border-edge px-6 py-14 text-center text-[15px] leading-relaxed text-ink-2">Nothing to route yet. Add tasks on the board and give them due dates.</p>;

  return (
    <div>
      <p role="status" className="mb-4 px-1 text-[13px] text-ink-3">
        {tasks.filter((t) => t.due_on && t.status !== "dropped").length} scheduled
        {late > 0 && <span className="font-semibold text-alarm">, {late} late</span>}
        {placed.unscheduled.length > 0 && `, ${placed.unscheduled.length} without a date`}
      </p>

      {placed.lanes.length > 0 && (
        <div ref={scroller} className="relative overflow-x-auto rounded-[24px] bg-surface shadow-lift ring-1 ring-hair">
          <div className="relative" style={{ width: LABEL_W + days * DAY }}>
            {/* the ruler: a mark at each Monday */}
            <div aria-hidden className="relative h-10 border-b border-hair" style={{ marginLeft: LABEL_W }}>
              {weeks(start, days).map((w) => (
                <span key={w.at} className="absolute top-3 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] text-ink-3" style={{ left: (w.at + 0.5) * DAY }}>
                  {w.label}
                </span>
              ))}
            </div>

            <ol>
              {placed.lanes.map((lane, li) => {
                const xs = lane.stops.map((t) => (daysBetween(start, t.due_on!) + 0.5) * DAY);
                const levels = packLabels(xs.map((x) => x - 12), 124);
                const height = STATION_Y + 40 + (Math.max(...levels) + 1) * 19;
                const colour = lane.id ? lineColor(colourOf(lane.id)) : "var(--ink-3)";
                const first = xs[0];
                const last = xs[xs.length - 1];
                return (
                  <li key={lane.id ?? "none"} className="relative border-b border-hair last:border-0" style={{ height, "--stripe": colour } as CSSProperties}>
                    <div className="sticky left-0 z-20 float-left flex h-full items-start gap-2 bg-surface pl-4 pr-2 pt-3.5" style={{ width: LABEL_W }}>
                      {lane.id ? <Avatar id={lane.id} name={lane.name} size="sm" /> : <span aria-hidden className="size-7 shrink-0 rounded-full border-2 border-dashed border-edge" />}
                      <span className="min-w-0 pt-1 text-[13px] font-bold leading-tight">
                        {lane.id ? firstName(lane.name) : "Unassigned"}
                        <span className="block font-mono text-[11px] font-medium text-ink-3">{lane.stops.length} {lane.stops.length === 1 ? "task" : "tasks"}</span>
                        <span className="sr-only">: {lane.name}</span>
                      </span>
                    </div>
                    <div className="absolute inset-y-0" style={{ left: LABEL_W, width: days * DAY }}>
                      {/* the whole span is a faint dashed rail; the stretch between a person's first and last stop is the line itself */}
                      <span aria-hidden className="absolute inset-x-0 border-t-2 border-dashed border-hair" style={{ top: STATION_Y }} />
                      <motion.span
                        aria-hidden
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.9, delay: 0.15 + li * 0.1, ease: EASE }}
                        className="absolute h-1.5 origin-left -translate-y-1/2 rounded-full bg-[var(--stripe)]"
                        style={{ left: first, width: Math.max(last - first, 0), top: STATION_Y }}
                      />
                      {lane.stops.map((t, i) => {
                        const isLateOne = isLate({ due: t.due_on, status: t.status }, today);
                        const key = `${project.code}-${t.number}`;
                        const done = t.status === "done";
                        return (
                          <div key={t.id}>
                            <motion.button
                              type="button"
                              onClick={() => onOpen(t)}
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.5 + li * 0.1 + i * 0.07 }}
                              whileHover={{ scale: 1.18 }}
                              whileTap={{ scale: 0.94 }}
                              aria-label={`${key}, ${t.title}. ${STATUS_LABEL[t.status]}, due ${shortDay(t.due_on!)}${isLateOne ? ", late" : ""}`}
                              className={`absolute z-10 grid size-[26px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface outline-offset-2 ${isLateOne ? "ring-[3px] ring-alarm" : "ring-[3px] ring-[var(--stripe)]"} ${done ? "opacity-80" : ""}`}
                              style={{ left: xs[i], top: STATION_Y }}
                            >
                              <StopGlyph status={t.status} className="size-4" />
                            </motion.button>
                            <span
                              aria-hidden
                              className="pointer-events-none absolute w-[120px] truncate text-[11.5px] font-semibold leading-tight text-ink-2"
                              style={{ left: xs[i] - 12, top: STATION_Y + 22 + levels[i] * 19 }}
                              title={t.title}
                            >
                              <span className="font-mono font-medium text-ink-3">{t.number}</span> {t.title}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* today, across every track */}
            <div aria-hidden className="pointer-events-none absolute bottom-0 top-0 z-[5] w-px bg-signal" style={{ left: LABEL_W + todayX }}>
              <span className="absolute -top-px left-1/2 -translate-x-1/2 rounded-b-lg bg-signal px-2 py-0.5 text-[11px] font-bold text-signal-ink">Today</span>
            </div>
          </div>
        </div>
      )}

      {placed.unscheduled.length > 0 && (
        <section aria-labelledby="unscheduled-title" className="mt-8">
          <h2 id="unscheduled-title" className="mb-3 font-sans text-[15px] font-bold tracking-normal">
            Without a date
            <span className="ml-2 font-mono text-[12px] font-medium text-ink-3">{placed.unscheduled.length}</span>
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {placed.unscheduled.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onOpen(t)} className="inline-flex max-w-full items-center gap-2.5 rounded-xl bg-surface px-3.5 py-2.5 text-left text-[13.5px] font-semibold shadow-lift ring-1 ring-hair transition-[transform,box-shadow] hover:-translate-y-0.5 hover:ring-edge">
                  <span aria-hidden className="grid">
                    <StopGlyph status={t.status} className="size-4" />
                  </span>
                  <span className="font-mono text-[12px] font-medium text-ink-3">{project.code}-{t.number}</span>
                  <span className="truncate">{t.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {placed.lanes.length > 0 && <p className="mt-4 px-1 text-[13px] text-ink-3">Press a station to open it, and change its date there to move it along the line.</p>}
    </div>
  );
}
