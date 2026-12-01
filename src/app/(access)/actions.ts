"use server";

import { redirect } from "next/navigation";
import { problemsOf, safeBack, signInMessage, signInSchema, signUpMessage, signUpSchema } from "@/lib/auth/credentials";
import { serverDb } from "@/lib/db/server";
import { text, type FormState } from "@/lib/form";

export async function signIn(_prev: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, "email") };
  const parsed = signInSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) return { problems: problemsOf(parsed.error), values };
  const { error } = await (await serverDb()).auth.signInWithPassword(parsed.data);
  if (error) return { error: signInMessage(error), values };
  redirect(safeBack(text(data, "back")));
}

export async function signUp(_prev: FormState, data: FormData): Promise<FormState> {
  const values = { name: text(data, "name"), email: text(data, "email") };
  const parsed = signUpSchema.safeParse({ ...values, password: text(data, "password") });
  if (!parsed.success) return { problems: problemsOf(parsed.error), values };
  const { data: made, error } = await (await serverDb()).auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { data: { display_name: parsed.data.name } } });
  if (error) return { error: signUpMessage(error), values };
  // With email confirmation switched on there is no session yet, and the person has to follow the link they were sent.
  if (!made.session) return { notice: "Check your email for a link to confirm your account, then sign in.", values };
  redirect(safeBack(text(data, "back")));
}

export async function signOut() {
  await (await serverDb()).auth.signOut();
  redirect("/");
}
