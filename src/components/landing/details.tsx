"use client";

import { motion } from "motion/react";
import { Reveal } from "@/components/motion/reveal";

const DETAILS = [
  { title: "Status never relies on colour alone", body: "Every status has its own shape, and every shape has a name that a screen reader reads out." },
  { title: "Night service, designed", body: "Not day turned inside out: its own surfaces, shadows and line colours, each tuned for contrast." },
  { title: "Motion that respects you", body: "Every animation stops for anyone who has asked their system for less. The state changes still show." },
  { title: "Dates are days, not timestamps", body: "A due date is a calendar day, so it never slips by one because someone opened the app in another time zone." },
  { title: "Keyboard all the way", body: "Every control can be reached and operated from the keyboard, with one clear focus ring that never doubles up." },
  { title: "Small screens count", body: "The board scrolls sideways, lists keep what matters, and nothing ever makes the page wider than the phone." },
];

/** A tick that draws itself when it scrolls into view. */
function Tick() {
  return (
    <span aria-hidden className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-go-wash text-go">
      <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="m4.5 10.5 3.7 3.7 7.3-7.7" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }} />
      </svg>
    </span>
  );
}

/** The commitments behind the look, each one true of what has been built. Two columns, ruled, with no cards. */
export function Details() {
  return (
    <section id="details" aria-labelledby="details-title" className="py-28 lg:py-36">
      <Reveal className="mb-12 px-2">
        <h2 id="details-title" className="max-w-xl text-[clamp(2rem,4.4vw,3.3rem)]">
          Small things, done properly.
        </h2>
      </Reveal>
      <ul className="grid gap-x-16 border-t border-hair lg:grid-cols-2">
        {DETAILS.map((d, i) => (
          <Reveal as="li" key={d.title} delay={(i % 2) * 0.08} y={16} className="flex gap-4 border-b border-hair px-2 py-7">
            <Tick />
            <div>
              <h3 className="font-sans text-[1.08rem] font-bold tracking-[-0.01em]">{d.title}</h3>
              <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-ink-2">{d.body}</p>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
