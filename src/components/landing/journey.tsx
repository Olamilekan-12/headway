"use client";

import { motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useRef, useState, type ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { join } from "@/lib/join";

export type Stage = { title: string; body: string; visual?: ReactNode };

/**
 * The three ideas behind the product, laid along a track that fills as you scroll. A station lights up when
 * the track reaches it. Without motion the track is simply full, so nothing is hidden behind the animation.
 */
export function Journey({ stages }: { stages: Stage[] }) {
  const list = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 65%", "end 70%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.5 });
  const [reached, setReached] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setReached(stages.filter((_, i) => v >= (i + 0.15) / stages.length).length));

  return (
    <ol ref={list} className="relative grid gap-24 pb-8 pl-14 sm:gap-32 sm:pl-20">
      <span aria-hidden className="absolute bottom-2 left-[17px] top-2 w-1.5 rounded-full bg-hair sm:left-[25px]" />
      <motion.span aria-hidden style={{ scaleY: fill, originY: 0 }} className="absolute bottom-2 left-[17px] top-2 w-1.5 rounded-full bg-line-5 sm:left-[25px]" />
      {stages.map((s, i) => (
        <Reveal as="li" key={s.title} className="relative">
          <span
            aria-hidden
            className={join("absolute -left-14 top-0 grid size-10 place-items-center rounded-full font-display text-[16px] font-bold transition-[background,color,box-shadow,transform] duration-500 sm:-left-20 sm:size-[52px] sm:text-[20px]", i < reached ? "scale-100 bg-line-5 text-on-5 shadow-[0_0_0_4px_var(--canvas),0_0_0_6px_var(--line-5)]" : "scale-90 bg-surface text-ink-3 shadow-[0_0_0_4px_var(--canvas),inset_0_0_0_2px_var(--edge)]")}
          >
            {i + 1}
          </span>
          <h3 className="text-[1.7rem] sm:text-[2.2rem]">{s.title}</h3>
          <p className="mt-3 max-w-xl text-[1.05rem] leading-relaxed text-ink-2">{s.body}</p>
          {s.visual && <div className="mt-6">{s.visual}</div>}
        </Reveal>
      ))}
    </ol>
  );
}
