import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/schema";
import { countsByProject, type Counts } from "@/lib/progress";
import type { Role } from "@/lib/roles";
import type { Status, Priority } from "@/lib/status";

type Db = SupabaseClient<Database>;
const fail = (e: { message: string }): never => {
  throw new Error(e.message);
};

export type Workspace = { id: string; name: string; slug: string };
export type Membership = { workspace: Workspace; role: Role };
export type Project = { id: string; name: string; code: string; line: number; description: string; archived_at: string | null };
export type TaskRow = { id: string; number: number; title: string; status: Status; priority: Priority; assignee_id: string | null; due_on: string | null; position: string };
export type MemberRow = { user_id: string; role: Role; joined_at: string; name: string };
export type InviteRow = { id: string; code: string; role: string; uses: number; max_uses: number; expires_at: string; revoked_at: string | null; created_at: string };
export type ActivityRow = { id: number; kind: string; data: Record<string, unknown>; created_at: string; actor: string | null; task: { key: string; title: string } | null };

/** Every workspace the person belongs to, oldest membership first. */
export async function myWorkspaces(db: Db, userId: string): Promise<Membership[]> {
  const { data, error } = await db.from("members").select("role, joined_at, workspaces(id, name, slug)").eq("user_id", userId).order("joined_at");
  if (error) fail(error);
  return (data ?? []).flatMap((m) => (m.workspaces ? [{ workspace: m.workspaces, role: m.role as Role }] : []));
}

/** A workspace by its address, with the person's role in it. Null if there is no such workspace, or they are not in it: the two look the same by design. */
export async function workspaceBySlug(db: Db, slug: string, userId: string): Promise<Membership | null> {
  const { data: workspace, error } = await db.from("workspaces").select("id, name, slug").eq("slug", slug).maybeSingle();
  if (error) fail(error);
  if (!workspace) return null;
  const { data: member, error: memberError } = await db.from("members").select("role").eq("workspace_id", workspace.id).eq("user_id", userId).maybeSingle();
  if (memberError) fail(memberError);
  return member ? { workspace, role: member.role as Role } : null;
}

export async function listProjects(db: Db, workspaceId: string): Promise<Project[]> {
  const { data, error } = await db.from("projects").select("id, name, code, line, description, archived_at").eq("workspace_id", workspaceId).order("created_at").order("id");
  if (error) fail(error);
  return data ?? [];
}

/** Task counts per project and status, in one round trip. */
export async function projectCounts(db: Db, workspaceId: string): Promise<Record<string, Counts>> {
  const { data, error } = await db.rpc("project_counts", { p_workspace: workspaceId });
  if (error) fail(error);
  return countsByProject(data ?? []);
}

export async function projectByCode(db: Db, workspaceId: string, code: string): Promise<Project | null> {
  const { data, error } = await db.from("projects").select("id, name, code, line, description, archived_at").eq("workspace_id", workspaceId).eq("code", code).maybeSingle();
  if (error) fail(error);
  return data;
}

export async function projectTasks(db: Db, projectId: string): Promise<TaskRow[]> {
  const { data, error } = await db.from("tasks").select("id, number, title, status, priority, assignee_id, due_on, position").eq("project_id", projectId).order("position").order("id");
  if (error) fail(error);
  return (data ?? []) as TaskRow[];
}

export async function listMembers(db: Db, workspaceId: string): Promise<MemberRow[]> {
  const { data, error } = await db.from("members").select("user_id, role, joined_at, profiles(display_name)").eq("workspace_id", workspaceId).order("joined_at");
  if (error) fail(error);
  return (data ?? []).map((m) => ({ user_id: m.user_id, role: m.role as Role, joined_at: m.joined_at, name: m.profiles?.display_name ?? "Someone" }));
}

/** Invites, newest first. Only admins can read these, so for anyone else this is simply empty. */
export async function listInvites(db: Db, workspaceId: string): Promise<InviteRow[]> {
  const { data, error } = await db.from("invites").select("id, code, role, uses, max_uses, expires_at, revoked_at, created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false });
  if (error) fail(error);
  return data ?? [];
}

export async function myName(db: Db, userId: string): Promise<string> {
  const { data } = await db.from("profiles").select("display_name").eq("id", userId).maybeSingle();
  return data?.display_name ?? "Someone";
}

/** The latest happenings in a workspace, each with who did it and, where there is one, the task it was about. */
export async function recentActivity(db: Db, workspaceId: string, limit = 12): Promise<ActivityRow[]> {
  const { data, error } = await db.from("activity").select("id, kind, data, created_at, task_id, project_id, profiles(display_name)").eq("workspace_id", workspaceId).order("id", { ascending: false }).limit(limit);
  if (error) fail(error);
  const rows = data ?? [];
  const taskIds = [...new Set(rows.flatMap((r) => (r.task_id ? [r.task_id] : [])))];
  const tasks = new Map<string, { key: string; title: string }>();
  if (taskIds.length) {
    const { data: found } = await db.from("tasks").select("id, number, title, projects(code)").in("id", taskIds);
    for (const t of found ?? []) tasks.set(t.id, { key: `${t.projects?.code ?? "?"}-${t.number}`, title: t.title });
  }
  return rows.map((r) => ({ id: r.id, kind: r.kind, data: (r.data ?? {}) as Record<string, unknown>, created_at: r.created_at, actor: r.profiles?.display_name ?? null, task: r.task_id ? (tasks.get(r.task_id) ?? null) : null }));
}
