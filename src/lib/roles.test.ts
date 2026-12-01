import { describe, expect, it } from "vitest";
import { ACTIONS, ACTION_LABEL, INVITE_ROLES, ROLES, can, canRemove } from "./roles";

describe("can", () => {
  it("gives owners everything and non-members nothing", () => {
    for (const a of ACTIONS) {
      expect(can("owner", a)).toBe(true);
      expect(can(null, a)).toBe(false);
    }
  });

  it("lets a viewer read and nothing else", () => {
    for (const a of ACTIONS) expect(can("viewer", a)).toBe(false);
  });

  it("lets a member do the work but not run the workspace", () => {
    for (const a of ["createProject", "editProject", "createTask", "editTask", "deleteOwnTask", "comment", "createLabel"] as const) expect(can("member", a)).toBe(true);
    for (const a of ["renameWorkspace", "deleteWorkspace", "deleteProject", "deleteAnyTask", "createInvite", "changeRole"] as const) expect(can("member", a)).toBe(false);
  });

  it("lets an admin run the workspace short of deleting it or changing roles", () => {
    for (const a of ["renameWorkspace", "deleteProject", "deleteAnyTask", "createInvite"] as const) expect(can("admin", a)).toBe(true);
    for (const a of ["deleteWorkspace", "changeRole"] as const) expect(can("admin", a)).toBe(false);
  });

  it("never lets a lesser role do something a greater one cannot", () => {
    const order = [...ROLES].reverse(); // viewer, member, admin, owner
    for (const a of ACTIONS) {
      const results = order.map((r) => can(r, a));
      expect(results).toEqual([...results].sort((x, y) => Number(x) - Number(y)));
    }
  });
});

describe("canRemove", () => {
  it("lets anyone leave, and owners remove anyone", () => {
    for (const r of ROLES) expect(canRemove(r, r, true)).toBe(true);
    for (const t of ROLES) expect(canRemove("owner", t, false)).toBe(true);
  });

  it("lets an admin remove members and viewers but not peers or owners", () => {
    expect(canRemove("admin", "member", false)).toBe(true);
    expect(canRemove("admin", "viewer", false)).toBe(true);
    expect(canRemove("admin", "admin", false)).toBe(false);
    expect(canRemove("admin", "owner", false)).toBe(false);
  });

  it("never lets a member or viewer remove someone else, or a stranger remove anyone", () => {
    for (const t of ROLES) {
      expect(canRemove("member", t, false)).toBe(false);
      expect(canRemove("viewer", t, false)).toBe(false);
      expect(canRemove(null, t, false)).toBe(false);
    }
  });
});

describe("invites", () => {
  it("never grant ownership", () => {
    expect(INVITE_ROLES).not.toContain("owner");
    expect(INVITE_ROLES).toEqual(["admin", "member", "viewer"]);
  });
});

describe("ACTION_LABEL", () => {
  it("has words for every action, and no stray dashes", () => {
    for (const a of ACTIONS) {
      expect(ACTION_LABEL[a]).toBeTruthy();
      expect(ACTION_LABEL[a]).not.toContain(String.fromCharCode(0x2014));
      expect(ACTION_LABEL[a]).not.toContain(String.fromCharCode(0x2013));
    }
    expect(Object.keys(ACTION_LABEL).sort()).toEqual([...ACTIONS].sort());
  });
});
