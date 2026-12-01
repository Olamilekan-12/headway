import { BOARD_STATUSES, type Status } from "./status";

export type Counts = Partial<Record<Status, number>>;
export type Progress = { total: number; done: number; open: number; percent: number };

/**
 * How far along a project is, from its task counts. Dropped work is out of the plan, so it counts toward
 * neither the total nor the percentage; everything else that is not done is open.
 */
export function summarise(counts: Counts): Progress {
  const total = BOARD_STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  const done = counts.done ?? 0;
  return { total, done, open: total - done, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** Rows of (project, status, count) from the database, folded into counts per project. */
export function countsByProject(rows: readonly { project_id: string; status: string; total: number | string }[]): Record<string, Counts> {
  const out: Record<string, Counts> = {};
  for (const row of rows) {
    const bucket = (out[row.project_id] ??= {});
    bucket[row.status as Status] = Number(row.total);
  }
  return out;
}
