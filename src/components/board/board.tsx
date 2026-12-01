"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useId, useState } from "react";
import { Counter } from "@/components/motion/counter";
import { StopGlyph } from "@/components/ui/glyphs";
import { groupColumns, isNoop, planDrop, positionPhrase } from "@/lib/board";
import type { BoardTask } from "@/lib/data/tasks";
import { join } from "@/lib/join";
import { BOARD_STATUSES, STATUS_LABEL, type Status } from "@/lib/status";
import { AddTask } from "./add-task";
import { SortableCard, TaskCard, type CardContext } from "./task-card";
import { useAddTask, useMoveWithUndo } from "./use-board";

type Draft = Record<string, string[]>;
const isColumn = (id: UniqueIdentifier) =>
  (BOARD_STATUSES as readonly string[]).includes(String(id));

function Column({
  status,
  ids,
  tasks,
  context,
  active,
  onAdd,
}: {
  status: Status;
  ids: string[];
  tasks: Map<string, BoardTask>;
  context: CardContext;
  active: boolean;
  onAdd: (title: string) => void;
}) {
  const { setNodeRef } = useDroppable({ id: status });
  return (
    <section
      aria-label={`${STATUS_LABEL[status]}, ${ids.length}`}
      className={join(
        "flex min-h-40 flex-col rounded-[20px] bg-sunk p-2.5 transition-shadow duration-200",
        active && "shadow-[0_0_0_3px_var(--signal)]",
      )}
    >
      <h3 className="flex items-center gap-2.5 px-2 pb-3 pt-1.5 font-sans text-[13.5px] font-bold tracking-normal">
        <StopGlyph status={status} className="size-[18px]" />
        {STATUS_LABEL[status]}
        <Counter
          value={ids.length}
          className="ml-auto font-mono text-[12px] font-medium text-ink-3"
        />
      </h3>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className="grid min-h-12 flex-1 content-start gap-2.5"
        >
          {ids.map((id) => {
            const task = tasks.get(id);
            return task ? (
              <SortableCard key={id} task={task} context={context} />
            ) : null;
          })}
          {ids.length === 0 && (
            <li className="grid h-16 place-items-center rounded-[14px] border-2 border-dashed border-edge text-[12.5px] text-ink-3">
              Drop a task here
            </li>
          )}
        </ul>
      </SortableContext>
      {context.canEdit && (
        <div className="mt-2.5">
          <AddTask status={status} onAdd={onAdd} />
        </div>
      )}
    </section>
  );
}

/**
 * The board. While a task is being carried, the layout is a draft held here, so the cards part and settle
 * under it as it moves; the real data is touched once, on the drop, with a single write. Everything the
 * pointer does has a keyboard and a screen reader equivalent: the grip takes Space and the arrow keys, and
 * the status button on each card moves it without dragging at all.
 */
export function Board({
  projectId,
  workspaceId,
  code,
  tasks,
  names,
  today,
  canEdit,
  onOpen,
}: {
  projectId: string;
  workspaceId: string;
  code: string;
  tasks: BoardTask[];
  names: Map<string, string>;
  today: string;
  canEdit: boolean;
  onOpen: (task: BoardTask) => void;
}) {
  const columns = groupColumns(tasks);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  // dnd-kit numbers its accessibility ids with a global counter, which differs between server and browser. A fixed id keeps them the same.
  const dndId = useId();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const move = useMoveWithUndo(projectId, code);
  const add = useAddTask(projectId, workspaceId);

  const idsOf = (status: Status): string[] =>
    draft?.[status] ?? columns[status].map((t) => t.id);
  const keyOf = (id: UniqueIdentifier) => {
    const t = byId.get(String(id));
    return t ? `${code}-${t.number}` : String(id);
  };
  const containerOf = (
    id: UniqueIdentifier,
    from: Draft,
  ): Status | undefined =>
    isColumn(id)
      ? (id as Status)
      : (BOARD_STATUSES.find((s) => from[s]?.includes(String(id))) as
          Status | undefined);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // A press that stays put for a moment picks a card up; a quick swipe still scrolls the board.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Prefer the card under the pointer; over a bare column, aim for the nearest card in it; over nothing, fall back to overlap.
  const collisions: CollisionDetection = (args) => {
    const within = pointerWithin(args);
    const hits = within.length ? within : rectIntersection(args);
    let overId = getFirstCollision(hits, "id");
    if (overId == null) return [];
    if (isColumn(overId)) {
      const inside = idsOf(overId as Status);
      if (inside.length) {
        overId =
          closestCenter({
            ...args,
            droppableContainers: args.droppableContainers.filter(
              (c) => c.id !== overId && inside.includes(String(c.id)),
            ),
          })[0]?.id ?? overId;
      }
    }
    return [{ id: overId }];
  };

  function snapshot(): Draft {
    return Object.fromEntries(
      BOARD_STATUSES.map((s) => [s, columns[s].map((t) => t.id)]),
    );
  }

  function onDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDraft(snapshot());
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over || !draft) return;
    const from = containerOf(active.id, draft);
    const to = containerOf(over.id, draft);
    if (!from || !to || from === to) return;
    setDraft((d) => {
      if (!d) return d;
      const without = d[from].filter((id) => id !== active.id);
      const target = [...d[to]];
      let index = target.length;
      if (!isColumn(over.id)) {
        const below =
          active.rect.current.translated &&
          active.rect.current.translated.top >
            over.rect.top + over.rect.height / 2;
        index = target.indexOf(String(over.id)) + (below ? 1 : 0);
      }
      target.splice(Math.max(0, index), 0, String(active.id));
      return { ...d, [from]: without, [to]: target };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id);
    const current = draft;
    setActiveId(null);
    setDraft(null);
    if (!over || !current) return;
    let final = current;
    const status = containerOf(id, current);
    const target = containerOf(over.id, current);
    if (!status || !target) return;
    if (status === target && !isColumn(over.id)) {
      const from = current[status].indexOf(id);
      const to = current[status].indexOf(String(over.id));
      if (from !== to && to !== -1)
        final = { ...current, [status]: arrayMove(current[status], from, to) };
    }
    const index = final[status].indexOf(id);
    if (index === -1 || isNoop(columns, id, status, index)) return;
    move(planDrop(columns, id, status, index), { id, to: status });
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const t = byId.get(String(active.id));
      return t
        ? `Picked up ${keyOf(active.id)}, ${t.title}. It is in ${STATUS_LABEL[t.status]}, ${positionPhrase(
            columns[t.status].findIndex((x) => x.id === t.id),
            columns[t.status].length,
          )}.`
        : undefined;
    },
    onDragOver: ({ active, over }) => {
      if (!over || !draft) return;
      const status = containerOf(over.id, draft);
      if (!status) return;
      const ids = draft[status];
      const task = byId.get(String(active.id));
      // Right after pick-up the card is still over its own place; stay quiet so the pick-up message is heard.
      if (
        task &&
        task.status === status &&
        ids.indexOf(String(active.id)) ===
          columns[status].findIndex((x) => x.id === task.id) &&
        over.id === active.id
      )
        return undefined;
      const index = ids.includes(String(active.id))
        ? ids.indexOf(String(active.id))
        : isColumn(over.id)
          ? ids.length
          : ids.indexOf(String(over.id));
      return `${keyOf(active.id)} is over ${STATUS_LABEL[status]}, ${positionPhrase(Math.max(0, index), Math.max(ids.length, 1))}.`;
    },
    onDragEnd: ({ active, over }) => {
      if (!over || !draft)
        return `${keyOf(active.id)} was dropped where it started.`;
      const status = containerOf(over.id, draft);
      return status
        ? `Dropped ${keyOf(active.id)} in ${STATUS_LABEL[status]}.`
        : undefined;
    },
    onDragCancel: ({ active }) =>
      `Cancelled. ${keyOf(active.id)} is back where it was.`,
  };

  const context: CardContext = {
    code,
    names,
    today,
    canEdit,
    onOpen,
    onMoveTo: (task, to) => {
      const target = groupColumns(tasks);
      move(planDrop(target, task.id, to, target[to].length), {
        id: task.id,
        to,
      });
    },
  };
  const lifted = activeId ? byId.get(activeId) : undefined;
  const hovered = activeId && draft ? containerOf(activeId, draft) : undefined;
  const origin = lifted?.status;

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={collisions}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => (setActiveId(null), setDraft(null))}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "To pick up a task, press space or enter on its grip. Use the arrow keys to move it, space or enter to drop it, and escape to cancel. You can also use the status button on a task to move it.",
        },
      }}
    >
      {/* Positioned, so screen-reader-only labels inside are clipped by this scroller and cannot stretch the page. */}
      <div className="relative -mx-3 overflow-x-auto px-3 pb-4 sm:-mx-6 sm:px-6">
        <div className="grid grid-flow-col auto-cols-[17.5rem] items-start gap-3 xl:auto-cols-[minmax(0,1fr)]">
          {BOARD_STATUSES.map((status) => (
            <Column
              key={status}
              status={status}
              ids={idsOf(status)}
              tasks={byId}
              context={context}
              active={Boolean(
                hovered && hovered === status && hovered !== origin,
              )}
              onAdd={(title) => add.mutate({ title, status })}
            />
          ))}
        </div>
      </div>
      <DragOverlay
        dropAnimation={{
          duration: 220,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {lifted ? <TaskCard task={lifted} context={context} lifted /> : null}
      </DragOverlay>
    </DndContext>
  );
}
