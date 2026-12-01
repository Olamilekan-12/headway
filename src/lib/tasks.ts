import type { Priority, Status } from "./status";
import { BOARD_STATUSES, isClosed } from "./status";

export type Task = {
  key: string;
  title: string;
  status: Status;
  priority: Priority;
  assignee: string | null;
  due: string | null;
};

/** Tasks grouped into the board's columns, each column keeping the order the tasks arrived in. */
export function byColumn(tasks: readonly Task[]): Record<Status, Task[]> {
  const columns = Object.fromEntries([...BOARD_STATUSES, "dropped"].map((s) => [s, [] as Task[]])) as Record<Status, Task[]>;
  for (const t of tasks) columns[t.status].push(t);
  return columns;
}

/** How far along a project is, counting dropped work out of the total (it is no longer part of the plan). */
export function progressOf(tasks: readonly Task[]): { done: number; total: number; percent: number } {
  const planned = tasks.filter((t) => t.status !== "dropped");
  const done = planned.filter((t) => t.status === "done").length;
  return { done, total: planned.length, percent: planned.length ? Math.round((done / planned.length) * 100) : 0 };
}

/** A due date is late when it has passed and the work is still open. Dates are plain days, compared as text, so no time zone can shift them. */
export function isLate(task: Pick<Task, "due" | "status">, today: string): boolean {
  return task.due !== null && task.due < today && !isClosed(task.status);
}

/** "12 Mar" from "2026-03-12". Pure string work, so the server and the browser always agree. */
export function shortDate(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`;
}
