/**
 * The demo workspace's people, so a visitor can sign in without making an account. Their shared password is
 * public on purpose: it is read from NEXT_PUBLIC_DEMO_PASSWORD, and when that is not set (a real deployment)
 * the sign-in page shows no demo accounts at all. These accounts hold only invented data.
 */
export const DEMO_ACCOUNTS = [
  { email: "demo@headway.dev", name: "Ada Okafor", role: "Owner", can: "everything, including settings and roles" },
  { email: "kemi@headway.dev", name: "Kemi Tola", role: "Admin", can: "everything except roles and deleting the workspace" },
  { email: "dayo@headway.dev", name: "Dayo Lawal", role: "Member", can: "working on tasks, but not managing people" },
  { email: "sam@headway.dev", name: "Sam Reyes", role: "Viewer", can: "looking, but not changing anything" },
] as const;

/** The shared password, or null when this build has none. */
export const demoPassword = (): string | null => process.env.NEXT_PUBLIC_DEMO_PASSWORD || null;
