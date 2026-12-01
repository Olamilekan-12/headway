import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tasksKey } from "@/components/board/use-board";
import type { BoardTask } from "@/lib/data/tasks";
import * as api from "@/lib/data/task-detail";
import { dismiss, snapshot } from "@/lib/notice";
import { TaskDrawer, type DrawerRights } from "./task-drawer";

vi.mock("@/lib/db/browser", () => ({ browserDb: () => ({}) }));
vi.mock("@/lib/data/task-detail");

const project = { id: "p1", name: "Spring release", code: "SPR", line: 1, description: "", archived_at: null };
const members = [
  { user_id: "me", role: "member" as const, joined_at: "", name: "Ada Okafor" },
  { user_id: "kemi", role: "admin" as const, joined_at: "", name: "Kemi Tola" },
];
const task: BoardTask = { id: "t1", number: 2, title: "Migrate the settings page", status: "doing", priority: "medium", assignee_id: null, due_on: null, position: "a1" };
const writer: DrawerRights = { edit: true, comment: true, deleteAny: false, deleteOwn: true, moderate: false };
const viewer: DrawerRights = { edit: false, comment: false, deleteAny: false, deleteOwn: false, moderate: false };

function show(rights: DrawerRights, onClose = () => {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(tasksKey("p1"), [task]);
  render(
    <QueryClientProvider client={client}>
      <TaskDrawer project={project} workspaceId="w1" me="me" task={task} members={members} rights={rights} onClose={onClose} />
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  vi.mocked(api.fetchDetail).mockResolvedValue({ id: "t1", description: "Move every route.", created_at: "2026-11-30T10:00:00Z", updated_at: "2026-11-30T10:00:00Z", created_by: "me" });
  // The "database" keeps what is sent, so the re-read after a save agrees with the screen.
  const saved: api.CommentRow[] = [];
  vi.mocked(api.fetchComments).mockImplementation(async () => [...saved]);
  vi.mocked(api.patchTask).mockResolvedValue();
  vi.mocked(api.removeTask).mockResolvedValue();
  vi.mocked(api.insertComment).mockImplementation(async (_db, i) => {
    const row = { id: "c1", body: i.body, created_at: new Date().toISOString(), author_id: "me" };
    saved.push(row);
    return row;
  });
});
afterEach(() => {
  vi.clearAllMocks();
  snapshot().forEach((n) => dismiss(n.id));
});

describe("TaskDrawer", () => {
  it("is named by the task and shows its key", () => {
    show(writer);
    expect(screen.getByRole("dialog", { name: /SPR-2: Migrate the settings page/ })).toBeInTheDocument();
    expect(screen.getByText("SPR-2")).toBeInTheDocument();
  });

  it("is read only for a viewer: no editable title, disabled fields, no comment box, no delete", async () => {
    show(viewer);
    expect(screen.getByRole("heading", { name: "Migrate the settings page" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Title" })).toBeNull();
    for (const select of screen.getAllByRole("combobox")) expect(select).toBeDisabled();
    expect(screen.queryByLabelText("Write a comment")).toBeNull();
    expect(screen.getByText(/Viewers can read the conversation/)).toBeInTheDocument();
    await screen.findByText("Move every route.");
    expect(screen.queryByRole("button", { name: /Delete task/ })).toBeNull();
  });

  it("saves a priority change at once, on the board as well as in the database", async () => {
    const client = show(writer);
    const selects = screen.getAllByRole("combobox");
    await userEvent.selectOptions(selects[1], "urgent");
    expect(client.getQueryData<BoardTask[]>(tasksKey("p1"))![0].priority).toBe("urgent");
    await waitFor(() => expect(api.patchTask).toHaveBeenCalledWith(expect.anything(), "t1", { priority: "urgent" }));
  });

  it("moves a task to the end of the new column when its status changes", async () => {
    show(writer);
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "done");
    await waitFor(() => expect(api.patchTask).toHaveBeenCalled());
    const patch = vi.mocked(api.patchTask).mock.calls[0][2];
    expect(patch.status).toBe("done");
    expect(patch.position).toMatch(/^[A-Za-z][0-9A-Za-z]*$/);
  });

  it("puts a refused change back and says so", async () => {
    vi.mocked(api.patchTask).mockRejectedValue(new Error("network down"));
    const client = show(writer);
    await userEvent.selectOptions(screen.getAllByRole("combobox")[1], "urgent");
    await waitFor(() => expect(client.getQueryData<BoardTask[]>(tasksKey("p1"))![0].priority).toBe("medium"));
    expect(snapshot().some((n) => n.tone === "alarm" && /did not save/.test(n.text))).toBe(true);
  });

  it("saves a renamed title when you leave the field, and puts an empty one back", async () => {
    show(writer);
    const title = screen.getByRole("textbox", { name: "Title" });
    await userEvent.clear(title);
    await userEvent.type(title, "Move the settings page");
    await userEvent.tab();
    await waitFor(() => expect(api.patchTask).toHaveBeenCalledWith(expect.anything(), "t1", { title: "Move the settings page" }));
    vi.mocked(api.patchTask).mockClear();
    await userEvent.clear(title);
    await userEvent.tab();
    expect(api.patchTask).not.toHaveBeenCalled();
  });

  it("sends a comment with Ctrl and Enter and shows it", async () => {
    show(writer);
    await userEvent.type(screen.getByLabelText("Write a comment"), "On it{Control>}{Enter}{/Control}");
    await waitFor(() => expect(api.insertComment).toHaveBeenCalledWith(expect.anything(), { workspaceId: "w1", taskId: "t1", body: "On it" }));
    expect(await screen.findByText("On it")).toBeInTheDocument();
    expect(screen.getByLabelText("Write a comment")).toHaveValue("");
  });

  it("asks before deleting, and deletes only when confirmed", async () => {
    const onClose = vi.fn();
    show(writer, onClose);
    await userEvent.click(await screen.findByRole("button", { name: /Delete task/ }));
    expect(api.removeTask).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Keep it" }));
    expect(await screen.findByRole("button", { name: /Delete task/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Delete task/ }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.removeTask).toHaveBeenCalledWith(expect.anything(), "t1"));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
