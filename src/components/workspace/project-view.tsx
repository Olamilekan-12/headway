"use client";

import { motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TaskDrawer, type DrawerRights } from "@/components/task/task-drawer";
import { BoardIcon, ListIcon } from "@/components/icons";
import { Board } from "@/components/board/board";
import { useTasks } from "@/components/board/use-board";
import { Counter } from "@/components/motion/counter";
import { Avatar } from "@/components/ui/avatar";
import { LineBullet } from "@/components/ui/bullet";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import { Panel } from "@/components/ui/panel";
import {
  Switchbar,
  switchPanelId,
  switchTabId,
} from "@/components/ui/switchbar";
import type { BoardTask } from "@/lib/data/tasks";
import type { MemberRow, Project } from "@/lib/data/queries";
import { summarise } from "@/lib/progress";
import { BOARD_STATUSES, STATUS_LABEL, type Status } from "@/lib/status";
import { isLate } from "@/lib/tasks";
import { shortDay } from "@/lib/when";
import { ProgressBar } from "./progress-bar";

const EASE = [0.16, 1, 0.3, 1] as const;
type View = "board" | "list";
const VIEWS = [
  { value: "board", label: "Board", icon: <BoardIcon className="size-4" /> },
  { value: "list", label: "List", icon: <ListIcon className="size-4" /> },
] as const;

function List({
  project,
  tasks,
  names,
  today,
  onOpen,
}: {
  project: Project;
  tasks: BoardTask[];
  names: Map<string, string>;
  today: string;
  onOpen: (task: BoardTask) => void;
}) {
  const groups = [...BOARD_STATUSES, "dropped" as const].filter((s) =>
    tasks.some((t) => t.status === s),
  );
  if (groups.length === 0)
    return (
      <p className="rounded-[24px] border-2 border-dashed border-edge px-6 py-14 text-center text-[15px] leading-relaxed text-ink-2">
        No tasks in this line yet. Switch to the board to add the first one.
      </p>
    );
  return (
    <div className="grid gap-9">
      {groups.map((status: Status, gi) => (
        <motion.section
          key={status}
          aria-labelledby={`g-${status}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: gi * 0.06, ease: EASE }}
        >
          <h2
            id={`g-${status}`}
            className="mb-3 flex items-center gap-3 font-sans text-[15px] font-bold tracking-normal"
          >
            <StopGlyph status={status} className="size-5" />
            {STATUS_LABEL[status]}
            <span className="font-mono text-[12px] font-medium text-ink-3">
              {tasks.filter((t) => t.status === status).length}
            </span>
          </h2>
          <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
            {tasks
              .filter((t) => t.status === status)
              .map((t) => {
                const late = isLate({ due: t.due_on, status: t.status }, today);
                const who = t.assignee_id ? names.get(t.assignee_id) : null;
                return (
                  <li
                    key={t.id}
                    className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-hair px-4 py-3 last:border-0 sm:grid-cols-[4.5rem_minmax(0,1fr)_1.5rem_5.5rem_2.25rem] sm:gap-x-4 sm:px-5"
                  >
                    <span className="font-mono text-[12px] text-ink-3">
                      {t.id.startsWith("pending-")
                        ? `${project.code}-…`
                        : `${project.code}-${t.number}`}
                    </span>
                    {t.id.startsWith("pending-") ? (
                      <span className="min-w-0 truncate text-[14.5px] font-semibold">
                        {t.title}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpen(t)}
                        className="min-w-0 truncate rounded-md text-left text-[14.5px] font-semibold outline-offset-2 hover:text-signal"
                      >
                        {t.title}
                        <span className="sr-only">
                          {" "}
                          (open {project.code}-{t.number})
                        </span>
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
                      {t.assignee_id && who ? (
                        <Avatar id={t.assignee_id} name={who} size="sm" />
                      ) : (
                        <span
                          aria-label="Unassigned"
                          className="inline-block size-7 rounded-full border-2 border-dashed border-edge"
                        />
                      )}
                    </span>
                  </li>
                );
              })}
          </ul>
        </motion.section>
      ))}
    </div>
  );
}

/** A project: where it stands, and its tasks as a board you can work on or a list you can scan. Progress follows every move as it happens. */
export function ProjectView({
  project,
  workspaceId,
  initialTasks,
  members,
  today,
  canEdit,
  initialView,
  me,
  rights,
}: {
  project: Project;
  workspaceId: string;
  initialTasks: BoardTask[];
  members: MemberRow[];
  today: string;
  canEdit: boolean;
  initialView: View;
  me: string;
  rights: DrawerRights;
}) {
  const { data: tasks } = useTasks(project.id, initialTasks);
  const [view, setView] = useState<View>(initialView);
  const names = new Map(members.map((m) => [m.user_id, m.name]));
  // The open task lives in the address (?task=3), so a link opens it and Back does not trap you. Next keeps useSearchParams in step with replaceState.
  const params = useSearchParams();
  const openNumber = Number(params.get("task")) || null;
  const open = openNumber ? (tasks.find((t) => t.number === openNumber && !t.id.startsWith("pending-")) ?? null) : null;

  function setOpen(number: number | null) {
    const url = new URL(window.location.href);
    if (number) url.searchParams.set("task", String(number));
    else url.searchParams.delete("task");
    window.history.replaceState(null, "", url);
  }
  const progress = summarise(
    Object.fromEntries(
      [...BOARD_STATUSES, "dropped" as const].map((s) => [
        s,
        tasks.filter((t) => t.status === s).length,
      ]),
    ),
  );

  function choose(next: View) {
    setView(next);
    // The view is in the address, so a link keeps it, but choosing one is not a page change and adds nothing to the history.
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <Panel line={project.line as 1} tall className="p-6 pt-9 sm:p-8 sm:pt-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
          <LineBullet
            line={project.line as 1}
            letter={project.name}
            size="lg"
            className="!size-14 !text-[26px]"
          />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold leading-tight tracking-[-0.03em]">
              {project.name}{" "}
              <span className="ml-1 align-middle font-mono text-[13px] font-medium text-ink-3">
                {project.code}
              </span>
            </h1>
            {project.description && (
              <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-2">
                {project.description}
              </p>
            )}
          </div>
          <div className="w-full shrink-0 sm:w-64">
            <p className="mb-2 flex items-baseline justify-between font-mono text-[12.5px] text-ink-2">
              <span>
                <Counter value={progress.done} /> of{" "}
                <Counter value={progress.total} /> done
              </span>
              <Counter value={progress.percent} suffix="%" />
            </p>
            <ProgressBar percent={progress.percent} line={project.line as 1} />
          </div>
        </div>
      </Panel>

      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Switchbar
            id="project-view"
            label="How to see the tasks"
            items={VIEWS}
            value={view}
            onChange={choose}
          />
          {!canEdit && (
            <p className="text-[13px] text-ink-3">
              You can look but not change anything here.
            </p>
          )}
        </div>
        <div
          id={switchPanelId("project-view")}
          role="tabpanel"
          aria-labelledby={switchTabId("project-view", view)}
          tabIndex={-1}
          className="outline-none"
        >
          {view === "board" ? (
            <Board
              projectId={project.id}
              workspaceId={workspaceId}
              code={project.code}
              tasks={tasks}
              names={names}
              today={today}
              canEdit={canEdit}
              onOpen={(t) => setOpen(t.number)}
            />
          ) : (
            <List
              project={project}
              tasks={tasks}
              names={names}
              today={today}
              onOpen={(t) => setOpen(t.number)}
            />
          )}
        </div>
      </div>
      <TaskDrawer
        project={project}
        workspaceId={workspaceId}
        me={me}
        task={open}
        members={members}
        rights={rights}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}
