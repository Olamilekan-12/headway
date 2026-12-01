"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useState } from "react";
import { BoardIcon, CalendarIcon, ListIcon, TrackIcon } from "@/components/icons";
import { Counter } from "@/components/motion/counter";
import { Action } from "@/components/ui/action";
import { LineBullet } from "@/components/ui/bullet";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import { Panel } from "@/components/ui/panel";
import { RouteTrack } from "@/components/ui/route-track";
import { Switchbar, switchPanelId, switchTabId } from "@/components/ui/switchbar";
import { lineColor } from "@/lib/lines";
import { SAMPLE_PROJECT, SAMPLE_TASKS } from "@/lib/sample";
import { BOARD_STATUSES, STATUS_LABEL, advance } from "@/lib/status";
import { byColumn, isLate, progressOf, shortDate, type Task } from "@/lib/tasks";

type View = "board" | "list" | "route";
const VIEWS = [
  { value: "board", label: "Board", icon: <BoardIcon className="size-4" /> },
  { value: "list", label: "List", icon: <ListIcon className="size-4" /> },
  { value: "route", label: "Route", icon: <TrackIcon className="size-4" /> },
] as const;

// The sample is a snapshot, so "today" is fixed. A live clock would make the same task late on one visit and not the next.
const SAMPLE_TODAY = "2026-03-12";
const SPRING = { type: "spring", stiffness: 430, damping: 38 } as const;

function Initials({ name }: { name: string | null }) {
  return name ? (
    <span title={name} className="grid size-7 place-items-center rounded-full bg-sunk text-[10px] font-bold text-ink-2 ring-1 ring-hair">
      {name}
    </span>
  ) : (
    <span aria-label="Unassigned" className="inline-block size-7 rounded-full border-2 border-dashed border-edge" />
  );
}

function Due({ task }: { task: Task }) {
  if (!task.due) return null;
  const late = isLate(task, SAMPLE_TODAY);
  return (
    <Chip tone={late ? "alarm" : "plain"}>
      <CalendarIcon className="size-3" />
      {shortDate(task.due)}
      {late && <span className="sr-only"> (late)</span>}
    </Chip>
  );
}

/** The status glyph is the control: pressing it moves the task one step on. Its name says where it will go. */
function MoveButton({ task, onMove }: { task: Task; onMove: (key: string) => void }) {
  const next = STATUS_LABEL[advance(task.status)];
  return (
    <button
      id={`move-${task.key}`}
      type="button"
      onClick={() => onMove(task.key)}
      aria-label={`${task.key}: ${STATUS_LABEL[task.status]}. Move to ${next}`}
      title={`Move to ${next}`}
      className="group/move relative grid size-8 shrink-0 place-items-center rounded-full transition-[background,transform] duration-200 hover:bg-sunk active:scale-90"
    >
      <StopGlyph status={task.status} className="size-[18px] transition-transform duration-300 group-hover/move:scale-110" />
    </button>
  );
}

function BoardView({ tasks, onMove }: { tasks: Task[]; onMove: (key: string) => void }) {
  const columns = byColumn(tasks);
  return (
    <LayoutGroup id="sample-board">
      {/* Positioned, so the screen-reader-only labels inside are clipped by this scroller and cannot stretch the page. */}
      <div className="relative -mx-1 overflow-x-auto px-1 pb-3">
        <div className="grid min-w-[68rem] grid-cols-5 gap-3">
          {BOARD_STATUSES.map((status) => (
            <section key={status} aria-label={`${STATUS_LABEL[status]}, ${columns[status].length}`} className="rounded-2xl bg-sunk p-2.5">
              <h3 className="flex items-center gap-2 px-1.5 pb-2.5 pt-1 font-sans text-[13px] font-bold tracking-normal">
                <StopGlyph status={status} />
                {STATUS_LABEL[status]}
                <Counter value={columns[status].length} className="ml-auto font-mono text-[12px] font-medium text-ink-3" />
              </h3>
              <ul className="grid min-h-16 content-start gap-2.5">
                {columns[status].map((t) => (
                  <motion.li key={t.key} layout layoutId={`card-${t.key}`} transition={SPRING} whileHover={{ y: -2 }} className="rounded-xl bg-surface p-3 shadow-lift ring-1 ring-hair">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[11px] text-ink-3">{t.key}</p>
                        <p className="mt-0.5 text-[14px] font-semibold leading-snug">{t.title}</p>
                      </div>
                      <MoveButton task={t} onMove={onMove} />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <PriorityGlyph priority={t.priority} />
                      <Due task={t} />
                      <span className="ml-auto">
                        <Initials name={t.assignee} />
                      </span>
                    </div>
                  </motion.li>
                ))}
                {columns[status].length === 0 && <li className="grid h-16 place-items-center rounded-xl border-2 border-dashed border-edge text-[12px] text-ink-3">Nothing here</li>}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </LayoutGroup>
  );
}

function ListView({ tasks, onMove }: { tasks: Task[]; onMove: (key: string) => void }) {
  return (
    <ul className="divide-y divide-hair">
      {tasks.map((t, i) => (
        <motion.li key={t.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, delay: i * 0.03, ease: [0.16, 1, 0.3, 1] }} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 py-2 sm:grid-cols-[2rem_4.5rem_minmax(0,1fr)_7.5rem_1.5rem_1.75rem_5.5rem]">
          <MoveButton task={t} onMove={onMove} />
          <span className="hidden font-mono text-[12px] text-ink-3 sm:block">{t.key}</span>
          <span className="min-w-0 truncate text-[14px] font-semibold">{t.title}</span>
          <span className="hidden text-[13px] text-ink-2 sm:block">{STATUS_LABEL[t.status]}</span>
          <span className="hidden sm:block">
            <PriorityGlyph priority={t.priority} />
          </span>
          <span className="hidden sm:block">
            <Initials name={t.assignee} />
          </span>
          <span className="justify-self-end">
            <Due task={t} />
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

/** A ring that fills to the project's progress, the number inside counting up with it. */
function ProgressRing({ percent }: { percent: number }) {
  return (
    <div className="relative size-14 shrink-0" role="img" aria-label={`${percent} percent done`}>
      <svg viewBox="0 0 56 56" className="size-full -rotate-90" fill="none" aria-hidden>
        <circle cx="28" cy="28" r="23" stroke="var(--hair)" strokeWidth="6" />
        <motion.circle cx="28" cy="28" r="23" stroke={lineColor(SAMPLE_PROJECT.line)} strokeWidth="6" strokeLinecap="round" initial={false} animate={{ pathLength: Math.max(percent, 1) / 100 }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
      </svg>
      <Counter value={percent} suffix="%" className="absolute inset-0 grid place-items-center font-mono text-[12px] font-semibold" />
    </div>
  );
}

/** The product in miniature: move a task and the board, the list, the route and the progress all follow. */
export function Sampler() {
  const [tasks, setTasks] = useState<Task[]>(SAMPLE_TASKS);
  const [view, setView] = useState<View>("board");
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const { done, total, percent } = progressOf(tasks);
  const changed = tasks.some((t, i) => t.status !== SAMPLE_TASKS[i].status);

  function move(key: string) {
    setTasks((all) => all.map((t) => (t.key === key ? { ...t, status: advance(t.status) } : t)));
    setFocusKey(key);
  }

  // A card that changes column is a new element, so focus is handed back to its button; a keyboard user keeps their place.
  useEffect(() => {
    if (focusKey) document.getElementById(`move-${focusKey}`)?.focus({ preventScroll: true });
  }, [tasks, focusKey]);

  return (
    <Panel as="section" line={SAMPLE_PROJECT.line} tall aria-label="A sample project" className="min-w-0">
      <div className="p-4 pt-6 sm:p-6 sm:pt-8">
        <header className="flex flex-wrap items-center gap-x-5 gap-y-4">
          <LineBullet line={SAMPLE_PROJECT.line} letter={SAMPLE_PROJECT.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.5rem] leading-none">{SAMPLE_PROJECT.name}</h2>
            <p className="mt-1.5 text-[13px] text-ink-2">
              <span className="font-mono">{SAMPLE_PROJECT.code}</span> · {done} of {total} done
            </p>
          </div>
          <ProgressRing percent={percent} />
          <Switchbar id="sample" label="View" items={VIEWS} value={view} onChange={setView} />
        </header>

        <div className="mt-5 flex min-h-9 items-center gap-3 text-[13px] text-ink-3">
          <span>Press a task&rsquo;s status to move it on. Everything follows.</span>
          <AnimatePresence>
            {changed && (
              <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}>
                <Action
                  look="quiet"
                  size="sm"
                  onClick={() => {
                    setTasks(SAMPLE_TASKS);
                    setFocusKey(null);
                  }}
                >
                  Reset
                </Action>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div id={switchPanelId("sample")} role="tabpanel" aria-labelledby={switchTabId("sample", view)} tabIndex={0} className="mt-2 rounded-lg outline-offset-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
              {view === "board" && <BoardView tasks={tasks} onMove={move} />}
              {view === "list" && <ListView tasks={tasks} onMove={move} />}
              {view === "route" && <RouteTrack stops={tasks.map((t) => ({ key: t.key, title: t.title, status: t.status }))} line={SAMPLE_PROJECT.line} className="pt-4" />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Panel>
  );
}
