import { PRIORITIES, STATUSES, type Priority, type Status } from "./status";

/** Everything the list view can be narrowed or ordered by. It lives in the address, so a filtered list can be shared. */
export type Sort = "manual" | "due" | "priority" | "newest" | "title";
export type Due = "any" | "late" | "week" | "none";
export type Filter = {
  q: string;
  status: Status[];
  priority: Priority[];
  /** "me", "none" (unassigned), or a person's id. */
  who: string[];
  due: Due;
  sort: Sort;
};

export const SORTS: readonly Sort[] = ["manual", "due", "priority", "newest", "title"];
export const SORT_LABEL: Record<Sort, string> = { manual: "Board order", due: "Due soonest", priority: "Most urgent", newest: "Newest", title: "Title" };
export const DUES: readonly Due[] = ["any", "late", "week", "none"];
export const DUE_LABEL: Record<Due, string> = { any: "Any time", late: "Late", week: "Due this week", none: "No due date" };

export const EMPTY: Filter = { q: "", status: [], priority: [], who: [], due: "any", sort: "manual" };

/** A filter is "active" when it narrows anything. Sorting alone is not filtering. */
export const activeCount = (f: Filter) => (f.q.trim() ? 1 : 0) + (f.status.length ? 1 : 0) + (f.priority.length ? 1 : 0) + (f.who.length ? 1 : 0) + (f.due !== "any" ? 1 : 0);

const pick = <T extends string>(list: string | null, allowed: readonly T[]): T[] => (list ?? "").split(",").filter((v): v is T => (allowed as readonly string[]).includes(v));

/** Read a filter from the address. Anything unrecognised is ignored, so a hand-edited or stale link still opens. */
export function parseFilter(params: { get(name: string): string | null }): Filter {
  const due = params.get("due") as Due;
  const sort = params.get("sort") as Sort;
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    status: pick(params.get("status"), STATUSES),
    priority: pick(params.get("priority"), PRIORITIES),
    who: (params.get("who") ?? "").split(",").filter((v) => /^(me|none|[0-9a-f-]{36})$/.test(v)),
    due: DUES.includes(due) ? due : "any",
    sort: SORTS.includes(sort) ? sort : "manual",
  };
}

/** Write a filter into an address, leaving every other parameter (the view, the open task) alone and leaving out what is at its default. */
export function writeFilter(search: URLSearchParams, f: Filter): void {
  const set = (name: string, value: string) => (value ? search.set(name, value) : search.delete(name));
  set("q", f.q.trim() ? f.q : "");
  set("status", f.status.join(","));
  set("priority", f.priority.join(","));
  set("who", f.who.join(","));
  set("due", f.due === "any" ? "" : f.due);
  set("sort", f.sort === "manual" ? "" : f.sort);
}

type Item = { id: string; number: number; title: string; status: Status; priority: Priority; assignee_id: string | null; due_on: string | null; position: string };

/** The day a week after `today`, as a plain day. Done in UTC so no time zone can move it. */
export function weekAfter(today: string): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString().slice(0, 10);
}

/** Whether a task passes every part of the filter. Within one part a task needs to match any choice; across parts, all of them. */
export function matches(t: Item, f: Filter, ctx: { today: string; me: string; code: string }): boolean {
  const q = f.q.trim().toLowerCase();
  if (q) {
    const key = `${ctx.code}-${t.number}`.toLowerCase();
    if (!q.split(/\s+/).every((w) => t.title.toLowerCase().includes(w) || key.includes(w))) return false;
  }
  if (f.status.length && !f.status.includes(t.status)) return false;
  if (f.priority.length && !f.priority.includes(t.priority)) return false;
  if (f.who.length) {
    const ok = f.who.some((w) => (w === "none" ? t.assignee_id === null : w === "me" ? t.assignee_id === ctx.me : t.assignee_id === w));
    if (!ok) return false;
  }
  if (f.due === "none" && t.due_on !== null) return false;
  if (f.due === "late" && !(t.due_on !== null && t.due_on < ctx.today && t.status !== "done" && t.status !== "dropped")) return false;
  if (f.due === "week" && !(t.due_on !== null && t.due_on >= ctx.today && t.due_on <= weekAfter(ctx.today))) return false;
  return true;
}

const URGENCY: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };

/** Order tasks. Ties always fall back to the board's own order, so the result never shuffles between renders. */
export function sortItems<T extends Item>(items: readonly T[], sort: Sort): T[] {
  const board = (a: T, b: T) => (a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : 1);
  const by: Record<Sort, (a: T, b: T) => number> = {
    manual: () => 0,
    // Tasks with no due date go last, whichever way round.
    due: (a, b) => (a.due_on === b.due_on ? 0 : a.due_on === null ? 1 : b.due_on === null ? -1 : a.due_on < b.due_on ? -1 : 1),
    priority: (a, b) => URGENCY[a.priority] - URGENCY[b.priority],
    newest: (a, b) => b.number - a.number,
    title: (a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base", numeric: true }),
  };
  return [...items].sort((a, b) => by[sort](a, b) || board(a, b));
}
