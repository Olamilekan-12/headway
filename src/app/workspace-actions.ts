"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverDb } from "@/lib/db/server";
import { problemsOf } from "@/lib/auth/credentials";
import { text, type FormState } from "@/lib/form";
import { parseInviteCode, EXPIRY_CHOICES } from "@/lib/invite";
import { LINES } from "@/lib/lines";
import { done, fail, refuse, type Outcome } from "@/lib/outcome";
import { INVITE_ROLES, ROLES } from "@/lib/roles";
import { CODE_PATTERN, slugProblem } from "@/lib/workspace";

const refresh = (slug: string) => revalidatePath(`/w/${slug}`, "layout");

const workspaceSchema = z.object({
  name: z.string().trim().min(1, "Give the workspace a name").max(60, "Keep it under 60 characters"),
  slug: z.string().superRefine((s, ctx) => {
    const problem = slugProblem(s);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  }),
});

export async function createWorkspace(_prev: FormState, data: FormData): Promise<FormState> {
  const values = { name: text(data, "name"), slug: text(data, "slug") };
  const parsed = workspaceSchema.safeParse(values);
  if (!parsed.success) return { problems: problemsOf(parsed.error), values };
  const { error } = await (await serverDb()).rpc("create_workspace", { p_name: parsed.data.name, p_slug: parsed.data.slug });
  if (error?.code === "23505") return { problems: { slug: "That address is taken. Try another." }, values };
  if (error) return { error: refuse(error).message, values };
  redirect(`/w/${parsed.data.slug}`);
}

/** Join with a pasted code or link, or with the code carried by an invite page. */
export async function joinWithCode(_prev: FormState, data: FormData): Promise<FormState> {
  const code = parseInviteCode(text(data, "code"));
  if (!code) return { problems: { code: "That does not look like an invite code or link" }, values: { code: text(data, "code") } };
  const db = await serverDb();
  const { data: workspaceId, error } = await db.rpc("accept_invite", { p_code: code });
  if (error) return { error: refuse(error).message, values: { code: text(data, "code") } };
  const { data: workspace } = await db.from("workspaces").select("slug").eq("id", workspaceId).maybeSingle();
  redirect(workspace ? `/w/${workspace.slug}` : "/app");
}

const projectSchema = z.object({
  name: z.string().trim().min(1, "Give the line a name").max(80, "Keep it under 80 characters"),
  code: z.string().regex(CODE_PATTERN, "Use 2 to 5 capital letters"),
  line: z.coerce.number().int().refine((n) => (LINES as readonly number[]).includes(n), "Pick a colour"),
  description: z.string().trim().max(2000, "Keep it under 2000 characters"),
});

export async function createProject(_prev: FormState, data: FormData): Promise<FormState> {
  const slug = text(data, "slug");
  const workspaceId = text(data, "workspaceId");
  const values = { name: text(data, "name"), code: text(data, "code").toUpperCase(), line: text(data, "line"), description: text(data, "description") };
  const parsed = projectSchema.safeParse(values);
  if (!parsed.success) return { problems: problemsOf(parsed.error), values };
  const { error } = await (await serverDb()).from("projects").insert({ workspace_id: workspaceId, ...parsed.data });
  if (error?.code === "23505") return { problems: { code: "Another line already uses that code" }, values };
  if (error) return { error: refuse(error).message, values };
  refresh(slug);
  redirect(`/w/${slug}/p/${parsed.data.code}`);
}

const inviteSchema = z.object({
  role: z.enum(INVITE_ROLES as [string, ...string[]]),
  days: z.number().refine((d) => EXPIRY_CHOICES.some((c) => c.days === d)),
  maxUses: z.number().int().min(1).max(100),
});

export async function createInvite(slug: string, workspaceId: string, input: { role: string; days: number; maxUses: number }): Promise<Outcome<{ code: string }>> {
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return fail("Choose a role, how long the link lasts, and how many people can use it.");
  const expires_at = new Date(Date.now() + parsed.data.days * 86_400_000).toISOString();
  const { data, error } = await (await serverDb()).from("invites").insert({ workspace_id: workspaceId, role: parsed.data.role, expires_at, max_uses: parsed.data.maxUses }).select("code").single();
  if (error) return refuse(error);
  refresh(slug);
  return done({ code: data.code });
}

export async function revokeInvite(slug: string, inviteId: string): Promise<Outcome<null>> {
  const { error } = await (await serverDb()).from("invites").update({ revoked_at: new Date().toISOString() }).eq("id", inviteId);
  if (error) return refuse(error);
  refresh(slug);
  return done(null);
}

export async function changeRole(slug: string, workspaceId: string, userId: string, role: string): Promise<Outcome<null>> {
  if (!(ROLES as readonly string[]).includes(role)) return fail("That is not a role.");
  const { data, error } = await (await serverDb()).from("members").update({ role }).eq("workspace_id", workspaceId).eq("user_id", userId).select("user_id");
  if (error) return refuse(error);
  if (!data.length) return fail("Only an owner can change roles.");
  refresh(slug);
  return done(null);
}

/** Remove someone, or leave yourself. Leaving takes you out of the workspace, so you are sent back to the start. */
export async function removeMember(slug: string, workspaceId: string, userId: string, self: boolean): Promise<Outcome<null>> {
  const { data, error } = await (await serverDb()).from("members").delete().eq("workspace_id", workspaceId).eq("user_id", userId).select("user_id");
  if (error) return refuse(error);
  if (!data.length) return fail("You do not have permission to remove that person.");
  if (self) redirect("/app");
  refresh(slug);
  return done(null);
}

const renameSchema = z.string().trim().min(1, "Give the workspace a name").max(60, "Keep it under 60 characters");

export async function renameWorkspace(slug: string, workspaceId: string, name: string): Promise<Outcome<null>> {
  const parsed = renameSchema.safeParse(name);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { data, error } = await (await serverDb()).from("workspaces").update({ name: parsed.data }).eq("id", workspaceId).select("id");
  if (error) return refuse(error);
  if (!data.length) return fail("Only an owner or an admin can rename the workspace.");
  refresh(slug);
  return done(null);
}

/** Deleting takes every line, task and comment with it, so the person must type the workspace's address to prove they mean it. */
export async function deleteWorkspace(slug: string, workspaceId: string, typed: string): Promise<Outcome<null>> {
  if (typed.trim() !== slug) return fail("That is not the workspace address, so nothing was deleted.");
  const { data, error } = await (await serverDb()).from("workspaces").delete().eq("id", workspaceId).select("id");
  if (error) return refuse(error);
  if (!data.length) return fail("Only the owner can delete the workspace.");
  redirect("/app");
}

const lineEdit = projectSchema.pick({ name: true, line: true, description: true });

export async function updateProject(slug: string, projectId: string, input: { name: string; line: number; description: string }): Promise<Outcome<null>> {
  const parsed = lineEdit.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { data, error } = await (await serverDb()).from("projects").update(parsed.data).eq("id", projectId).select("id");
  if (error) return refuse(error);
  if (!data.length) return fail("You do not have permission to edit this line.");
  refresh(slug);
  return done(null);
}

export async function deleteProject(slug: string, projectId: string): Promise<Outcome<null>> {
  const { data, error } = await (await serverDb()).from("projects").delete().eq("id", projectId).select("id");
  if (error) return refuse(error);
  if (!data.length) return fail("Only an owner or an admin can delete a line.");
  refresh(slug);
  redirect(`/w/${slug}`);
}
