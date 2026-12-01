/**
 * Who may do what in a workspace. The database enforces this with row level security; this table is the
 * same rule written once for the interface, so a button can be hidden or disabled for someone who would
 * be refused anyway. The attack script runs every role against the real database and checks that the
 * two agree, so they cannot drift apart unnoticed.
 */
export const ROLES = ["owner", "admin", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Admin", member: "Member", viewer: "Viewer" };

export const ACTIONS = ["renameWorkspace", "deleteWorkspace", "createProject", "editProject", "deleteProject", "createTask", "editTask", "deleteAnyTask", "deleteOwnTask", "comment", "createLabel", "createInvite", "changeRole"] as const;
export type Action = (typeof ACTIONS)[number];

/** Each action in words, for the table that shows people what their role allows. */
export const ACTION_LABEL: Record<Action, string> = {
  renameWorkspace: "Rename the workspace",
  deleteWorkspace: "Delete the workspace",
  createProject: "Start a line",
  editProject: "Edit a line's name, colour and description",
  deleteProject: "Delete a line and all its tasks",
  createTask: "Add tasks",
  editTask: "Edit and move tasks",
  deleteAnyTask: "Delete anyone's task",
  deleteOwnTask: "Delete tasks they made",
  comment: "Comment",
  createLabel: "Create labels",
  createInvite: "Invite people",
  changeRole: "Change people's roles",
};

const WRITERS: readonly Role[] = ["owner", "admin", "member"];
const ADMINS: readonly Role[] = ["owner", "admin"];

const WHO: Record<Action, readonly Role[]> = {
  renameWorkspace: ADMINS,
  deleteWorkspace: ["owner"],
  createProject: WRITERS,
  editProject: WRITERS,
  deleteProject: ADMINS,
  createTask: WRITERS,
  editTask: WRITERS,
  deleteAnyTask: ADMINS,
  deleteOwnTask: WRITERS,
  comment: WRITERS,
  createLabel: WRITERS,
  createInvite: ADMINS,
  changeRole: ["owner"],
};

/** Whether a role may take an action. Someone who is not in the workspace (null) may do nothing. */
export const can = (role: Role | null, action: Action): boolean => role !== null && WHO[action].includes(role);

/**
 * Whether `actor` may remove `target` from the workspace. Anyone may remove themselves, owners may remove
 * anyone, and admins may remove members and viewers but not other admins or owners.
 */
export function canRemove(actor: Role | null, target: Role, isSelf: boolean): boolean {
  if (actor === null) return false;
  if (isSelf) return true;
  if (actor === "owner") return true;
  return actor === "admin" && (target === "member" || target === "viewer");
}

/** The roles an invite may grant. Ownership is never given away by a link. */
export const INVITE_ROLES: readonly Role[] = ["admin", "member", "viewer"];
