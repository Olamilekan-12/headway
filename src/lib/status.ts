/** Where a task is on its line. Order matters: it is the order of the board's columns and of a task's journey. */
export const STATUSES = ["backlog", "todo", "doing", "review", "done", "dropped"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = { backlog: "Backlog", todo: "To do", doing: "In progress", review: "In review", done: "Done", dropped: "Dropped" };

/** The statuses a board shows as columns. Dropped work is kept but out of the way. */
export const BOARD_STATUSES: readonly Status[] = ["backlog", "todo", "doing", "review", "done"];

export const PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<Priority, string> = { none: "No priority", low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };

/** Finished work, whichever way it finished. */
export const isClosed = (s: Status) => s === "done" || s === "dropped";

/** The path a task takes on the board, left to right. */
export const JOURNEY: readonly Status[] = ["backlog", "todo", "doing", "review", "done"];

/** One step along the journey. Finished work reopens as to do, not as backlog: it was planned once already. */
export function advance(status: Status): Status {
  if (status === "done" || status === "dropped") return "todo";
  const i = JOURNEY.indexOf(status);
  return JOURNEY[i + 1];
}
