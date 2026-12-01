"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { browserDb } from "@/lib/db/browser";
import { others, placeOf, type Here } from "@/lib/presence";

export type LiveStatus = "connecting" | "live" | "reconnecting";
type Live = { here: Here[]; status: LiveStatus };
const Context = createContext<Live>({ here: [], status: "connecting" });
export const useLive = () => useContext(Context);

type Row = { id?: string; project_id?: string; task_id?: string };

/**
 * Keeps the workspace live. Changes anyone makes to tasks, comments and projects arrive over a channel that
 * the database filters by the same row level security as any read, and each one marks the matching cached
 * data stale so it is read again. A second, private channel carries who is here and where; the database
 * lets only members of the workspace join it.
 *
 * Changes are gathered for a moment and applied together, and held back while this person has a save of
 * their own in flight, whose settling re-reads the truth anyway, so an echo of their own edit never makes
 * the screen jump back and forth.
 */
export function LiveProvider({ workspaceId, me, name, children }: { workspaceId: string; me: string; name: string; children: ReactNode }) {
  const client = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [here, setHere] = useState<Here[]>([]);
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const place = placeOf(pathname, params.get("task"));
  const channel = useRef<ReturnType<ReturnType<typeof browserDb>["channel"]> | null>(null);
  const subscribed = useRef(false);
  const latest = useRef({ place, pathname });
  useEffect(() => {
    latest.current = { place, pathname };
  });

  useEffect(() => {
    const db = browserDb();
    let stopped = false;
    let everLive = false;
    const stale = new Set<string>();
    let refresh = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const flush = () => {
      timer = undefined;
      if (client.isMutating() > 0) {
        timer = setTimeout(flush, 400);
        return;
      }
      for (const k of stale) client.invalidateQueries({ queryKey: JSON.parse(k) });
      stale.clear();
      if (refresh) router.refresh();
      refresh = false;
    };
    const mark = (key: readonly unknown[], page = false) => {
      stale.add(JSON.stringify(key));
      // The overview and the line tabs are server rendered, so they are asked to render again; everything else is a cache.
      if (page) refresh = true;
      timer ??= setTimeout(flush, 150);
    };

    const onTask = (p: { new: Row; old: Row }) => {
      const row = p.new?.id ? p.new : p.old;
      mark(row.project_id ? ["tasks", row.project_id] : ["tasks"]);
      if (row.id) mark(["task", row.id]);
      if (/^\/w\/[^/]+$/.test(latest.current.pathname)) mark(["overview"], true);
    };
    const onComment = (p: { new: Row; old: Row }) => {
      const row = p.new?.task_id ? p.new : p.old;
      mark(row.task_id ? ["comments", row.task_id] : ["comments"]);
    };
    const onProject = () => mark(["projects"], true);
    // Everything that happens is logged, and the inbox is read from the log.
    const onActivity = () => mark(["inbox", workspaceId]);

    const changes = db
      .channel(`changes:${workspaceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${workspaceId}` }, onTask as never)
      .on("postgres_changes", { event: "*", schema: "public", table: "comments", filter: `workspace_id=eq.${workspaceId}` }, onComment as never)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "activity", filter: `workspace_id=eq.${workspaceId}` }, onActivity as never)
      .on("postgres_changes", { event: "*", schema: "public", table: "projects", filter: `workspace_id=eq.${workspaceId}` }, onProject as never);

    const presence = db.channel(`workspace:${workspaceId}`, { config: { private: true, presence: { key: me } } });
    channel.current = presence;
    presence.on("presence", { event: "sync" }, () => setHere(others(presence.presenceState() as never, me)));

    (async () => {
      // A private channel is authorised with the person's own session, so it must have been handed to the connection first.
      await db.realtime.setAuth();
      if (stopped) return;
      changes.subscribe((s) => {
        if (stopped) return;
        if (s === "SUBSCRIBED") {
          setStatus("live");
          // After a drop, whatever happened meanwhile was missed, so everything is read again.
          if (everLive) client.invalidateQueries();
          everLive = true;
        } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") setStatus("reconnecting");
      });
      presence.subscribe((s) => {
        if (stopped) return;
        subscribed.current = s === "SUBSCRIBED";
        if (s === "SUBSCRIBED") presence.track({ id: me, name, ...latest.current.place });
      });
    })();

    return () => {
      stopped = true;
      subscribed.current = false;
      if (timer) clearTimeout(timer);
      channel.current = null;
      db.removeChannel(changes);
      db.removeChannel(presence);
    };
  }, [workspaceId, me, name, client, router]);

  // Moving to another line or opening a task is announced, so others see where you are.
  useEffect(() => {
    if (subscribed.current) channel.current?.track({ id: me, name, code: place.code, task: place.task });
  }, [me, name, place.code, place.task]);

  const value = useMemo(() => ({ here, status }), [here, status]);
  return <Context value={value}>{children}</Context>;
}
