import type { Metadata } from "next";
import { SettingsPanel } from "@/components/team/settings-panel";
import { workspaceContext } from "@/lib/data/context";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { workspace, role } = await workspaceContext(slug);
  return (
    <div>
      <h1 className="mb-10 text-[clamp(2rem,4vw,3rem)]">Settings</h1>
      <SettingsPanel slug={slug} workspaceId={workspace.id} name={workspace.name} role={role} />
    </div>
  );
}
