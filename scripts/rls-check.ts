/**
 * Attacks the live database as real people: four roles in one workspace (owner, admin, member, viewer), the
 * owner of a second workspace, an outsider with no workspace, and nobody at all. A denial only counts if it is
 * the SPECIFIC denial expected, since any other error could be a bug that happens to look like protection.
 * The role checks run every action through every role and compare the database with `can()` in src/lib/roles.ts,
 * the table the interface will use, so the two cannot drift apart. Usage: pnpm db:test-rls
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { orderBetween } from "../src/lib/order";
import { ACTIONS, can, canRemove, type Action, type Role } from "../src/lib/roles";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);

let failed = 0;
let passed = 0;
function check(label: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : `  ${detail}`}`);
  if (ok) passed++;
  else failed++;
}
const DENIED = "42501"; // permission denied, or a row level security violation
const FK = "23503"; // foreign key violation
const CHECK = "23514"; // check constraint violation
const DUPLICATE = "23505";
const NO_INVITE = "P0002";
const LIMIT = "54000";
const code = (e: { code?: string } | null | undefined) => e?.code;
const rows = (r: { data: unknown[] | null }) => r.data?.length ?? 0;
const detail = (v: unknown) => JSON.stringify(v)?.slice(0, 160);
/** A joined profile name, whether the client hands the embed back as one object or a list of one. */
const hasName = (row: unknown) => {
  const joined = (row as { profiles?: unknown }).profiles;
  const one = Array.isArray(joined) ? joined[0] : joined;
  return !!(one as { display_name?: string } | null | undefined)?.display_name;
};

async function signIn(email: string, password: string) {
  const c = createClient(url, pub, opts);
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return c as SupabaseClient;
}

async function main() {
  const stamp = Date.now();
  const pw = `Test-${Math.random().toString(36).slice(2)}-9`;
  const made: { id: string; email: string }[] = [];
  const person = async (name: string) => {
    const email = `${name}+${stamp}@headway.test`;
    const r = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: { display_name: `Test ${name}` } });
    if (r.error || !r.data.user) throw new Error(`create ${name}: ${r.error?.message}`);
    made.push({ id: r.data.user.id, email });
    return { id: r.data.user.id, db: await signIn(email, pw) };
  };
  const workspaces: string[] = [];

  try {
    const o = await person("owner");
    const ad = await person("admin");
    const me = await person("member");
    const vi = await person("viewer");
    const bo = await person("boss-of-b");
    const out = await person("outsider");
    const nobody = createClient(url, pub, opts) as SupabaseClient;
    const roleOf: Record<Role, { id: string; db: SupabaseClient }> = { owner: o, admin: ad, member: me, viewer: vi };
    const ROLE_LIST: Role[] = ["owner", "admin", "member", "viewer"];

    // ── making a workspace, and joining it by invite
    const A = (await o.db.rpc("create_workspace", { p_name: "Workspace A", p_slug: `a-${stamp}` })).data as string;
    workspaces.push(A);
    check("a signed-in person can create a workspace and becomes its owner", !!A && (await admin.from("members").select("role").eq("workspace_id", A).eq("user_id", o.id).single()).data?.role === "owner");
    const B = (await bo.db.rpc("create_workspace", { p_name: "Workspace B", p_slug: `b-${stamp}` })).data as string;
    workspaces.push(B);

    const badSlug = await o.db.rpc("create_workspace", { p_name: "Bad", p_slug: "Bad Slug!" });
    check("a malformed slug is refused by a check constraint", code(badSlug.error) === CHECK, detail(badSlug.error));
    const dupSlug = await out.db.rpc("create_workspace", { p_name: "Copycat", p_slug: `a-${stamp}` });
    check("a taken slug is refused as a duplicate", code(dupSlug.error) === DUPLICATE, detail(dupSlug.error));
    const anonCreate = await nobody.rpc("create_workspace", { p_name: "Ghost", p_slug: `ghost-${stamp}` });
    check("nobody can create a workspace without signing in", code(anonCreate.error) === DENIED, detail(anonCreate.error));

    const join = async (who: { db: SupabaseClient }, role: string, ws = A) => {
      const inv = await o.db.from("invites").insert({ workspace_id: ws, role }).select("code").single();
      const r = await who.db.rpc("accept_invite", { p_code: inv.data?.code });
      return { invite: inv, result: r };
    };
    for (const [who, role] of [[ad, "admin"], [me, "member"], [vi, "viewer"]] as const) {
      const { result } = await join(who, role);
      const stored = (await admin.from("members").select("role").eq("workspace_id", A).eq("user_id", who.id).single()).data?.role;
      check(`an invite as ${role} makes the person a ${role}`, result.data === A && stored === role, detail(result.error ?? stored));
    }

    // ── invites
    const toOwner = await o.db.from("invites").insert({ workspace_id: A, role: "owner" });
    check("an invite can never grant ownership", code(toOwner.error) === CHECK, detail(toOwner.error));
    const farOff = await o.db.from("invites").insert({ workspace_id: A, role: "member", expires_at: new Date(Date.now() + 60 * 86_400_000).toISOString() });
    check("an invite cannot be made to last more than 30 days", code(farOff.error) === CHECK, detail(farOff.error));
    const noUses = await o.db.from("invites").insert({ workspace_id: A, role: "member", max_uses: 0 });
    check("an invite must allow at least one use", code(noUses.error) === CHECK, detail(noUses.error));

    const spare = await o.db.from("invites").insert({ workspace_id: A, role: "viewer", max_uses: 3 }).select("id, code").single();
    check("an invite code is long and unguessable", /^[0-9a-f]{32}$/.test(spare.data?.code ?? ""), detail(spare.data));
    await out.db.rpc("accept_invite", { p_code: spare.data?.code });
    await out.db.rpc("accept_invite", { p_code: spare.data?.code });
    const used = (await admin.from("invites").select("uses").eq("id", spare.data?.id).single()).data?.uses;
    check("joining twice with one invite uses it once", used === 1, `uses ${used}`);
    await out.db.from("members").delete().eq("workspace_id", A).eq("user_id", out.id);

    const expired = await o.db.from("invites").insert({ workspace_id: A, role: "member" }).select("id, code").single();
    await admin.from("invites").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", expired.data?.id);
    const useExpired = await out.db.rpc("accept_invite", { p_code: expired.data?.code });
    check("an expired invite cannot be used", code(useExpired.error) === NO_INVITE, detail(useExpired.error));
    const revoked = await o.db.from("invites").insert({ workspace_id: A, role: "member" }).select("id, code").single();
    await o.db.from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", revoked.data?.id);
    const useRevoked = await out.db.rpc("accept_invite", { p_code: revoked.data?.code });
    check("a revoked invite cannot be used", code(useRevoked.error) === NO_INVITE, detail(useRevoked.error));
    const single = await o.db.from("invites").insert({ workspace_id: A, role: "member", max_uses: 1 }).select("code").single();
    await out.db.rpc("accept_invite", { p_code: single.data?.code });
    await out.db.from("members").delete().eq("workspace_id", A).eq("user_id", out.id);
    const reuse = await out.db.rpc("accept_invite", { p_code: single.data?.code });
    check("a spent invite cannot be used again", code(reuse.error) === NO_INVITE, detail(reuse.error));
    const guess = await out.db.rpc("accept_invite", { p_code: "0".repeat(32) });
    check("a made-up code fails with the same message as a bad real one", code(guess.error) === NO_INVITE && guess.error?.message === useExpired.error?.message, detail(guess.error));
    const anonJoin = await nobody.rpc("accept_invite", { p_code: single.data?.code });
    check("nobody can accept an invite without signing in", code(anonJoin.error) === DENIED, detail(anonJoin.error));
    check("a member cannot read the invites", rows(await me.db.from("invites").select("id").eq("workspace_id", A)) === 0);
    check("an outsider cannot read the invites", rows(await out.db.from("invites").select("id").eq("workspace_id", A)) === 0);
    check("an admin can read the invites", rows(await ad.db.from("invites").select("id").eq("workspace_id", A)) > 0);

    // ── fixtures
    const PA = (await o.db.from("projects").insert({ workspace_id: A, name: "Alpha", code: "ALP", line: 5 }).select("id").single()).data?.id as string;
    const PB = (await bo.db.from("projects").insert({ workspace_id: B, name: "Beta", code: "BET", line: 1 }).select("id").single()).data?.id as string;
    const firstKey = orderBetween(null, null);
    const TA = (await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Alpha one", position: firstKey }).select("id").single()).data?.id as string;
    const TB = (await bo.db.from("tasks").insert({ workspace_id: B, project_id: PB, title: "Beta one", position: firstKey }).select("id").single()).data?.id as string;
    const LB = (await bo.db.from("labels").insert({ workspace_id: B, name: "b-label", line: 2 }).select("id").single()).data?.id as string;
    await bo.db.from("comments").insert({ workspace_id: B, task_id: TB, body: "private to B" });

    // ── every role, every action, against the table the interface uses
    const verdict = async (role: Role, action: Action): Promise<boolean> => {
      const db = roleOf[role].db;
      const tag = `${role}-${action}-${Math.random().toString(36).slice(2, 5)}`;
      switch (action) {
        case "createProject": {
          const code4 = { owner: "OWN", admin: "ADM", member: "MEM", viewer: "VWR" }[role];
          return !(await db.from("projects").insert({ workspace_id: A, name: `P ${tag}`, code: code4, line: 2 })).error;
        }
        case "editProject":
          return rows(await db.from("projects").update({ description: `by ${role}` }).eq("id", PA).select("id")) === 1;
        case "deleteProject": {
          const t = (await o.db.from("projects").insert({ workspace_id: A, name: `Gone ${tag}`, code: ["DAA", "DBB", "DCC", "DDD"][ROLE_LIST.indexOf(role)], line: 3 }).select("id").single()).data?.id;
          const gone = rows(await db.from("projects").delete().eq("id", t).select("id")) === 1;
          if (!gone) await o.db.from("projects").delete().eq("id", t);
          return gone;
        }
        case "createTask":
          return !(await db.from("tasks").insert({ workspace_id: A, project_id: PA, title: `T ${tag}`, position: orderBetween(firstKey, null) })).error;
        case "editTask":
          return rows(await db.from("tasks").update({ title: `Edited by ${role}` }).eq("id", TA).select("id")) === 1;
        case "deleteAnyTask": {
          const t = (await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: `Not yours ${tag}`, position: orderBetween(firstKey, null) }).select("id").single()).data?.id;
          const gone = rows(await db.from("tasks").delete().eq("id", t).select("id")) === 1;
          if (!gone) await o.db.from("tasks").delete().eq("id", t);
          return gone;
        }
        case "deleteOwnTask": {
          const made = await db.from("tasks").insert({ workspace_id: A, project_id: PA, title: `Mine ${tag}`, position: orderBetween(firstKey, null) }).select("id").single();
          if (!made.data) return false; // someone who cannot create a task has none of their own to delete
          return rows(await db.from("tasks").delete().eq("id", made.data.id).select("id")) === 1;
        }
        case "comment":
          return !(await db.from("comments").insert({ workspace_id: A, task_id: TA, body: `hi from ${role}` })).error;
        case "createLabel":
          return !(await db.from("labels").insert({ workspace_id: A, name: `label ${tag}`, line: 4 })).error;
        case "createInvite": {
          const r = await db.from("invites").insert({ workspace_id: A, role: "viewer" });
          return !r.error;
        }
        case "renameWorkspace":
          return rows(await db.from("workspaces").update({ name: `Workspace A (${role})` }).eq("id", A).select("id")) === 1;
        case "deleteWorkspace": {
          if (role === "owner") {
            const t = (await o.db.rpc("create_workspace", { p_name: "Doomed", p_slug: `doomed-${stamp}` })).data as string;
            workspaces.push(t);
            return rows(await o.db.from("workspaces").delete().eq("id", t).select("id")) === 1;
          }
          return rows(await db.from("workspaces").delete().eq("id", A).select("id")) === 1;
        }
        case "changeRole": {
          const r = rows(await db.from("members").update({ role: "viewer" }).eq("workspace_id", A).eq("user_id", me.id).select("user_id")) === 1;
          if (r) await o.db.from("members").update({ role: "member" }).eq("workspace_id", A).eq("user_id", me.id);
          return r;
        }
      }
    };
    for (const action of ACTIONS) {
      for (const role of ROLE_LIST) {
        const got = await verdict(role, action);
        check(`${role} ${got === can(role, action) ? "" : "(MISMATCH) "}${can(role, action) ? "may" : "may not"} ${action}, as the interface's table says`, got === can(role, action), `database said ${got}`);
      }
    }
    check("the workspace and its data survive all of that for a viewer to still read", rows(await vi.db.from("tasks").select("id").eq("project_id", PA)) > 0);

    // ── removing people
    const W = (await o.db.rpc("create_workspace", { p_name: "Removals", p_slug: `rm-${stamp}` })).data as string;
    workspaces.push(W);
    for (const [who, role] of [[ad, "admin"], [me, "member"], [vi, "viewer"]] as const) await join(who, role, W);
    const gone = async (actor: { db: SupabaseClient }, target: { id: string }) => rows(await actor.db.from("members").delete().eq("workspace_id", W).eq("user_id", target.id).select("user_id")) === 1;
    check("an admin cannot remove the owner", (await gone(ad, o)) === canRemove("admin", "owner", false));
    check("a member cannot remove a viewer", (await gone(me, vi)) === canRemove("member", "viewer", false));
    check("an admin can remove a viewer", (await gone(ad, vi)) === canRemove("admin", "viewer", false));
    check("a member can leave on their own", (await gone(me, me)) === canRemove("member", "member", true));
    check("an owner can remove an admin", (await gone(o, ad)) === canRemove("owner", "admin", false));

    // ── the last owner
    const L = (await o.db.rpc("create_workspace", { p_name: "Last owner", p_slug: `last-${stamp}` })).data as string;
    workspaces.push(L);
    const inv = await o.db.from("invites").insert({ workspace_id: L, role: "member" }).select("code").single();
    await me.db.rpc("accept_invite", { p_code: inv.data?.code });
    const leave = await o.db.from("members").delete().eq("workspace_id", L).eq("user_id", o.id);
    check("the only owner cannot leave", code(leave.error) === CHECK, detail(leave.error));
    const demote = await o.db.from("members").update({ role: "admin" }).eq("workspace_id", L).eq("user_id", o.id);
    check("the only owner cannot demote themselves", code(demote.error) === CHECK, detail(demote.error));
    await o.db.from("members").update({ role: "owner" }).eq("workspace_id", L).eq("user_id", me.id);
    const leaveNow = await o.db.from("members").delete().eq("workspace_id", L).eq("user_id", o.id);
    check("once someone else is an owner, the first can leave", !leaveNow.error, detail(leaveNow.error));

    // ── what happens to a person's work when they leave
    const R = (await o.db.rpc("create_workspace", { p_name: "Leavers", p_slug: `leave-${stamp}` })).data as string;
    workspaces.push(R);
    const ri = await o.db.from("invites").insert({ workspace_id: R, role: "member" }).select("code").single();
    await me.db.rpc("accept_invite", { p_code: ri.data?.code });
    const RP = (await o.db.from("projects").insert({ workspace_id: R, name: "Rp", code: "RPP", line: 6 }).select("id").single()).data?.id;
    const RT = (await o.db.from("tasks").insert({ workspace_id: R, project_id: RP, title: "Was theirs", assignee_id: me.id, position: firstKey }).select("id").single()).data?.id;
    await me.db.from("comments").insert({ workspace_id: R, task_id: RT, body: "I wrote this" });
    await o.db.from("members").delete().eq("workspace_id", R).eq("user_id", me.id);
    const orphan = (await admin.from("tasks").select("id, assignee_id").eq("id", RT).single()).data;
    const note = (await admin.from("comments").select("id, author_id").eq("task_id", RT).single()).data;
    check("when a person leaves, their tasks stay and become unassigned", orphan?.id === RT && orphan?.assignee_id === null, detail(orphan));
    check("when a person leaves, their comments stay and lose their author", !!note && note.author_id === null, detail(note));

    // ── the other workspace, and the outsider, see nothing of A
    for (const table of ["members", "invites", "projects", "tasks", "labels", "task_labels", "comments", "activity"] as const) {
      const r = await bo.db.from(table).select("*").eq("workspace_id", A);
      check(`B's owner reads none of A's ${table}`, !r.error && rows(r) === 0, detail(r.error ?? r.data));
      const r2 = await out.db.from(table).select("*").eq("workspace_id", A);
      check(`an outsider reads none of A's ${table}`, !r2.error && rows(r2) === 0, detail(r2.error ?? r2.data));
    }
    check("B's owner cannot read workspace A itself", rows(await bo.db.from("workspaces").select("id").eq("id", A)) === 0);
    const intrude = await bo.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Intruder", position: firstKey });
    check("B's owner cannot add a task to A", code(intrude.error) === DENIED, detail(intrude.error));
    check("B's owner cannot edit A's task", rows(await bo.db.from("tasks").update({ title: "Hijacked" }).eq("id", TA).select("id")) === 0);
    check("B's owner cannot delete A's task", rows(await bo.db.from("tasks").delete().eq("id", TA).select("id")) === 0);
    check("A's owner cannot read B's tasks", rows(await o.db.from("tasks").select("id").eq("id", TB)) === 0);
    check("a person reads their own profile", rows(await bo.db.from("profiles").select("id").eq("id", bo.id)) === 1);
    check("a person reads teammates' profiles", rows(await o.db.from("profiles").select("id").in("id", [ad.id, me.id, vi.id])) === 3);
    check("a person cannot read the profile of someone they share no workspace with", rows(await bo.db.from("profiles").select("id").eq("id", o.id)) === 0);
    check("a person cannot edit someone else's profile", rows(await o.db.from("profiles").update({ display_name: "Hacked" }).eq("id", ad.id).select("id")) === 0);

    // ── structure: the database refuses crossed wires even from someone with write access
    const crossProject = await o.db.from("tasks").insert({ workspace_id: A, project_id: PB, title: "Wrong project", position: firstKey });
    check("a task cannot point at another workspace's project", code(crossProject.error) === FK, detail(crossProject.error));
    const crossAssignee = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Wrong assignee", assignee_id: bo.id, position: firstKey });
    check("a task cannot be assigned to someone outside its workspace", code(crossAssignee.error) === FK, detail(crossAssignee.error));
    const reassign = await o.db.from("tasks").update({ assignee_id: bo.id }).eq("id", TA);
    check("an existing task cannot be reassigned to an outsider either", code(reassign.error) === FK, detail(reassign.error));
    const crossLabel = await o.db.from("task_labels").insert({ task_id: TA, label_id: LB, workspace_id: A });
    check("a task cannot carry another workspace's label", code(crossLabel.error) === FK, detail(crossLabel.error));
    const crossComment = await o.db.from("comments").insert({ workspace_id: A, task_id: TB, body: "smuggled" });
    check("a comment cannot be put on another workspace's task", code(crossComment.error) === FK, detail(crossComment.error));
    const intoB = await o.db.from("comments").insert({ workspace_id: B, task_id: TB, body: "from outside" });
    check("nobody can comment in a workspace they are not in", code(intoB.error) === DENIED, detail(intoB.error));

    // ── columns nobody may write
    const noWrite: [string, PromiseLike<{ error: { code?: string } | null }>][] = [
      ["a task's number", o.db.from("tasks").update({ number: 99 } as never).eq("id", TA)],
      ["a task's workspace", o.db.from("tasks").update({ workspace_id: B } as never).eq("id", TA)],
      ["a task's project", o.db.from("tasks").update({ project_id: PB } as never).eq("id", TA)],
      ["who created a task", o.db.from("tasks").update({ created_by: bo.id } as never).eq("id", TA)],
      ["a task's completion time", o.db.from("tasks").update({ completed_at: new Date().toISOString() } as never).eq("id", TA)],
      ["a task number on insert", o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "x", position: firstKey, number: 500 } as never)],
      ["a project's next number", o.db.from("projects").update({ next_number: 1 } as never).eq("id", PA)],
      ["a project's code", o.db.from("projects").update({ code: "HAX" } as never).eq("id", PA)],
      ["a workspace's slug", o.db.from("workspaces").update({ slug: "stolen-name" } as never).eq("id", A)],
      ["an invite's code", o.db.from("invites").update({ code: "mine" } as never).eq("id", spare.data?.id)],
      ["an invite's use count", o.db.from("invites").update({ uses: 0 } as never).eq("id", spare.data?.id)],
      ["a member's identity", o.db.from("members").update({ user_id: bo.id } as never).eq("workspace_id", A).eq("user_id", me.id)],
      ["a comment's author", me.db.from("comments").update({ author_id: o.id } as never).eq("task_id", TA)],
    ];
    for (const [what, attempt] of noWrite) {
      const r = await attempt;
      check(`nobody can write ${what}`, code(r.error) === DENIED, detail(r.error));
    }
    const addMember = await o.db.from("members").insert({ workspace_id: B, user_id: o.id, role: "owner" } as never);
    check("nobody can add themselves to a workspace directly", code(addMember.error) === DENIED, detail(addMember.error));
    const forgeProfile = await o.db.from("profiles").insert({ id: bo.id, display_name: "Fake" } as never);
    check("nobody can create a profile", code(forgeProfile.error) === DENIED, detail(forgeProfile.error));
    const forgeAuthor = await me.db.from("comments").insert({ workspace_id: A, task_id: TA, body: "as the owner", author_id: o.id } as never);
    check("nobody can post a comment in someone else's name", code(forgeAuthor.error) === DENIED, detail(forgeAuthor.error));
    const forgeActivity = await o.db.from("activity").insert({ workspace_id: A, kind: "task.created", data: {} } as never);
    check("nobody can write to the activity feed", code(forgeActivity.error) === DENIED, detail(forgeActivity.error));
    const editActivity = await o.db.from("activity").update({ data: { forged: true } } as never).eq("workspace_id", A);
    check("nobody can edit the activity feed", code(editActivity.error) === DENIED, detail(editActivity.error));
    const eraseActivity = await o.db.from("activity").delete().eq("workspace_id", A);
    check("nobody can erase the activity feed", code(eraseActivity.error) === DENIED, detail(eraseActivity.error));

    // ── values the database insists on
    const badKey = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Bad key", position: "a-b" });
    check("a task position must be letters and digits", code(badKey.error) === CHECK, detail(badKey.error));
    const longKey = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Long key", position: `a${"1".repeat(70)}` });
    check("a task position cannot run past 64 characters", code(longKey.error) === CHECK, detail(longKey.error));
    const digitFirst = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "Digit key", position: "5abc" });
    check("a task position must start with a letter", code(digitFirst.error) === CHECK, detail(digitFirst.error));
    const emptyTitle = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "   ", position: firstKey });
    check("a task needs a title", code(emptyTitle.error) === CHECK, detail(emptyTitle.error));
    const badStatus = await o.db.from("tasks").insert({ workspace_id: A, project_id: PA, title: "x", status: "finished", position: firstKey });
    check("a task status must be one of the six", code(badStatus.error) === CHECK, detail(badStatus.error));
    const badLine = await o.db.from("projects").insert({ workspace_id: A, name: "Odd", code: "ODD", line: 9 });
    check("a project's line must be one of the eight", code(badLine.error) === CHECK, detail(badLine.error));
    const badCode = await o.db.from("projects").insert({ workspace_id: A, name: "Odd", code: "od1", line: 2 });
    check("a project code must be two to five capital letters", code(badCode.error) === CHECK, detail(badCode.error));
    const dupCode = await o.db.from("projects").insert({ workspace_id: A, name: "Again", code: "ALP", line: 2 });
    check("a project code is unique within its workspace", code(dupCode.error) === DUPLICATE, detail(dupCode.error));
    const sameCodeElsewhere = await bo.db.from("projects").insert({ workspace_id: B, name: "Alpha too", code: "ALP", line: 2 });
    check("but another workspace may use the same code", !sameCodeElsewhere.error, detail(sameCodeElsewhere.error));

    // ── what the triggers do
    const NP = (await o.db.from("projects").insert({ workspace_id: A, name: "Numbers", code: "NUM", line: 7 }).select("id").single()).data?.id as string;
    const burst = await Promise.all(Array.from({ length: 12 }, (_, i) => me.db.from("tasks").insert({ workspace_id: A, project_id: NP, title: `Burst ${i}`, position: orderBetween(firstKey, null) }).select("number").single()));
    const numbers = burst.map((r) => r.data?.number as number).sort((x, y) => x - y);
    check("twelve tasks created at once get the numbers 1 to 12, none repeated, none skipped", JSON.stringify(numbers) === JSON.stringify(Array.from({ length: 12 }, (_, i) => i + 1)), detail(numbers));

    const T1 = (await me.db.from("tasks").insert({ workspace_id: A, project_id: NP, title: "Lifecycle", position: firstKey }).select("id, updated_at").single()).data!;
    const done = (await me.db.from("tasks").update({ status: "done" }).eq("id", T1.id).select("completed_at, updated_at").single()).data;
    check("finishing a task stamps when", !!done?.completed_at, detail(done));
    check("editing a task moves its updated time", !!done && done.updated_at > T1.updated_at, detail([T1.updated_at, done?.updated_at]));
    const reopened = (await me.db.from("tasks").update({ status: "doing" }).eq("id", T1.id).select("completed_at").single()).data;
    check("reopening a task clears when it was finished", reopened?.completed_at === null, detail(reopened));

    const feed = (await admin.from("activity").select("kind, actor_id, data").eq("task_id", T1.id).order("id")).data ?? [];
    check("creating a task is logged, with the person who did it", feed[0]?.kind === "task.created" && feed[0].actor_id === me.id, detail(feed[0]));
    check("moving a task is logged with where it came from and went to", feed.some((f) => f.kind === "task.status" && f.data?.from === "todo" && f.data?.to === "done"), detail(feed));
    await me.db.from("tasks").update({ priority: "high", due_on: "2030-01-01", title: "Lifecycle, renamed" }).eq("id", T1.id);
    const more = ((await admin.from("activity").select("kind").eq("task_id", T1.id)).data ?? []).map((f) => f.kind);
    check("priority, due date and title changes are logged too", ["task.priority", "task.due", "task.title"].every((k) => more.includes(k)), detail(more));
    const quiet = await me.db.from("tasks").update({ position: orderBetween(firstKey, null) }).eq("id", T1.id);
    const afterMove = ((await admin.from("activity").select("id").eq("task_id", T1.id)).data ?? []).length;
    check("reordering a task within its column is not logged as news", !quiet.error && afterMove === more.length, `${afterMove} vs ${more.length}`);
    check("a viewer can read the activity feed", rows(await vi.db.from("activity").select("id").eq("workspace_id", A)) > 0);

    const note1 = (await me.db.from("comments").insert({ workspace_id: A, task_id: T1.id, body: "first thought" }).select("id, edited_at").single()).data!;
    check("a new comment has not been edited", note1.edited_at === null);
    const edited = (await me.db.from("comments").update({ body: "second thought" }).eq("id", note1.id).select("edited_at").single()).data;
    check("editing a comment stamps when", !!edited?.edited_at, detail(edited));
    check("someone else cannot edit it", rows(await o.db.from("comments").update({ body: "rewritten" }).eq("id", note1.id).select("id")) === 0);
    check("an admin can delete someone else's comment", rows(await ad.db.from("comments").delete().eq("id", note1.id).select("id")) === 1);

    // ── counts and names: what the shell reads
    const counts = await o.db.rpc("project_counts", { p_workspace: A });
    const counted = ((counts.data ?? []) as { project_id: string; total: number | string }[]).filter((r) => r.project_id === PA).reduce((n, r) => n + Number(r.total), 0);
    const real = (await admin.from("tasks").select("id", { count: "exact", head: true }).eq("project_id", PA)).count;
    check("project counts add up to the tasks a project really has", counted === real && counted > 0, `${counted} vs ${real}`);
    const spyCounts = await bo.db.rpc("project_counts", { p_workspace: A });
    check("another workspace's owner counts nothing in A", !spyCounts.error && (spyCounts.data ?? []).length === 0, detail(spyCounts.error ?? spyCounts.data));
    const strangerCounts = await out.db.rpc("project_counts", { p_workspace: A });
    check("an outsider counts nothing in A", !strangerCounts.error && (strangerCounts.data ?? []).length === 0);
    const anonCounts = await nobody.rpc("project_counts", { p_workspace: A });
    check("nobody can ask for counts without signing in", code(anonCounts.error) === DENIED, detail(anonCounts.error));
    const roster = await vi.db.from("members").select("user_id, profiles(display_name)").eq("workspace_id", A);
    check("a viewer reads the team with each person's name", rows(roster) === 4 && (roster.data ?? []).every(hasName), detail(roster.data));
    const feedNames = await me.db.from("activity").select("id, profiles(display_name)").eq("workspace_id", A).not("actor_id", "is", null).limit(5);
    check("the activity feed names who did each thing", rows(feedNames) > 0 && (feedNames.data ?? []).every(hasName), detail(feedNames.data));
    const peek = await bo.db.from("members").select("user_id, profiles(display_name)").eq("workspace_id", B);
    check("joining names to people never shows a name outside the workspace (B sees only B's own)", rows(peek) === 1 && (peek.data as { user_id: string }[])[0].user_id === bo.id, detail(peek.data));

    // ── nobody at all
    for (const table of ["profiles", "workspaces", "members", "invites", "projects", "tasks", "labels", "task_labels", "comments", "activity"] as const) {
      const r = await nobody.from(table).select("*").limit(1);
      check(`nobody can read ${table}`, code(r.error) === DENIED, detail(r.error ?? r.data));
    }

    // ── limits
    const hoarder = await person("hoarder");
    let last: { error: { code?: string } | null } = { error: null };
    for (let i = 0; i < 6; i++) {
      const r = await hoarder.db.rpc("create_workspace", { p_name: `Hoard ${i}`, p_slug: `hoard-${stamp}-${i}` });
      if (r.data) workspaces.push(r.data as string);
      last = r;
    }
    check("a person cannot own more than five workspaces", code(last.error) === LIMIT, detail(last.error));

    // ── deleting a workspace takes everything with it
    const D = (await o.db.rpc("create_workspace", { p_name: "Cascade", p_slug: `cascade-${stamp}` })).data as string;
    const DP = (await o.db.from("projects").insert({ workspace_id: D, name: "Dp", code: "DPP", line: 2 }).select("id").single()).data?.id;
    const DT = (await o.db.from("tasks").insert({ workspace_id: D, project_id: DP, title: "Dt", assignee_id: o.id, position: firstKey }).select("id").single()).data?.id;
    await o.db.from("comments").insert({ workspace_id: D, task_id: DT, body: "c" });
    const wipe = await o.db.from("workspaces").delete().eq("id", D);
    check("a workspace with assigned tasks can be deleted without error", !wipe.error, detail(wipe.error));
    const left = await Promise.all((["projects", "tasks", "comments", "activity", "members"] as const).map(async (t) => (await admin.from(t).select("*", { count: "exact", head: true }).eq("workspace_id", D)).count));
    check("deleting a workspace removes its projects, tasks, comments, activity and members", left.every((n) => n === 0), detail(left));
  } finally {
    for (const w of workspaces) await admin.from("workspaces").delete().eq("id", w);
    for (const m of made) await admin.auth.admin.deleteUser(m.id);
  }

  console.log(`\n${failed ? `${failed} FAILED, ` : "All "}${passed} checks passed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
