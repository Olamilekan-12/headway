"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { NightIcon, OverviewIcon, SearchIcon, UserIcon } from "@/components/icons";
import { LineBullet } from "@/components/ui/bullet";
import { StopGlyph } from "@/components/ui/glyphs";
import { browserDb } from "@/lib/db/browser";
import { searchTasks } from "@/lib/data/task-detail";
import { join } from "@/lib/join";
import type { Line } from "@/lib/lines";
import { parseKey, rank } from "@/lib/search";
import { changeService } from "@/lib/theme";

export type PaletteLine = { code: string; name: string; line: Line };
type Item = { id: string; name: string; hint?: string; icon: ReactNode; run: () => void };

// The server cannot know the reader's keyboard, so it says Ctrl and the browser corrects it.
const noSubscribe = () => () => {};
const readMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** The button that sits in the header, and the palette it opens. Control or Command and K opens it from anywhere. */
export function CommandPalette({ slug, workspaceId, lines }: { slug: string; workspaceId: string; lines: PaletteLine[] }) {
  const [open, setOpen] = useState(false);
  const mac = useSyncExternalStore(noSubscribe, readMac, () => false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search and jump"
        aria-haspopup="dialog"
        className="flex h-10 items-center gap-2.5 rounded-xl bg-sunk px-3 text-[14px] font-semibold text-ink-2 ring-1 ring-hair transition-colors hover:text-ink hover:ring-edge sm:min-w-52"
      >
        <SearchIcon className="size-[18px]" />
        <span className="hidden flex-1 text-left sm:inline">Search</span>
        <kbd className="hidden rounded-md bg-surface px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-3 shadow-lift ring-1 ring-hair sm:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      {open && <Palette slug={slug} workspaceId={workspaceId} lines={lines} onClose={() => setOpen(false)} />}
    </>
  );
}

function Palette({ slug, workspaceId, lines, onClose }: { slug: string; workspaceId: string; lines: PaletteLine[]; onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const listId = useId();
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  // Searching waits for a pause in typing, so each keystroke is not a request.
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 180);
    return () => clearTimeout(t);
  }, [text]);

  const key = parseKey(term);
  const wantsTasks = term.length >= 2;
  const found = useQuery({
    queryKey: ["search", workspaceId, term],
    queryFn: () => searchTasks(browserDb(), workspaceId, term, key),
    enabled: wantsTasks,
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });

  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  const commands: Item[] = useMemo(
    () => [
      { id: "overview", name: "Go to Overview", icon: <OverviewIcon className="size-5" />, run: () => go(`/w/${slug}`) },
      { id: "team", name: "Go to Team", icon: <UserIcon className="size-5" />, run: () => go(`/w/${slug}/team`) },
      ...lines.map((l) => ({ id: `line-${l.code}`, name: `Go to ${l.name}`, hint: l.code, icon: <LineBullet line={l.line} letter={l.name} size="sm" />, run: () => go(`/w/${slug}/p/${encodeURIComponent(l.code)}`) })),
      {
        id: "service",
        name: "Switch day and night service",
        icon: <NightIcon className="size-5" />,
        run: () => {
          onClose();
          const night = document.documentElement.dataset.service === "night";
          changeService(night ? "day" : "night", { x: window.innerWidth / 2, y: 80 });
        },
      },
    ],
    // go and onClose are stable enough for one open palette; the lines and slug are what can differ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, lines],
  );
  const matches = rank(commands, text);
  const hits: Item[] = wantsTasks
    ? (found.data ?? []).map((h) => ({
        id: `task-${h.id}`,
        name: `${h.project.code}-${h.number} ${h.title}`,
        icon: <LineBullet line={h.project.line as Line} letter={h.project.name} size="sm" />,
        run: () => go(`/w/${slug}/p/${encodeURIComponent(h.project.code)}?task=${h.number}`),
        status: h.status,
        title: h.title,
        code: `${h.project.code}-${h.number}`,
      }))
    : [];
  // Tasks come first when what was typed looks like a key or is long enough to be a search; commands first otherwise.
  const items = key || wantsTasks ? [...hits, ...matches] : matches;
  const active = Math.min(at, Math.max(items.length - 1, 0));

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setAt((active + step + items.length) % Math.max(items.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[active]?.run();
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search and jump"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="sheet mx-auto mt-[10dvh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none overflow-visible bg-transparent p-0 text-ink"
    >
      <div className="overflow-hidden rounded-[22px] bg-surface shadow-lift-lg ring-1 ring-hair">
        <div className="flex items-center gap-3 border-b border-hair px-5">
          <SearchIcon className="size-5 shrink-0 text-ink-3" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${items[active].id}` : undefined}
            aria-label="Search tasks and places"
            autoComplete="off"
            spellCheck={false}
            value={text}
            placeholder="Find a task, or go to a line"
            onChange={(e) => {
              setText(e.target.value);
              setAt(0);
            }}
            onKeyDown={onKey}
            className="h-14 min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <kbd className="hidden rounded-md bg-sunk px-1.5 py-0.5 font-mono text-[11px] text-ink-3 sm:block">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(24rem,60dvh)] overflow-y-auto p-2">
          {items.map((item, i) => {
            const task = item as Item & { status?: Parameters<typeof StopGlyph>[0]["status"]; title?: string; code?: string };
            return (
              <li key={item.id} role="option" id={`${listId}-${item.id}`} aria-selected={i === active}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={item.run}
                  onPointerMove={() => setAt(i)}
                  className={join("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", i === active ? "bg-signal-wash" : "")}
                >
                  <span className="grid w-6 shrink-0 place-items-center text-ink-2">{item.icon}</span>
                  {task.status ? (
                    <>
                      <span className="shrink-0 font-mono text-[12px] text-ink-3">{task.code}</span>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{task.title}</span>
                      <StopGlyph status={task.status} className="size-4" />
                    </>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{item.name}</span>
                      {item.hint && <span className="font-mono text-[12px] text-ink-3">{item.hint}</span>}
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {items.length === 0 && (
          <p role="status" className="px-5 pb-8 pt-4 text-center text-[14.5px] text-ink-2">
            {found.isFetching ? "Searching" : found.isError ? "Search is not working right now. The places above still are." : `Nothing matches “${text.trim()}”.`}
          </p>
        )}
        <p aria-hidden className="flex items-center gap-4 border-t border-hair px-5 py-2.5 text-[12px] text-ink-3">
          <span>Up and down to choose</span>
          <span>Enter to open</span>
        </p>
      </div>
    </dialog>
  );
}
