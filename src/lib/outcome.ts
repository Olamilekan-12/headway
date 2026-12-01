/** What a server action hands back: a value, or a sentence a person can act on. Never an exception. */
export type Outcome<T> = { ok: true; value: T } | { ok: false; message: string };

export const done = <T,>(value: T): Outcome<T> => ({ ok: true, value });
export const fail = (message: string): { ok: false; message: string } => ({ ok: false, message });

/** Turn a database error into words a person can use. Unknown errors never leak internals. */
export function refuse(error: { code?: string; message?: string }): { ok: false; message: string } {
  switch (error.code) {
    case "42501":
      return fail("You do not have permission to do that.");
    case "23505":
      return fail("That already exists.");
    case "23514":
      return fail(error.message?.includes("owner") ? "A workspace needs at least one owner." : "One of the values was not accepted.");
    case "23503":
      return fail("That refers to something that no longer exists.");
    case "54000":
      return fail("You already own five workspaces. Delete one to make another.");
    case "P0002":
      return fail("That invite is not valid. It may have expired or already been used.");
    default:
      return fail("Something went wrong on our side. Please try again.");
  }
}
