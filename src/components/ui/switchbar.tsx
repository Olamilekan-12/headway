"use client";

import { motion } from "motion/react";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { join } from "@/lib/join";

export type SwitchItem<V extends string> = { value: V; label: string; icon?: ReactNode };

export const switchTabId = (id: string, value: string) => `${id}-tab-${value}`;
export const switchPanelId = (id: string) => `${id}-panel`;

/**
 * A row of connected segments for choosing one view of the same work, with a pill that glides to the
 * chosen one. It follows the tabs pattern: one stop in the tab order, arrow keys and Home/End move and
 * choose, and the matching panel is named after the selected segment through `switchPanelId` and `switchTabId`.
 */
export function Switchbar<V extends string>({ id, label, items, value, onChange, className }: { id: string; label: string; items: readonly SwitchItem<V>[]; value: V; onChange: (v: V) => void; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, index: number) {
    const last = items.length - 1;
    const next = e.key === "ArrowRight" ? (index === last ? 0 : index + 1) : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    onChange(items[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={join("relative inline-flex rounded-xl bg-sunk p-1 shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.1)]", className)}>
      {items.map((item, i) => {
        const on = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={switchTabId(id, item.value)}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={switchPanelId(id)}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={join("relative inline-flex h-9 items-center gap-2 rounded-[9px] px-3.5 text-sm font-semibold transition-colors duration-200", on ? "text-ink" : "text-ink-2 hover:text-ink")}
          >
            {on && <motion.span layoutId={`${id}-pill`} transition={{ type: "spring", stiffness: 520, damping: 38 }} className="absolute inset-0 rounded-[9px] bg-surface shadow-[0_1px_2px_oklch(0.2_0.05_268/0.18),0_4px_10px_-4px_oklch(0.2_0.05_268/0.2)] ring-1 ring-hair" />}
            <span className="relative z-10 inline-flex items-center gap-2">
              {item.icon}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
