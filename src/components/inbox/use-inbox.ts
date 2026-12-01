"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { browserDb } from "@/lib/db/browser";
import { fetchInbox, markInboxRead } from "@/lib/data/inbox";
import type { InboxItem } from "@/lib/inbox";

export const inboxKey = (workspaceId: string) => ["inbox", workspaceId] as const;

/** The inbox. It arrives with the page, and the live connection marks it stale whenever anything is logged. */
export function useInbox(workspaceId: string, initial: InboxItem[]) {
  return useQuery({ queryKey: inboxKey(workspaceId), queryFn: () => fetchInbox(browserDb(), workspaceId), initialData: initial, initialDataUpdatedAt: () => Date.now() });
}

/** Mark everything seen. The badge clears at once; the list keeps its highlights until you leave, so you can still see what was new. */
export function useMarkRead(workspaceId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => markInboxRead(browserDb(), workspaceId),
    onMutate: () => {
      client.setQueryData<InboxItem[]>(inboxKey(workspaceId), (old) => old?.map((i) => ({ ...i, unread: false })));
    },
    onSettled: () => client.invalidateQueries({ queryKey: inboxKey(workspaceId) }),
  });
}
