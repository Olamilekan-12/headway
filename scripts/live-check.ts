/**
 * Checks the live channels against the real database. Three things must hold: a signed-out client cannot join
 * the private presence channel, a member can and is seen by another member, and a change one member makes
 * reaches another member's open connection. With --hold=SECONDS it then stays in the workspace as Kemi Tola,
 * on SPR-3, so a browser signed in as someone else can be watched. Usage: pnpm db:test-live [--hold=30]
 */
import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { isMemberTopic } from "../src/lib/presence";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const hold = Number(process.argv.find((a) => a.startsWith("--hold="))?.slice(7) ?? 0);

let failed = 0;
const check = (label: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : `  ${detail}`}`);
  if (!ok) failed++;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (test: () => boolean, ms = 8000) => {
  for (let t = 0; t < ms && !test(); t += 100) await wait(100);
  return test();
};
const subscribe = (ch: RealtimeChannel) => new Promise<string>((resolve) => ch.subscribe((s) => ["SUBSCRIBED", "CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(s) && resolve(s)));

async function signIn(email: string): Promise<SupabaseClient> {
  const db = createClient(url, pub, opts);
  const { error } = await db.auth.signInWithPassword({ email, password: process.env.DEMO_PASSWORD! });
  if (error) throw error;
  await db.realtime.setAuth();
  return db;
}

async function main() {
  const ada = await signIn("demo@headway.dev");
  const kemi = await signIn("kemi@headway.dev");
  const { data: ws } = await ada.from("workspaces").select("id").eq("slug", "northwind").single();
  const id = ws!.id as string;
  const topic = `workspace:${id}`;
  check("the topic test accepts a workspace topic and nothing else", isMemberTopic(topic) && !isMemberTopic("workspace:nope") && !isMemberTopic(`${topic} or 1=1`));

  // 1. nobody
  const nobody = createClient(url, pub, opts);
  const lurk = nobody.channel(topic, { config: { private: true } });
  check("a signed-out client cannot join the private presence channel", (await subscribe(lurk)) !== "SUBSCRIBED");
  await nobody.removeChannel(lurk);

  // 2. presence between members
  let seen: { name?: string; code?: string; task?: number }[] = [];
  const watcher = ada.channel(topic, { config: { private: true, presence: { key: "ada" } } });
  watcher.on("presence", { event: "sync" }, () => (seen = Object.values(watcher.presenceState()).flat() as never));
  check("a member can join the presence channel", (await subscribe(watcher)) === "SUBSCRIBED");
  const here = kemi.channel(topic, { config: { private: true, presence: { key: "kemi" } } });
  // A channel with no presence listener does not turn presence on, and the join is then tested as a broadcast channel, which the policies refuse by design.
  here.on("presence", { event: "sync" }, () => {});
  check("another member can join it", (await subscribe(here)) === "SUBSCRIBED");
  await here.track({ id: "kemi", name: "Kemi Tola", code: "SPR", task: 3 });
  check("one member sees where the other is", await until(() => seen.some((p) => p.name === "Kemi Tola" && p.code === "SPR" && p.task === 3)), JSON.stringify(seen));

  // 3. a change reaches another member
  const got: string[] = [];
  const feed = ada.channel("changes-check").on("postgres_changes", { event: "UPDATE", schema: "public", table: "tasks", filter: `workspace_id=eq.${id}` }, (p) => got.push((p.new as { title: string }).title));
  check("a member can listen for changes", (await subscribe(feed)) === "SUBSCRIBED");
  const { data: task } = await kemi.from("tasks").select("id, priority, title").eq("title", "Load test the export job").single();
  const next = task!.priority === "urgent" ? "high" : "urgent";
  await kemi.from("tasks").update({ priority: next }).eq("id", task!.id);
  check("an edit by one member reaches the other as it happens", await until(() => got.includes("Load test the export job")), JSON.stringify(got));
  await kemi.from("tasks").update({ priority: task!.priority }).eq("id", task!.id);

  // Someone with no session. Asking for one workspace's changes must give nothing at all. Asking for the whole table may
  // still announce that something changed, but must never carry a row.
  const spy = createClient(url, pub, opts);
  const scoped: string[] = [];
  const open: { rows: number; events: number } = { rows: 0, events: 0 };
  const a = spy.channel("bystander-scoped").on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${id}` }, (p) => scoped.push(String(p.eventType)));
  const b = spy.channel("bystander-open").on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, (p) => {
    open.events++;
    if (Object.keys(p.new ?? {}).length + Object.keys(p.old ?? {}).length > 0) open.rows++;
  });
  await Promise.all([subscribe(a), subscribe(b)]);
  await kemi.from("tasks").update({ priority: next }).eq("id", task!.id);
  await wait(2500);
  await kemi.from("tasks").update({ priority: task!.priority }).eq("id", task!.id);
  await wait(1500);
  check("a signed-out client hears nothing when it asks for this workspace", scoped.length === 0, JSON.stringify(scoped));
  check("a signed-out client never receives a row, whatever it asks for", open.rows === 0, `${open.rows} rows`);
  console.log(`note  an unfiltered signed-out listener was told of ${open.events} change(s) with no data in them`);
  await spy.removeAllChannels();

  if (hold > 0) {
    console.log(`holding as Kemi Tola on SPR-3 for ${hold}s`);
    await wait(hold * 1000);
  }
  await ada.removeAllChannels();
  await kemi.removeAllChannels();
  console.log(failed ? `\n${failed} FAILED` : "\nall passed");
  process.exit(failed ? 1 : 0);
}
main().catch((e) => (console.error(e), process.exit(1)));
