"use client";

import { useMinute } from "@/lib/use-minute";
import { ago } from "@/lib/when";

/** How long ago something happened, kept current. The server cannot know the reader's clock, so it prints the date and the browser takes over. */
export function Ago({ iso }: { iso: string }) {
  const now = useMinute();
  const text =
    now === -1
      ? new Date(iso).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        })
      : ago(iso, now * 60_000);
  return (
    <time
      dateTime={iso}
      title={
        new Date(iso).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC"
      }
    >
      {text}
    </time>
  );
}
