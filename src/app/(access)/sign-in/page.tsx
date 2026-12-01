import type { Metadata } from "next";
import { SignInForm } from "@/components/access/forms";
import { safeBack } from "@/lib/auth/credentials";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ back?: string }> }) {
  const { back } = await searchParams;
  return (
    <>
      <h1 className="text-[2.3rem]">Welcome back</h1>
      <p className="mb-8 mt-2 text-[15px] text-ink-2">Sign in to pick up where the work left off.</p>
      <SignInForm back={back ? safeBack(back) : undefined} />
    </>
  );
}
