import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BoardTask } from "@/lib/data/tasks";
import { RouteView } from "./route-view";

const ADA = "11111111-1111-1111-1111-111111111111";
const project = { id: "p", name: "Spring release", code: "SPR", line: 1, description: "", archived_at: null };
const names = new Map([[ADA, "Ada Okafor"]]);
const t = (n: number, over: Partial<BoardTask> = {}): BoardTask => ({ id: `t${n}`, number: n, title: `Task ${n}`, status: "todo", priority: "none", assignee_id: null, due_on: null, position: `a${n}`, ...over });
const show = (tasks: BoardTask[], onOpen = vi.fn()) => render(<RouteView project={project} tasks={tasks} names={names} today="2026-12-01" onOpen={onOpen} />);

describe("RouteView", () => {
  it("names each station by key, title, status, date and lateness", () => {
    show([t(1, { assignee_id: ADA, due_on: "2026-11-28", status: "doing" }), t(2, { assignee_id: ADA, due_on: "2026-12-05" })]);
    expect(screen.getByRole("button", { name: "SPR-1, Task 1. In progress, due 28 Nov, late" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "SPR-2, Task 2. To do, due 5 Dec" })).toBeInTheDocument();
  });

  it("does not call finished work late", () => {
    show([t(1, { assignee_id: ADA, due_on: "2026-11-28", status: "done" })]);
    expect(screen.getByRole("button", { name: /SPR-1/ }).getAttribute("aria-label")).not.toMatch(/late/);
  });

  it("gives each person a lane and puts unassigned work last", () => {
    show([t(1, { due_on: "2026-12-03" }), t(2, { assignee_id: ADA, due_on: "2026-12-03" })]);
    const lanes = screen.getAllByRole("listitem").filter((li) => /task/.test(li.textContent ?? ""));
    expect(lanes[0]).toHaveTextContent("Ada");
    expect(lanes[1]).toHaveTextContent("Unassigned");
  });

  it("keeps undated tasks in a tray, and dropped ones off the route", () => {
    show([t(1), t(2, { due_on: "2026-12-03", status: "dropped" }), t(3, { due_on: "2026-12-03" })]);
    expect(screen.getByRole("heading", { name: /Without a date/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 scheduled, 1 without a date");
    expect(screen.queryByRole("button", { name: /SPR-2,/ })).toBeNull();
  });

  it("opens a task from its station and from the tray", async () => {
    const onOpen = vi.fn();
    show([t(1), t(3, { due_on: "2026-12-03" })], onOpen);
    await userEvent.click(screen.getByRole("button", { name: /SPR-3,/ }));
    await userEvent.click(screen.getByRole("button", { name: /SPR-1\s*Task 1/ }));
    expect(onOpen.mock.calls.map((c) => c[0].number)).toEqual([3, 1]);
  });

  it("says plainly when there is nothing to draw", () => {
    show([]);
    expect(screen.getByText(/Nothing to route yet/)).toBeInTheDocument();
  });
});
