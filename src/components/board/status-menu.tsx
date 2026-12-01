"use client";

import { CheckIcon } from "@/components/icons";
import { StopGlyph } from "@/components/ui/glyphs";
import { Popover } from "@/components/ui/popover";
import { BOARD_STATUSES, STATUS_LABEL, type Status } from "@/lib/status";

const CHOICES: readonly Status[] = [...BOARD_STATUSES, "dropped"];

/**
 * The status of a task as a button that moves it. This is the way to move a task without dragging, which a
 * keyboard or a screen reader cannot do, and which is often awkward on a phone. Choosing a status puts the
 * task at the end of that column.
 */
export function StatusMenu({
  taskLabel,
  status,
  onChoose,
}: {
  taskLabel: string;
  status: Status;
  onChoose: (to: Status) => void;
}) {
  return (
    <Popover
      label={`${taskLabel}: ${STATUS_LABEL[status]}. Move to another status`}
      align="right"
      panelClassName="w-52 !p-1.5"
      trigger={
        <span className="grid size-8 place-items-center rounded-full transition-colors hover:bg-sunk">
          <StopGlyph status={status} className="size-[18px]" />
        </span>
      }
    >
      {(close) => (
        <ul>
          {CHOICES.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => {
                  close();
                  if (s !== status) onChoose(s);
                }}
                aria-current={s === status ? "true" : undefined}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[14px] font-semibold transition-colors hover:bg-sunk"
              >
                <StopGlyph status={s} className="size-4" />
                <span className="flex-1">{STATUS_LABEL[s]}</span>
                {s === status && <CheckIcon className="size-4 text-signal" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Popover>
  );
}
