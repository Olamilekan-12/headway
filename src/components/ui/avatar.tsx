import { join } from "@/lib/join";
import { LINE_FILL } from "@/lib/lines";
import { colourOf, initialsOf } from "@/lib/people";

const sizes = { sm: "size-7 text-[10px]", md: "size-9 text-[12px]", lg: "size-12 text-[16px]" } as const;

/** A person as a roundel: their initials on a colour that is theirs alone. Decorative beside a name; named when alone. */
export function Avatar({ id, name, size = "md", named = false, className }: { id: string; name: string; size?: keyof typeof sizes; named?: boolean; className?: string }) {
  return (
    <span
      {...(named ? { role: "img", "aria-label": name } : { "aria-hidden": true })}
      title={name}
      className={join("inline-grid shrink-0 place-items-center rounded-full font-bold leading-none shadow-[0_0_0_2px_var(--surface)]", LINE_FILL[colourOf(id)], sizes[size], className)}
    >
      {initialsOf(name)}
    </span>
  );
}
