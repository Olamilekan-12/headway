import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { join } from "@/lib/join";

type Shared = { label: string; hint?: string; error?: string; trailing?: ReactNode };

/**
 * A field: label above, a softly inset box below. Focus gives the whole box a signal border and a wide
 * halo; an error turns both red and is announced. The control inside draws no ring of its own, so there
 * is exactly one focus indicator, on the whole field.
 */
function Frame({ id, label, hint, error, trailing, children }: Shared & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink-2">
        {label}
      </label>
      <div className={join("flex items-center rounded-xl bg-surface shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.08)] ring-1 transition-[box-shadow,background] duration-200", error ? "ring-alarm focus-within:ring-2 focus-within:shadow-[0_0_0_4px_var(--alarm-wash)]" : "ring-edge hover:ring-ink-3 focus-within:ring-2 focus-within:ring-signal focus-within:shadow-[0_0_0_4px_var(--signal-wash)]")}>
        {children}
        {trailing}
      </div>
      {error ? (
        <p id={`${id}-note`} role="alert" className="mt-1.5 text-[13px] font-semibold text-alarm">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="mt-1.5 text-[13px] text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

const control = "block w-full min-w-0 flex-1 bg-transparent px-3.5 py-3 text-[15px] text-ink placeholder:text-ink-3 disabled:cursor-not-allowed disabled:opacity-55";
const wiring = (id: string, error?: string, hint?: string) => ({ "data-bare": true, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? `${id}-note` : undefined });

export function Entry({ label, hint, error, trailing, id, className, ...props }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} label={label} hint={hint} error={error} trailing={trailing}>
      <input id={fid} className={join(control, className)} {...wiring(fid, error, hint)} {...props} />
    </Frame>
  );
}

export function EntryArea({ label, hint, error, trailing, id, className, ...props }: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} label={label} hint={hint} error={error} trailing={trailing}>
      <textarea id={fid} rows={3} className={join(control, "resize-y", className)} {...wiring(fid, error, hint)} {...props} />
    </Frame>
  );
}

/** A native select, so it works with every keyboard and screen reader, dressed to match. */
export function EntryChoice({ label, hint, error, id, className, children, ...props }: Omit<Shared, "trailing"> & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} label={label} hint={hint} error={error}>
      <select id={fid} className={join(control, "cursor-pointer appearance-none pr-10", className)} {...wiring(fid, error, hint)} {...props}>
        {children}
      </select>
      <svg viewBox="0 0 20 20" aria-hidden className="pointer-events-none -ml-9 mr-3 size-4 shrink-0 text-ink-2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5.5 8 4.5 4.5L14.5 8" />
      </svg>
    </Frame>
  );
}
