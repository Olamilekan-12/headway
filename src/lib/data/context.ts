import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { currentPerson, serverDb } from "@/lib/db/server";
import { myName, workspaceBySlug } from "./queries";

/**
 * Who is asking and which workspace they are looking at, looked up once per request and shared by the layout
 * and the page under it. A workspace that does not exist and one the person is not in give the same answer: not found.
 */
export const workspaceContext = cache(async (slug: string) => {
  const person = await currentPerson();
  if (!person) redirect("/sign-in");
  const db = await serverDb();
  const [membership, name] = await Promise.all([workspaceBySlug(db, slug, person.id), myName(db, person.id)]);
  if (!membership) notFound();
  return { db, person, name, workspace: membership.workspace, role: membership.role };
});
