/** Reading who is here from what a realtime channel reports. Pure, so the rules can be tested without a connection. */
export type Here = { id: string; name: string; /** the line (project code) they are on, or null on the overview or team page */ code: string | null; /** the task number they have open, or null */ task: number | null };

/** What a channel holds: for each connection, the list of things it has announced. One person may have several tabs. */
export type PresenceState = Record<string, readonly Partial<Here>[]>;

const valid = (p: Partial<Here>): p is Here => typeof p.id === "string" && typeof p.name === "string" && p.name.length > 0;

/**
 * Everyone else who is here, once each. Several tabs of one person count once, and show the place they were
 * most recently in, taken as the last announcement the channel listed. You are left out, since you know where you are.
 */
export function others(state: PresenceState, me: string): Here[] {
  const byId = new Map<string, Here>();
  for (const metas of Object.values(state)) {
    for (const meta of metas) {
      if (!valid(meta) || meta.id === me) continue;
      byId.set(meta.id, { id: meta.id, name: meta.name.slice(0, 60), code: typeof meta.code === "string" ? meta.code.slice(0, 12) : null, task: typeof meta.task === "number" ? meta.task : null });
    }
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
}

/** Who has this task open. */
export const viewing = (here: readonly Here[], code: string, task: number) => here.filter((p) => p.code === code && p.task === task);

/** "Kemi is on SPR" or "Kemi is on SPR-3", for a tooltip. */
export function whereIs(p: Here, lines: ReadonlyMap<string, string>): string {
  if (!p.code) return `${p.name} is looking around`;
  const line = lines.get(p.code) ?? p.code;
  return p.task ? `${p.name} is on ${p.code}-${p.task}, in ${line}` : `${p.name} is on ${line}`;
}

/** The first `max` people to draw, and how many more there are. */
export function crowd<T>(people: readonly T[], max: number): { shown: T[]; more: number } {
  return { shown: people.slice(0, max), more: Math.max(0, people.length - max) };
}

/** Whether a channel topic names a workspace, and nothing else. The database applies the same shape before it reads the id. */
export const isMemberTopic = (topic: string) => /^workspace:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(topic);

/** Where in the workspace an address points: the line, and the task if one is open. */
export function placeOf(pathname: string, task: string | null): { code: string | null; task: number | null } {
  const m = /^\/w\/[^/]+\/p\/([^/]+)/.exec(pathname);
  const number = Number(task);
  return { code: m ? decodeURIComponent(m[1]) : null, task: m && Number.isInteger(number) && number > 0 ? number : null };
}
