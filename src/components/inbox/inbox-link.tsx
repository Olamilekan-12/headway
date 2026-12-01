"use client";

import Link from "next/link";
import { BellIcon } from "@/components/icons";
import { badge, unreadCount, type InboxItem } from "@/lib/inbox";
import { useInbox } from "./use-inbox";

/** The bell in the header. A badge counts what is unread; it is part of the link's name, so it is read out too. */
export function InboxLink({ slug, workspaceId, initial }: { slug: string; workspaceId: string; initial: InboxItem[] }) {
  const { data } = useInbox(workspaceId, initial);
  const n = unreadCount(data);
  return (
    <Link href={`/w/${slug}/inbox`} aria-label={n ? `Inbox, ${n} unread` : "Inbox"} className="relative flex size-10 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-sunk hover:text-ink">
      <BellIcon className="size-5" />
      {n > 0 && (
        <span aria-hidden className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-alarm px-1 font-mono text-[10px] font-bold leading-4 text-white ring-2 ring-surface">
          {badge(n)}
        </span>
      )}
    </Link>
  );
}
