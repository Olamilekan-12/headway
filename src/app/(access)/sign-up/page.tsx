import type { Metadata } from "next";
import { SignUpForm } from "@/components/access/forms";
import { safeBack } from "@/lib/auth/credentials";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ back?: string }> }) {
  const { back } = await searchParams;
  return (
    <>
      <h1 className="text-[2.3rem]">Create your account</h1>
      <p className="mb-8 mt-2 text-[15px] text-ink-2">It takes a minute, and you will be in a workspace of your own right after.</p>
      <SignUpForm back={back ? safeBack(back) : undefined} />
    </>
  );
}
