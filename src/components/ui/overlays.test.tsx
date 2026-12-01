import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PasswordEntry } from "@/components/access/password-entry";
import { announce, dismiss, snapshot } from "@/lib/notice";
import type { Line } from "@/lib/lines";
import { Dialog } from "./dialog";
import { LinePicker } from "./line-picker";
import { Popover } from "./popover";

function Sheet({ start = true, onClose = () => {} }: { start?: boolean; onClose?: () => void }) {
  const [open, setOpen] = useState(start);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          onClose();
        }}
        title="Start a line"
        description="Give it a name."
      >
        <label>
          Name <input />
        </label>
        <button>Save</button>
      </Dialog>
    </>
  );
}

describe("Dialog", () => {
  it("is named by its title and described by its note", () => {
    render(<Sheet />);
    const dialog = screen.getByRole("dialog", { name: "Start a line" });
    expect(dialog).toHaveAccessibleDescription("Give it a name.");
    expect(dialog).toHaveAttribute("open");
  });

  it("starts with focus in its first field, not on the close button", () => {
    render(<Sheet />);
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("closes from its close button and tells its owner", async () => {
    const onClose = vi.fn();
    render(<Sheet onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the dimmed area outside is pressed, but not when the content is", async () => {
    const onClose = vi.fn();
    render(<Sheet onClose={onClose} />);
    await userEvent.click(screen.getByLabelText("Name"));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("dialog", { hidden: true }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("reports a close the browser made on its own (Escape) once, and then stays closed", () => {
    const onClose = vi.fn();
    render(<Sheet onClose={onClose} />);
    const dialog = screen.getByRole("dialog");
    act(() => {
      dialog.removeAttribute("open");
      fireEvent(dialog, new Event("close"));
    });
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stays shut until it is asked to open", async () => {
    render(<Sheet start={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog", { name: "Start a line" })).toBeInTheDocument();
  });
});

describe("Popover", () => {
  const view = () =>
    render(
      <div>
        <Popover label="Account" trigger={<span>Menu</span>}>
          {(close) => (
            <a href="#x" onClick={close}>
              Settings
            </a>
          )}
        </Popover>
        <button>Elsewhere</button>
      </div>,
    );

  it("says whether it is open, and which panel it controls once it is", async () => {
    view();
    const button = screen.getByRole("button", { name: "Account" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).not.toHaveAttribute("aria-controls");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(button.getAttribute("aria-controls")!)).toContainElement(screen.getByRole("link", { name: "Settings" }));
  });

  it("closes on Escape and gives focus back to its button", async () => {
    view();
    const button = screen.getByRole("button", { name: "Account" });
    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes when something outside is pressed, and when one of its own links is chosen", async () => {
    view();
    const button = screen.getByRole("button", { name: "Account" });
    await userEvent.click(button);
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    await userEvent.click(screen.getByRole("link", { name: "Settings" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

describe("LinePicker", () => {
  function Picker() {
    const [line, setLine] = useState<Line>(2);
    return <LinePicker name="line" label="Line colour" value={line} onChange={setLine} />;
  }

  it("is a group of eight radio buttons with one chosen, named for their colours", () => {
    render(<Picker />);
    expect(screen.getByRole("group", { name: "Line colour" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(8);
    expect(screen.getByRole("radio", { name: "Amber" })).toBeChecked();
    expect(screen.getAllByRole("radio").filter((r) => (r as HTMLInputElement).checked)).toHaveLength(1);
  });

  it("changes the choice when a colour is pressed, and submits it under the field's name", async () => {
    render(<Picker />);
    await userEvent.click(screen.getByRole("radio", { name: "Green" }));
    expect(screen.getByRole("radio", { name: "Green" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Amber" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Green" })).toHaveAttribute("name", "line");
    expect(screen.getByRole("radio", { name: "Green" })).toHaveAttribute("value", "3");
  });

  it("shows a problem as an alert tied to the group", () => {
    render(<LinePicker name="line" label="Line colour" value={1} onChange={() => {}} error="Pick a colour" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Pick a colour");
    expect(screen.getByRole("group")).toHaveAccessibleDescription("Pick a colour");
  });
});

describe("PasswordEntry", () => {
  it("hides the password until asked, and the button says what it will do and whether it is on", async () => {
    render(<PasswordEntry name="password" />);
    const field = screen.getByLabelText("Password", { selector: "input" });
    expect(field).toHaveAttribute("type", "password");
    const show = screen.getByRole("button", { name: "Show password" });
    expect(show).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(show);
    expect(field).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
  });

  it("never submits the form when the show button is pressed", async () => {
    const submit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={submit}>
        <PasswordEntry name="password" />
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(submit).not.toHaveBeenCalled();
  });
});

describe("announcements", () => {
  afterEach(() => {
    vi.useRealTimers();
    for (const n of snapshot()) dismiss(n.id);
  });

  it("adds a message, and removes it again", () => {
    const id = announce("Link copied", "good");
    expect(snapshot().map((n) => n.text)).toContain("Link copied");
    dismiss(id);
    expect(snapshot().map((n) => n.text)).not.toContain("Link copied");
  });

  it("keeps at most four on screen, dropping the oldest", () => {
    for (let i = 0; i < 7; i++) announce(`note ${i}`);
    const texts = snapshot().map((n) => n.text);
    expect(texts).toEqual(["note 3", "note 4", "note 5", "note 6"]);
  });

  it("carries an action, such as Undo, that runs when chosen and stays up longer than a plain message", () => {
    vi.useFakeTimers();
    const run = vi.fn();
    announce("Moved SPR-3", "plain", { label: "Undo", run });
    announce("plain");
    act(() => void vi.advanceTimersByTime(4100));
    expect(snapshot().map((n) => n.text)).toEqual(["Moved SPR-3"]);
    snapshot()[0].action?.run();
    expect(run).toHaveBeenCalledOnce();
    act(() => void vi.advanceTimersByTime(4000));
    expect(snapshot()).toEqual([]);
  });

  it("takes itself down, an alarm a little later than a plain message", () => {
    vi.useFakeTimers();
    announce("plain");
    announce("alarm", "alarm");
    act(() => void vi.advanceTimersByTime(4100));
    expect(snapshot().map((n) => n.text)).toEqual(["alarm"]);
    act(() => void vi.advanceTimersByTime(3000));
    expect(snapshot()).toEqual([]);
  });
});
