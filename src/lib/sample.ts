import type { Line } from "./lines";
import type { Task } from "./tasks";

/** What the landing page and the design page show. Plain data, so every view can be drawn from the same source. */
export const SAMPLE_PROJECT = { name: "Spring release", code: "SPR", line: 5 as Line };

export const SAMPLE_LINES: { name: string; code: string; line: Line }[] = [
  SAMPLE_PROJECT,
  { name: "Billing rebuild", code: "BIL", line: 1 },
  { name: "Mobile onboarding", code: "MOB", line: 3 },
  { name: "Docs overhaul", code: "DOC", line: 7 },
];

export const SAMPLE_TASKS: Task[] = [
  { key: "SPR-1", title: "Freeze the scope", status: "done", priority: "high", assignee: "AO", due: "2026-03-02" },
  { key: "SPR-2", title: "Migrate the settings page", status: "done", priority: "medium", assignee: "KT", due: "2026-03-06" },
  { key: "SPR-3", title: "Cut over search to the new index", status: "doing", priority: "urgent", assignee: "AO", due: "2026-03-11" },
  { key: "SPR-4", title: "Write release notes", status: "doing", priority: "low", assignee: "MP", due: "2026-03-13" },
  { key: "SPR-5", title: "Review the checkout copy", status: "review", priority: "medium", assignee: "KT", due: "2026-03-12" },
  { key: "SPR-6", title: "Load test the export job", status: "todo", priority: "high", assignee: "DL", due: "2026-03-16" },
  { key: "SPR-7", title: "Train support on the new flow", status: "todo", priority: "medium", assignee: null, due: "2026-03-18" },
  { key: "SPR-8", title: "Plan the staged rollout", status: "backlog", priority: "none", assignee: null, due: null },
  { key: "SPR-9", title: "Retire the legacy importer", status: "backlog", priority: "low", assignee: null, due: null },
];

export type MapStop = { key: string; title: string; status: Task["status"]; at: number };
export type MapLine = { id: string; name: string; code: string; line: Line; path: string; stops: MapStop[] };

/**
 * The hero map: four projects as lines running across a 1200 by 640 canvas, each with five tasks placed
 * along it (`at` is how far along the path, from 0 to 1). The paths are smooth curves that cross, as lines do on a map.
 */
export const MAP_LINES: MapLine[] = [
  {
    id: "spring",
    name: "Spring release",
    code: "SPR",
    line: 5,
    path: "M -40 430 C 200 430, 300 300, 520 300 S 800 360, 960 280 S 1160 190, 1260 210",
    stops: [
      { key: "SPR-2", title: "Migrate the settings page", status: "done", at: 0.3 },
      { key: "SPR-3", title: "Cut over search to the new index", status: "doing", at: 0.47 },
      { key: "SPR-5", title: "Review the checkout copy", status: "review", at: 0.62 },
      { key: "SPR-6", title: "Load test the export job", status: "todo", at: 0.78 },
      { key: "SPR-8", title: "Plan the staged rollout", status: "backlog", at: 0.92 },
    ],
  },
  {
    id: "billing",
    name: "Billing rebuild",
    code: "BIL",
    line: 1,
    path: "M -40 190 C 160 190, 340 150, 540 210 S 760 470, 960 450 S 1150 380, 1260 400",
    stops: [
      { key: "BIL-1", title: "Audit the invoice schema", status: "done", at: 0.34 },
      { key: "BIL-4", title: "Move proration to the ledger", status: "done", at: 0.5 },
      { key: "BIL-7", title: "Backfill 2025 invoices", status: "doing", at: 0.65 },
      { key: "BIL-9", title: "Dual-run both engines", status: "todo", at: 0.8 },
      { key: "BIL-12", title: "Switch off the old engine", status: "backlog", at: 0.93 },
    ],
  },
  {
    id: "mobile",
    name: "Mobile onboarding",
    code: "MOB",
    line: 3,
    path: "M -40 560 C 260 560, 400 500, 620 510 S 900 590, 1060 540 S 1190 500, 1260 520",
    stops: [
      { key: "MOB-2", title: "Cut sign-up to three screens", status: "done", at: 0.36 },
      { key: "MOB-3", title: "Permission prompts, reworded", status: "review", at: 0.54 },
      { key: "MOB-5", title: "First-run checklist", status: "doing", at: 0.7 },
      { key: "MOB-8", title: "Localise to five languages", status: "todo", at: 0.86 },
    ],
  },
  {
    id: "docs",
    name: "Docs overhaul",
    code: "DOC",
    line: 7,
    path: "M -40 320 C 140 320, 220 130, 440 110 S 760 90, 900 150 S 1120 120, 1260 90",
    stops: [
      { key: "DOC-1", title: "Inventory every page", status: "done", at: 0.4 },
      { key: "DOC-3", title: "Rewrite the quickstart", status: "doing", at: 0.58 },
      { key: "DOC-6", title: "Add a search that works", status: "todo", at: 0.74 },
      { key: "DOC-9", title: "Retire the old wiki", status: "backlog", at: 0.9 },
    ],
  },
];
