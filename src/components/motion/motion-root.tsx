"use client";

import { MotionConfig } from "motion/react";

/** Every animation below this point respects the reader's "reduce motion" setting: movement is dropped, state changes still show. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
