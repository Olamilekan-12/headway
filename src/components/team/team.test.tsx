import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ACTIONS, ROLES, can } from "@/lib/roles";
import { PermissionTable } from "./permission-table";
import { SettingsPanel } from "./settings-panel";

const rename = vi.fn();
const remove = vi.fn();
vi.mock("@/app/workspace-actions", () => ({ renameWorkspace: (...a: unknown[]) => rename(...a), deleteWorkspace: (...a: unknown[]) => remove(...a) }));

describe("PermissionTable", () => {
  it("agrees with can() in every cell", () => {
    render(<PermissionTable role="member" />);
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(ACTIONS.length);
    rows.forEach((row, i) => {
      const cells = within(row).getAllByRole("cell");
      ROLES.forEach((r, j) => expect(cells[j]).toHaveTextContent(can(r, ACTIONS[i]) ? "Yes" : "No"));
    });
  });
  it("marks your own column", () => {
    render(<PermissionTable role="admin" />);
    expect(screen.getByRole("columnheader", { name: /Admin\s*\(you\)/ })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: /Owner\s*\(you\)/ })).toBeNull();
  });
});

describe("SettingsPanel", () => {
  it("lets an owner rename, and only once the name has changed", async () => {
    rename.mockResolvedValue({ ok: true, value: null });
    render(<SettingsPanel slug="northwind" workspaceId="w" name="Northwind" role="owner" />);
    const save = screen.getByRole("button", { name: "Save name" });
    expect(save).toBeDisabled();
    await userEvent.clear(screen.getByLabelText("Workspace name"));
    await userEvent.type(screen.getByLabelText("Workspace name"), "Northwind Product");
    await userEvent.click(save);
    expect(rename).toHaveBeenCalledWith("northwind", "w", "Northwind Product");
  });

  it("will not delete until the address is typed exactly", async () => {
    remove.mockResolvedValue({ ok: false, message: "nope" });
    render(<SettingsPanel slug="northwind" workspaceId="w" name="Northwind" role="owner" />);
    const del = screen.getByRole("button", { name: "Delete the workspace" });
    expect(del).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Type northwind to confirm"), "northwin");
    expect(del).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Type northwind to confirm"), "d");
    expect(del).toBeEnabled();
    await userEvent.click(del);
    expect(remove).toHaveBeenCalledWith("northwind", "w", "northwind");
    expect(await screen.findByText("nope")).toBeInTheDocument();
  });

  it("tells an admin they can rename but not delete", () => {
    render(<SettingsPanel slug="n" workspaceId="w" name="N" role="admin" />);
    expect(screen.getByLabelText("Workspace name")).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Delete the workspace" })).toBeNull();
    expect(screen.getByText("Only the owner can delete the workspace.")).toBeInTheDocument();
  });

  it("is read only for a member", () => {
    render(<SettingsPanel slug="n" workspaceId="w" name="N" role="member" />);
    expect(screen.getByLabelText("Workspace name")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save name" })).toBeDisabled();
    expect(screen.getByText(/Only an owner or an admin can rename/)).toBeInTheDocument();
  });
});
