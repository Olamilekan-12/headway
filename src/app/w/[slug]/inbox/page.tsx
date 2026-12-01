import type { Metadata } from "next";
import { InboxList } from "@/components/inbox/inbox-list";
import { workspaceContext } from "@/lib/data/context";
import { fetchInbox } from "@/lib/data/inbox";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db, person, workspace } = await workspaceContext(slug);
  const items = await fetchInbox(db, workspace.id);
  return (
    <div>
      <h1 className="text-[clamp(2rem,4vw,3rem)]">Inbox</h1>
      <p className="mb-10 mt-2 text-[15px] text-ink-2">What other people have done to work that is yours.</p>
      <InboxList slug={slug} workspaceId={workspace.id} me={person.id} today={new Date().toISOString().slice(0, 10)} initial={items} />
    </div>
  );
}
