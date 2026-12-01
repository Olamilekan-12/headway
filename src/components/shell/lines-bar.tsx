"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OverviewIcon } from "@/components/icons";
import { LineBullet } from "@/components/ui/bullet";
import { join } from "@/lib/join";
import { lineColor, type Line } from "@/lib/lines";
import { NewLine } from "./new-line";

export type LineTab = { code: string; name: string; line: Line };

/**
 * The projects as a row of lines, with the one you are on drawn as a track beneath it. Moving between
 * them glides the track along, and it takes the colour of the line it stops at.
 */
export function LinesBar({ slug, workspaceId, lines, canCreate }: { slug: string; workspaceId: string; lines: LineTab[]; canCreate: boolean }) {
  const pathname = usePathname();
  const base = `/w/${slug}`;
  const activeCode = pathname.startsWith(`${base}/p/`) ? decodeURIComponent(pathname.slice(base.length + 3).split("/")[0]) : null;
  const onOverview = pathname === base;

  const tab = "relative flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-t-xl px-3.5 pb-3.5 pt-2.5 text-[14px] font-semibold transition-colors";
  const indicator = (colour: string) => (
    <motion.span layoutId="lines-indicator" transition={{ type: "spring", stiffness: 500, damping: 36 }} style={{ background: colour }} className="absolute inset-x-1.5 -bottom-[2px] z-10 h-[5px] rounded-full">
      <span className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-surface" style={{ borderColor: colour }} />
    </motion.span>
  );

  return (
    <nav aria-label="Lines" className="relative border-b border-hair">
      <ul className="flex items-end gap-0.5 overflow-x-auto px-3 [scrollbar-width:none] sm:px-6">
        <li>
          <Link href={base} aria-current={onOverview ? "page" : undefined} className={join(tab, onOverview ? "text-ink" : "text-ink-2 hover:text-ink")}>
            <OverviewIcon className="size-5" />
            Overview
            {onOverview && indicator("var(--ink)")}
          </Link>
        </li>
        {lines.map((l) => {
          const active = activeCode === l.code;
          return (
            <li key={l.code}>
              <Link href={`${base}/p/${l.code}`} aria-current={active ? "page" : undefined} className={join(tab, active ? "text-ink" : "text-ink-2 hover:text-ink")}>
                <LineBullet line={l.line} letter={l.name} size="sm" />
                {l.name}
                <span className="font-mono text-[11px] font-medium text-ink-3">{l.code}</span>
                {active && indicator(lineColor(l.line))}
              </Link>
            </li>
          );
        })}
        {canCreate && (
          <li className="shrink-0 pb-2 pl-2">
            <NewLine slug={slug} workspaceId={workspaceId} used={lines.map((l) => l.line)} />
          </li>
        )}
      </ul>
    </nav>
  );
}
