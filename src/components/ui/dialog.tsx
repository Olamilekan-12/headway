"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";
import { join } from "@/lib/join";

/**
 * A sheet that opens over the page. It is the browser's own modal dialog, so focus is held inside it,
 * everything behind is inert, Escape closes it and focus returns to what opened it, all without code.
 * Pressing the dimmed area outside closes it too. The glide in and out is in the stylesheet (.sheet).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // Set when the page closes the dialog, so the browser's own "closed" event that follows is not reported a second time.
  const closedByPage = useRef(false);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The browser focuses the first thing in the dialog, which is the close button. A form wants its first field instead.
      body.current
        ?.querySelector<HTMLElement>(
          "input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])",
        )
        ?.focus();
    }
    if (!open && dialog.open) {
      closedByPage.current = true;
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-note` : undefined}
      onClose={() => {
        if (closedByPage.current) closedByPage.current = false;
        else onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={join(
        "sheet m-auto w-[min(34rem,calc(100vw-1.5rem))] max-w-none overflow-visible bg-transparent p-0 text-ink",
        className,
      )}
    >
      <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] bg-surface p-6 shadow-lift-lg ring-1 ring-hair sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={`${id}-title`} className="text-[1.6rem]">
              {title}
            </h2>
            {description && (
              <p
                id={`${id}-note`}
                className="mt-1.5 max-w-sm text-[14.5px] leading-relaxed text-ink-2"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <div ref={body} className="mt-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}
