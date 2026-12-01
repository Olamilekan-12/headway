import type { Metadata } from "next";
import { Overview } from "@/components/workspace/overview";
import { workspaceContext } from "@/lib/data/context";
import { listProjects, projectCounts, recentActivity } from "@/lib/data/queries";
import { can } from "@/lib/roles";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { workspace } = await workspaceContext(slug);
  return { title: workspace.name };
}

export default async function WorkspacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db, name, workspace, role } = await workspaceContext(slug);
  const [projects, counts, activity] = await Promise.all([listProjects(db, workspace.id), projectCounts(db, workspace.id), recentActivity(db, workspace.id)]);
  return <Overview slug={slug} workspaceId={workspace.id} name={name} role={role} canCreate={can(role, "createProject")} projects={projects.filter((p) => !p.archived_at)} counts={counts} activity={activity} />;
}
