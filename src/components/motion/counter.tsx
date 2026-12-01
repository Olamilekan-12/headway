"use client";

import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/** A number that counts to its new value instead of jumping. Reads as plain text, so assistive tech just hears the number. */
export function Counter({ value, className, suffix = "" }: { value: number; className?: string; suffix?: string }) {
  const reduce = useReducedMotion();
  const motion = useMotionValue(value);
  const [shown, setShown] = useState(value);
  useMotionValueEvent(motion, "change", (v) => setShown(Math.round(v)));
  useEffect(() => {
    if (reduce) {
      motion.set(value);
      return;
    }
    const controls = animate(motion, value, { duration: 0.7, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [value, reduce, motion]);
  return (
    <span className={className}>
      {reduce ? value : shown}
      {suffix}
    </span>
  );
}
