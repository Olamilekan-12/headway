import { join } from "@/lib/join";
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status } from "@/lib/status";

const statusTone: Record<Status, string> = { backlog: "text-ink-3", todo: "text-ink-2", doing: "text-signal", review: "text-hold", done: "text-go", dropped: "text-ink-3" };

/**
 * A station glyph for a task's status. The shape carries the meaning, not just the colour: dashed ring,
 * hollow ring, half filled, ringed dot, filled with a tick, struck through. It is announced as its name.
 */
export function StopGlyph({ status, className = "size-4" }: { status: Status; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" role="img" aria-label={STATUS_LABEL[status]} className={join("shrink-0", statusTone[status], className)} fill="none" stroke="currentColor" strokeWidth="2">
      {status === "backlog" && <circle cx="8" cy="8" r="6" strokeDasharray="2.6 2.6" />}
      {status === "todo" && <circle cx="8" cy="8" r="6" />}
      {status === "doing" && (
        <>
          <circle cx="8" cy="8" r="6" />
          <path d="M8 3.6a4.4 4.4 0 0 0 0 8.8z" fill="currentColor" stroke="none" />
        </>
      )}
      {status === "review" && (
        <>
          <circle cx="8" cy="8" r="6" />
          <circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" />
        </>
      )}
      {status === "done" && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" />
          <path d="m5 8.2 2.1 2.1L11 6" stroke="var(--surface)" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {status === "dropped" && (
        <>
          <circle cx="8" cy="8" r="6" />
          <path d="M5 8h6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

const bars: Record<Priority, number> = { none: 0, low: 1, medium: 2, high: 3, urgent: 3 };

/** Priority as rising bars, like signal strength. Urgent is its own shape (a red plate with a mark), so it never relies on colour alone. */
export function PriorityGlyph({ priority, className = "size-4" }: { priority: Priority; className?: string }) {
  if (priority === "urgent") {
    return (
      <svg viewBox="0 0 16 16" role="img" aria-label={PRIORITY_LABEL.urgent} className={join("shrink-0 text-alarm", className)}>
        <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="currentColor" />
        <path d="M8 4.6v4.2" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="8" cy="11.4" r="1.1" fill="var(--surface)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" role="img" aria-label={PRIORITY_LABEL[priority]} className={join("shrink-0 text-ink-2", className)}>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={2 + i * 4.5} y={11 - i * 3.5} width="3" height={3 + i * 3.5} rx="0.8" fill="currentColor" opacity={i < bars[priority] ? 1 : 0.22} />
      ))}
    </svg>
  );
}
