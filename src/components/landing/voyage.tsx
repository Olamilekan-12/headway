"use client";

import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { Counter } from "@/components/motion/counter";
import { StopGlyph } from "@/components/ui/glyphs";
import { join } from "@/lib/join";
import { SAMPLE_TASKS } from "@/lib/sample";
import { STATUS_LABEL } from "@/lib/status";
import { stopsReached, voyageStatus } from "@/lib/story";
import { shortDate } from "@/lib/tasks";

const STOPS = [
  { task: SAMPLE_TASKS[0], at: 0.1 },
  { task: SAMPLE_TASKS[1], at: 0.27 },
  { task: SAMPLE_TASKS[2], at: 0.45 },
  { task: SAMPLE_TASKS[4], at: 0.61 },
  { task: SAMPLE_TASKS[5], at: 0.79 },
  { task: SAMPLE_TASKS[6], at: 0.94 },
];
const EASE = [0.16, 1, 0.3, 1] as const;

// Two drawings of the same route. Wide screens get a line running left to right; a phone is tall, so there it runs top to bottom.
const WIDE = { box: "0 0 1200 320", path: "M -30 238 C 140 238, 180 86, 330 86 S 520 252, 690 228 S 880 72, 1020 106 S 1140 198, 1240 152", start: { x: -30, y: 238 }, stroke: 9, node: 15 };
const TALL = { box: "0 0 340 480", path: "M 56 -20 C 56 70, 288 50, 288 140 S 56 214, 56 280 S 288 354, 288 410 S 150 470, 190 520", start: { x: 56, y: -20 }, stroke: 11, node: 17 };
type Shape = typeof WIDE;

/**
 * One drawing of the route: the faint track, the part travelled so far, a station for each stop, and the
 * train. It measures its own path, so the stations always sit exactly on the curve whatever the size.
 */
function RouteScene({ shape, progress, reached, done, className }: { shape: Shape; progress: MotionValue<number>; reached: number; done: boolean; className?: string }) {
  const track = useRef<SVGPathElement | null>(null);
  const [placed, setPlaced] = useState<{ x: number; y: number }[]>([]);
  const x = useMotionValue(shape.start.x);
  const y = useMotionValue(shape.start.y);
  const angle = useMotionValue(0);

  function place(v: number) {
    const path = track.current;
    if (!path) return;
    const total = path.getTotalLength();
    const here = path.getPointAtLength(total * v);
    const ahead = path.getPointAtLength(Math.min(total, total * v + 2));
    x.set(here.x);
    y.set(here.y);
    angle.set((Math.atan2(ahead.y - here.y, ahead.x - here.x) * 180) / Math.PI);
  }
  useMotionValueEvent(progress, "change", place);

  function measure(path: SVGPathElement | null) {
    track.current = path;
    if (!path) return;
    const total = path.getTotalLength();
    setPlaced((prev) => (prev.length ? prev : STOPS.map((s) => path.getPointAtLength(total * s.at))));
    place(progress.get());
  }

  const r = shape.node;
  return (
    <svg viewBox={shape.box} aria-hidden className={join("mx-auto w-full overflow-visible", className)}>
      <path d={shape.path} fill="none" stroke="oklch(1 0 0 / 0.13)" strokeWidth={shape.stroke} strokeLinecap="round" strokeDasharray="1 14" />
      <path ref={measure} d={shape.path} fill="none" stroke="none" />
      <motion.path d={shape.path} fill="none" stroke="var(--line-5)" strokeWidth={shape.stroke} strokeLinecap="round" style={{ pathLength: progress, filter: "drop-shadow(0 0 7px color-mix(in oklch, var(--line-5) 50%, transparent))" }} />
      {placed.map((p, i) => {
        const status = voyageStatus(i, reached, done ? 1 : 0.5, STOPS.length);
        return (
          <g key={STOPS[i].task.key} transform={`translate(${p.x} ${p.y})`}>
            {status === "doing" && <circle r={r} fill="none" stroke="var(--line-5)" strokeWidth="2" className="origin-center [transform-box:fill-box] motion-safe:animate-[ping-svg_2.4s_ease-out_infinite]" />}
            <circle r={r} fill={status === "done" ? "white" : "var(--midnight)"} stroke="white" strokeWidth={r / 4} opacity={status === "todo" ? 0.45 : 1} />
            {status === "done" && <path d={`m${-r * 0.37} ${r * 0.02} ${r * 0.25} ${r * 0.25} ${r * 0.43}-${r * 0.5}`} fill="none" stroke="var(--midnight)" strokeWidth={r / 4.5} strokeLinecap="round" strokeLinejoin="round" />}
            {status === "doing" && <circle r={r * 0.4} fill="var(--line-5)" />}
          </g>
        );
      })}
      <motion.g style={{ x, y, rotate: angle }} className="train">
        <rect x={-r * 1.25} y={-r * 0.6} width={r * 2.5} height={r * 1.2} rx={r * 0.6} fill="white" stroke="var(--line-5)" strokeWidth={r / 4} />
        <circle cx={r * 0.6} cy="0" r={r * 0.2} fill="var(--line-5)" />
      </motion.g>
    </svg>
  );
}

/**
 * A pinned scene: the page holds still while scrolling drives a train along a project's route. Stops turn
 * from waiting to in progress to done as it passes them, and the caption follows. A plain list underneath
 * (for screen readers) says the same thing without the animation.
 */
export function Voyage() {
  const section = useRef<HTMLElement>(null);
  const [reached, setReached] = useState(0);
  const [done, setDone] = useState(false);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.5 });
  useMotionValueEvent(progress, "change", (v) => {
    setReached(stopsReached(STOPS, v));
    setDone(v >= 0.985);
  });

  const current = reached > 0 ? STOPS[reached - 1] : null;
  const currentStatus = current ? voyageStatus(reached - 1, reached, done ? 1 : 0.5, STOPS.length) : "todo";

  return (
    <section ref={section} id="route" aria-labelledby="voyage-title" className="relative h-[330vh]">
      <div className="sticky top-0 h-dvh py-3">
        <div className="relative isolate flex h-full flex-col overflow-hidden rounded-[28px] bg-midnight p-6 text-white shadow-lift-lg ring-1 ring-white/10 sm:rounded-[36px] sm:p-12">
          <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(oklch(1_0_0/0.07)_1px,transparent_1.2px)] [background-size:24px_24px]" />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-6">
            <h2 id="voyage-title" className="max-w-[16ch] font-display text-[clamp(1.9rem,4.8vw,3.8rem)] font-bold leading-[1] tracking-[-0.03em] [font-variation-settings:'opsz'_80]">
              From kickoff to launch, on one line.
            </h2>
            <p className="max-w-sm text-[0.98rem] leading-relaxed text-white/70 sm:text-[1.02rem] lg:justify-self-end">Scroll, and a project plays out. Each stop is a task. Behind the train it is done, under it the work is under way, and ahead of it everything waits its turn.</p>
          </div>

          <div className="relative my-auto flex min-h-0 flex-1 items-center py-4">
            <RouteScene shape={TALL} progress={progress} reached={reached} done={done} className="max-h-full md:hidden" />
            <RouteScene shape={WIDE} progress={progress} reached={reached} done={done} className="hidden max-h-[44vh] md:block" />
          </div>

          <div className="mt-auto flex min-h-20 flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div className="min-h-[4.5rem] min-w-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                {current ? (
                  <motion.div key={current.task.key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28, ease: EASE }}>
                    <p className="font-mono text-[12px] text-white/60">
                      {current.task.key} · {current.task.due ? shortDate(current.task.due) : ""}
                    </p>
                    <p className="mt-1 font-display text-[clamp(1.2rem,2.6vw,2rem)] font-bold leading-tight tracking-[-0.02em]">{current.task.title}</p>
                    <p className="mt-2 flex items-center gap-2 text-[13px] text-white/75">
                      <StopGlyph status={currentStatus === "done" ? "done" : "doing"} className="size-4 text-white" />
                      {STATUS_LABEL[currentStatus === "done" ? "done" : "doing"]}
                    </p>
                  </motion.div>
                ) : (
                  <motion.p key="start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[15px] text-white/70">
                    Keep scrolling to start the line.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <p className="font-mono text-[13px] text-white/70">
              <Counter value={done ? STOPS.length : Math.max(0, reached - 1)} /> of {STOPS.length} done
            </p>
          </div>
        </div>
      </div>
      <ol className="sr-only" aria-label="The stops on this route">
        {STOPS.map((s) => (
          <li key={s.task.key}>
            {s.task.key}: {s.task.title}
          </li>
        ))}
      </ol>
    </section>
  );
}
