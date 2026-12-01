/**
 * Builds the demo workspace: a team with four different roles, four projects (one per line colour), and a
 * few dozen tasks with comments. Everything is written through each person's own session, not the service
 * key, so it goes through the same security rules as real use and the activity feed has real actors.
 * Idempotent: it removes the demo workspace and rebuilds it. Usage: pnpm db:seed
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { orderRun } from "../src/lib/order";
import { SAMPLE_LINES } from "../src/lib/sample";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const password = process.env.DEMO_PASSWORD!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, opts);

const SLUG = "northwind";
type Person = { email: string; name: string; role: "owner" | "admin" | "member" | "viewer" };
const PEOPLE: Person[] = [
  { email: "demo@headway.dev", name: "Ada Okafor", role: "owner" },
  { email: "kemi@headway.dev", name: "Kemi Tola", role: "admin" },
  { email: "dayo@headway.dev", name: "Dayo Lawal", role: "member" },
  { email: "mara@headway.dev", name: "Mara Pike", role: "member" },
  { email: "sam@headway.dev", name: "Sam Reyes", role: "viewer" },
];

function ok<T>(label: string, r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`${label}: ${r.error.message}`);
  return r.data;
}
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

async function person(p: Person) {
  const found = (await admin.auth.admin.listUsers({ perPage: 200 })).data.users.find((u) => u.email === p.email);
  let id = found?.id;
  if (!found) {
    const created = await admin.auth.admin.createUser({ email: p.email, password, email_confirm: true, user_metadata: { display_name: p.name } });
    if (created.error || !created.data.user) throw new Error(`create user ${p.email}: ${created.error?.message}`);
    id = created.data.user.id;
  } else await admin.auth.admin.updateUserById(found.id, { password, email_confirm: true, user_metadata: { display_name: p.name } });
  await admin.from("profiles").update({ display_name: p.name }).eq("id", id!);
  const client = createClient(url, pub, opts);
  const signed = await client.auth.signInWithPassword({ email: p.email, password });
  if (signed.error) throw new Error(`sign in ${p.email}: ${signed.error.message}`);
  return { ...p, id: id!, db: client as SupabaseClient };
}

type Spec = { title: string; status: string; priority: string; who: number | null; due: number | null; description?: string };
const PLAN: Record<string, Spec[]> = {
  SPR: [
    { title: "Freeze the scope", status: "done", priority: "high", who: 0, due: -9 },
    { title: "Migrate the settings page", status: "done", priority: "medium", who: 1, due: -6 },
    { title: "Cut over search to the new index", status: "doing", priority: "urgent", who: 0, due: 1, description: "Swap the read path first, then the writers. Keep the old index warm for a week." },
    { title: "Write release notes", status: "doing", priority: "low", who: 3, due: 2 },
    { title: "Review the checkout copy", status: "review", priority: "medium", who: 1, due: 0 },
    { title: "Load test the export job", status: "todo", priority: "high", who: 2, due: 5 },
    { title: "Train support on the new flow", status: "todo", priority: "medium", who: null, due: 7 },
    { title: "Plan the staged rollout", status: "backlog", priority: "none", who: null, due: null },
    { title: "Retire the legacy importer", status: "backlog", priority: "low", who: null, due: null },
  ],
  BIL: [
    { title: "Audit the invoice schema", status: "done", priority: "high", who: 2, due: -12 },
    { title: "Move proration to the ledger", status: "done", priority: "high", who: 2, due: -7 },
    { title: "Backfill 2025 invoices", status: "doing", priority: "urgent", who: 3, due: -1, description: "Run in batches of 500. Pause if the replica lags past 30 seconds." },
    { title: "Dual-run both engines", status: "todo", priority: "high", who: 2, due: 6 },
    { title: "Credit note edge cases", status: "review", priority: "medium", who: 1, due: 3 },
    { title: "Switch off the old engine", status: "backlog", priority: "medium", who: null, due: null },
    { title: "Tax rounding on partial refunds", status: "todo", priority: "low", who: 3, due: 9 },
  ],
  MOB: [
    { title: "Cut sign-up to three screens", status: "done", priority: "high", who: 3, due: -10 },
    { title: "Permission prompts, reworded", status: "review", priority: "medium", who: 1, due: 1 },
    { title: "First-run checklist", status: "doing", priority: "medium", who: 3, due: 4 },
    { title: "Localise to five languages", status: "todo", priority: "low", who: null, due: 12 },
    { title: "Offline banner", status: "todo", priority: "medium", who: 2, due: 8 },
    { title: "Retire the tutorial carousel", status: "dropped", priority: "none", who: null, due: null },
  ],
  DOC: [
    { title: "Inventory every page", status: "done", priority: "medium", who: 1, due: -14 },
    { title: "Rewrite the quickstart", status: "doing", priority: "high", who: 0, due: 3 },
    { title: "Add a search that works", status: "todo", priority: "medium", who: 2, due: 10 },
    { title: "Retire the old wiki", status: "backlog", priority: "low", who: null, due: null },
    { title: "Record the API walkthrough", status: "todo", priority: "low", who: 3, due: 14 },
  ],
};

const COMMENTS: Record<string, [number, string][]> = {
  "SPR-3": [
    [0, "Writers are next. I want the old index warm for a week before we drop it."],
    [1, "Agreed. Can we watch p95 on search for the first day before moving on?"],
    [2, "I can pair on the read path tomorrow morning."],
  ],
  "BIL-7": [
    [3, "Batch 1 through 14 are done. Replica lag stayed under 12 seconds."],
    [0, "Great. Keep going, but stop if it passes 30."],
  ],
  "SPR-5": [[1, "Two lines still read as legal copy. Sending suggestions."]],
};

async function main() {
  // 1. start clean: the demo workspace goes (everything in it goes with it), the people stay
  ok("wipe workspace", await admin.from("workspaces").delete().eq("slug", SLUG));

  // 2. people, each signed in as themselves
  const team = [];
  for (const p of PEOPLE) team.push(await person(p));
  const [ada, ...others] = team;

  // 3. the workspace, then everyone joins by invite, exactly as a real teammate would
  const workspaceId = ok("create workspace", await ada.db.rpc("create_workspace", { p_name: "Northwind Product", p_slug: SLUG })) as string;
  for (const m of others) {
    const invite = ok("invite", await ada.db.from("invites").insert({ workspace_id: workspaceId, role: m.role as "admin", max_uses: 1 } as never).select("code").single()) as { code: string };
    ok(`join ${m.name}`, await m.db.rpc("accept_invite", { p_code: invite.code }));
  }

  // 4. labels
  const labelNames: [string, number][] = [["bug", 1], ["design", 7], ["research", 4], ["infra", 6]];
  const labels = ok("labels", await ada.db.from("labels").insert(labelNames.map(([name, line]) => ({ workspace_id: workspaceId, name, line }))).select("id, name")) as { id: string; name: string }[];

  // 5. projects and tasks, written by the people who own them
  let taskCount = 0;
  const keyed = new Map<string, { id: string; project: string }>();
  for (const line of SAMPLE_LINES) {
    const project = ok("project", await ada.db.from("projects").insert({ workspace_id: workspaceId, name: line.name, code: line.code, line: line.line, description: `${line.name}: the work, laid out as a line.` }).select("id, code").single()) as { id: string; code: string };
    const specs = PLAN[line.code];
    // one ordered run of keys per column, so each column keeps the order its tasks are listed in
    const keys = new Map<string, string[]>();
    for (const status of new Set(specs.map((s) => s.status))) keys.set(status, orderRun(specs.filter((s) => s.status === status).length));
    for (const spec of specs) {
      const author = team[spec.who ?? 0].role === "viewer" ? ada : team[spec.who ?? 0];
      const position = keys.get(spec.status)!.shift()!;
      const created = ok("task", await author.db.from("tasks").insert({
        workspace_id: workspaceId, project_id: project.id, title: spec.title, description: spec.description ?? "", status: spec.status, priority: spec.priority,
        assignee_id: spec.who === null ? null : team[spec.who].id, due_on: spec.due === null ? null : day(spec.due), position,
      }).select("id, number").single()) as { id: string; number: number };
      keyed.set(`${project.code}-${created.number}`, { id: created.id, project: project.id });
      taskCount++;
    }
  }

  // 6. labels on a few tasks, and the comments
  const label = (name: string) => labels.find((l) => l.name === name)!.id;
  for (const [key, name] of [["BIL-3", "bug"], ["SPR-3", "infra"], ["MOB-2", "design"], ["DOC-2", "research"], ["BIL-7", "infra"]] as const) {
    const t = keyed.get(key);
    if (t) ok("label task", await ada.db.from("task_labels").insert({ task_id: t.id, label_id: label(name), workspace_id: workspaceId }));
  }
  let commentCount = 0;
  for (const [key, thread] of Object.entries(COMMENTS)) {
    const t = keyed.get(key)!;
    for (const [who, body] of thread) {
      const author = team[who].role === "viewer" ? ada : team[who];
      ok("comment", await author.db.from("comments").insert({ workspace_id: workspaceId, task_id: t.id, body }).select("id").single());
      commentCount++;
    }
  }

  const activity = (await admin.from("activity").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId)).count;
  console.log(`seeded ${PEOPLE.length} people, 4 projects, ${taskCount} tasks, ${commentCount} comments, ${activity} activity entries in "${SLUG}"`);
  console.log(`sign in as ${PEOPLE[0].email} (owner), ${PEOPLE[1].email} (admin), ${PEOPLE[2].email} (member), ${PEOPLE[4].email} (viewer), all with DEMO_PASSWORD`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
