import type { CSSProperties, HTMLAttributes } from "react";
import { join } from "@/lib/join";
import { lineColor, type Line } from "@/lib/lines";

type Tone = "plain" | "signal" | "go" | "hold" | "alarm";

const tones: Record<Tone, string> = {
  plain: "bg-sunk text-ink-2",
  signal: "bg-signal-wash text-signal",
  go: "bg-go-wash text-go",
  hold: "bg-hold-wash text-hold",
  alarm: "bg-alarm-wash text-alarm",
};

/** A label. With `line` it starts with a dot in that project's colour. */
export function Chip({ tone = "plain", line, className, style, children, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone; line?: Line }) {
  return (
    <span style={{ ...(line ? ({ "--stripe": lineColor(line) } as CSSProperties) : null), ...style }} className={join("inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-0.5 text-[12px] font-semibold leading-5", tones[tone], className)} {...props}>
      {line && <span aria-hidden className="size-2 rounded-full bg-[var(--stripe)]" />}
      {children}
    </span>
  );
}
