import { STATUS_LABEL, PRIORITY_LABEL, type Priority, type Status } from "@/lib/status";

const status = (v: unknown) => STATUS_LABEL[v as Status] ?? String(v);
const priority = (v: unknown) => PRIORITY_LABEL[v as Priority]?.toLowerCase() ?? String(v);

/** One line of the activity feed, without the name or the task: "moved to In review", "changed the priority to high". */
export function describeActivity(kind: string, data: Record<string, unknown>): string {
  switch (kind) {
    case "task.created":
      return "created";
    case "task.status":
      return `moved to ${status(data.to)}`;
    case "task.assigned":
      return data.to ? "assigned" : "unassigned";
    case "task.priority":
      return `set the priority to ${priority(data.to)}`;
    case "task.due":
      return data.to ? `set the due date to ${data.to}` : "cleared the due date";
    case "task.title":
      return "renamed";
    case "comment.added":
      return "commented on";
    default:
      return "updated";
  }
}
