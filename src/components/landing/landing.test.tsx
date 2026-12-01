import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Closing } from "./closing";
import { Details } from "./details";
import { Keys } from "./keys";

describe("Details", () => {
  it("lists every commitment with a heading and a sentence, each one once", () => {
    render(<Details />);
    const items = within(screen.getByRole("region", { name: /small things/i })).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(new Set(headings).size).toBe(6);
    expect(headings).toContain("Dates are days, not timestamps");
  });
});

describe("Keys", () => {
  it("names the shortcut a person could press for each thing it does", () => {
    render(<Keys />);
    const list = screen.getByRole("heading", { name: /never leave the keyboard/i }).closest("section")!;
    const terms = within(list).getAllByRole("term").map((t) => t.textContent);
    expect(terms).toEqual(["Open the command palette", "Create a task", "Move the selected task on", "Search everything", "Go to the board"]);
    expect(list.querySelectorAll("dd kbd").length).toBeGreaterThanOrEqual(5);
  });

  it("keeps its self-playing palette out of the accessibility tree, so a screen reader hears the shortcuts and not a script", () => {
    const { container } = render(<Keys />);
    expect(container.querySelector('[aria-hidden="true"] input, [aria-hidden="true"] [role="textbox"]')).toBeNull();
    expect(container.querySelector('div[aria-hidden="true"]')).not.toBeNull();
  });
});

describe("Closing", () => {
  it("sends someone without an account to create one, and a signed-in person into their workspace", () => {
    const { unmount } = render(<Closing />);
    expect(screen.getByRole("link", { name: /create a workspace/i })).toHaveAttribute("href", "/sign-up");
    unmount();
    render(<Closing signedIn />);
    expect(screen.getByRole("link", { name: /open your workspace/i })).toHaveAttribute("href", "/app");
  });

  it("keeps the design system and a way back up within reach", () => {
    render(<Closing />);
    expect(screen.getByRole("link", { name: /design system/i })).toHaveAttribute("href", "/design");
    expect(screen.getByRole("link", { name: /back to the map/i })).toHaveAttribute("href", "#hero-title");
  });
});
