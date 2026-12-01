import { describe, expect, it } from "vitest";
import { addDays, daysBetween, lanes, packLabels, span, weeks } from "./timeline";

const task = (n: number, due: string | null, who: string | null = null, status: "todo" | "dropped" | "done" = "todo") => ({ id: `t${n}`, number: n, title: `T${n}`, status, priority: "none" as const, assignee_id: who, due_on: due, position: `a${n}` });

describe("days", () => {
  it("counts whole days across month, year and leap days", () => {
    expect(daysBetween("2026-12-01", "2026-12-08")).toBe(7);
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetween("2026-12-08", "2026-12-01")).toBe(-7);
  });
  it("adds days the same way", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("span", () => {
  it("covers today and every due date with room either side", () => {
    const s = span(["2026-12-05", "2027-01-10"], "2026-12-01");
    expect(s.start <= addDays("2026-12-01", -3)).toBe(true);
    expect(addDays(s.start, s.days - 1) >= addDays("2027-01-10", 4)).toBe(true);
  });
  it("is never shorter than three weeks, and still holds today", () => {
    const s = span([], "2026-12-01");
    expect(s.days).toBeGreaterThanOrEqual(21);
    const i = daysBetween(s.start, "2026-12-01");
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(s.days);
  });
  it("handles dates in the past", () => {
    const s = span(["2026-10-01"], "2026-12-01");
    expect(daysBetween(s.start, "2026-10-01")).toBeGreaterThanOrEqual(3);
  });
});

describe("lanes", () => {
  const names = new Map([["a", "Ada"], ["k", "Kemi"]]);
  it("makes a lane per person in name order, unassigned last, stops in date order", () => {
    const out = lanes([task(1, "2026-12-09", "k"), task(2, "2026-12-03", null), task(3, "2026-12-05", "a"), task(4, "2026-12-02", "k")], names);
    expect(out.lanes.map((l) => l.name)).toEqual(["Ada", "Kemi", "Unassigned"]);
    expect(out.lanes[1].stops.map((t) => t.number)).toEqual([4, 1]);
  });
  it("sets aside undated tasks and counts dropped ones out", () => {
    const out = lanes([task(1, null, "a"), task(2, "2026-12-03", "a", "dropped"), task(3, "2026-12-03", "a")], names);
    expect(out.unscheduled.map((t) => t.number)).toEqual([1]);
    expect(out.dropped).toBe(1);
    expect(out.lanes[0].stops.map((t) => t.number)).toEqual([3]);
  });
  it("keeps a task whose assignee has left, under a plain name", () => {
    expect(lanes([task(1, "2026-12-03", "gone")], names).lanes[0].name).toBe("Someone who left");
  });
  it("is empty for no tasks", () => expect(lanes([], names)).toEqual({ lanes: [], unscheduled: [], dropped: 0 }));
  it("breaks date ties by board order so the layout is stable", () => {
    const out = lanes([task(2, "2026-12-03", "a"), task(1, "2026-12-03", "a")], names);
    expect(out.lanes[0].stops.map((t) => t.number)).toEqual([1, 2]);
  });
});

describe("packLabels", () => {
  it("keeps labels that fit on one level", () => expect(packLabels([0, 100, 200], 90)).toEqual([0, 0, 0]));
  it("stacks labels that would overlap", () => expect(packLabels([0, 40, 80], 90)).toEqual([0, 1, 2]));
  it("reuses a level once it is clear", () => expect(packLabels([0, 40, 95], 90)).toEqual([0, 1, 0]));
  it("treats touching labels as clear", () => expect(packLabels([0, 90], 90)).toEqual([0, 0]));
  it("handles no labels", () => expect(packLabels([], 90)).toEqual([]));
});

describe("weeks", () => {
  it("marks each Monday", () => {
    // 1 December 2026 is a Tuesday
    expect(weeks("2026-12-01", 15)).toEqual([{ at: 6, label: "7 Dec" }, { at: 13, label: "14 Dec" }]);
  });
});
