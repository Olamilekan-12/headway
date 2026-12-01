import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { BoardTask } from "@/lib/data/tasks";
import { EMPTY, type Filter } from "@/lib/filter";
import { ListView } from "./list-view";

const ADA = "11111111-1111-1111-1111-111111111111";
const project = { id: "p", name: "Spring release", code: "SPR", line: 1, description: "", archived_at: null };
const members = [{ user_id: ADA, role: "member" as const, joined_at: "", name: "Ada Okafor" }];
const names = new Map([[ADA, "Ada Okafor"]]);
const t = (n: number, over: Partial<BoardTask> = {}): BoardTask => ({ id: `t${n}`, number: n, title: `Task ${n}`, status: "todo", priority: "none", assignee_id: null, due_on: null, position: `a${n}`, ...over });
const tasks = [
  t(1, { title: "Load test the export job", status: "todo", priority: "high", due_on: "2026-12-06" }),
  t(2, { title: "Migrate the settings page", status: "done", assignee_id: ADA }),
  t(3, { title: "Write release notes", status: "doing", due_on: "2026-11-28" }),
];

function Harness({ onOpen = () => {}, start = EMPTY }: { onOpen?: (t: BoardTask) => void; start?: Filter }) {
  const [filter, setFilter] = useState(start);
  return <ListView project={project} tasks={tasks} members={members} names={names} today="2026-12-01" me={ADA} filter={filter} onFilter={setFilter} onOpen={onOpen} />;
}
const shown = () => screen.getAllByRole("button", { name: /^(Load|Migrate|Write)/ }).map((b) => b.textContent?.replace(/\(open.*\)/, "").trim());

describe("ListView", () => {
  it("groups by status in board order and counts the tasks", () => {
    render(<Harness />);
    expect(screen.getByRole("status")).toHaveTextContent("3 tasks");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["To do1", "In progress1", "Done1"]);
  });

  it("narrows by search, and says how many remain", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search this line" }), "release");
    expect(shown()).toEqual(["Write release notes"]);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 of 3");
  });

  it("finds a task by its key", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByRole("searchbox"), "spr-2");
    expect(shown()).toEqual(["Migrate the settings page"]);
  });

  it("keeps the filters out of sight until asked, then filters by status", async () => {
    render(<Harness />);
    const button = screen.getByRole("button", { name: /Filters/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    const status = await screen.findByRole("group", { name: "Status" });
    await userEvent.click(within(status).getByRole("button", { name: "Done" }));
    expect(within(status).getByRole("button", { name: "Done" })).toHaveAttribute("aria-pressed", "true");
    expect(shown()).toEqual(["Migrate the settings page"]);
    expect(button).toHaveTextContent("1");
  });

  it("filters to what is late", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: /Filters/ }));
    await userEvent.click(within(await screen.findByRole("group", { name: "Due" })).getByRole("button", { name: "Late" }));
    expect(shown()).toEqual(["Write release notes"]);
  });

  it("filters to me", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: /Filters/ }));
    await userEvent.click(within(await screen.findByRole("group", { name: "Assignee" })).getByRole("button", { name: "Me" }));
    expect(shown()).toEqual(["Migrate the settings page"]);
  });

  it("offers a way out when nothing matches, and the way out works", async () => {
    render(<Harness />);
    await userEvent.type(screen.getByRole("searchbox"), "zzzz");
    expect(screen.getByText(/Nothing in this line matches/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear the filters" }));
    expect(shown()).toHaveLength(3);
  });

  it("runs as one flat list under another sort, most urgent first", async () => {
    render(<Harness />);
    await userEvent.selectOptions(screen.getByRole("combobox"), "priority");
    expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0);
    expect(shown()[0]).toBe("Load test the export job");
  });

  it("opens a task from its title", async () => {
    const onOpen = vi.fn();
    render(<Harness onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: /Migrate the settings page/ }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ number: 2 }));
  });

  it("says plainly when a line has no tasks at all", () => {
    render(<ListView project={project} tasks={[]} members={members} names={names} today="2026-12-01" me={ADA} filter={EMPTY} onFilter={() => {}} onOpen={() => {}} />);
    expect(screen.getByText(/No tasks in this line yet/)).toBeInTheDocument();
  });
});
