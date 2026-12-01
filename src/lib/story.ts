/** The pieces of the landing page's scenes that are plain logic, kept apart from the animation so they can be tested. */

/** A feed that streams: the newest `count` items ending at step `n`, newest first, wrapping around the list. Each carries an ever-rising key so the animation can tell a new item from an old one. */
export function feedAt<T>(items: readonly T[], n: number, count: number): { key: number; item: T }[] {
  if (!items.length) return [];
  const length = items.length;
  return Array.from({ length: Math.min(count, n + 1) }, (_, i) => ({ key: n - i, item: items[(((n - i) % length) + length) % length] }));
}

/** How many characters of a phrase are typed `elapsed` milliseconds in, at one character per `perChar`. */
export const typedLength = (phrase: string, elapsed: number, perChar: number) => Math.max(0, Math.min(phrase.length, Math.floor(elapsed / perChar)));

/** How many of a route's stops the train has reached at `progress` (0 to 1). A stop at the very start counts once the train leaves it. */
export function stopsReached(stops: readonly { at: number }[], progress: number): number {
  return stops.filter((s) => progress >= s.at).length;
}

export type VoyageStatus = "todo" | "doing" | "done";

/** What a stop reads as while the train is at `progress`: behind it is done, the one it has just reached is in progress, the rest wait. The last stop is done once the train arrives. */
export function voyageStatus(index: number, reached: number, progress: number, count: number): VoyageStatus {
  if (index < reached - 1) return "done";
  if (index === reached - 1) return index === count - 1 && progress >= 0.985 ? "done" : "doing";
  return "todo";
}
