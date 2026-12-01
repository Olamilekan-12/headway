import { describe, expect, it } from "vitest";
import { badge, groupByDay, phrase, unreadCount } from "./inbox";

describe("phrase", () => {
  it("says what happened, around the task", () => {
    expect(phrase({ kind: "task.status", data: { to: "review" } }, "me")).toEqual(["moved", " to In review"]);
    expect(phrase({ kind: "comment.added", data: {} }, "me")).toEqual(["commented on", ""]);
    expect(phrase({ kind: "task.priority", data: { to: "urgent" } }, "me")).toEqual(["set", " to urgent"]);
    expect(phrase({ kind: "task.title", data: {} }, "me")).toEqual(["renamed", ""]);
  });
  it("tells you when a task was given to you, and when it was given to someone else", () => {
    expect(phrase({ kind: "task.assigned", data: { to: "me" } }, "me")).toEqual(["assigned", " to you"]);
    expect(phrase({ kind: "task.assigned", data: { to: "x" } }, "me")).toEqual(["reassigned", ""]);
    expect(phrase({ kind: "task.assigned", data: { to: null } }, "me")).toEqual(["unassigned", ""]);
  });
  it("tells a set due date from a cleared one", () => {
    expect(phrase({ kind: "task.due", data: { to: "2026-12-05" } }, "me")[0]).toBe("changed the due date of");
    expect(phrase({ kind: "task.due", data: { to: null } }, "me")[0]).toBe("cleared the due date of");
  });
  it("falls back to something true for a kind it does not know", () => expect(phrase({ kind: "task.future", data: {} }, "me")).toEqual(["updated", ""]));
  it("does not break on an odd value", () => expect(phrase({ kind: "task.status", data: { to: "weird" } }, "me")[1]).toBe(" to weird"));
});

describe("counting", () => {
  it("counts unread items", () => expect(unreadCount([{ unread: true }, { unread: false }, { unread: true }])).toBe(2));
  it("caps the badge at 9+", () => {
    expect([0, 3, 9, 10, 50].map(badge)).toEqual(["0", "3", "9", "9+", "9+"]);
  });
});

describe("groupByDay", () => {
  const at = (iso: string) => ({ created_at: iso });
  it("groups by today, yesterday and earlier, keeping order", () => {
    const g = groupByDay([at("2026-12-01T09:00:00Z"), at("2026-12-01T01:00:00Z"), at("2026-11-30T23:59:00Z"), at("2026-11-20T10:00:00Z"), at("2026-11-02T10:00:00Z")], "2026-12-01");
    expect(g.map((x) => [x.label, x.items.length])).toEqual([["Today", 2], ["Yesterday", 1], ["Earlier", 2]]);
  });
  it("crosses a month end", () => {
    expect(groupByDay([at("2026-11-30T12:00:00Z")], "2026-12-01")[0].label).toBe("Yesterday");
  });
  it("treats a clock slightly ahead as today, never as the future", () => {
    expect(groupByDay([at("2026-12-02T00:00:01Z")], "2026-12-01")[0].label).toBe("Today");
  });
  it("is empty for nothing", () => expect(groupByDay([], "2026-12-01")).toEqual([]));
});
