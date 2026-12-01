import { join } from "@/lib/join";
import { LINE_FILL, LINE_NAME, type Line } from "@/lib/lines";

const sizes = { sm: "size-6 text-[11px]", md: "size-8 text-[14px]", lg: "size-11 text-[20px]" } as const;

/**
 * A project's line bullet: a roundel in its colour carrying one letter. When the bullet stands alone it
 * names the line to assistive tech; beside the project's name it is decoration and says nothing.
 */
export function LineBullet({ line, letter, size = "md", named = false, className }: { line: Line; letter: string; size?: keyof typeof sizes; named?: boolean; className?: string }) {
  const mark = letter.slice(0, 1).toUpperCase();
  return (
    <span
      {...(named ? { role: "img", "aria-label": `${LINE_NAME[line]} line ${mark}` } : { "aria-hidden": true })}
      className={join("inline-grid shrink-0 place-items-center rounded-full font-display font-bold leading-none shadow-[0_0_0_2px_var(--surface),0_3px_8px_-2px_oklch(0.2_0.05_268/0.4)]", LINE_FILL[line], sizes[size], className)}
    >
      {mark}
    </span>
  );
}
