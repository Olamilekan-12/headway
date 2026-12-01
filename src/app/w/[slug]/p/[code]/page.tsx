import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectView } from "@/components/workspace/project-view";
import { workspaceContext } from "@/lib/data/context";
import { listMembers, projectByCode, projectTasks } from "@/lib/data/queries";
import { can } from "@/lib/roles";

type Props = { params: Promise<{ slug: string; code: string }>; searchParams: Promise<{ view?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, code } = await params;
  const { db, workspace } = await workspaceContext(slug);
  const project = await projectByCode(db, workspace.id, decodeURIComponent(code));
  return { title: project?.name ?? "Line" };
}

export default async function ProjectPage({ params, searchParams }: Props) {
  const { slug, code } = await params;
  const { view } = await searchParams;
  const { db, person, workspace, role } = await workspaceContext(slug);
  const project = await projectByCode(db, workspace.id, decodeURIComponent(code));
  if (!project) notFound();
  const [tasks, members] = await Promise.all([projectTasks(db, project.id), listMembers(db, workspace.id)]);
  // "Late" is judged against today's date, a plain day with no time zone in it.
  return <ProjectView slug={slug} project={project} workspaceId={workspace.id} initialTasks={tasks} members={members} today={new Date().toISOString().slice(0, 10)} canEdit={can(role, "editTask")} initialView={view === "list" || view === "route" ? view : "board"} me={person.id} rights={{ edit: can(role, "editTask"), comment: can(role, "comment"), deleteAny: can(role, "deleteAnyTask"), deleteOwn: can(role, "deleteOwnTask"), moderate: can(role, "deleteAnyTask"), editLine: can(role, "editProject"), deleteLine: can(role, "deleteProject") }} />;
}
