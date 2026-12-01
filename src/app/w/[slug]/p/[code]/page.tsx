import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectView } from "@/components/workspace/project-view";
import { workspaceContext } from "@/lib/data/context";
import { listMembers, projectByCode, projectTasks } from "@/lib/data/queries";

type Props = { params: Promise<{ slug: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, code } = await params;
  const { db, workspace } = await workspaceContext(slug);
  const project = await projectByCode(db, workspace.id, decodeURIComponent(code));
  return { title: project?.name ?? "Line" };
}

export default async function ProjectPage({ params }: Props) {
  const { slug, code } = await params;
  const { db, workspace } = await workspaceContext(slug);
  const project = await projectByCode(db, workspace.id, decodeURIComponent(code));
  if (!project) notFound();
  const [tasks, members] = await Promise.all([projectTasks(db, project.id), listMembers(db, workspace.id)]);
  // "Late" is judged against today's date, a plain day with no time zone in it.
  return <ProjectView project={project} tasks={tasks} members={members} today={new Date().toISOString().slice(0, 10)} />;
}
