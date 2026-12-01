"use client";

import { useSyncExternalStore } from "react";
import { greeting } from "@/lib/people";

const never = () => () => {};

/** "Good morning" by the reader's own clock. The server does not know it, so it says "Welcome back" first. */
export function Greeting({ name }: { name: string }) {
  const hello = useSyncExternalStore(never, () => greeting(new Date().getHours()), () => "Welcome back");
  return (
    <>
      {hello}, {name}.
    </>
  );
}
