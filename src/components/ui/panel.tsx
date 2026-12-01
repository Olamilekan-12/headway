import type { CSSProperties, HTMLAttributes } from "react";
import { join } from "@/lib/join";
import { lineColor, type Line } from "@/lib/lines";

type Props = HTMLAttributes<HTMLElement> & {
  /** Runs this project's line along the top edge, the way a route runs along a platform sign. */
  line?: Line;
  /** A deeper shadow, for the one panel on a page that everything else sits around. */
  tall?: boolean;
  as?: "div" | "section" | "article" | "aside" | "li";
};

/** A raised surface: hairline edge, soft layered shadow, generous corners. With `line`, the project's colour runs across the top. */
export function Panel({ line, tall, as: Tag = "div", className, style, children, ...props }: Props) {
  return (
    <Tag style={{ ...(line ? ({ "--stripe": lineColor(line) } as CSSProperties) : null), ...style }} className={join("relative rounded-[20px] bg-surface ring-1 ring-hair", tall ? "shadow-lift-lg" : "shadow-lift", className)} {...props}>
      {line && <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-1 rounded-b-full bg-[var(--stripe)]" />}
      {children}
    </Tag>
  );
}
