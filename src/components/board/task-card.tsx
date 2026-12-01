"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { DraggableAttributes } from "@dnd-kit/core";
import type { CSSProperties, Ref } from "react";
import { GripIcon } from "@/components/icons";
import { useLive } from "@/components/live/live-provider";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import type { BoardTask } from "@/lib/data/tasks";
import { join } from "@/lib/join";
import { viewing } from "@/lib/presence";
import type { Status } from "@/lib/status";
import { isLate } from "@/lib/tasks";
import { shortDay } from "@/lib/when";
import { StatusMenu } from "./status-menu";

export type CardContext = {
  code: string;
  names: Map<string, string>;
  today: string;
  canEdit: boolean;
  onMoveTo: (task: BoardTask, to: Status) => void;
  onOpen: (task: BoardTask) => void;
};

/** True for a task that has been added on screen but not yet saved, so it has no real number or id. */
export const isPending = (task: BoardTask) => task.id.startsWith("pending-");

type CardProps = {
  task: BoardTask;
  context: CardContext;
  /** The card being carried by the pointer: tilted, raised, and slightly larger. */
  lifted?: boolean;
  /** The empty place a card leaves behind while it is being carried. */
  ghost?: boolean;
  handleRef?: Ref<HTMLButtonElement>;
  handleProps?: DraggableAttributes;
};

/** One task. Drawn the same whether it sits in a column or is being carried, so picking it up changes nothing but how it sits. */
export function TaskCard({
  task,
  context,
  lifted,
  ghost,
  handleRef,
  handleProps,
}: CardProps) {
  const { code, names, today, canEdit, onMoveTo, onOpen } = context;
  const key = isPending(task) ? `${code}-…` : `${code}-${task.number}`;
  const late = isLate({ due: task.due_on, status: task.status }, today);
  const who = task.assignee_id ? names.get(task.assignee_id) : null;
  const watchers = viewing(useLive().here, code, task.number);
  return (
    <div
      className={join(
        watchers.length > 0 && "ring-2 !ring-signal",
        "group relative rounded-[14px] bg-surface p-3.5 shadow-lift ring-1 ring-hair transition-[box-shadow,opacity,transform] duration-200",
        lifted &&
          "rotate-[1.6deg] scale-[1.03] cursor-grabbing shadow-lift-lg ring-edge",
        ghost && "opacity-30 shadow-none ring-2 ring-dashed ring-edge",
        isPending(task) && "opacity-70",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-mono text-[11px] text-ink-3">
            {key}
            {watchers.length > 0 && (
              <span className="inline-flex items-center gap-1 font-sans font-semibold text-signal">
                <span aria-hidden className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse" />
                {watchers.map((p) => p.name.split(" ")[0]).join(", ")} <span className="sr-only">has this open</span>
              </span>
            )}
          </p>
          {isPending(task) ? (
            <p className="mt-0.5 line-clamp-3 text-[14px] font-semibold leading-snug">
              {task.title}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(task)}
              className="mt-0.5 line-clamp-3 w-full rounded-md text-left text-[14px] font-semibold leading-snug outline-offset-2 hover:text-signal"
            >
              {task.title}
              <span className="sr-only"> (open {key})</span>
            </button>
          )}
        </div>
        {canEdit && !isPending(task) ? (
          <StatusMenu
            taskLabel={key}
            status={task.status}
            onChoose={(to) => onMoveTo(task, to)}
          />
        ) : (
          <StopGlyph status={task.status} className="m-2 size-[18px]" />
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <PriorityGlyph priority={task.priority} />
        {task.due_on && (
          <Chip tone={late ? "alarm" : "plain"}>
            {shortDay(task.due_on)}
            {late && <span className="sr-only"> (late)</span>}
          </Chip>
        )}
        <span className="ml-auto flex items-center gap-1">
          {canEdit && !isPending(task) && (
            <button
              ref={handleRef}
              type="button"
              {...handleProps}
              aria-label={`Drag ${key}`}
              className="grid size-7 cursor-grab touch-none place-items-center rounded-lg text-ink-3 opacity-0 transition-opacity hover:bg-sunk hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
            >
              <GripIcon className="size-4" />
            </button>
          )}
          {task.assignee_id && who ? (
            <Avatar id={task.assignee_id} name={who} size="sm" />
          ) : (
            <span
              aria-label="Unassigned"
              className="inline-block size-7 rounded-full border-2 border-dashed border-edge"
            />
          )}
        </span>
      </div>
    </div>
  );
}

/*
 * dnd-kit predates the React Compiler. What its hooks return is ref callbacks and maps of event handlers, which
 * are exactly what is meant to be handed to an element, but the compiler's rule cannot tell them from a ref's
 * current value. The exception covers only the two components that pass them along.
 */
/* eslint-disable react-hooks/refs */
/** A task that can be picked up and dropped elsewhere in a column or another. */
export function SortableCard({
  task,
  context,
}: {
  task: BoardTask;
  context: CardContext;
}) {
  const sortable = useSortable({
    id: task.id,
    disabled: !context.canEdit || isPending(task),
  });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  };
  return (
    <li
      ref={sortable.setNodeRef}
      style={style}
      {...(context.canEdit ? sortable.listeners : {})}
    >
      <TaskCard
        task={task}
        context={context}
        ghost={sortable.isDragging}
        handleRef={sortable.setActivatorNodeRef}
        handleProps={sortable.attributes}
      />
    </li>
  );
}
/* eslint-enable react-hooks/refs */
