import { describe, expect, it } from "vitest";
import { LINES, nextLine } from "./lines";
import { routeState, type Stop } from "./route";
import { SAMPLE_TASKS } from "./sample";
import { MAP_LINES } from "./sample";
import { JOURNEY, PRIORITIES, STATUSES, advance, isClosed } from "./status";
import { byColumn, isLate, progressOf, shortDate } from "./tasks";
import { resolveService, serviceBootScript } from "./theme";

const stop = (key: string, status: Stop["status"]): Stop => ({ key, title: key, status });

describe("nextLine", () => {
  it("hands out each line once before repeating any", () => {
    const used: number[] = [];
    for (let i = 0; i < 8; i++) used.push(nextLine(used));
    expect([...used].sort()).toEqual([...LINES]);
    expect(nextLine(used)).toBe(1);
  });

  it("picks the least used line, and ignores numbers that are not lines", () => {
    expect(nextLine([1, 1, 2, 99, 0])).toBe(3);
    expect(nextLine([])).toBe(1);
  });
});

describe("statuses and priorities", () => {
  it("lists every status and priority once, in journey order", () => {
    expect(new Set(STATUSES).size).toBe(STATUSES.length);
    expect(STATUSES[0]).toBe("backlog");
    expect(STATUSES.indexOf("doing")).toBeLessThan(STATUSES.indexOf("done"));
    expect(PRIORITIES[0]).toBe("none");
  });

  it("counts done and dropped as closed", () => {
    expect(STATUSES.filter(isClosed)).toEqual(["done", "dropped"]);
  });
});

describe("advance", () => {
  it("steps along the journey one status at a time", () => {
    expect(JOURNEY.map(advance).slice(0, 4)).toEqual(["todo", "doing", "review", "done"]);
  });

  it("reopens finished work as to do, so a finished task can be moved again", () => {
    expect(advance("done")).toBe("todo");
    expect(advance("dropped")).toBe("todo");
  });

  it("never lands on a status outside the journey", () => {
    for (const s of STATUSES) expect(JOURNEY).toContain(advance(s));
  });
});

describe("the hero map data", () => {
  it("places every stop along its line, in order, once, with a unique key", () => {
    const keys = MAP_LINES.flatMap((l) => l.stops.map((s) => s.key));
    expect(new Set(keys).size).toBe(keys.length);
    for (const l of MAP_LINES) {
      const at = l.stops.map((s) => s.at);
      expect(at.every((a) => a > 0 && a < 1)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(l.path.startsWith("M")).toBe(true);
    }
  });

  it("gives each line its own colour and code, and keys that start with the code", () => {
    expect(new Set(MAP_LINES.map((l) => l.line)).size).toBe(MAP_LINES.length);
    for (const l of MAP_LINES) for (const s of l.stops) expect(s.key.startsWith(`${l.code}-`)).toBe(true);
  });
});

describe("routeState", () => {
  it("marks the first unfinished stop as where the work is, and splits the track around it", () => {
    const r = routeState([stop("a", "done"), stop("b", "done"), stop("c", "doing"), stop("d", "todo")]);
    expect(r.positions).toEqual(["passed", "passed", "here", "ahead"]);
    expect(r.segments).toEqual(["travelled", "next", "ahead"]);
    expect(r.here).toBe(2);
    expect(r.percent).toBe(50);
  });

  it("treats a route with everything finished as fully passed", () => {
    const r = routeState([stop("a", "done"), stop("b", "dropped")]);
    expect(r.positions).toEqual(["passed", "passed"]);
    expect(r.here).toBe(-1);
    expect(r.segments).toEqual(["travelled"]);
    expect(r.percent).toBe(50); // dropped is closed but is not progress
  });

  it("copes with empty and single-stop routes", () => {
    expect(routeState([])).toEqual({ positions: [], segments: [], here: -1, percent: 0 });
    expect(routeState([stop("a", "todo")]).positions).toEqual(["here"]);
  });

  it("runs only the stretch into the current stop, even when later tasks are already finished", () => {
    const r = routeState([stop("a", "done"), stop("b", "doing"), stop("c", "done"), stop("d", "todo")]);
    expect(r.here).toBe(1);
    expect(r.segments).toEqual(["next", "ahead", "ahead"]);
  });

  it("does not call a stretch travelled if an earlier stop was skipped over", () => {
    const r = routeState([stop("a", "todo"), stop("b", "done")]);
    expect(r.segments).toEqual(["ahead"]);
  });
});

describe("tasks", () => {
  it("groups the sample into columns without losing or inventing any task", () => {
    const columns = byColumn(SAMPLE_TASKS);
    expect(Object.values(columns).flat()).toHaveLength(SAMPLE_TASKS.length);
    expect(columns.doing.map((t) => t.key)).toEqual(["SPR-3", "SPR-4"]);
    expect(columns.dropped).toEqual([]);
  });

  it("measures progress without counting dropped work", () => {
    expect(progressOf(SAMPLE_TASKS)).toEqual({ done: 2, total: 9, percent: 22 });
    const withDropped = [...SAMPLE_TASKS, { ...SAMPLE_TASKS[0], key: "X", status: "dropped" as const }];
    expect(progressOf(withDropped).total).toBe(9);
    expect(progressOf([])).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it("calls a task late only when it is open and past due", () => {
    expect(isLate({ due: "2026-03-01", status: "doing" }, "2026-03-02")).toBe(true);
    expect(isLate({ due: "2026-03-01", status: "done" }, "2026-03-02")).toBe(false);
    expect(isLate({ due: "2026-03-02", status: "doing" }, "2026-03-02")).toBe(false);
    expect(isLate({ due: null, status: "doing" }, "2026-03-02")).toBe(false);
  });

  it("formats a day as text with no time zone in play", () => {
    expect(shortDate("2026-03-12")).toBe("12 Mar");
    expect(shortDate("2026-12-01")).toBe("1 Dec");
  });
});

describe("service (day and night)", () => {
  it("uses a stored choice, otherwise follows the system", () => {
    expect(resolveService("night", false)).toBe("night");
    expect(resolveService("day", true)).toBe("day");
    expect(resolveService(null, true)).toBe("night");
    expect(resolveService("nonsense", false)).toBe("day");
  });

  it("has a boot script that is plain, self-contained and does not throw without storage", () => {
    expect(serviceBootScript).toContain("headway:service");
    const run = new Function("localStorage", "window", "document", serviceBootScript.replace(/^\(function\(\)\{/, "").replace(/\}\)\(\)$/, ""));
    const doc = { documentElement: { dataset: {} as Record<string, string> } };
    run(undefined, { matchMedia: () => ({ matches: false }) }, doc);
    expect(doc.documentElement.dataset.service).toBe("day");
    run({ getItem: () => "night" }, { matchMedia: () => ({ matches: false }) }, doc);
    expect(doc.documentElement.dataset.service).toBe("night");
  });
});

import { feedAt, stopsReached, typedLength, voyageStatus } from "./story";

describe("feedAt", () => {
  it("shows the newest items first, with keys that only ever rise", () => {
    expect(feedAt(["a", "b", "c"], 2, 3).map((x) => [x.key, x.item])).toEqual([[2, "c"], [1, "b"], [0, "a"]]);
    expect(feedAt(["a", "b", "c"], 3, 3).map((x) => [x.key, x.item])).toEqual([[3, "a"], [2, "c"], [1, "b"]]);
  });

  it("starts short while the feed fills, and copes with an empty list", () => {
    expect(feedAt(["a", "b", "c"], 0, 3)).toHaveLength(1);
    expect(feedAt([], 5, 3)).toEqual([]);
  });

  it("wraps indefinitely without a repeated key", () => {
    const keys = feedAt(["a", "b"], 11, 4).map((x) => x.key);
    expect(new Set(keys).size).toBe(4);
  });
});

describe("typedLength", () => {
  it("types at a steady rate, never past either end", () => {
    expect(typedLength("hello", 0, 50)).toBe(0);
    expect(typedLength("hello", 120, 50)).toBe(2);
    expect(typedLength("hello", 9999, 50)).toBe(5);
    expect(typedLength("hello", -20, 50)).toBe(0);
  });
});

describe("the voyage", () => {
  const stops = [{ at: 0.1 }, { at: 0.4 }, { at: 0.8 }];

  it("counts the stops the train has reached", () => {
    expect(stopsReached(stops, 0)).toBe(0);
    expect(stopsReached(stops, 0.4)).toBe(2);
    expect(stopsReached(stops, 1)).toBe(3);
  });

  it("reads each stop by where the train is: done behind it, in progress at it, waiting ahead", () => {
    const at = (reached: number, progress: number) => [0, 1, 2].map((i) => voyageStatus(i, reached, progress, 3));
    expect(at(0, 0)).toEqual(["todo", "todo", "todo"]);
    expect(at(2, 0.5)).toEqual(["done", "doing", "todo"]);
    expect(at(3, 0.9)).toEqual(["done", "done", "doing"]);
    expect(at(3, 1)).toEqual(["done", "done", "done"]);
  });
});
