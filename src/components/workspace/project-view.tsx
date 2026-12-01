"use client";

import { motion } from "motion/react";
import { Counter } from "@/components/motion/counter";
import { Avatar } from "@/components/ui/avatar";
import { LineBullet } from "@/components/ui/bullet";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import { Panel } from "@/components/ui/panel";
import type { MemberRow, Project, TaskRow } from "@/lib/data/queries";
import { summarise } from "@/lib/progress";
import { BOARD_STATUSES, STATUS_LABEL, type Status } from "@/lib/status";
import { isLate } from "@/lib/tasks";
import { shortDay } from "@/lib/when";
import { ProgressBar } from "./progress-bar";

const EASE = [0.16, 1, 0.3, 1] as const;

/** A project: where it stands, then its tasks grouped by status. The board, with drag and drop, takes this place next. */
export function ProjectView({ project, tasks, members, today }: { project: Project; tasks: TaskRow[]; members: MemberRow[]; today: string }) {
  const names = new Map(members.map((m) => [m.user_id, m.name]));
  const byStatus = (s: Status) => tasks.filter((t) => t.status === s);
  const counts = Object.fromEntries([...BOARD_STATUSES, "dropped" as const].map((s) => [s, byStatus(s).length]));
  const progress = summarise(counts);
  const groups = [...BOARD_STATUSES, "dropped" as const].filter((s) => byStatus(s).length > 0);

  return (
    <div className="grid gap-10">
      <Panel line={project.line as 1} tall className="p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <LineBullet line={project.line as 1} letter={project.name} size="lg" className="!size-14 !text-[26px]" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold leading-tight tracking-[-0.03em]">
              {project.name} <span className="ml-1 align-middle font-mono text-[13px] font-medium text-ink-3">{project.code}</span>
            </h1>
            {project.description && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-2">{project.description}</p>}
          </div>
          <div className="w-full shrink-0 sm:w-64">
            <p className="mb-2 flex items-baseline justify-between font-mono text-[12.5px] text-ink-2">
              <span>
                <Counter value={progress.done} /> of {progress.total} done
              </span>
              <Counter value={progress.percent} suffix="%" />
            </p>
            <ProgressBar percent={progress.percent} line={project.line as 1} />
          </div>
        </div>
      </Panel>

      {groups.length === 0 ? (
        <p className="rounded-[24px] border-2 border-dashed border-edge px-6 py-14 text-center text-[15px] leading-relaxed text-ink-2">No tasks in this line yet. The board, where you add and move them, arrives next.</p>
      ) : (
        groups.map((status, gi) => (
          <motion.section key={status} aria-labelledby={`g-${status}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: gi * 0.07, ease: EASE }}>
            <h2 id={`g-${status}`} className="mb-3 flex items-center gap-3 font-sans text-[15px] font-bold tracking-normal">
              <StopGlyph status={status} className="size-5" />
              {STATUS_LABEL[status]}
              <span className="font-mono text-[12px] font-medium text-ink-3">{byStatus(status).length}</span>
            </h2>
            <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
              {byStatus(status).map((t) => {
                const late = isLate({ due: t.due_on, status: t.status }, today);
                const who = t.assignee_id ? names.get(t.assignee_id) : null;
                return (
                  <li key={t.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-hair px-4 py-3 last:border-0 sm:grid-cols-[4.5rem_minmax(0,1fr)_1.5rem_5.5rem_2.25rem] sm:gap-x-4 sm:px-5">
                    <span className="font-mono text-[12px] text-ink-3">
                      {project.code}-{t.number}
                    </span>
                    <span className="min-w-0 truncate text-[14.5px] font-semibold">{t.title}</span>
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
                    <span className="hidden justify-self-end sm:block">{t.assignee_id && who ? <Avatar id={t.assignee_id} name={who} size="sm" /> : <span aria-label="Unassigned" className="inline-block size-7 rounded-full border-2 border-dashed border-edge" />}</span>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        ))
      )}
    </div>
  );
}
