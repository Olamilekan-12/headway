"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyUpdates,
  appendKey,
  groupColumns,
  reverseOf,
  type Update,
} from "@/lib/board";
import { browserDb } from "@/lib/db/browser";
import {
  fetchTasks,
  insertTask,
  writeUpdates,
  type BoardTask,
} from "@/lib/data/tasks";
import { announce } from "@/lib/notice";
import { STATUS_LABEL, type Status } from "@/lib/status";

export const tasksKey = (projectId: string) => ["tasks", projectId] as const;

/** A project's tasks. They arrive with the page, then the cache keeps them current. */
export function useTasks(projectId: string, initial: BoardTask[]) {
  return useQuery({
    queryKey: tasksKey(projectId),
    queryFn: () => fetchTasks(browserDb(), projectId),
    initialData: initial,
    initialDataUpdatedAt: () => Date.now(),
  });
}

/**
 * Move tasks. The board changes the instant the drop happens, before the database has answered; if the
 * database refuses, the board goes back to how it was and says so. Either way it then re-reads the truth,
 * because a renumbering may have been half applied, and because someone else may have moved things too.
 */
export function useMoveTasks(projectId: string) {
  const client = useQueryClient();
  const key = tasksKey(projectId);
  return useMutation({
    mutationFn: (updates: Update[]) => writeUpdates(browserDb(), updates),
    onMutate: async (updates) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<BoardTask[]>(key);
      client.setQueryData<BoardTask[]>(key, (old) =>
        old ? applyUpdates(old, updates) : old,
      );
      return { previous };
    },
    onError: (error, _updates, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      announce(
        error.message.includes("permission")
          ? "You do not have permission to move that."
          : "That move did not go through, so it is back where it was.",
        "alarm",
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

/**
 * Move a task and offer to take it back. The undo is the exact reverse of what was written, taken from the
 * tasks as they were a moment before, so it restores the column and the place in it, not just the status.
 */
export function useMoveWithUndo(projectId: string, projectCode: string) {
  const client = useQueryClient();
  const move = useMoveTasks(projectId);
  return (updates: Update[], what: { id: string; to: Status }) => {
    const before = client.getQueryData<BoardTask[]>(tasksKey(projectId)) ?? [];
    const reverse = reverseOf(before, updates);
    const task = before.find((t) => t.id === what.id);
    move.mutate(updates, {
      onSuccess: () =>
        announce(
          `Moved ${projectCode}-${task?.number ?? ""} to ${STATUS_LABEL[what.to]}`,
          "plain",
          { label: "Undo", run: () => move.mutate(reverse) },
        ),
    });
  };
}

/** Add a task to the end of a column. It appears at once with a placeholder key, and takes its real number when the database has given it. */
export function useAddTask(projectId: string, workspaceId: string) {
  const client = useQueryClient();
  const key = tasksKey(projectId);
  return useMutation({
    mutationFn: ({ title, status }: { title: string; status: Status }) => {
      const columns = groupColumns(client.getQueryData<BoardTask[]>(key) ?? []);
      return insertTask(browserDb(), {
        workspaceId,
        projectId,
        title,
        status,
        position: appendKey(columns, status),
      });
    },
    onMutate: async ({ title, status }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<BoardTask[]>(key);
      const columns = groupColumns(previous ?? []);
      const temp: BoardTask = {
        id: `pending-${crypto.randomUUID()}`,
        number: 0,
        title,
        status,
        priority: "none",
        assignee_id: null,
        due_on: null,
        position: appendKey(columns, status),
      };
      client.setQueryData<BoardTask[]>(key, (old) => [...(old ?? []), temp]);
      return { previous, tempId: temp.id };
    },
    onSuccess: (created, _vars, context) =>
      client.setQueryData<BoardTask[]>(key, (old) =>
        (old ?? []).map((t) => (t.id === context?.tempId ? created : t)),
      ),
    onError: (error, _vars, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      announce(
        error.message.includes("row-level security")
          ? "You do not have permission to add tasks here."
          : "That task could not be added. Nothing was lost; try again.",
        "alarm",
      );
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}
