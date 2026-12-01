import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status } from "./status";

/** An item in the inbox: something another person did to work that is yours. */
export type InboxItem = {
  id: number;
  kind: string;
  data: Record<string, unknown>;
  created_at: string;
  actor_id: string | null;
  actor_name: string | null;
  task_id: string;
  task_number: number;
  task_title: string;
  project_code: string;
  project_name: string;
  project_line: number;
  unread: boolean;
};

/** The words either side of the task, so the task can be drawn as a link between them: [before, after]. */
export function phrase(item: Pick<InboxItem, "kind" | "data">, me: string): [string, string] {
  const { kind, data } = item;
  switch (kind) {
    case "task.status":
      return ["moved", ` to ${STATUS_LABEL[data.to as Status] ?? String(data.to)}`];
    case "task.assigned":
      return data.to === me ? ["assigned", " to you"] : data.to ? ["reassigned", ""] : ["unassigned", ""];
    case "task.priority":
      return ["set", ` to ${(PRIORITY_LABEL[data.to as Priority] ?? String(data.to)).toLowerCase()}`];
    case "task.due":
      return [data.to ? "changed the due date of" : "cleared the due date of", ""];
    case "task.title":
      return ["renamed", ""];
    case "comment.added":
      return ["commented on", ""];
    default:
      return ["updated", ""];
  }
}

export const unreadCount = (items: readonly Pick<InboxItem, "unread">[]) => items.filter((i) => i.unread).length;

/** "9+" past nine, so a badge never grows past two characters. */
export const badge = (n: number) => (n > 9 ? "9+" : String(n));

/** Newest first, in the groups a person thinks in. Days are plain UTC dates, so the server and the browser agree. */
export function groupByDay<T extends { created_at: string }>(items: readonly T[], today: string): { label: "Today" | "Yesterday" | "Earlier"; items: T[] }[] {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const groups: { label: "Today" | "Yesterday" | "Earlier"; items: T[] }[] = [];
  for (const item of items) {
    const day = item.created_at.slice(0, 10);
    const label = day >= today ? "Today" : day === yesterday ? "Yesterday" : "Earlier";
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
