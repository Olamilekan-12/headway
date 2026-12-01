import { describe, expect, it } from "vitest";
import { activeCount, EMPTY, matches, parseFilter, sortItems, weekAfter, writeFilter, type Filter } from "./filter";

const ctx = { today: "2026-12-01", me: "11111111-1111-1111-1111-111111111111", code: "SPR" };
const task = (n: number, over: Partial<Parameters<typeof matches>[0]> = {}) => ({ id: `t${n}`, number: n, title: `Task ${n}`, status: "todo" as const, priority: "none" as const, assignee_id: null, due_on: null, position: `a${n}`, ...over });
const f = (over: Partial<Filter>): Filter => ({ ...EMPTY, ...over });
const ids = (list: { number: number }[]) => list.map((t) => t.number);

describe("matches", () => {
  it("passes everything when nothing is set", () => expect(matches(task(1), EMPTY, ctx)).toBe(true));

  it("searches titles and keys, every word needed, any case", () => {
    const t = task(3, { title: "Cut over search to the new index" });
    expect(matches(t, f({ q: "CUT index" }), ctx)).toBe(true);
    expect(matches(t, f({ q: "cut billing" }), ctx)).toBe(false);
    expect(matches(t, f({ q: "spr-3" }), ctx)).toBe(true);
    expect(matches(t, f({ q: "spr-4" }), ctx)).toBe(false);
  });

  it("ignores a query of only spaces", () => expect(matches(task(1), f({ q: "   " }), ctx)).toBe(true));

  it("takes any of several choices within a part", () => {
    const flt = f({ status: ["doing", "review"] });
    expect(matches(task(1, { status: "review" }), flt, ctx)).toBe(true);
    expect(matches(task(1, { status: "done" }), flt, ctx)).toBe(false);
  });

  it("needs every part to agree", () => {
    const flt = f({ status: ["doing"], priority: ["high"] });
    expect(matches(task(1, { status: "doing", priority: "high" }), flt, ctx)).toBe(true);
    expect(matches(task(1, { status: "doing", priority: "low" }), flt, ctx)).toBe(false);
  });

  it("filters by person, with me and unassigned as choices", () => {
    expect(matches(task(1, { assignee_id: ctx.me }), f({ who: ["me"] }), ctx)).toBe(true);
    expect(matches(task(1), f({ who: ["me"] }), ctx)).toBe(false);
    expect(matches(task(1), f({ who: ["none"] }), ctx)).toBe(true);
    expect(matches(task(1, { assignee_id: ctx.me }), f({ who: ["none"] }), ctx)).toBe(false);
    expect(matches(task(1, { assignee_id: "x" }), f({ who: ["none", "x"] }), ctx)).toBe(true);
  });

  it("late means past due and still open", () => {
    const late = f({ due: "late" });
    expect(matches(task(1, { due_on: "2026-11-30" }), late, ctx)).toBe(true);
    expect(matches(task(1, { due_on: "2026-12-01" }), late, ctx)).toBe(false);
    expect(matches(task(1, { due_on: "2026-11-30", status: "done" }), late, ctx)).toBe(false);
    expect(matches(task(1, { due_on: "2026-11-30", status: "dropped" }), late, ctx)).toBe(false);
    expect(matches(task(1), late, ctx)).toBe(false);
  });

  it("this week runs from today to seven days on, both included", () => {
    const week = f({ due: "week" });
    expect(matches(task(1, { due_on: "2026-12-01" }), week, ctx)).toBe(true);
    expect(matches(task(1, { due_on: "2026-12-08" }), week, ctx)).toBe(true);
    expect(matches(task(1, { due_on: "2026-12-09" }), week, ctx)).toBe(false);
    expect(matches(task(1, { due_on: "2026-11-30" }), week, ctx)).toBe(false);
  });

  it("no due date matches only undated tasks", () => {
    expect(matches(task(1), f({ due: "none" }), ctx)).toBe(true);
    expect(matches(task(1, { due_on: "2026-12-02" }), f({ due: "none" }), ctx)).toBe(false);
  });
});

describe("weekAfter", () => {
  it("crosses month and year ends", () => {
    expect(weekAfter("2026-12-28")).toBe("2027-01-04");
    expect(weekAfter("2028-02-25")).toBe("2028-03-03");
  });
});

describe("sortItems", () => {
  const list = [task(1, { due_on: "2026-12-05", priority: "low" }), task(2, { priority: "urgent" }), task(3, { due_on: "2026-12-02", priority: "high" }), task(4, { title: "apple 10" }), task(5, { title: "Apple 9" })];

  it("keeps board order for manual", () => expect(ids(sortItems(list, "manual"))).toEqual([1, 2, 3, 4, 5]));
  it("puts the soonest due first and undated last", () => expect(ids(sortItems(list, "due"))).toEqual([3, 1, 2, 4, 5]));
  it("puts the most urgent first, ties in board order", () => expect(ids(sortItems(list, "priority"))).toEqual([2, 3, 1, 4, 5]));
  it("puts the newest first", () => expect(ids(sortItems(list, "newest"))).toEqual([5, 4, 3, 2, 1]));
  it("sorts titles naturally and ignoring case", () => expect(ids(sortItems([task(4, { title: "apple 10" }), task(5, { title: "Apple 9" })], "title"))).toEqual([5, 4]));
  it("does not change the list it was given", () => {
    const copy = [...list];
    sortItems(list, "newest");
    expect(list).toEqual(copy);
  });
});

describe("address round trip", () => {
  const full = f({ q: "export job", status: ["doing", "review"], priority: ["high"], who: ["me", "none"], due: "week", sort: "due" });
  it("writes and reads the same filter", () => {
    const search = new URLSearchParams("view=list&task=4");
    writeFilter(search, full);
    expect(parseFilter(search)).toEqual(full);
    expect(search.get("view")).toBe("list");
    expect(search.get("task")).toBe("4");
  });
  it("leaves out defaults, and clears what was there", () => {
    const search = new URLSearchParams("q=old&status=done&sort=title&due=late");
    writeFilter(search, EMPTY);
    expect(search.toString()).toBe("");
  });
  it("ignores values it does not know", () => {
    const got = parseFilter(new URLSearchParams("status=doing,bogus&priority=huge&due=never&sort=sideways&who=me,<script>"));
    expect(got).toEqual(f({ status: ["doing"], who: ["me"] }));
  });
  it("cuts a very long query", () => expect(parseFilter(new URLSearchParams({ q: "x".repeat(500) })).q).toHaveLength(100));
});

describe("activeCount", () => {
  it("counts each narrowing part once and ignores sorting", () => {
    expect(activeCount(EMPTY)).toBe(0);
    expect(activeCount(f({ sort: "due" }))).toBe(0);
    expect(activeCount(f({ q: "a", status: ["done", "todo"], due: "late" }))).toBe(3);
  });
});
