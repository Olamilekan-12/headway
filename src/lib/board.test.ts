import { describe, expect, it } from "vitest";
import { appendKey, applyUpdates, describePlace, groupColumns, isNoop, planDrop, positionPhrase, reverseOf, type Placeable } from "./board";
import { isOrderKey, orderBetween, orderRun } from "./order";
import type { Status } from "./status";

type T = Placeable & { title: string };
const task = (id: string, status: Status, position: string): T => ({ id, status, position, title: id });

/** A board: tasks listed by column, given keys that put them in the listed order. */
function board(spec: Partial<Record<Status, string[]>>): T[] {
  return Object.entries(spec).flatMap(([status, ids]) => orderRun(ids!.length).map((position, i) => task(ids![i], status as Status, position)));
}
const ids = (columns: ReturnType<typeof groupColumns<T>>, status: Status) => columns[status].map((t) => t.id);

/** Drop and read the result back: the order the column has after the move. */
function drop(tasks: T[], id: string, status: Status, index: number) {
  const updates = planDrop(groupColumns(tasks), id, status, index);
  return { updates, after: groupColumns(applyUpdates(tasks, updates)) };
}

describe("groupColumns", () => {
  it("puts every task in its column in key order, and gives every status a column", () => {
    const columns = groupColumns([task("c", "todo", "a2"), task("a", "todo", "a0"), task("b", "todo", "a1"), task("x", "done", "a0")]);
    expect(ids(columns, "todo")).toEqual(["a", "b", "c"]);
    expect(ids(columns, "done")).toEqual(["x"]);
    expect(Object.keys(columns).sort()).toEqual(["backlog", "done", "doing", "dropped", "review", "todo"].sort());
    expect(columns.backlog).toEqual([]);
  });

  it("orders by plain string comparison, so a key with a fraction sits between its neighbours", () => {
    const columns = groupColumns([task("c", "todo", "a1"), task("a", "todo", "a0"), task("b", "todo", "a0V")]);
    expect(ids(columns, "todo")).toEqual(["a", "b", "c"]);
  });

  it("keeps a stable order when two tasks share a key, by id, however they arrive", () => {
    const a = groupColumns([task("b", "todo", "a0"), task("a", "todo", "a0")]);
    const b = groupColumns([task("a", "todo", "a0"), task("b", "todo", "a0")]);
    expect(ids(a, "todo")).toEqual(["a", "b"]);
    expect(ids(b, "todo")).toEqual(["a", "b"]);
  });
});

describe("planDrop within a column", () => {
  const start = board({ todo: ["a", "b", "c", "d"] });

  it("moves a task down by writing one key, leaving every other task alone", () => {
    const { updates, after } = drop(start, "a", "todo", 2);
    expect(updates).toHaveLength(1);
    expect(ids(after, "todo")).toEqual(["b", "c", "a", "d"]);
  });

  it("moves a task up", () => {
    const { updates, after } = drop(start, "d", "todo", 1);
    expect(updates).toHaveLength(1);
    expect(ids(after, "todo")).toEqual(["a", "d", "b", "c"]);
  });

  it("moves to the very top and the very bottom", () => {
    expect(ids(drop(start, "c", "todo", 0).after, "todo")).toEqual(["c", "a", "b", "d"]);
    expect(ids(drop(start, "b", "todo", 3).after, "todo")).toEqual(["a", "c", "d", "b"]);
  });

  it("clamps an index that is off either end instead of failing", () => {
    expect(ids(drop(start, "a", "todo", 99).after, "todo")).toEqual(["b", "c", "d", "a"]);
    expect(ids(drop(start, "d", "todo", -5).after, "todo")).toEqual(["d", "a", "b", "c"]);
  });
});

describe("planDrop across columns", () => {
  const start = board({ todo: ["a", "b"], doing: ["x", "y", "z"], done: [] });

  it("drops into the middle of another column and changes the task's status", () => {
    const { updates, after } = drop(start, "a", "doing", 1);
    expect(updates).toEqual([{ id: "a", status: "doing", position: expect.any(String) }]);
    expect(ids(after, "doing")).toEqual(["x", "a", "y", "z"]);
    expect(ids(after, "todo")).toEqual(["b"]);
  });

  it("drops into an empty column", () => {
    const { after } = drop(start, "x", "done", 0);
    expect(ids(after, "done")).toEqual(["x"]);
    expect(ids(after, "doing")).toEqual(["y", "z"]);
  });

  it("drops at the top and the bottom of a populated column", () => {
    expect(ids(drop(start, "a", "doing", 0).after, "doing")).toEqual(["a", "x", "y", "z"]);
    expect(ids(drop(start, "a", "doing", 3).after, "doing")).toEqual(["x", "y", "z", "a"]);
  });

  it("leaves every task in the board exactly once", () => {
    const { after } = drop(start, "b", "doing", 2);
    const all = Object.values(after).flat().map((t) => t.id).sort();
    expect(all).toEqual(["a", "b", "x", "y", "z"]);
  });
});

describe("planDrop when keys cannot take another task", () => {
  it("renumbers the destination column when two neighbours share a key", () => {
    const tasks = [task("a", "todo", "a0"), task("b", "todo", "a1"), task("c", "todo", "a1"), task("d", "todo", "a2")];
    // b and c are tied; dropping between them has no key that fits, so the column is renumbered in the order wanted
    const { updates, after } = drop(tasks, "d", "todo", 2);
    expect(updates.length).toBe(4);
    expect(new Set(updates.map((u) => u.position)).size).toBe(4);
    expect(ids(after, "todo")).toEqual(["a", "b", "d", "c"]);
  });

  it("renumbers when a key has grown too long, and the new keys are short again", () => {
    let low = "a0";
    const high = "a1";
    for (let i = 0; i < 400; i++) low = orderBetween(low, high);
    const tasks = [task("a", "todo", "a0"), task("long", "todo", low), task("z", "todo", high), task("m", "doing", "a0")];
    const { updates, after } = drop(tasks, "m", "todo", 2);
    expect(updates.length).toBe(4);
    expect(updates.every((u) => u.position.length < 6 && isOrderKey(u.position))).toBe(true);
    expect(ids(after, "todo")).toEqual(["a", "long", "m", "z"]);
  });

  it("renumbering carries the moved task's new status with it", () => {
    const tasks = [task("a", "todo", "a1"), task("b", "todo", "a1"), task("m", "doing", "a0")];
    const { updates } = drop(tasks, "m", "todo", 1);
    expect(updates.find((u) => u.id === "m")?.status).toBe("todo");
  });
});

describe("planDrop never breaks the order, whatever is dropped where", () => {
  it("holds up under 2000 random moves across columns", () => {
    let seed = 11;
    const random = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const statuses: Status[] = ["backlog", "todo", "doing", "review", "done"];
    let tasks = board({ todo: Array.from({ length: 8 }, (_, i) => `t${i}`), doing: Array.from({ length: 6 }, (_, i) => `d${i}` ) });
    for (let n = 0; n < 2000; n++) {
      const mover = tasks[Math.floor(random() * tasks.length)];
      const status = statuses[Math.floor(random() * statuses.length)];
      const columns = groupColumns(tasks);
      const size = columns[status].filter((t) => t.id !== mover.id).length;
      const index = Math.floor(random() * (size + 1));
      const expected = [...columns[status].filter((t) => t.id !== mover.id).map((t) => t.id)];
      expected.splice(index, 0, mover.id);
      tasks = applyUpdates(tasks, planDrop(columns, mover.id, status, index));
      expect(groupColumns(tasks)[status].map((t) => t.id)).toEqual(expected);
    }
    expect(tasks).toHaveLength(14);
    expect(tasks.every((t) => isOrderKey(t.position))).toBe(true);
  });
});

describe("isNoop", () => {
  const columns = groupColumns(board({ todo: ["a", "b", "c"] }));
  it("is true only for dropping a task where it already is", () => {
    expect(isNoop(columns, "b", "todo", 1)).toBe(true);
    expect(isNoop(columns, "b", "todo", 0)).toBe(false);
    expect(isNoop(columns, "b", "doing", 0)).toBe(false);
  });
  it("treats an index past the end as the last place", () => {
    expect(isNoop(columns, "c", "todo", 50)).toBe(true);
    expect(isNoop(columns, "a", "todo", 50)).toBe(false);
  });
});

describe("appendKey, applyUpdates, reverseOf", () => {
  it("adds after the last task, or starts an empty column", () => {
    const columns = groupColumns(board({ todo: ["a", "b"] }));
    expect(appendKey(columns, "todo") > columns.todo[1].position).toBe(true);
    expect(isOrderKey(appendKey(columns, "doing"))).toBe(true);
  });

  it("applies updates without touching the original list", () => {
    const tasks = board({ todo: ["a", "b"] });
    const copy = JSON.stringify(tasks);
    const next = applyUpdates(tasks, [{ id: "a", status: "done", position: "a9" }]);
    expect(next[0]).toMatchObject({ status: "done", position: "a9" });
    expect(JSON.stringify(tasks)).toBe(copy);
  });

  it("builds the exact reverse of a move, so undo puts everything back", () => {
    const tasks = board({ todo: ["a", "b", "c"], doing: ["x"] });
    const updates = planDrop(groupColumns(tasks), "a", "doing", 1);
    const moved = applyUpdates(tasks, updates);
    const undone = applyUpdates(moved, reverseOf(tasks, updates));
    expect(undone).toEqual(tasks);
  });
});

describe("saying where things are", () => {
  it("is one-based, as people count", () => {
    expect(positionPhrase(0, 4)).toBe("position 1 of 4");
    expect(describePlace("SPR-3", "review", 1, 5)).toBe("SPR-3 is in In review, position 2 of 5.");
  });
});
