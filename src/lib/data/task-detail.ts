import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/schema";
import type { Priority, Status } from "@/lib/status";

type Db = SupabaseClient<Database>;

/** What the drawer shows beyond what the board already has. */
export type TaskDetail = { id: string; description: string; created_at: string; updated_at: string; created_by: string | null };
export type CommentRow = { id: string; body: string; created_at: string; author_id: string | null };
/** The fields of a task a person can change. The position moves with the status, so it travels with it. */
export type TaskPatch = Partial<{ title: string; description: string; status: Status; priority: Priority; assignee_id: string | null; due_on: string | null; position: string }>;

export async function fetchDetail(db: Db, id: string): Promise<TaskDetail> {
  const { data, error } = await db.from("tasks").select("id, description, created_at, updated_at, created_by").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchComments(db: Db, taskId: string): Promise<CommentRow[]> {
  const { data, error } = await db.from("comments").select("id, body, created_at, author_id").eq("task_id", taskId).order("created_at").order("id");
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function patchTask(db: Db, id: string, patch: TaskPatch): Promise<void> {
  const { data, error } = await db.from("tasks").update(patch).eq("id", id).select("id");
  if (error) throw new Error(error.message);
  // Row level security refuses an edit by returning no rows, not by raising an error.
  if ((data ?? []).length === 0) throw new Error("You do not have permission to change that.");
}

export async function removeTask(db: Db, id: string): Promise<void> {
  const { data, error } = await db.from("tasks").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if ((data ?? []).length === 0) throw new Error("You do not have permission to delete that.");
}

export async function insertComment(db: Db, input: { workspaceId: string; taskId: string; body: string }): Promise<CommentRow> {
  // The author is stamped by the database from the session, so the client cannot speak as someone else.
  const row = { workspace_id: input.workspaceId, task_id: input.taskId, body: input.body } as Database["public"]["Tables"]["comments"]["Insert"];
  const { data, error } = await db.from("comments").insert(row).select("id, body, created_at, author_id").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function removeComment(db: Db, id: string): Promise<void> {
  const { data, error } = await db.from("comments").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if ((data ?? []).length === 0) throw new Error("You do not have permission to delete that.");
}

export type Hit = { id: string; number: number; title: string; status: Status; project: { code: string; name: string; line: number } };

/** Tasks in the workspace whose title contains the words, or whose key (SPR-3) is the one typed. */
export async function searchTasks(db: Db, workspaceId: string, words: string, key: { code: string; number: number } | null): Promise<Hit[]> {
  const select = "id, number, title, status, projects!inner(code, name, line)";
  const base = () => db.from("tasks").select(select).eq("workspace_id", workspaceId);
  // % and _ are wildcards in LIKE; a person typing them means the characters.
  const safe = words.replace(/[\\%_]/g, (c) => `\\${c}`);
  const [byTitle, byKey] = await Promise.all([
    safe ? base().ilike("title", `%${safe}%`).limit(8) : Promise.resolve({ data: [], error: null }),
    key ? base().eq("number", key.number).eq("projects.code", key.code).limit(1) : Promise.resolve({ data: [], error: null }),
  ]);
  if (byTitle.error) throw new Error(byTitle.error.message);
  if (byKey.error) throw new Error(byKey.error.message);
  const seen = new Set<string>();
  return [...(byKey.data ?? []), ...(byTitle.data ?? [])].flatMap((r) => {
    const row = r as unknown as { id: string; number: number; title: string; status: Status; projects: Hit["project"] };
    if (seen.has(row.id)) return [];
    seen.add(row.id);
    return [{ id: row.id, number: row.number, title: row.title, status: row.status, project: row.projects }];
  });
}
