"use client";

import { LINES, LINE_FILL, LINE_NAME, type Line } from "@/lib/lines";
import { join } from "@/lib/join";

/**
 * Pick one of the eight line colours. These are real radio buttons, so the group, the arrow keys and the
 * form value all work natively; the colours are only dressing. The chosen one lifts and gains a ring.
 */
export function LinePicker({
  name,
  value,
  onChange,
  label,
  error,
}: {
  name: string;
  value: Line;
  onChange: (l: Line) => void;
  label: string;
  error?: string;
}) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-2 text-[13px] font-semibold text-ink-2">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {LINES.map((l) => (
          <label key={l} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={l}
              checked={value === l}
              onChange={() => onChange(l)}
              className="peer sr-only"
            />
            <span
              className={join(
                "grid size-8 place-items-center rounded-full shadow-[0_0_0_2px_var(--surface)] transition-[transform,box-shadow] duration-200 ease-[var(--ease-spring)] hover:scale-110",
                "peer-checked:scale-110 peer-checked:shadow-[0_0_0_3px_var(--surface),0_0_0_5.5px_var(--ink)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-signal",
                LINE_FILL[l],
              )}
            >
              <span className="sr-only">{LINE_NAME[l]}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p
          id={`${name}-error`}
          role="alert"
          className="mt-1.5 text-[13px] font-semibold text-alarm"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
