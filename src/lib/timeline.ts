import type { Priority, Status } from "./status";

/** Laying tasks out along a calendar, as plain days ("2026-12-01") with no time zone in them. */
type Item = { id: string; number: number; title: string; status: Status; priority: Priority; assignee_id: string | null; due_on: string | null; position: string };

const MS = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** Whole days from one plain day to another. Negative when `to` is earlier. */
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / MS);

export const addDays = (day: string, n: number) => new Date(utc(day) + n * MS).toISOString().slice(0, 10);

/** The first and last day to draw, and how many days that is. Always includes today and every due date, with room either side, and never fewer than three weeks. */
export function span(dues: readonly string[], today: string): { start: string; days: number } {
  const all = [...dues, today].sort();
  let start = addDays(all[0], -3);
  let end = addDays(all[all.length - 1], 4);
  const short = 21 - (daysBetween(start, end) + 1);
  if (short > 0) {
    start = addDays(start, -Math.floor(short / 3));
    end = addDays(end, short - Math.floor(short / 3));
  }
  return { start, days: daysBetween(start, end) + 1 };
}

export type Lane<T> = { id: string | null; name: string; stops: T[] };

/**
 * One lane per person, holding their dated tasks in date order. Unassigned work gets the last lane. Dropped
 * tasks are left out, since they are out of the plan, and undated ones are returned apart, since they have
 * no place on a calendar.
 */
export function lanes<T extends Item>(tasks: readonly T[], names: ReadonlyMap<string, string>): { lanes: Lane<T>[]; unscheduled: T[]; dropped: number } {
  const byWho = new Map<string | null, T[]>();
  const unscheduled: T[] = [];
  let dropped = 0;
  for (const t of tasks) {
    if (t.status === "dropped") {
      dropped++;
    } else if (t.due_on === null) {
      unscheduled.push(t);
    } else {
      const list = byWho.get(t.assignee_id) ?? [];
      list.push(t);
      byWho.set(t.assignee_id, list);
    }
  }
  const order = (a: T, b: T) => (a.due_on! < b.due_on! ? -1 : a.due_on! > b.due_on! ? 1 : a.position < b.position ? -1 : 1);
  const out: Lane<T>[] = [...byWho.entries()].map(([id, stops]) => ({ id, name: id ? (names.get(id) ?? "Someone who left") : "Unassigned", stops: stops.sort(order) }));
  out.sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : a.name.localeCompare(b.name)));
  return { lanes: out, unscheduled, dropped };
}

/**
 * Give each label a level (0, 1, 2...) so labels in one lane never sit on top of one another. Each label is
 * placed at the lowest level where it clears the previous label there. `xs` must be in order.
 */
export function packLabels(xs: readonly number[], width: number): number[] {
  const ends: number[] = [];
  return xs.map((x) => {
    let level = ends.findIndex((end) => x >= end);
    if (level === -1) level = ends.length;
    ends[level] = x + width;
    return level;
  });
}

/** The Mondays in the range, for the ruler. Returns their day index and a label like "7 Dec". */
export function weeks(start: string, days: number): { at: number; label: string }[] {
  const out: { at: number; label: string }[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(utc(start) + i * MS);
    if (d.getUTCDay() === 1) out.push({ at: i, label: `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]}` });
  }
  return out;
}
