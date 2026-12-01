"use client";

import { useSyncExternalStore } from "react";

// The current minute, so every call within a minute agrees (a changing value would make React loop), refreshed every 30 seconds.
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
};
const minute = () => Math.floor(Date.now() / 60_000);

/** The current time in minutes since 1970, kept current. It is -1 on the server, which cannot know the reader's clock; show something time-independent until it is not. */
export const useMinute = () => useSyncExternalStore(subscribe, minute, () => -1);
