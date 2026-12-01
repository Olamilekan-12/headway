import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { InboxItem } from "@/lib/inbox";
import { InboxLink } from "./inbox-link";
import { InboxList } from "./inbox-list";

const mark = vi.fn().mockResolvedValue(undefined);
vi.mock("@/lib/db/browser", () => ({ browserDb: () => ({}) }));
vi.mock("@/lib/data/inbox", () => ({ fetchInbox: vi.fn().mockResolvedValue([]), markInboxRead: (...a: unknown[]) => mark(...a) }));

const item = (id: number, over: Partial<InboxItem> = {}): InboxItem => ({ id, kind: "comment.added", data: {}, created_at: "2026-12-01T09:00:00Z", actor_id: "k", actor_name: "Kemi Tola", task_id: "t", task_number: 3, task_title: "Cut over search", project_code: "SPR", project_name: "Spring release", project_line: 1, unread: false, ...over });
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("InboxLink", () => {
  it("puts the unread count in the link's name", () => {
    wrap(<InboxLink slug="n" workspaceId="w" initial={[item(1, { unread: true }), item(2, { unread: true }), item(3)]} />);
    expect(screen.getByRole("link", { name: "Inbox, 2 unread" })).toHaveAttribute("href", "/w/n/inbox");
  });
  it("is plainly Inbox when there is nothing new", () => {
    wrap(<InboxLink slug="n" workspaceId="w" initial={[item(1)]} />);
    expect(screen.getByRole("link", { name: "Inbox" })).toBeInTheDocument();
  });
});

describe("InboxList", () => {
  it("says what happened and links to the task", () => {
    wrap(<InboxList slug="n" workspaceId="w" me="me" today="2026-12-01" initial={[item(1, { kind: "task.status", data: { to: "review" } })]} />);
    const link = screen.getByRole("link");
    expect(link).toHaveTextContent("Kemi moved SPR-3 Cut over search to In review");
    expect(link).toHaveAttribute("href", "/w/n/p/SPR?task=3");
  });
  it("marks what was new, and tells the database it has been seen", async () => {
    wrap(<InboxList slug="n" workspaceId="w" me="me" today="2026-12-01" initial={[item(1, { unread: true }), item(2)]} />);
    expect(screen.getAllByText("New")).toHaveLength(1);
    await waitFor(() => expect(mark).toHaveBeenCalled());
  });
  it("does not bother the database when nothing was unread", () => {
    mark.mockClear();
    wrap(<InboxList slug="n" workspaceId="w" me="me" today="2026-12-01" initial={[item(1)]} />);
    expect(mark).not.toHaveBeenCalled();
  });
  it("is warm and plain when empty", () => {
    wrap(<InboxList slug="n" workspaceId="w" me="me" today="2026-12-01" initial={[]} />);
    expect(screen.getByText("Nothing for you yet")).toBeInTheDocument();
  });
  it("groups by day", () => {
    wrap(<InboxList slug="n" workspaceId="w" me="me" today="2026-12-01" initial={[item(2), item(1, { created_at: "2026-11-30T09:00:00Z" })]} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Today", "Yesterday"]);
  });
});
