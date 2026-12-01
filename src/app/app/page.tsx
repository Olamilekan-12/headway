import { redirect } from "next/navigation";
import { myWorkspaces } from "@/lib/data/queries";
import { currentPerson, serverDb } from "@/lib/db/server";

/** The front door for someone signed in: straight into their first workspace, or to the welcome page if they have none. */
export default async function AppEntry() {
  const person = await currentPerson();
  if (!person) redirect("/sign-in");
  const workspaces = await myWorkspaces(await serverDb(), person.id);
  redirect(workspaces.length ? `/w/${workspaces[0].workspace.slug}` : "/welcome");
}
