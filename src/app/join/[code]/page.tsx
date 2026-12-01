import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { JoinCard } from "@/components/onboarding/join-card";
import { ModeSwitch } from "@/components/mode-switch";
import { parseInviteCode } from "@/lib/invite";

export const metadata: Metadata = { title: "You are invited" };

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const valid = parseInviteCode(code);
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-5 sm:px-8">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Headway home">
          <Logo />
        </Link>
        <ModeSwitch />
      </header>
      <main className="m-auto w-full max-w-md py-12 text-center">
        <h1 className="text-[clamp(2.2rem,5vw,3.2rem)]">{valid ? "You have been invited." : "That link is not right."}</h1>
        <p className="mx-auto mb-8 mt-4 max-w-sm text-[1.05rem] leading-relaxed text-ink-2">{valid ? "Accept to join the workspace. You will see its projects, and the people in it will see you." : "An invite link ends in a long code. This one does not, so it may have been copied only in part."}</p>
        {valid ? (
          <JoinCard code={valid} />
        ) : (
          <Link href="/app" className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-signal">
            Go to your workspaces
          </Link>
        )}
      </main>
    </div>
  );
}
