/** An invite code is 32 hex characters. People paste either the code or the whole link, so accept both. */
export function parseInviteCode(input: string): string | null {
  const match = input.trim().toLowerCase().match(/(?:^|[/=\s])([0-9a-f]{32})(?:$|[/?#\s])/);
  return match ? match[1] : null;
}

export type InviteState = "active" | "expired" | "revoked" | "used";

/** Where an invite stands, in the order the database checks it: revoked, then expired, then spent. */
export function inviteState(invite: { revoked_at: string | null; expires_at: string; uses: number; max_uses: number }, now = Date.now()): InviteState {
  if (invite.revoked_at) return "revoked";
  if (Date.parse(invite.expires_at) <= now) return "expired";
  if (invite.uses >= invite.max_uses) return "used";
  return "active";
}

/** "3 days", "5 hours", "less than an hour": how long an invite has left. */
export function timeLeft(expiresAt: string, now = Date.now()): string {
  const ms = Date.parse(expiresAt) - now;
  if (ms <= 0) return "expired";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return "less than an hour";
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.floor(hours / 24);
  return `${days} days`;
}

export const inviteLink = (origin: string, code: string) => `${origin}/join/${code}`;

export const EXPIRY_CHOICES = [
  { days: 1, label: "1 day" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;
