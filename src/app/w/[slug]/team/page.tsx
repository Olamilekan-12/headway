import type { Metadata } from "next";
import Link from "next/link";
import { PermissionTable } from "@/components/team/permission-table";
import { TeamPanel } from "@/components/team/team-panel";
import { workspaceContext } from "@/lib/data/context";
import { inviteState } from "@/lib/invite";
import { listInvites, listMembers } from "@/lib/data/queries";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db, person, workspace, role } = await workspaceContext(slug);
  const [members, invites] = await Promise.all([listMembers(db, workspace.id), listInvites(db, workspace.id)]);
  return (
    <div>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(2rem,4vw,3rem)]">Team</h1>
        <Link href={`/w/${slug}/settings`} className="rounded-xl px-3 py-2 text-[14px] font-semibold text-ink-2 ring-1 ring-hair transition-colors hover:text-ink hover:ring-edge">
          Workspace settings
        </Link>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-16 xl:grid-cols-[minmax(0,1fr)_minmax(0,38rem)]">
      <TeamPanel slug={slug} workspaceId={workspace.id} meId={person.id} role={role} members={members} invites={invites.filter((i) => inviteState(i) === "active")} />
      <section aria-labelledby="roles-title" className="xl:sticky xl:top-8">
        <h2 id="roles-title" className="mb-1 font-display text-[1.7rem] font-bold tracking-[-0.02em]">
          What each role can do
        </h2>
        <p className="mb-6 text-[15px] text-ink-2">The buttons you see follow this table, and the database enforces it, so a button hidden from you is also refused if you try another way in.</p>
        <PermissionTable role={role} />
      </section>
      </div>
    </div>
  );
}
