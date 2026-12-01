"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Panel } from "@/components/ui/panel";
import { StopGlyph } from "@/components/ui/glyphs";
import { join } from "@/lib/join";
import { lineColor, type Line } from "@/lib/lines";
import { feedAt } from "@/lib/story";
import type { Status } from "@/lib/status";

const PEOPLE: { name: string; initials: string; line: Line; cursor: string }[] = [
  { name: "Ada", initials: "AO", line: 5, cursor: "cursor-a" },
  { name: "Kemi", initials: "KT", line: 3, cursor: "cursor-b" },
  { name: "Dayo", initials: "DL", line: 7, cursor: "cursor-c" },
];

const BOARD: { title: string; cards: { key: string; title: string; status: Status }[] }[] = [
  { title: "To do", cards: [{ key: "SPR-6", title: "Load test the export job", status: "todo" }, { key: "SPR-7", title: "Train support on the new flow", status: "todo" }] },
  { title: "In progress", cards: [{ key: "SPR-3", title: "Cut over search to the new index", status: "doing" }, { key: "SPR-4", title: "Write release notes", status: "doing" }] },
  { title: "Done", cards: [{ key: "SPR-1", title: "Freeze the scope", status: "done" }, { key: "SPR-2", title: "Migrate the settings page", status: "done" }] },
];

const FEED: { who: number; text: string; status: Status }[] = [
  { who: 0, text: "moved SPR-3 to In review", status: "review" },
  { who: 1, text: "finished SPR-5", status: "done" },
  { who: 2, text: "started SPR-6", status: "doing" },
  { who: 0, text: "commented on SPR-4", status: "doing" },
  { who: 1, text: "moved SPR-7 to To do", status: "todo" },
  { who: 2, text: "finished SPR-2", status: "done" },
  { who: 0, text: "reopened SPR-9", status: "todo" },
  { who: 1, text: "started SPR-3", status: "doing" },
];

function Cursor({ person }: { person: (typeof PEOPLE)[number] }) {
  return (
    <div style={{ "--stripe": lineColor(person.line) } as CSSProperties} className={join("pointer-events-none absolute z-10 will-change-[left,top]", person.cursor)}>
      <svg viewBox="0 0 20 22" className="size-5 drop-shadow-[0_2px_3px_oklch(0.2_0.05_268/0.35)]">
        <path d="M2 2 18 9.2l-7 2.1-2.4 7.2z" fill="var(--stripe)" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      <span className="-mt-0.5 ml-4 inline-block rounded-md bg-[var(--stripe)] px-1.5 py-0.5 text-[11px] font-bold text-white shadow-lift">{person.name}</span>
    </div>
  );
}

/** A live feed that streams a new line in every few seconds and lets the oldest go. With motion off it holds still. */
function Feed() {
  const reduce = useReducedMotion();
  const [n, setN] = useState(3);
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setN((v) => v + 1), 2800);
    return () => clearInterval(timer);
  }, [reduce]);
  return (
    <ul className="grid gap-2.5">
      <AnimatePresence initial={false} mode="popLayout">
        {feedAt(FEED, n, 4).map(({ key, item }, i) => {
          const person = PEOPLE[item.who];
          return (
            <motion.li
              key={key}
              layout
              initial={{ opacity: 0, y: -18, scale: 0.97 }}
              animate={{ opacity: 1 - i * 0.18, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
              className="flex items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 shadow-lift ring-1 ring-hair"
            >
              <span style={{ background: lineColor(person.line) }} className="grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white">
                {person.initials}
              </span>
              <span className="min-w-0 flex-1 text-[13.5px] leading-snug">
                <b className="font-semibold">{person.name}</b> {item.text}
              </span>
              <StopGlyph status={item.status} className="size-4" />
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

/** Live collaboration, shown rather than described: cursors drifting across a board, and a feed of changes as they land. */
export function Together() {
  return (
    <section id="together" aria-labelledby="together-title" className="grid items-center gap-12 py-28 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-20 lg:py-36">
      <div className="px-2">
        <Reveal>
          <h2 id="together-title" className="text-[clamp(2rem,4.4vw,3.3rem)]">
            Everyone on the same line.
          </h2>
          <p className="mt-5 text-[1.05rem] leading-relaxed text-ink-2">See who is looking at what, and watch a change land the moment someone makes it. No refresh, and no &ldquo;who moved this?&rdquo;.</p>
          <ul className="mt-7 grid gap-3 text-[15px]">
            {["Presence on every board, with names", "Changes appear for everyone as they happen", "A feed of what moved, and who moved it"].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <svg viewBox="0 0 20 20" aria-hidden className="mt-1 size-4 shrink-0 text-go" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m4.5 10.5 3.7 3.7 7.3-7.7" />
                </svg>
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      <Reveal y={32}>
        <p className="sr-only">A preview of live collaboration: three people&rsquo;s cursors move across a board while a feed lists their changes as they happen.</p>
        <div aria-hidden className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
          <Panel line={5} tall className="relative overflow-hidden p-4 pt-7 sm:p-5 sm:pt-8">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex -space-x-2">
                {PEOPLE.map((p) => (
                  <span key={p.name} style={{ background: lineColor(p.line) }} className="relative grid size-8 place-items-center rounded-full text-[11px] font-bold text-white ring-2 ring-surface">
                    {p.initials}
                    <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-go ring-2 ring-surface" />
                  </span>
                ))}
              </div>
              <span className="text-[13px] font-semibold text-ink-2">3 here now</span>
            </div>
            <div className="relative">
              <div className="grid grid-cols-3 gap-2.5">
                {BOARD.map((col) => (
                  <div key={col.title} className="rounded-xl bg-sunk p-2">
                    <p className="px-1 pb-2 pt-0.5 text-[11px] font-bold text-ink-2">{col.title}</p>
                    <div className="grid gap-2">
                      {col.cards.map((c) => (
                        <div key={c.key} className="rounded-lg bg-surface p-2 shadow-lift ring-1 ring-hair">
                          <p className="font-mono text-[9.5px] text-ink-3">{c.key}</p>
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] font-semibold leading-snug">{c.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {PEOPLE.map((p) => (
                <Cursor key={p.name} person={p} />
              ))}
            </div>
          </Panel>
          <Feed />
        </div>
      </Reveal>
    </section>
  );
}
