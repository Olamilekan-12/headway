"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A panel that slides in from the right edge, or up from the bottom on a phone. Like Dialog it is the
 * browser's own modal <dialog>: focus is held inside, the page behind is inert, Escape closes it and focus
 * returns to what opened it. The caller supplies the whole inside, including its heading, and names it.
 */
export function Drawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const closedByPage = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      closedByPage.current = true;
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={() => {
        if (closedByPage.current) closedByPage.current = false;
        else onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="drawer fixed inset-x-0 bottom-0 top-auto m-0 h-[min(92dvh,52rem)] max-h-none w-full max-w-none overflow-hidden rounded-t-[28px] bg-surface p-0 text-ink shadow-lift-lg ring-1 ring-hair sm:inset-y-0 sm:left-auto sm:right-0 sm:h-dvh sm:w-[min(36rem,100vw)] sm:rounded-l-[28px] sm:rounded-tr-none"
    >
      {open && children}
    </dialog>
  );
}
