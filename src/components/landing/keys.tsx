"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { CheckIcon, CommandIcon, SearchIcon } from "@/components/icons";
import { Reveal } from "@/components/motion/reveal";
import { Key } from "@/components/ui/key";
import { join } from "@/lib/join";
import { typedLength } from "@/lib/story";

const SCRIPT = [
  { typed: "move spr-3 to review", rows: ["Move SPR-3 to In review", "Move SPR-3 to Done", "Move SPR-4 to In review"], done: "SPR-3 moved to In review" },
  { typed: "new task billing", rows: ["New task in Billing rebuild", "New task in Billing, as a draft", "Open the Billing rebuild board"], done: "Task added to Billing rebuild" },
  { typed: "go docs", rows: ["Go to Docs overhaul", "Go to the Docs overhaul route", "Open the docs search"], done: "Opened Docs overhaul" },
] as const;

const SHORTCUTS: [string[], string][] = [
  [["⌘", "K"], "Open the command palette"],
  [["C"], "Create a task"],
  [["M"], "Move the selected task on"],
  [["/"], "Search everything"],
  [["G", "B"], "Go to the board"],
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The palette plays its own demonstration: it types a command, runs it, confirms it, and moves on to the next. With motion off it shows one finished command. */
function Palette() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState("");
  const [pressed, setPressed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const line = SCRIPT[step % SCRIPT.length];

  useEffect(() => {
    let live = true;
    const run = async () => {
      if (reduce) {
        // One finished command, set from a callback so the first paint stays the same as the server's.
        await sleep(0);
        if (live) {
          setTyped(SCRIPT[0].typed);
          setToast(SCRIPT[0].done);
        }
        return;
      }
      let i = 0;
      while (live) {
        const phrase = SCRIPT[i % SCRIPT.length];
        setStep(i);
        setToast(null);
        setPressed(false);
        for (let t = 0; t <= phrase.typed.length * 55 && live; t += 55) {
          setTyped(phrase.typed.slice(0, typedLength(phrase.typed, t, 55)));
          await sleep(55);
        }
        await sleep(650);
        if (!live) return;
        setPressed(true);
        await sleep(220);
        setToast(phrase.done);
        await sleep(2000);
        setTyped("");
        await sleep(450);
        i++;
      }
    };
    void run();
    return () => {
      live = false;
    };
  }, [reduce]);

  return (
    <div aria-hidden className="relative">
      <div className="overflow-hidden rounded-[22px] bg-surface shadow-lift-lg ring-1 ring-hair">
        <div className="flex items-center gap-3 border-b border-hair px-5 py-4">
          <SearchIcon className="size-5 text-ink-3" />
          <span className="min-h-6 flex-1 font-mono text-[15px]">
            {typed || <span className="text-ink-3">Type a command</span>}
            <span className="ml-px inline-block h-5 w-0.5 translate-y-1 bg-signal motion-safe:animate-[dim_1s_steps(2)_infinite]" />
          </span>
          <Key>esc</Key>
        </div>
        <ul className="grid gap-1 p-2.5">
          {line.rows.map((row, i) => {
            const active = i === 0 && typed.length > 0;
            return (
              <li key={row} className={join("flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-[background,color,transform] duration-150", !active && "text-ink-2", active && !pressed && "bg-signal-wash font-semibold text-ink", active && pressed && "scale-[0.985] bg-signal font-semibold text-signal-ink")}>
                <CommandIcon className="size-4 shrink-0 opacity-70" />
                <span className="flex-1 truncate">{typed ? row : ""}</span>
                {active && <Key>↵</Key>}
              </li>
            );
          })}
        </ul>
      </div>
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className="absolute -bottom-8 left-6 flex items-center gap-2.5 rounded-xl bg-ink px-4 py-2.5 text-[13px] font-semibold text-canvas shadow-lift-lg">
            <span className="grid size-5 place-items-center rounded-full bg-go text-white">
              <CheckIcon className="size-3" strokeWidth={3.4} />
            </span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The keyboard story: a palette that demonstrates itself, beside the shortcuts it stands for. */
export function Keys() {
  return (
    <section id="keys" aria-labelledby="keys-title" className="grid items-center gap-14 rounded-[36px] bg-sunk px-5 py-20 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20 lg:px-16 lg:py-28">
      <Reveal y={32} className="order-2 pb-6 lg:order-1">
        <Palette />
      </Reveal>
      <Reveal className="order-1 lg:order-2">
        <h2 id="keys-title" className="text-[clamp(2rem,4.4vw,3.3rem)]">
          Never leave the keyboard.
        </h2>
        <p className="mt-5 text-[1.05rem] leading-relaxed text-ink-2">Everything in Headway is a command. Press one key to move work on, or open the palette and say what you want.</p>
        <dl className="mt-8 grid gap-3.5">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={what} className="flex items-center justify-between gap-4 border-b border-hair pb-3.5 text-[15px]">
              <dt className="text-ink-2">{what}</dt>
              <dd className="flex shrink-0 gap-1.5">
                {keys.map((k) => (
                  <Key key={k}>{k}</Key>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
