"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { StopGlyph } from "@/components/ui/glyphs";
import { join } from "@/lib/join";
import { lineColor } from "@/lib/lines";
import { MAP_LINES, type MapLine, type MapStop } from "@/lib/sample";
import { STATUS_LABEL } from "@/lib/status";

const EASE = [0.16, 1, 0.3, 1] as const;
type Placed = { stop: MapStop; x: number; y: number };
type Active = { line: MapLine; stop: MapStop; x: number; y: number };

/**
 * The hero: four projects drawn as lines on a midnight map. The lines draw themselves, the stations pop
 * in along them, trains run end to end, and the whole map leans a little toward the pointer. Each station
 * is a real task. Hover or focus one to read it; hover a line in the legend to bring it forward.
 */
/** The caller positions it (it must be a positioned box): the tooltip and the legend are placed inside it. */
export function HeroMap({
  className,
  legend = true,
  interactive = true,
}: {
  className?: string;
  legend?: boolean;
  interactive?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Record<string, Placed[]>>({});
  const [active, setActive] = useState<Active | null>(null);
  const [forward, setForward] = useState<string | null>(null);

  // Stations are positioned by measuring the real path, so they sit exactly on the curve at any size. Measured once per line, when its path mounts.
  function measure(line: MapLine, path: SVGPathElement | null) {
    if (!path) return;
    const total = path.getTotalLength();
    setPlaced((prev) =>
      prev[line.id]
        ? prev
        : {
            ...prev,
            [line.id]: line.stops.map((stop) => ({
              stop,
              ...pointAt(path, total * stop.at),
            })),
          },
    );
  }

  // The map leans toward the pointer, a few pixels, with a spring so it never snaps.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 90, damping: 22 });
  const y = useSpring(py, { stiffness: 90, damping: 22 });
  useEffect(() => {
    const el = panel.current;
    if (!el || reduce) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px.set(((e.clientX - r.left) / r.width - 0.5) * -16);
      py.set(((e.clientY - r.top) / r.height - 0.5) * -12);
    };
    const leave = () => (px.set(0), py.set(0));
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => (
      el.removeEventListener("pointermove", move),
      el.removeEventListener("pointerleave", leave)
    );
  }, [px, py, reduce]);

  function show(line: MapLine, p: Placed, el: Element) {
    const box = panel.current?.getBoundingClientRect();
    const dot = el.getBoundingClientRect();
    if (!box) return;
    setActive({
      line,
      stop: p.stop,
      x: dot.left - box.left + dot.width / 2,
      y: dot.top - box.top,
    });
  }

  return (
    <div
      ref={panel}
      className={join(className)}
      onKeyDown={(e) => e.key === "Escape" && setActive(null)}
    >
      <svg
        viewBox="0 0 1200 640"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 size-full"
        role="img"
        aria-label="A map of four projects drawn as lines, each with tasks as stations along it"
      >
        <motion.g style={{ x, y }}>
          {MAP_LINES.map((line, li) => {
            const dim = forward !== null && forward !== line.id;
            const style = {
              "--stripe": lineColor(line.line),
              opacity: dim ? 0.18 : 1,
              transition: "opacity 0.4s",
            } as CSSProperties;
            return (
              <g key={line.id} style={style}>
                {/* a darker casing under the colour gives each line depth, and a clean gap where lines cross */}
                <motion.path
                  d={line.path}
                  fill="none"
                  stroke="var(--midnight)"
                  strokeWidth="14"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: 1.9,
                    delay: 0.15 + li * 0.18,
                    ease: EASE,
                  }}
                />
                <motion.path
                  ref={(el) => measure(line, el)}
                  id={`${uid}-${line.id}`}
                  d={line.path}
                  fill="none"
                  stroke="var(--stripe)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: 1.9,
                    delay: 0.15 + li * 0.18,
                    ease: EASE,
                  }}
                />
                <g className="train">
                  <rect
                    x="-13"
                    y="-6"
                    width="26"
                    height="12"
                    rx="6"
                    fill="white"
                    stroke="var(--stripe)"
                    strokeWidth="3"
                  >
                    <animateMotion
                      dur={`${15 + li * 3}s`}
                      begin={`${2 + li * 1.4}s`}
                      repeatCount="indefinite"
                      rotate="auto"
                      keyPoints="0;1"
                      keyTimes="0;1"
                      calcMode="linear"
                    >
                      <mpath href={`#${uid}-${line.id}`} />
                    </animateMotion>
                  </rect>
                </g>
                {(placed[line.id] ?? []).map((p, si) => (
                  <Station
                    key={p.stop.key}
                    placed={p}
                    line={line}
                    delay={1.1 + li * 0.18 + si * 0.12}
                    reduce={!!reduce}
                    interactive={interactive}
                    onShow={show}
                    onHide={() =>
                      setActive((a) => (a?.stop.key === p.stop.key ? null : a))
                    }
                  />
                ))}
              </g>
            );
          })}
        </motion.g>
      </svg>

      {/* The text sits on the left, so the map fades into the panel there. It lies under the tooltip and the legend, over the lines. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-midnight from-18% via-midnight/75 via-36% to-transparent to-58%"
      />

      <AnimatePresence>
        {active && (
          <motion.div
            key={active.stop.key}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE }}
            style={
              {
                left: active.x,
                top: active.y - 14,
                "--stripe": lineColor(active.line.line),
              } as CSSProperties
            }
            className="pointer-events-none absolute z-20 w-60 -translate-x-1/2 -translate-y-full rounded-2xl bg-white p-3.5 text-[oklch(0.2_0.045_268)] shadow-[0_20px_50px_-12px_oklch(0_0_0/0.6)]"
          >
            <p className="flex items-center gap-2 font-mono text-[11px] text-[oklch(0.45_0.03_268)]">
              <span className="size-2 rounded-full bg-[var(--stripe)]" />
              {active.stop.key} · {active.line.name}
            </p>
            <p className="mt-1.5 text-[14px] font-semibold leading-snug">
              {active.stop.title}
            </p>
            <p className="mt-2 flex items-center gap-2 text-[12px] text-[oklch(0.4_0.03_268)]">
              <StopGlyph status={active.stop.status} className="size-3.5" />
              {STATUS_LABEL[active.stop.status]}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {legend && (
        <ul
          aria-label="Lines"
          className="absolute bottom-4 right-4 z-10 hidden gap-1.5 sm:flex sm:flex-wrap sm:justify-end lg:bottom-6 lg:right-8"
        >
          {MAP_LINES.map((line) => (
            <li key={line.id}>
              <button
                type="button"
                onMouseEnter={() => setForward(line.id)}
                onMouseLeave={() => setForward(null)}
                onFocus={() => setForward(line.id)}
                onBlur={() => setForward(null)}
                style={{ "--stripe": lineColor(line.line) } as CSSProperties}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"
              >
                <span className="size-2.5 rounded-full bg-[var(--stripe)]" />
                {line.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function pointAt(path: SVGPathElement, length: number) {
  const p = path.getPointAtLength(length);
  return { x: p.x, y: p.y };
}

function Station({
  placed,
  line,
  delay,
  reduce,
  interactive,
  onShow,
  onHide,
}: {
  placed: Placed;
  line: MapLine;
  delay: number;
  reduce: boolean;
  interactive: boolean;
  onShow: (l: MapLine, p: Placed, el: Element) => void;
  onHide: () => void;
}) {
  const { stop, x, y } = placed;
  const [focused, setFocused] = useState(false);
  const label = `${stop.key}, ${stop.title}, ${STATUS_LABEL[stop.status]}`;
  return (
    // The outer group positions the station; the inner one animates it. Motion's scale replaces any transform on its own element, so the two jobs cannot share one.
    <g transform={`translate(${x} ${y})`}>
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: "spring", stiffness: 380, damping: 18, delay }
        }
      >
        {stop.status === "doing" && (
          <circle
            r="11"
            fill="none"
            stroke="var(--stripe)"
            strokeWidth="2"
            className="origin-center [transform-box:fill-box] motion-safe:animate-[ping-svg_2.4s_ease-out_infinite]"
          />
        )}
        <g
          className={interactive ? "cursor-pointer outline-none" : undefined}
          // A decorative map has nothing to focus or read; only an interactive one makes its stations buttons.
          {...(interactive
            ? {
                role: "button",
                tabIndex: 0,
                "aria-label": label,
                onPointerEnter: (e: React.PointerEvent<SVGGElement>) =>
                  onShow(line, placed, e.currentTarget),
                onPointerLeave: onHide,
                onFocus: (e: React.FocusEvent<SVGGElement>) => {
                  setFocused(true);
                  onShow(line, placed, e.currentTarget);
                },
                onBlur: () => {
                  setFocused(false);
                  onHide();
                },
              }
            : {})}
        >
          <circle r="22" fill="transparent" />
          {focused && (
            <circle
              r="17"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />
          )}
          <circle
            r="10.5"
            fill="var(--midnight)"
            stroke="white"
            strokeWidth="3.4"
            opacity={
              stop.status === "todo" || stop.status === "backlog" ? 0.7 : 1
            }
            strokeDasharray={stop.status === "backlog" ? "4 3.4" : undefined}
          />
          {stop.status === "done" && <circle r="10.5" fill="white" />}
          {stop.status === "done" && (
            <path
              d="m-4.2 0.2 3 3L4.6-3.2"
              fill="none"
              stroke="var(--midnight)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {stop.status === "doing" && <circle r="4.6" fill="var(--stripe)" />}
          {stop.status === "review" && (
            <circle r="4.6" fill="none" stroke="white" strokeWidth="2.4" />
          )}
        </g>
      </motion.g>
    </g>
  );
}
