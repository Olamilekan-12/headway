/** A project is one of eight lines. The number is stored; this file turns it into colours, so a line looks the same everywhere. */
export const LINES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type Line = (typeof LINES)[number];

// Written out in full, not built from the number, so Tailwind can see every class it needs to generate.
export const LINE_FILL: Record<Line, string> = {
  1: "bg-line-1 text-on-1",
  2: "bg-line-2 text-on-2",
  3: "bg-line-3 text-on-3",
  4: "bg-line-4 text-on-4",
  5: "bg-line-5 text-on-5",
  6: "bg-line-6 text-on-6",
  7: "bg-line-7 text-on-7",
  8: "bg-line-8 text-on-8",
};

export const LINE_NAME: Record<Line, string> = { 1: "Vermilion", 2: "Amber", 3: "Green", 4: "Teal", 5: "Azure", 6: "Indigo", 7: "Violet", 8: "Rose" };

/** The CSS colour of a line, for places that take a colour value rather than a class (inline stripes, SVG). */
export const lineColor = (line: Line) => `var(--line-${line})`;

/** The next unused line for a new project, so neighbours in the list rarely share a colour. Wraps after eight. */
export function nextLine(used: readonly number[]): Line {
  const counts = new Map<Line, number>(LINES.map((l) => [l, 0]));
  for (const u of used) if (counts.has(u as Line)) counts.set(u as Line, counts.get(u as Line)! + 1);
  return LINES.reduce((best, l) => (counts.get(l)! < counts.get(best)! ? l : best), LINES[0]);
}
