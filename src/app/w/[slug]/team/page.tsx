import type { Metadata } from "next";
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
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-10 text-[clamp(2rem,4vw,3rem)]">Team</h1>
      <TeamPanel slug={slug} workspaceId={workspace.id} meId={person.id} role={role} members={members} invites={invites.filter((i) => inviteState(i) === "active")} />
    </div>
  );
}
