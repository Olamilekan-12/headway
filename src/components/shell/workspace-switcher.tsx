"use client";

import Link from "next/link";
import { ChevronIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { LineBullet } from "@/components/ui/bullet";
import { Popover } from "@/components/ui/popover";
import type { Membership } from "@/lib/data/queries";
import { ROLE_LABEL } from "@/lib/roles";
import { LINES } from "@/lib/lines";

const lineFor = (slug: string) => LINES[[...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 3) % LINES.length];

/** Who you are working with, and a way to move between workspaces or start another. */
export function WorkspaceSwitcher({ current, all }: { current: Membership; all: Membership[] }) {
  return (
    <Popover
      label={`Workspace: ${current.workspace.name}. Switch workspace`}
      trigger={
        <span className="flex items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-3 transition-colors hover:bg-sunk">
          <LineBullet line={lineFor(current.workspace.slug)} letter={current.workspace.name} size="sm" />
          <span className="max-w-16 truncate min-[380px]:max-w-24 text-[15px] font-bold tracking-[-0.01em] min-[420px]:max-w-40 sm:max-w-56">{current.workspace.name}</span>
          <ChevronIcon className="size-4 text-ink-3" />
        </span>
      }
    >
      {(close) => (
        <div>
          <p className="px-3 pb-1.5 pt-2 text-[12px] font-semibold text-ink-3">Your workspaces</p>
          <ul>
            {all.map((m) => (
              <li key={m.workspace.id}>
                <Link href={`/w/${m.workspace.slug}`} onClick={close} aria-current={m.workspace.id === current.workspace.id ? "true" : undefined} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-sunk">
                  <LineBullet line={lineFor(m.workspace.slug)} letter={m.workspace.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{m.workspace.name}</span>
                    <span className="block text-[12px] text-ink-3">{ROLE_LABEL[m.role]}</span>
                  </span>
                  {m.workspace.id === current.workspace.id && <CheckIcon className="size-4 text-signal" />}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/welcome" onClick={close} className="mt-1 flex items-center gap-3 rounded-xl border-t border-hair px-3 py-3 text-[14px] font-semibold text-ink-2 transition-colors hover:text-ink">
            <span className="grid size-7 place-items-center rounded-full bg-sunk">
              <PlusIcon className="size-4" />
            </span>
            Start or join a workspace
          </Link>
        </div>
      )}
    </Popover>
  );
}
