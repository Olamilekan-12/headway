import type { HTMLAttributes } from "react";
import { join } from "@/lib/join";

/** A keyboard key: a small raised cap with a hard edge underneath, the way a real one sits. */
export function Key({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <kbd className={join("inline-grid h-6 min-w-6 place-items-center rounded-md bg-surface px-1.5 font-mono text-[11px] font-medium text-ink-2 shadow-[0_1px_0_1px_var(--edge),0_2px_3px_oklch(0.2_0.05_268/0.12)]", className)} {...props} />;
}
