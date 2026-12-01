const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** "just now", "5 minutes ago", "yesterday", "3 days ago", then a date. */
export function ago(iso: string, now = Date.now()): string {
  const ms = now - Date.parse(iso);
  if (ms < MIN) return "just now";
  if (ms < 60 * MIN) {
    const m = Math.floor(ms / MIN);
    return `${m} ${m === 1 ? "minute" : "minutes"} ago`;
  }
  if (ms < DAY) {
    const h = Math.floor(ms / (60 * MIN));
    return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  }
  const d = Math.floor(ms / DAY);
  if (d === 1) return "yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** A day with no time zone in it: "2026-03-12" to "12 Mar". */
export function shortDay(day: string): string {
  const [, m, d] = day.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`;
}
