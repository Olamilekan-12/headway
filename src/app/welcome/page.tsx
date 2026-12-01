import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { ModeSwitch } from "@/components/mode-switch";
import { Onboarding } from "@/components/onboarding/onboarding";
import { myWorkspaces } from "@/lib/data/queries";
import { currentPerson, serverDb } from "@/lib/db/server";
import { myName } from "@/lib/data/queries";
import { firstName } from "@/lib/people";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const person = await currentPerson();
  if (!person) redirect("/sign-in");
  const db = await serverDb();
  const [workspaces, name] = await Promise.all([myWorkspaces(db, person.id), myName(db, person.id)]);
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-5 sm:px-8">
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Headway home">
          <Logo />
        </Link>
        <ModeSwitch />
      </header>
      <main className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-20">
        <section>
          <h1 className="text-[clamp(2.4rem,5vw,4rem)]">{workspaces.length ? "Another workspace?" : `Welcome, ${firstName(name)}.`}</h1>
          <p className="mt-5 max-w-md text-[1.08rem] leading-relaxed text-ink-2">A workspace is where a team keeps its projects. Start one of your own, or join the one you were invited to.</p>
          {workspaces.length > 0 && (
            <Link href="/app" className="mt-6 inline-block text-[15px] font-semibold underline decoration-2 underline-offset-4 hover:decoration-signal">
              Back to {workspaces[0].workspace.name}
            </Link>
          )}
        </section>
        <Onboarding />
      </main>
    </div>
  );
}
