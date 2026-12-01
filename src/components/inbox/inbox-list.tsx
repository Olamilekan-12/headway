"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Ago } from "@/components/ago";
import { Avatar } from "@/components/ui/avatar";
import { LineBullet } from "@/components/ui/bullet";
import { groupByDay, phrase, type InboxItem } from "@/lib/inbox";
import { useInbox, useMarkRead } from "./use-inbox";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * What other people have done to your work, newest first. Opening the page marks it all seen, but the items
 * that were new stay highlighted for as long as you are here, so there is a moment to see what changed.
 */
export function InboxList({ slug, workspaceId, me, today, initial }: { slug: string; workspaceId: string; me: string; today: string; initial: InboxItem[] }) {
  const { data } = useInbox(workspaceId, initial);
  const mark = useMarkRead(workspaceId);
  // What was new when the page opened. Later arrivals are added as they come, so they are highlighted too.
  const [fresh, setFresh] = useState<Set<number>>(() => new Set(initial.filter((i) => i.unread).map((i) => i.id)));
  const known = useRef(new Set(initial.map((i) => i.id)));
  useEffect(() => {
    const arrived = data.filter((i) => !known.current.has(i.id));
    if (arrived.length === 0) return;
    arrived.forEach((i) => known.current.add(i.id));
    // Anything that arrives while you are looking is new to you, even though the database may already count it as seen.
    setFresh((f) => new Set([...f, ...arrived.map((i) => i.id)]));
  }, [data]);

  useEffect(() => {
    if (initial.some((i) => i.unread)) mark.mutate();
    // Once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (data.length === 0)
    return (
      <div className="rounded-[28px] border-2 border-dashed border-edge px-6 py-16 text-center">
        <p className="font-display text-[1.5rem] font-bold tracking-[-0.02em]">Nothing for you yet</p>
        <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-ink-2">When someone moves, changes or comments on a task that is yours, you will hear about it here.</p>
      </div>
    );

  return (
    <div className="grid gap-10">
      {groupByDay(data, today).map((group, gi) => (
        <motion.section key={group.label} aria-labelledby={`inbox-${group.label}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: gi * 0.07, ease: EASE }}>
          <h2 id={`inbox-${group.label}`} className="mb-3 font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-3">
            {group.label}
          </h2>
          <ul className="overflow-hidden rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
            {group.items.map((item) => {
              const [before, after] = phrase(item, me);
              const isNew = fresh.has(item.id);
              const who = item.actor_name ?? "Someone who left";
              return (
                <li key={item.id} className="border-b border-hair last:border-0">
                  <Link href={`/w/${slug}/p/${encodeURIComponent(item.project_code)}?task=${item.task_number}`} className={`flex items-start gap-3.5 px-4 py-4 transition-colors hover:bg-sunk sm:px-5 ${isNew ? "bg-signal-wash/60" : ""}`}>
                    {item.actor_id ? <Avatar id={item.actor_id} name={who} size="md" /> : <span className="size-9 shrink-0 rounded-full bg-sunk" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] leading-snug">
                        <span className="font-bold">{who.split(" ")[0]}</span> {before}{" "}
                        <span className="font-semibold">
                          <span className="font-mono text-[12.5px] text-ink-3">{item.project_code}-{item.task_number}</span> {item.task_title}
                        </span>
                        {after}
                      </span>
                      <span className="mt-1 flex items-center gap-2 text-[12.5px] text-ink-3">
                        <LineBullet line={item.project_line as 1} letter={item.project_name} size="sm" className="!size-4 !text-[9px]" />
                        {item.project_name}
                        <span aria-hidden>·</span>
                        <Ago iso={item.created_at} />
                      </span>
                    </span>
                    {isNew && (
                      <span className="mt-1.5 flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-signal">
                        <span aria-hidden className="size-2 rounded-full bg-signal" />
                        New
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </motion.section>
      ))}
    </div>
  );
}
