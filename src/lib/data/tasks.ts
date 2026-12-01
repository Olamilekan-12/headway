import type { SupabaseClient } from "@supabase/supabase-js";
import type { Update } from "@/lib/board";
import type { Database } from "@/lib/db/schema";
import type { Priority, Status } from "@/lib/status";

type Db = SupabaseClient<Database>;

/** A task as the board shows it. */
export type BoardTask = { id: string; number: number; title: string; status: Status; priority: Priority; assignee_id: string | null; due_on: string | null; position: string };
export const TASK_COLUMNS = "id, number, title, status, priority, assignee_id, due_on, position" as const;

export async function fetchTasks(db: Db, projectId: string): Promise<BoardTask[]> {
  const { data, error } = await db.from("tasks").select(TASK_COLUMNS).eq("project_id", projectId).order("position").order("id");
  if (error) throw new Error(error.message);
  return (data ?? []) as BoardTask[];
}

/**
 * Write moves. Usually this is a single update; a renumbered column is many, sent together. If any one
 * fails the whole call fails, and the caller re-reads the truth, since some of them may have gone through.
 */
export async function writeUpdates(db: Db, updates: readonly Update[]): Promise<void> {
  const results = await Promise.all(updates.map((u) => db.from("tasks").update({ status: u.status, position: u.position }).eq("id", u.id).select("id")));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  // Row level security refuses an edit by returning no rows rather than an error, so an empty result means "not allowed".
  if (results.some((r) => (r.data ?? []).length === 0)) throw new Error("You do not have permission to move that.");
}

export async function insertTask(db: Db, input: { workspaceId: string; projectId: string; title: string; status: Status; position: string }): Promise<BoardTask> {
  // The generated insert type asks for a task number, but a trigger assigns it and the column grant forbids sending one.
  const row = { workspace_id: input.workspaceId, project_id: input.projectId, title: input.title, status: input.status, position: input.position } as unknown as Database["public"]["Tables"]["tasks"]["Insert"];
  const { data, error } = await db.from("tasks").insert(row).select(TASK_COLUMNS).single();
  if (error) throw new Error(error.message);
  return data as BoardTask;
}
