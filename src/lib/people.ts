import { LINES, type Line } from "./lines";

/** Initials for an avatar: the first letters of the first two words, or the first two letters of one word. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** A person's own line colour, the same every time, taken from their id so it never needs storing. */
export function colourOf(id: string): Line {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return LINES[hash % LINES.length];
}

/** The first name, for greetings. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** "Good morning" and so on, from an hour of the day (0 to 23). */
export function greeting(hour: number): string {
  if (hour < 5) return "Working late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
