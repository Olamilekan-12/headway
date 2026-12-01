import type { ButtonHTMLAttributes, MouseEvent, Ref } from "react";
import { join } from "@/lib/join";
import { SpinnerIcon } from "@/components/icons";

export type Look = "solid" | "plate" | "quiet" | "alarm" | "glass";
export type Size = "sm" | "md" | "lg" | "icon";

const looks: Record<Look, string> = {
  solid:
    "bg-signal text-signal-ink shadow-[0_1px_0_oklch(1_0_0/0.28)_inset,0_1px_2px_oklch(0.25_0.12_266/0.45),0_8px_18px_-8px_var(--signal)] hover:-translate-y-0.5 hover:bg-signal-hi hover:shadow-[0_1px_0_oklch(1_0_0/0.3)_inset,0_2px_4px_oklch(0.25_0.12_266/0.4),0_14px_24px_-8px_var(--signal)]",
  plate: "bg-surface text-ink shadow-lift ring-1 ring-hair hover:-translate-y-0.5 hover:ring-edge",
  quiet: "text-ink hover:bg-sunk",
  /** For use on the always-dark map panel. */
  glass: "bg-white/10 text-white ring-1 ring-white/25 backdrop-blur hover:-translate-y-0.5 hover:bg-white/16",
  alarm: "bg-alarm-wash text-alarm ring-1 ring-alarm/30 hover:bg-alarm hover:text-surface",
};

const sizes: Record<Size, string> = {
  sm: "h-9 gap-1.5 rounded-[10px] px-3.5 text-[13px]",
  md: "h-11 gap-2 rounded-xl px-5 text-[15px]",
  lg: "h-[52px] gap-2.5 rounded-[14px] px-7 text-base",
  icon: "size-11 rounded-xl",
};

/** The class list of an action, for a link that should look like one. */
export const actionClass = (look: Look = "plate", size: Size = "md") =>
  join(
    "group/action inline-flex select-none items-center justify-center whitespace-nowrap font-semibold tracking-[-0.005em] transition-[background,color,box-shadow,transform] duration-200 ease-out",
    "active:translate-y-0 active:scale-[0.97] aria-disabled:pointer-events-none aria-disabled:opacity-60 disabled:pointer-events-none disabled:opacity-45",
    looks[look],
    sizes[size],
  );

export type ActionProps = ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; size?: Size; ref?: Ref<HTMLButtonElement> } & {
  /** The work is under way. The action keeps its width and its place in the tab order, but ignores presses. */
  busy?: boolean;
};

/**
 * A button that lifts on hover and presses in on click. While busy it shows a spinner and swallows
 * clicks, so a double press cannot submit twice, yet it never leaves the tab order the way `disabled` would.
 */
export function Action({ look, size, busy = false, type = "button", className, children, onClick, ...props }: ActionProps) {
  const guard = (e: MouseEvent<HTMLButtonElement>) => {
    if (busy) return e.preventDefault();
    onClick?.(e);
  };
  return (
    <button type={type} aria-busy={busy || undefined} aria-disabled={busy || undefined} onClick={guard} className={join(actionClass(look, size), className)} {...props}>
      {busy && <SpinnerIcon className="size-4" />}
      {children}
    </button>
  );
}
