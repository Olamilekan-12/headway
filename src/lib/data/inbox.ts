import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/schema";
import type { InboxItem } from "@/lib/inbox";

type Db = SupabaseClient<Database>;

export async function fetchInbox(db: Db, workspaceId: string): Promise<InboxItem[]> {
  const { data, error } = await db.rpc("inbox", { p_workspace: workspaceId, p_limit: 50 });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ id: Number(r.id), kind: r.kind, data: (r.data ?? {}) as Record<string, unknown>, created_at: r.created_at, actor_id: r.actor_id, actor_name: r.actor_name, task_id: r.task_id, task_number: r.task_number, task_title: r.task_title, project_code: r.project_code, project_name: r.project_name, project_line: r.project_line, unread: r.unread }));
}

export async function markInboxRead(db: Db, workspaceId: string): Promise<void> {
  const { error } = await db.rpc("mark_inbox_read", { p_workspace: workspaceId });
  if (error) throw new Error(error.message);
}
