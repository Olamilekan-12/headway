"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { TaskDrawer, type DrawerRights } from "@/components/task/task-drawer";
import { BoardIcon, ListIcon, TrackIcon } from "@/components/icons";
import { Board } from "@/components/board/board";
import { useTasks } from "@/components/board/use-board";
import { Counter } from "@/components/motion/counter";
import { LineBullet } from "@/components/ui/bullet";
import { Panel } from "@/components/ui/panel";
import {
  Switchbar,
  switchPanelId,
  switchTabId,
} from "@/components/ui/switchbar";
import type { BoardTask } from "@/lib/data/tasks";
import type { MemberRow, Project } from "@/lib/data/queries";
import { parseFilter, writeFilter, type Filter } from "@/lib/filter";
import { summarise } from "@/lib/progress";
import { BOARD_STATUSES } from "@/lib/status";
import { EditLine } from "./edit-line";
import { ListView } from "./list-view";
import { RouteView } from "./route-view";
import { ProgressBar } from "./progress-bar";

type View = "board" | "list" | "route";
const VIEWS = [
  { value: "board", label: "Board", icon: <BoardIcon className="size-4" /> },
  { value: "list", label: "List", icon: <ListIcon className="size-4" /> },
  { value: "route", label: "Route", icon: <TrackIcon className="size-4" /> },
] as const;

/** A project: where it stands, and its tasks as a board you can work on or a list you can scan. Progress follows every move as it happens. */
export function ProjectView({
  slug,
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
  slug: string;
  project: Project;
  workspaceId: string;
  initialTasks: BoardTask[];
  members: MemberRow[];
  today: string;
  canEdit: boolean;
  initialView: View;
  me: string;
  rights: DrawerRights & { editLine: boolean; deleteLine: boolean };
}) {
  const params = useSearchParams();
  const { data: tasks } = useTasks(project.id, initialTasks);
  const [view, setView] = useState<View>(initialView);
  const [filter, setFilter] = useState<Filter>(() => parseFilter(params));
  const names = new Map(members.map((m) => [m.user_id, m.name]));
  // The open task lives in the address (?task=3), so a link opens it and Back does not trap you. Next keeps useSearchParams in step with replaceState.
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

  function refine(next: Filter) {
    setFilter(next);
    // Like the view, the filter is in the address so it can be shared, and changing it adds nothing to the history.
    const url = new URL(window.location.href);
    writeFilter(url.searchParams, next);
    window.history.replaceState(null, "", url);
  }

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
          {rights.editLine && <EditLine slug={slug} project={project} canDelete={rights.deleteLine} />}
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
          ) : view === "route" ? (
            <RouteView
              project={project}
              tasks={tasks}
              names={names}
              today={today}
              onOpen={(t) => setOpen(t.number)}
            />
          ) : (
            <ListView
              project={project}
              tasks={tasks}
              members={members}
              names={names}
              today={today}
              me={me}
              filter={filter}
              onFilter={refine}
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
