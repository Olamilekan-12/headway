import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { ModeSwitch } from "@/components/mode-switch";
import { InboxLink } from "@/components/inbox/inbox-link";
import { HereNow } from "@/components/live/here-now";
import { LiveProvider } from "@/components/live/live-provider";
import { CommandPalette } from "@/components/palette/command-palette";
import { QueryProvider } from "@/components/query-provider";
import { AccountMenu } from "@/components/shell/account-menu";
import { LinesBar } from "@/components/shell/lines-bar";
import { WorkspaceSwitcher } from "@/components/shell/workspace-switcher";
import { UserIcon } from "@/components/icons";
import { fetchInbox } from "@/lib/data/inbox";
import { listProjects, myWorkspaces } from "@/lib/data/queries";
import { workspaceContext } from "@/lib/data/context";
import { can } from "@/lib/roles";

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { db, person, name, workspace, role } = await workspaceContext(slug);
  const [projects, all, inbox] = await Promise.all([listProjects(db, workspace.id), myWorkspaces(db, person.id), fetchInbox(db, workspace.id)]);
  const current = all.find((m) => m.workspace.id === workspace.id) ?? { workspace, role };

  return (
    <QueryProvider>
    <LiveProvider workspaceId={workspace.id} me={person.id} name={name}>
    <div className="min-h-dvh">
      <a href="#content" className="sr-only rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-canvas focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70]">
        Skip to the content
      </a>
      <header className="border-b border-hair bg-surface/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[88rem] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
          <Link href={`/w/${slug}`} aria-label="Overview" className="hidden shrink-0 rounded-xl p-1 sm:block">
            <LogoMark className="size-8" />
          </Link>
          <WorkspaceSwitcher current={current} all={all} />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <HereNow lines={Object.fromEntries(projects.map((p) => [p.code, p.name]))} />
            <CommandPalette slug={slug} workspaceId={workspace.id} lines={projects.filter((p) => !p.archived_at).map((p) => ({ code: p.code, name: p.name, line: p.line as 1 }))} />
            <InboxLink slug={slug} workspaceId={workspace.id} initial={inbox} />
            <Link href={`/w/${slug}/team`} className="hidden items-center sm:flex gap-2 rounded-xl px-3 py-2 text-[14px] font-semibold text-ink-2 transition-colors hover:bg-sunk hover:text-ink" aria-label="Team">
              <UserIcon className="size-5" />
              <span className="hidden sm:inline">Team</span>
            </Link>
            <ModeSwitch />
            <AccountMenu id={person.id} name={name} email={person.email} slug={slug} />
          </div>
        </div>
        <div className="mx-auto max-w-[88rem]">
          <LinesBar slug={slug} workspaceId={workspace.id} lines={projects.filter((p) => !p.archived_at).map((p) => ({ code: p.code, name: p.name, line: p.line as 1 }))} canCreate={can(role, "createProject")} />
        </div>
      </header>
      <main id="content" tabIndex={-1} className="mx-auto max-w-[88rem] px-3 py-8 outline-none sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
    </LiveProvider>
    </QueryProvider>
  );
}
