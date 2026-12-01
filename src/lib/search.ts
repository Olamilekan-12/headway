/** Reading what someone types into the palette. Pure, so every rule can be tested without a screen. */

/** "spr-3", "SPR 3" or "spr3" as a task key, or null. */
export function parseKey(text: string): { code: string; number: number } | null {
  const m = /^\s*([a-z][a-z0-9]{1,5})[\s-]*(\d{1,6})\s*$/i.exec(text);
  return m ? { code: m[1].toUpperCase(), number: Number(m[2]) } : null;
}

/**
 * How well a command's name matches what was typed: 0 for no match. Every typed word must appear; a match
 * at the start of the name or of a word scores higher than one in the middle, and earlier is better.
 */
export function score(name: string, query: string): number {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 1;
  const hay = name.toLowerCase();
  let total = 0;
  for (const w of words) {
    const at = hay.indexOf(w);
    if (at === -1) return 0;
    const wordStart = at === 0 || /[\s\-/]/.test(hay[at - 1]);
    total += (wordStart ? 10 : 4) - Math.min(at, 6) * 0.5 + w.length * 0.1;
  }
  return Math.max(total, 0.1);
}

/** Commands that match, best first; equal scores keep their given order. */
export function rank<T extends { name: string }>(items: readonly T[], query: string): T[] {
  return items
    .map((item, order) => ({ item, order, s: score(item.name, query) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.order - b.order)
    .map((x) => x.item);
}
