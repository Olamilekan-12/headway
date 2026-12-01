import { needsRenumbering, orderBetween, orderRun } from "./order";
import { BOARD_STATUSES, STATUS_LABEL, type Status } from "./status";

/** The part of a task the board needs in order to place it: which column, and where in it. */
export type Placeable = { id: string; status: Status; position: string };
export type Columns<T extends Placeable> = Record<Status, T[]>;
/** One change to write: a task's new column and place. */
export type Update = { id: string; status: Status; position: string };

// Plain string comparison, the same order the database uses for the position column (collation "C"). Equal keys fall back to the id so the order is always the same.
const place = (a: Placeable, b: Placeable) => (a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Tasks sorted into their columns, each in board order. Every status gets a column, empty or not. */
export function groupColumns<T extends Placeable>(tasks: readonly T[]): Columns<T> {
  const columns = Object.fromEntries([...BOARD_STATUSES, "dropped" as const].map((s) => [s, [] as T[]])) as Columns<T>;
  for (const task of tasks) columns[task.status].push(task);
  for (const status of Object.keys(columns) as Status[]) columns[status].sort(place);
  return columns;
}

/**
 * What to write when a task is dropped at `index` in column `status`, where `index` is its place in that
 * column's final order. Normally that is one update: a key between its new neighbours, and nothing else
 * moves. But if two neighbours share a key (two people added to the end at once) or keys have grown long,
 * there is no sensible key to give, so the whole destination column is renumbered, in the order it should now have.
 */
export function planDrop<T extends Placeable>(columns: Columns<T>, id: string, status: Status, index: number): Update[] {
  const others = columns[status].filter((t) => t.id !== id);
  const at = Math.max(0, Math.min(index, others.length));
  const before = others[at - 1]?.position ?? null;
  const after = others[at]?.position ?? null;

  if (before === null || after === null || before < after) {
    const position = orderBetween(before, after);
    if (!needsRenumbering(position)) return [{ id, status, position }];
  }

  const order = [...others.slice(0, at).map((t) => t.id), id, ...others.slice(at).map((t) => t.id)];
  return orderRun(order.length).map((position, i) => ({ id: order[i], status, position }));
}

/** True when dropping a task where it already is: nothing to write. */
export function isNoop<T extends Placeable>(columns: Columns<T>, id: string, status: Status, index: number): boolean {
  const column = columns[status];
  const current = column.findIndex((t) => t.id === id);
  return current !== -1 && current === Math.max(0, Math.min(index, column.length - 1));
}

/** The key for a new task added to the end of a column. */
export const appendKey = <T extends Placeable>(columns: Columns<T>, status: Status): string => {
  const column = columns[status];
  return orderBetween(column[column.length - 1]?.position ?? null, null);
};

/** Apply updates to a list of tasks, without changing the list it was given. */
export function applyUpdates<T extends Placeable>(tasks: readonly T[], updates: readonly Update[]): T[] {
  const byId = new Map(updates.map((u) => [u.id, u]));
  return tasks.map((t) => {
    const u = byId.get(t.id);
    return u ? { ...t, status: u.status, position: u.position } : t;
  });
}

/** What each updated task looked like before, so a move can be undone exactly. */
export function reverseOf<T extends Placeable>(tasks: readonly T[], updates: readonly Update[]): Update[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  return updates.flatMap((u) => {
    const was = byId.get(u.id);
    return was ? [{ id: u.id, status: was.status, position: was.position }] : [];
  });
}

/** "position 2 of 4", for saying where a task is. */
export const positionPhrase = (index: number, count: number) => `position ${index + 1} of ${count}`;

/** A sentence for a screen reader about where a task has gone. */
export function describePlace(key: string, status: Status, index: number, count: number): string {
  return `${key} is in ${STATUS_LABEL[status]}, ${positionPhrase(index, count)}.`;
}
