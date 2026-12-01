import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Action } from "./action";
import { Entry, EntryArea, EntryChoice } from "./entry";
import { PriorityGlyph, StopGlyph } from "./glyphs";
import { Lever } from "./lever";
import { LineBullet } from "./bullet";
import { RouteTrack } from "./route-track";
import { Switchbar } from "./switchbar";
import { STATUSES, PRIORITIES } from "@/lib/status";

describe("Action", () => {
  it("is a plain button that never submits a form by accident", async () => {
    const submit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={submit}>
        <Action>Save</Action>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(submit).not.toHaveBeenCalled();
  });

  it("while busy it ignores presses, stays focusable, and says it is working", async () => {
    const onClick = vi.fn();
    render(
      <Action busy onClick={onClick}>
        Saving
      </Action>,
    );
    const button = screen.getByRole("button", { name: "Saving" });
    await userEvent.click(button);
    await userEvent.type(button, "{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).not.toBeDisabled();
    button.focus();
    expect(button).toHaveFocus();
  });

  it("a busy submit button does not submit twice", async () => {
    const submit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={submit}>
        <Action type="submit" busy>
          Create
        </Action>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(submit).not.toHaveBeenCalled();
  });

  it("passes presses through when idle", async () => {
    const onClick = vi.fn();
    render(<Action onClick={onClick}>Go</Action>);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("a disabled action cannot be pressed", async () => {
    const onClick = vi.fn();
    render(
      <Action disabled onClick={onClick}>
        Nope
      </Action>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Nope" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Entry", () => {
  it("names the control by its label and joins hint and control", () => {
    render(<Entry label="Project name" hint="Shown in the sidebar" />);
    const input = screen.getByLabelText("Project name");
    expect(input).toHaveAccessibleDescription("Shown in the sidebar");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("an error replaces the hint, is announced, and marks the control invalid", () => {
    render(<Entry label="Email" hint="We never share it" error="Enter a valid email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email");
    expect(screen.queryByText("We never share it")).not.toBeInTheDocument();
  });

  it("draws no focus ring of its own inside the field (one indicator, on the whole field)", () => {
    render(<Entry label="Name" />);
    expect(screen.getByLabelText("Name")).toHaveAttribute("data-bare");
  });

  it("gives textarea and select the same wiring", () => {
    render(
      <>
        <EntryArea label="Notes" error="Too long" />
        <EntryChoice label="Line" hint="Pick a colour">
          <option>Azure</option>
        </EntryChoice>
      </>,
    );
    expect(screen.getByLabelText("Notes")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Line")).toHaveAccessibleDescription("Pick a colour");
  });

  it("two fields never share an id", () => {
    render(
      <>
        <Entry label="One" />
        <Entry label="Two" />
      </>,
    );
    expect(screen.getByLabelText("One").id).not.toBe(screen.getByLabelText("Two").id);
  });
});

function Views() {
  const [v, setV] = useState<"board" | "list" | "route">("board");
  return (
    <Switchbar
      id="v"
      label="View"
      value={v}
      onChange={setV}
      items={[
        { value: "board", label: "Board" },
        { value: "list", label: "List" },
        { value: "route", label: "Route" },
      ]}
    />
  );
}

describe("Switchbar", () => {
  it("has one stop in the tab order, on the selected segment", () => {
    render(<Views />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("arrow keys move focus and choose, wrapping at both ends", async () => {
    render(<Views />);
    const [board, list, route] = screen.getAllByRole("tab");
    board.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(list).toHaveFocus();
    expect(list).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(board).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(route).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(board).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(route).toHaveAttribute("aria-selected", "true");
  });

  it("clicking chooses, and every tab points at the one panel", async () => {
    render(<Views />);
    await userEvent.click(screen.getByRole("tab", { name: "List" }));
    expect(screen.getByRole("tab", { name: "List" })).toHaveAttribute("aria-selected", "true");
    for (const t of screen.getAllByRole("tab")) expect(t).toHaveAttribute("aria-controls", "v-panel");
  });
});

describe("Lever", () => {
  it("is a switch that reports its state, and toggles by click and by space", async () => {
    const onChange = vi.fn();
    render(<Lever on={false} onChange={onChange} label="Notify me" hint="By email" />);
    const lever = screen.getByRole("switch", { name: "Notify me" });
    expect(lever).toHaveAttribute("aria-checked", "false");
    expect(lever).toHaveAccessibleDescription("By email");
    await userEvent.click(lever);
    lever.focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it("clicking the label toggles it too", async () => {
    const onChange = vi.fn();
    render(<Lever on onChange={onChange} label="Compact rows" />);
    await userEvent.click(screen.getByText("Compact rows"));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("a disabled lever ignores presses", async () => {
    const onChange = vi.fn();
    render(<Lever on={false} disabled onChange={onChange} label="Locked" />);
    await userEvent.click(screen.getByRole("switch"));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("glyphs and bullets", () => {
  it("every status and priority is announced by name, so shape and colour are never the only signal", () => {
    for (const s of STATUSES) {
      const { unmount } = render(<StopGlyph status={s} />);
      expect(screen.getByRole("img").getAttribute("aria-label")).toBeTruthy();
      unmount();
    }
    const names = new Set<string>();
    for (const p of PRIORITIES) {
      const { unmount } = render(<PriorityGlyph priority={p} />);
      names.add(screen.getByRole("img").getAttribute("aria-label")!);
      unmount();
    }
    expect(names.size).toBe(PRIORITIES.length);
  });

  it("a bullet beside a name is silent, and one standing alone names its line", () => {
    const { container, rerender } = render(<LineBullet line={5} letter="s" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent("S");
    rerender(<LineBullet line={5} letter="s" named />);
    expect(screen.getByRole("img", { name: "Azure line S" })).toBeInTheDocument();
  });
});

describe("RouteTrack", () => {
  const stops = [
    { key: "A-1", title: "Plan", status: "done" as const },
    { key: "A-2", title: "Build", status: "doing" as const },
    { key: "A-3", title: "Ship", status: "todo" as const },
  ];

  it("lists every stop with its key, title and status in words", () => {
    render(<RouteTrack stops={stops} line={4} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Build")).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("marks exactly the current stop for assistive tech", () => {
    render(<RouteTrack stops={stops} line={4} />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((li) => li.getAttribute("aria-current"))).toEqual([null, "step", null]);
  });

  it("renders an empty route without failing", () => {
    render(<RouteTrack stops={[]} line={1} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
