"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tasksKey } from "@/components/board/use-board";
import { appendKey, groupColumns } from "@/lib/board";
import { browserDb } from "@/lib/db/browser";
import type { BoardTask } from "@/lib/data/tasks";
import {
  fetchComments,
  fetchDetail,
  insertComment,
  patchTask,
  removeComment,
  removeTask,
  type CommentRow,
  type TaskDetail,
  type TaskPatch,
} from "@/lib/data/task-detail";
import { announce } from "@/lib/notice";

export const detailKey = (id: string) => ["task", id] as const;
export const commentsKey = (id: string) => ["comments", id] as const;

export const useDetail = (id: string) =>
  useQuery({ queryKey: detailKey(id), queryFn: () => fetchDetail(browserDb(), id) });
export const useComments = (id: string) =>
  useQuery({ queryKey: commentsKey(id), queryFn: () => fetchComments(browserDb(), id) });

const LIST_FIELDS = ["title", "status", "priority", "assignee_id", "due_on", "position"] as const;

/**
 * Change a task from its drawer. The board and the drawer change at once; if the database refuses, both go
 * back and a notice says so. Moving to another status also moves the task to the end of that column, so its
 * place is never left pointing at the old one.
 */
export function useEditTask(projectId: string, taskId: string) {
  const client = useQueryClient();
  const list = tasksKey(projectId);
  return useMutation({
    mutationFn: (patch: TaskPatch) => patchTask(browserDb(), taskId, patch),
    onMutate: async (patch) => {
      await Promise.all([client.cancelQueries({ queryKey: list }), client.cancelQueries({ queryKey: detailKey(taskId) })]);
      const previousList = client.getQueryData<BoardTask[]>(list);
      const previousDetail = client.getQueryData<TaskDetail>(detailKey(taskId));
      const onBoard = Object.fromEntries(LIST_FIELDS.filter((f) => f in patch).map((f) => [f, patch[f]]));
      client.setQueryData<BoardTask[]>(list, (old) => old?.map((t) => (t.id === taskId ? { ...t, ...onBoard } : t)));
      if (patch.description !== undefined) client.setQueryData<TaskDetail>(detailKey(taskId), (old) => (old ? { ...old, description: patch.description! } : old));
      return { previousList, previousDetail };
    },
    onError: (error, _patch, context) => {
      if (context?.previousList) client.setQueryData(list, context.previousList);
      if (context?.previousDetail) client.setQueryData(detailKey(taskId), context.previousDetail);
      announce(error.message.includes("permission") ? "You do not have permission to change that." : "That change did not save, so it is back as it was.", "alarm");
    },
    onSettled: () => Promise.all([client.invalidateQueries({ queryKey: list }), client.invalidateQueries({ queryKey: detailKey(taskId) })]),
  });
}

/** The patch for moving to a status: the status, and the end of that column as the new place. */
export function statusPatch(tasks: readonly BoardTask[], taskId: string, to: BoardTask["status"]): TaskPatch {
  const others = tasks.filter((t) => t.id !== taskId);
  return { status: to, position: appendKey(groupColumns(others), to) };
}

export function useDeleteTask(projectId: string, onDone: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeTask(browserDb(), id),
    onSuccess: (_v, id) => {
      client.setQueryData<BoardTask[]>(tasksKey(projectId), (old) => old?.filter((t) => t.id !== id));
      client.removeQueries({ queryKey: detailKey(id) });
      onDone();
      announce("Task deleted.");
    },
    onError: (e) => announce(e.message.includes("permission") ? "You do not have permission to delete that." : "That task could not be deleted. Nothing was lost; try again.", "alarm"),
    onSettled: () => client.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

/** Add a comment. It shows at once, under its author's name, and takes its real id when the database has answered. */
export function useAddComment(taskId: string, workspaceId: string, me: string) {
  const client = useQueryClient();
  const key = commentsKey(taskId);
  return useMutation({
    mutationFn: (body: string) => insertComment(browserDb(), { workspaceId, taskId, body }),
    onMutate: async (body) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<CommentRow[]>(key);
      const temp: CommentRow = { id: `pending-${crypto.randomUUID()}`, body, created_at: new Date().toISOString(), author_id: me };
      client.setQueryData<CommentRow[]>(key, (old) => [...(old ?? []), temp]);
      return { previous, tempId: temp.id };
    },
    onSuccess: (created, _b, ctx) => client.setQueryData<CommentRow[]>(key, (old) => (old ?? []).map((c) => (c.id === ctx?.tempId ? created : c))),
    onError: (_e, _b, ctx) => {
      if (ctx?.previous) client.setQueryData(key, ctx.previous);
      announce("Your comment could not be sent. Try again.", "alarm");
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteComment(taskId: string) {
  const client = useQueryClient();
  const key = commentsKey(taskId);
  return useMutation({
    mutationFn: (id: string) => removeComment(browserDb(), id),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<CommentRow[]>(key);
      client.setQueryData<CommentRow[]>(key, (old) => old?.filter((c) => c.id !== id));
      return { previous };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.previous) client.setQueryData(key, ctx.previous);
      announce("That comment could not be deleted.", "alarm");
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}
