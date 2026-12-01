"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Ago } from "@/components/ago";
import { Greeting } from "@/components/greeting";
import { TrackIcon } from "@/components/icons";
import { NewLine } from "@/components/shell/new-line";
import { Chip } from "@/components/ui/chip";
import { LineBullet } from "@/components/ui/bullet";
import { Panel } from "@/components/ui/panel";
import type { ActivityRow, Project } from "@/lib/data/queries";
import { describeActivity } from "@/lib/data/describe";
import { summarise, type Counts } from "@/lib/progress";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { firstName } from "@/lib/people";
import { ProgressBar } from "./progress-bar";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Overview({ slug, workspaceId, name, role, canCreate, projects, counts, activity }: { slug: string; workspaceId: string; name: string; role: Role; canCreate: boolean; projects: Project[]; counts: Record<string, Counts>; activity: ActivityRow[] }) {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-16">
      <section aria-labelledby="lines-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[clamp(2rem,4vw,3rem)]">
              <Greeting name={firstName(name)} />
            </h1>
            <p className="mt-2 text-[15px] text-ink-2">
              Here is where your lines stand. <Chip className="ml-1 align-middle">{ROLE_LABEL[role]}</Chip>
            </p>
          </div>
        </div>
        <h2 id="lines-title" className="sr-only">
          Lines
        </h2>

        {projects.length === 0 ? (
          <div className="rounded-[28px] border-2 border-dashed border-edge px-6 py-16 text-center">
            <span className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-signal-wash text-signal">
              <TrackIcon className="size-7" />
            </span>
            <p className="font-display text-[1.7rem] font-bold tracking-[-0.02em]">No lines yet</p>
            <p className="mx-auto mb-6 mt-2 max-w-sm text-[15px] leading-relaxed text-ink-2">{canCreate ? "A line is a project. Start the first one and give your team somewhere to put work." : "Nothing has been set up here yet. An owner or admin can start the first line."}</p>
            {canCreate && <NewLine slug={slug} workspaceId={workspaceId} used={[]} look="solid">Start the first line</NewLine>}
          </div>
        ) : (
          <ul className="grid gap-4">
            {projects.map((p, i) => {
              const progress = summarise(counts[p.id] ?? {});
              return (
                <motion.li key={p.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.05 + i * 0.07, ease: EASE }}>
                  <Link href={`/w/${slug}/p/${p.code}`} className="group block rounded-[20px] outline-offset-4">
                    <Panel line={p.line as 1} className="p-5 pt-7 transition-[transform,box-shadow] duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lift-lg sm:p-6 sm:pt-8">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                        <LineBullet line={p.line as 1} letter={p.name} size="lg" />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-[1.35rem] font-bold tracking-[-0.02em]">
                            {p.name} <span className="ml-1 font-mono text-[12px] font-medium text-ink-3">{p.code}</span>
                          </h3>
                          {p.description && <p className="mt-0.5 line-clamp-1 text-[14px] text-ink-2">{p.description}</p>}
                        </div>
                        <p className="w-full shrink-0 font-mono text-[12.5px] text-ink-2 sm:w-auto sm:text-right">
                          {progress.total === 0 ? "No tasks yet" : `${progress.done} of ${progress.total} done`}
                        </p>
                      </div>
                      <ProgressBar percent={progress.percent} line={p.line as 1} className="mt-5" />
                    </Panel>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        )}
      </section>

      <aside aria-labelledby="activity-title">
        <h2 id="activity-title" className="mb-5 font-display text-[1.4rem] font-bold tracking-[-0.02em]">
          Lately
        </h2>
        {activity.length === 0 ? (
          <p className="text-[15px] leading-relaxed text-ink-3">Nothing has happened yet. Changes to tasks will show up here as they are made.</p>
        ) : (
          <ol className="relative grid gap-5 pl-6">
            <span aria-hidden className="absolute bottom-2 left-[5px] top-2 w-0.5 rounded-full bg-hair" />
            {activity.map((a, i) => (
              <motion.li key={a.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, delay: 0.2 + i * 0.05, ease: EASE }} className="relative text-[14px] leading-snug">
                <span aria-hidden className="absolute -left-6 top-1.5 size-3 rounded-full border-[3px] border-edge bg-canvas" />
                <p>
                  <b className="font-semibold">{a.actor ?? "Someone"}</b> {describeActivity(a.kind, a.data)}
                  {a.task && (
                    <>
                      {" "}
                      <span className="font-mono text-[12px] text-ink-3">{a.task.key}</span> <span className="text-ink-2">{a.task.title}</span>
                    </>
                  )}
                </p>
                <p className="mt-0.5 text-[12px] text-ink-3">
                  <Ago iso={a.created_at} />
                </p>
              </motion.li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );
}
