import { join } from "@/lib/join";

/**
 * The mark is an H built as a junction. Two lines run side by side, one azure and one vermilion, and a
 * third curves across from one to the other the way a track crosses over at a set of points, with an
 * interchange station where it meets each. The colours are the product's own line colours, so the mark
 * changes with the service. On a hover, and once on load, the lines draw themselves.
 */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className} strokeLinecap="round" strokeWidth="5.2">
      <path d="M9 7.5v25" pathLength="1" stroke="var(--line-5)" className="logo-draw" style={{ animationDelay: "0ms" }} />
      <path d="M31 7.5v25" pathLength="1" stroke="var(--line-1)" className="logo-draw" style={{ animationDelay: "140ms" }} />
      <path d="M9 27C18 27 22 13 31 13" pathLength="1" stroke="var(--line-2)" className="logo-draw" style={{ animationDelay: "300ms" }} />
      <circle cx="9" cy="27" r="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.4" className="logo-node" />
      <circle cx="31" cy="13" r="4" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.4" className="logo-node" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={join("group inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[1.4rem] font-bold leading-none tracking-[-0.04em] [font-variation-settings:'opsz'_48]">Headway</span>
    </span>
  );
}
