"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import type { MemberRow, Project } from "@/lib/data/queries";
import type { BoardTask } from "@/lib/data/tasks";
import { activeCount, DUES, DUE_LABEL, EMPTY, matches, SORT_LABEL, SORTS, sortItems, type Due, type Filter, type Sort } from "@/lib/filter";
import { join } from "@/lib/join";
import { BOARD_STATUSES, PRIORITIES, PRIORITY_LABEL, STATUS_LABEL, type Status } from "@/lib/status";
import { isLate } from "@/lib/tasks";
import { shortDay } from "@/lib/when";

const EASE = [0.16, 1, 0.3, 1] as const;
const STATUS_CHOICES: readonly Status[] = [...BOARD_STATUSES, "dropped"];

/** A choice that is either picked or not. State is in aria-pressed and in the ring and tick, never only the colour. */
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={join(
        "inline-flex h-9 items-center gap-2 rounded-xl px-3 text-[13px] font-semibold ring-1 transition-[background,color,box-shadow] duration-150",
        on ? "bg-signal-wash text-signal ring-2 ring-signal" : "bg-surface text-ink-2 ring-edge hover:text-ink hover:ring-ink-3",
      )}
    >
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p aria-hidden className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const toggled = <T,>(list: readonly T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Search, sort and the filters. The filters sit behind one button with a count, so a phone gets the list first and the choices when asked. */
export function ListControls({ filter, onChange, members, total, shown }: { filter: Filter; onChange: (f: Filter) => void; members: MemberRow[]; total: number; shown: number }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const count = activeCount(filter);
  const set = (patch: Partial<Filter>) => onChange({ ...filter, ...patch });

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-0 flex-1 basis-56">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            aria-label="Search this line"
            placeholder="Search tasks or keys"
            value={filter.q}
            maxLength={100}
            onChange={(e) => set({ q: e.target.value })}
            className="h-11 w-full rounded-xl bg-surface pl-10 pr-10 text-[14.5px] text-ink shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.08)] ring-1 ring-edge transition-[box-shadow] placeholder:text-ink-3 hover:ring-ink-3 focus:outline-none focus:ring-2 focus:ring-signal [&::-webkit-search-cancel-button]:hidden"
          />
          {filter.q && (
            <button type="button" aria-label="Clear the search" onClick={() => set({ q: "" })} className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-3 hover:bg-sunk hover:text-ink">
              <CloseIcon className="size-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-surface px-4 text-[14px] font-semibold text-ink shadow-lift ring-1 ring-hair transition-colors hover:ring-edge"
        >
          <FilterIcon className="size-[18px]" />
          Filters
          {count > 0 && <Chip tone="signal" className="!px-1.5">{count}</Chip>}
        </button>
        <label className="inline-flex h-11 items-center gap-2 rounded-xl bg-surface pl-4 text-[13px] font-semibold text-ink-3 shadow-lift ring-1 ring-hair">
          Sort
          <select value={filter.sort} onChange={(e) => set({ sort: e.target.value as Sort })} className="h-full cursor-pointer rounded-xl bg-transparent pl-1 pr-3 text-[14px] font-semibold text-ink focus:outline-none">
            {SORTS.map((s) => (
              <option key={s} value={s}>
                {SORT_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={panel} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
            <div className="mt-3 grid gap-5 rounded-[20px] bg-surface p-5 shadow-lift ring-1 ring-hair sm:p-6">
              <Group label="Status">
                {STATUS_CHOICES.map((s) => (
                  <Toggle key={s} on={filter.status.includes(s)} onClick={() => set({ status: toggled(filter.status, s) })}>
                    <span aria-hidden className="grid">
                      <StopGlyph status={s} className="size-4" />
                    </span>
                    {STATUS_LABEL[s]}
                  </Toggle>
                ))}
              </Group>
              <Group label="Priority">
                {[...PRIORITIES].reverse().map((p) => (
                  <Toggle key={p} on={filter.priority.includes(p)} onClick={() => set({ priority: toggled(filter.priority, p) })}>
                    <span aria-hidden className="grid">
                      <PriorityGlyph priority={p} />
                    </span>
                    {PRIORITY_LABEL[p]}
                  </Toggle>
                ))}
              </Group>
              <Group label="Assignee">
                <Toggle on={filter.who.includes("me")} onClick={() => set({ who: toggled(filter.who, "me") })}>
                  Me
                </Toggle>
                <Toggle on={filter.who.includes("none")} onClick={() => set({ who: toggled(filter.who, "none") })}>
                  <span aria-hidden className="size-5 rounded-full border-2 border-dashed border-edge" />
                  Unassigned
                </Toggle>
                {members.map((m) => (
                  <Toggle key={m.user_id} on={filter.who.includes(m.user_id)} onClick={() => set({ who: toggled(filter.who, m.user_id) })}>
                    <Avatar id={m.user_id} name={m.name} size="sm" className="!size-5 !text-[8px]" />
                    {m.name}
                  </Toggle>
                ))}
              </Group>
              <Group label="Due">
                {DUES.map((d: Due) => (
                  <Toggle key={d} on={filter.due === d} onClick={() => set({ due: d })}>
                    {DUE_LABEL[d]}
                  </Toggle>
                ))}
              </Group>
              {count > 0 && (
                <div>
                  <Action look="quiet" size="sm" onClick={() => onChange({ ...EMPTY, sort: filter.sort })}>
                    Clear all filters
                  </Action>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p role="status" className="mt-3 px-1 text-[13px] text-ink-3">
        {count === 0 ? `${total} ${total === 1 ? "task" : "tasks"}` : `Showing ${shown} of ${total}`}
      </p>
    </div>
  );
}

function Row({ t, project, names, today, flat, onOpen }: { t: BoardTask; project: Project; names: Map<string, string>; today: string; flat: boolean; onOpen: (t: BoardTask) => void }) {
  const late = isLate({ due: t.due_on, status: t.status }, today);
  const who = t.assignee_id ? names.get(t.assignee_id) : null;
  const pending = t.id.startsWith("pending-");
  const key = pending ? `${project.code}-…` : `${project.code}-${t.number}`;
  return (
    <li
      className={join(
        "grid items-center gap-x-3 border-b border-hair px-4 py-3 last:border-0 sm:gap-x-4 sm:px-5",
        flat ? "grid-cols-[6.5rem_minmax(0,1fr)_auto] sm:grid-cols-[6.5rem_minmax(0,1fr)_1.5rem_5.5rem_2.25rem]" : "grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:grid-cols-[4.5rem_minmax(0,1fr)_1.5rem_5.5rem_2.25rem]",
      )}
    >
      <span className="flex items-center gap-2 font-mono text-[12px] text-ink-3">
        {flat && <StopGlyph status={t.status} className="size-4" />}
        {key}
      </span>
      {pending ? (
        <span className="min-w-0 truncate text-[14.5px] font-semibold">{t.title}</span>
      ) : (
        <button type="button" onClick={() => onOpen(t)} className="min-w-0 truncate rounded-md text-left text-[14.5px] font-semibold outline-offset-2 hover:text-signal">
          {t.title}
          <span className="sr-only"> (open {key})</span>
        </button>
      )}
      <span className="hidden sm:block">
        <PriorityGlyph priority={t.priority} />
      </span>
      <span className="justify-self-end sm:justify-self-start">
        {t.due_on && (
          <Chip tone={late ? "alarm" : "plain"}>
            {shortDay(t.due_on)}
            {late && <span className="sr-only"> (late)</span>}
          </Chip>
        )}
      </span>
      <span className="hidden justify-self-end sm:block">
        {t.assignee_id && who ? <Avatar id={t.assignee_id} name={who} size="sm" /> : <span aria-label="Unassigned" className="inline-block size-7 rounded-full border-2 border-dashed border-edge" />}
      </span>
    </li>
  );
}

/** The tasks as a list. In board order they are grouped by status; under any other sort they run as one list, with the status shown beside each key. */
export function ListView({ project, tasks, members, names, today, me, filter, onFilter, onOpen }: { project: Project; tasks: BoardTask[]; members: MemberRow[]; names: Map<string, string>; today: string; me: string; filter: Filter; onFilter: (f: Filter) => void; onOpen: (t: BoardTask) => void }) {
  const ctx = { today, me, code: project.code };
  const kept = tasks.filter((t) => matches(t, filter, ctx));
  const ordered = sortItems(kept, filter.sort);
  const flat = filter.sort !== "manual";
  const groups = STATUS_CHOICES.filter((s) => ordered.some((t) => t.status === s));

  return (
    <div>
      <ListControls filter={filter} onChange={onFilter} members={members} total={tasks.length} shown={kept.length} />
      {tasks.length === 0 ? (
        <p className="rounded-[24px] border-2 border-dashed border-edge px-6 py-14 text-center text-[15px] leading-relaxed text-ink-2">No tasks in this line yet. Switch to the board to add the first one.</p>
      ) : kept.length === 0 ? (
        <div className="rounded-[24px] border-2 border-dashed border-edge px-6 py-14 text-center">
          <p className="text-[15px] leading-relaxed text-ink-2">Nothing in this line matches those filters.</p>
          <Action look="plate" size="sm" className="mt-4" onClick={() => onFilter({ ...EMPTY, sort: filter.sort })}>
            Clear the filters
          </Action>
        </div>
      ) : flat ? (
        <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
          {ordered.map((t) => (
            <Row key={t.id} t={t} project={project} names={names} today={today} flat onOpen={onOpen} />
          ))}
        </ul>
      ) : (
        <div className="grid gap-9">
          {groups.map((status, gi) => (
            <motion.section key={status} aria-labelledby={`g-${status}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: gi * 0.06, ease: EASE }}>
              <h2 id={`g-${status}`} className="mb-3 flex items-center gap-3 font-sans text-[15px] font-bold tracking-normal">
                <StopGlyph status={status} className="size-5" />
                {STATUS_LABEL[status]}
                <span className="font-mono text-[12px] font-medium text-ink-3">{ordered.filter((t) => t.status === status).length}</span>
              </h2>
              <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
                {ordered
                  .filter((t) => t.status === status)
                  .map((t) => (
                    <Row key={t.id} t={t} project={project} names={names} today={today} flat={false} onOpen={onOpen} />
                  ))}
              </ul>
            </motion.section>
          ))}
        </div>
      )}
    </div>
  );
}
