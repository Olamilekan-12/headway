import { describe, expect, it } from "vitest";
import { inviteLink, inviteState, parseInviteCode, timeLeft } from "./invite";
import { countsByProject, summarise } from "./progress";

const CODE = "0123456789abcdef0123456789abcdef";

describe("parseInviteCode", () => {
  it("takes a bare code, a link, or a code with stray spaces", () => {
    expect(parseInviteCode(CODE)).toBe(CODE);
    expect(parseInviteCode(`  ${CODE}  `)).toBe(CODE);
    expect(parseInviteCode(`https://headway.example/join/${CODE}`)).toBe(CODE);
    expect(parseInviteCode(`http://localhost:3001/join/${CODE}?utm=x`)).toBe(CODE);
    expect(parseInviteCode(CODE.toUpperCase())).toBe(CODE);
  });

  it("refuses anything that is not a code, including one that is too long or too short", () => {
    for (const bad of ["", "hello", "0123", `${CODE}ab`, `x${CODE}`, "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz"]) expect(parseInviteCode(bad)).toBeNull();
  });

  it("builds a link it can read back", () => {
    expect(parseInviteCode(inviteLink("https://h.example", CODE))).toBe(CODE);
  });
});

describe("inviteState", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const base = { revoked_at: null, expires_at: "2026-12-05T12:00:00Z", uses: 0, max_uses: 1 };

  it("is active until something ends it", () => {
    expect(inviteState(base, now)).toBe("active");
  });

  it("checks revoked first, then expired, then used, as the database does", () => {
    expect(inviteState({ ...base, revoked_at: "2026-12-01T00:00:00Z", expires_at: "2026-11-01T00:00:00Z", uses: 1 }, now)).toBe("revoked");
    expect(inviteState({ ...base, expires_at: "2026-11-30T00:00:00Z", uses: 1 }, now)).toBe("expired");
    expect(inviteState({ ...base, uses: 1 }, now)).toBe("used");
    expect(inviteState({ ...base, expires_at: "2026-12-01T12:00:00Z" }, now)).toBe("expired");
  });
});

describe("timeLeft", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  it("speaks in the unit that matters", () => {
    expect(timeLeft("2026-12-01T12:20:00Z", now)).toBe("less than an hour");
    expect(timeLeft("2026-12-01T13:30:00Z", now)).toBe("1 hour");
    expect(timeLeft("2026-12-02T12:00:00Z", now)).toBe("24 hours");
    expect(timeLeft("2026-12-08T12:00:00Z", now)).toBe("7 days");
    expect(timeLeft("2026-11-30T12:00:00Z", now)).toBe("expired");
  });
});

describe("progress", () => {
  it("counts done against everything planned, leaving dropped work out", () => {
    expect(summarise({ backlog: 2, todo: 2, doing: 2, review: 1, done: 2, dropped: 4 })).toEqual({ total: 9, done: 2, open: 7, percent: 22 });
    expect(summarise({})).toEqual({ total: 0, done: 0, open: 0, percent: 0 });
    expect(summarise({ done: 3 }).percent).toBe(100);
  });

  it("folds database rows into counts per project, reading counts that arrive as text", () => {
    const rows = [
      { project_id: "a", status: "done", total: "2" },
      { project_id: "a", status: "todo", total: 3 },
      { project_id: "b", status: "doing", total: 1 },
    ];
    expect(countsByProject(rows)).toEqual({ a: { done: 2, todo: 3 }, b: { doing: 1 } });
    expect(countsByProject([])).toEqual({});
  });
});

import { describeActivity } from "./data/describe";

describe("describeActivity", () => {
  it("says what happened in plain words, with the real status and priority names", () => {
    expect(describeActivity("task.status", { to: "review" })).toBe("moved to In review");
    expect(describeActivity("task.status", { to: "done" })).toBe("moved to Done");
    expect(describeActivity("task.priority", { to: "urgent" })).toBe("set the priority to urgent");
    expect(describeActivity("task.assigned", { to: "u1" })).toBe("assigned");
    expect(describeActivity("task.assigned", { to: null })).toBe("unassigned");
    expect(describeActivity("task.due", { to: "2026-03-12" })).toBe("set the due date to 2026-03-12");
    expect(describeActivity("task.due", { to: null })).toBe("cleared the due date");
    expect(describeActivity("comment.added", {})).toBe("commented on");
    expect(describeActivity("something.new", {})).toBe("updated");
  });
});

import { ago, shortDay } from "./when";

describe("ago", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  it("speaks in the unit that matters, then gives a date", () => {
    expect(ago("2026-12-10T11:59:40Z", now)).toBe("just now");
    expect(ago("2026-12-10T11:59:00Z", now)).toBe("1 minute ago");
    expect(ago("2026-12-10T11:30:00Z", now)).toBe("30 minutes ago");
    expect(ago("2026-12-10T09:00:00Z", now)).toBe("3 hours ago");
    expect(ago("2026-12-09T09:00:00Z", now)).toBe("yesterday");
    expect(ago("2026-12-06T09:00:00Z", now)).toBe("4 days ago");
    expect(ago("2026-11-20T09:00:00Z", now)).toBe("20 Nov");
  });

  it("formats a day without a time zone", () => {
    expect(shortDay("2026-03-12")).toBe("12 Mar");
    expect(shortDay("2026-12-01")).toBe("1 Dec");
  });
});
