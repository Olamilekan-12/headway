"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { tasksKey } from "@/components/board/use-board";
import { Ago } from "@/components/ago";
import { CloseIcon, CommentIcon, LinkIcon, TrashIcon } from "@/components/icons";
import { Action } from "@/components/ui/action";
import { Avatar } from "@/components/ui/avatar";
import { LineBullet } from "@/components/ui/bullet";
import { useLive } from "@/components/live/live-provider";
import { Drawer } from "@/components/ui/drawer";
import { PriorityGlyph, StopGlyph } from "@/components/ui/glyphs";
import type { MemberRow, Project } from "@/lib/data/queries";
import type { BoardTask } from "@/lib/data/tasks";
import { announce } from "@/lib/notice";
import { viewing } from "@/lib/presence";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, type Priority, type Status } from "@/lib/status";
import { shortDay } from "@/lib/when";
import { statusPatch, useAddComment, useComments, useDeleteComment, useDeleteTask, useDetail, useEditTask } from "./use-task";

export type DrawerRights = { edit: boolean; comment: boolean; deleteAny: boolean; deleteOwn: boolean; moderate: boolean };

type Props = {
  project: Project;
  workspaceId: string;
  me: string;
  /** The task being looked at, or null when the drawer is shut. */
  task: BoardTask | null;
  members: MemberRow[];
  rights: DrawerRights;
  onClose: () => void;
};

/** One task in full: its fields, its description, and the conversation under it. Changes save as they are made. */
export function TaskDrawer({ task, onClose, ...rest }: Props) {
  return (
    <Drawer open={task !== null} onClose={onClose} label={task ? `${rest.project.code}-${task.number}: ${task.title}` : "Task"}>
      {task && <Inside key={task.id} task={task} onClose={onClose} {...rest} />}
    </Drawer>
  );
}

const field =
  "w-full min-w-0 cursor-pointer appearance-none rounded-xl bg-transparent py-2 pl-9 pr-3 text-[14px] font-semibold text-ink ring-1 ring-transparent transition-[box-shadow,background] hover:bg-sunk focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-signal disabled:cursor-default disabled:opacity-100 disabled:hover:bg-transparent";

function Prop({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <span className="text-[13px] font-semibold text-ink-3">{label}</span>
      <span className="relative block">
        <span aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2">
          {icon}
        </span>
        {children}
      </span>
    </label>
  );
}

function Inside({ project, workspaceId, me, task, members, rights, onClose }: Omit<Props, "task"> & { task: BoardTask }) {
  const client = useQueryClient();
  const tasks = client.getQueryData<BoardTask[]>(tasksKey(project.id)) ?? [];
  const edit = useEditTask(project.id, task.id);
  const detail = useDetail(task.id);
  const names = new Map(members.map((m) => [m.user_id, m.name]));
  const key = `${project.code}-${task.number}`;
  const canEdit = rights.edit;
  const [confirming, setConfirming] = useState(false);
  const del = useDeleteTask(project.id, onClose);
  const mine = detail.data?.created_by === me;
  const mayDelete = rights.deleteAny || (rights.deleteOwn && mine);
  const alongside = viewing(useLive().here, project.code, task.number);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-hair px-5 py-3.5 sm:px-7">
        <LineBullet line={project.line as 1} letter={project.name} size="sm" />
        <p className="font-mono text-[13px] font-medium text-ink-2">{key}</p>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set("task", String(task.number));
              navigator.clipboard?.writeText(url.toString()).then(() => announce("Link copied"), () => announce("Could not copy the link", "alarm"));
            }}
            aria-label={`Copy a link to ${key}`}
            className="grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
          >
            <LinkIcon />
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunk hover:text-ink">
            <CloseIcon />
          </button>
        </div>
      </header>

      {alongside.length > 0 && (
        <p role="status" className="flex items-center gap-2.5 border-b border-hair bg-signal-wash px-5 py-2 text-[13px] font-semibold text-signal sm:px-7">
          <span className="flex -space-x-2">
            {alongside.map((p) => (
              <Avatar key={p.id} id={p.id} name={p.name} size="sm" className="!size-5 !text-[8px]" />
            ))}
          </span>
          {alongside.map((p) => p.name.split(" ")[0]).join(" and ")} {alongside.length === 1 ? "has" : "have"} this open too
        </p>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-6 sm:px-7">
        <Title key={task.title} value={task.title} canEdit={canEdit} onSave={(title) => edit.mutate({ title })} />

        <div className="mt-5 grid gap-1">
          <Prop label="Status" icon={<StopGlyph status={task.status} className="size-4" />}>
            <select
              className={field}
              disabled={!canEdit}
              value={task.status}
              onChange={(e) => edit.mutate(statusPatch(tasks, task.id, e.target.value as Status))}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Prop>
          <Prop label="Priority" icon={<PriorityGlyph priority={task.priority} />}>
            <select className={field} disabled={!canEdit} value={task.priority} onChange={(e) => edit.mutate({ priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </Prop>
          <Prop
            label="Assignee"
            icon={task.assignee_id && names.get(task.assignee_id) ? <Avatar id={task.assignee_id} name={names.get(task.assignee_id)!} size="sm" className="!size-5 !text-[8px]" /> : <span className="block size-5 rounded-full border-2 border-dashed border-edge" />}
          >
            <select className={field} disabled={!canEdit} value={task.assignee_id ?? ""} onChange={(e) => edit.mutate({ assignee_id: e.target.value || null })}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Prop>
          <Prop label="Due" icon={<span className="block size-4 rounded-[5px] border-2 border-ink-3" />}>
            <input
              type="date"
              aria-label="Due date"
              className={field}
              disabled={!canEdit}
              value={task.due_on ?? ""}
              onChange={(e) => edit.mutate({ due_on: e.target.value || null })}
            />
          </Prop>
        </div>

        <Description
          key={detail.data?.id ?? "loading"}
          loading={detail.isPending}
          failed={detail.isError}
          value={detail.data?.description ?? ""}
          canEdit={canEdit}
          onSave={(description) => edit.mutate({ description })}
        />

        <Conversation taskId={task.id} workspaceId={workspaceId} me={me} names={names} canComment={rights.comment} moderate={rights.moderate} />

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-hair pt-5 text-[13px] text-ink-3">
          <p>
            {detail.data ? (
              <>
                Added <Ago iso={detail.data.created_at} />
                {detail.data.created_by && names.get(detail.data.created_by) ? ` by ${names.get(detail.data.created_by)}` : ""}
                {task.due_on ? ` · due ${shortDay(task.due_on)}` : ""}
              </>
            ) : (
              " "
            )}
          </p>
          {mayDelete &&
            (confirming ? (
              <span className="flex items-center gap-2" role="group" aria-label={`Delete ${key}?`}>
                <span className="font-semibold text-ink">Delete {key}?</span>
                <Action look="alarm" size="sm" busy={del.isPending} onClick={() => del.mutate(task.id)}>
                  Delete
                </Action>
                <Action look="quiet" size="sm" onClick={() => setConfirming(false)}>
                  Keep it
                </Action>
              </span>
            ) : (
              <Action look="quiet" size="sm" onClick={() => setConfirming(true)}>
                <TrashIcon className="size-4" />
                Delete task
              </Action>
            ))}
        </footer>
      </div>
    </div>
  );
}

/** The title, edited in place. It saves when you leave it or press Enter; an empty title is put back. */
function Title({ value, canEdit, onSave }: { value: string; canEdit: boolean; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  const box = useRef<HTMLTextAreaElement>(null);
  const commit = () => {
    const next = draft.trim();
    if (!next) return setDraft(value);
    if (next !== value) onSave(next);
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);
  if (!canEdit) return <h2 className="text-[clamp(1.4rem,3.4vw,1.9rem)] leading-tight">{value}</h2>;
  return (
    <textarea
      ref={box}
      aria-label="Title"
      rows={1}
      maxLength={200}
      value={draft}
      onChange={(e) => setDraft(e.target.value.replace(/\n/g, " "))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className="-mx-2 block w-[calc(100%+1rem)] resize-none rounded-xl bg-transparent px-2 py-1 font-display text-[clamp(1.4rem,3.4vw,1.9rem)] font-bold leading-tight tracking-[-0.02em] text-ink ring-1 ring-transparent transition-[box-shadow,background] hover:bg-sunk focus:bg-surface focus:outline-none focus:ring-2 focus:ring-signal"
    />
  );
}

/** The description. It saves a moment after typing stops, and again when the drawer closes, so nothing typed is lost. */
function Description({ value, canEdit, loading, failed, onSave }: { value: string; canEdit: boolean; loading: boolean; failed: boolean; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  const saved = useRef(value);
  const latest = useRef({ draft, onSave });
  useEffect(() => {
    latest.current = { draft, onSave };
  });
  const flush = () => {
    const { draft: text, onSave: save } = latest.current;
    if (text !== saved.current) {
      saved.current = text;
      save(text);
    }
  };
  useEffect(() => {
    const t = setTimeout(flush, 900);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => () => flush(), []);

  return (
    <section className="mt-8" aria-labelledby="desc-title">
      <h3 id="desc-title" className="mb-2 font-sans text-[13px] font-semibold tracking-normal text-ink-3">
        Description
      </h3>
      {failed ? (
        <p role="alert" className="rounded-xl bg-alarm-wash px-4 py-3 text-[14px] font-semibold text-alarm">
          The description could not be loaded. Close this and open the task again.
        </p>
      ) : loading ? (
        <div aria-hidden className="h-24 animate-pulse rounded-xl bg-sunk" />
      ) : canEdit ? (
        <textarea
          aria-labelledby="desc-title"
          rows={5}
          maxLength={20000}
          value={draft}
          placeholder="What is this, and what does done look like?"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={flush}
          className="block min-h-28 w-full resize-y rounded-xl bg-sunk/60 px-4 py-3 text-[15px] leading-relaxed text-ink ring-1 ring-transparent transition-[box-shadow,background] placeholder:text-ink-3 hover:bg-sunk focus:bg-surface focus:outline-none focus:ring-2 focus:ring-signal"
        />
      ) : (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-2">{value || "No description."}</p>
      )}
    </section>
  );
}

function Conversation({ taskId, workspaceId, me, names, canComment, moderate }: { taskId: string; workspaceId: string; me: string; names: Map<string, string>; canComment: boolean; moderate: boolean }) {
  const comments = useComments(taskId);
  const add = useAddComment(taskId, workspaceId, me);
  const remove = useDeleteComment(taskId);
  const [body, setBody] = useState("");
  const list = comments.data ?? [];

  function send() {
    const text = body.trim();
    if (!text || add.isPending) return;
    add.mutate(text);
    setBody("");
  }

  return (
    <section className="mt-10" aria-labelledby="talk-title">
      <h3 id="talk-title" className="mb-4 flex items-center gap-2 font-sans text-[13px] font-semibold tracking-normal text-ink-3">
        <CommentIcon className="size-4" />
        Conversation
        <span className="font-mono font-medium">{list.length}</span>
      </h3>
      {comments.isError && (
        <p role="alert" className="mb-4 rounded-xl bg-alarm-wash px-4 py-3 text-[14px] font-semibold text-alarm">
          The comments could not be loaded.
        </p>
      )}
      <ol className="grid gap-5">
        {list.map((c) => {
          const who = c.author_id ? (names.get(c.author_id) ?? "Someone who left") : "Someone who left";
          const pending = c.id.startsWith("pending-");
          return (
            <li key={c.id} className={pending ? "opacity-60" : undefined}>
              <div className="flex items-start gap-3">
                {c.author_id ? <Avatar id={c.author_id} name={who} size="sm" /> : <span className="size-7 shrink-0 rounded-full bg-sunk" />}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                    <span className="font-bold text-ink">{who}</span>
                    <span className="text-ink-3">{pending ? "sending" : <Ago iso={c.created_at} />}</span>
                    {!pending && (c.author_id === me || moderate) && (
                      <button type="button" onClick={() => remove.mutate(c.id)} className="ml-auto rounded-md px-1.5 py-0.5 text-[12px] font-semibold text-ink-3 transition-colors hover:bg-alarm-wash hover:text-alarm">
                        Delete<span className="sr-only"> comment by {who}</span>
                      </button>
                    )}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-ink-2">{c.body}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {list.length === 0 && !comments.isPending && <p className="text-[14px] text-ink-3">Nothing said yet.</p>}

      {canComment ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="mt-5"
        >
          <textarea
            aria-label="Write a comment"
            rows={2}
            maxLength={5000}
            value={body}
            placeholder="Write a comment"
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send();
              }
            }}
            className="block w-full resize-y rounded-xl bg-surface px-4 py-3 text-[14.5px] leading-relaxed text-ink shadow-[inset_0_1px_2px_oklch(0.2_0.05_268/0.08)] ring-1 ring-edge transition-[box-shadow] placeholder:text-ink-3 hover:ring-ink-3 focus:outline-none focus:ring-2 focus:ring-signal"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="hidden text-[12px] text-ink-3 sm:block">Press Ctrl or Command and Enter to send</p>
            <Action type="submit" look="solid" size="sm" className="ml-auto" disabled={!body.trim()}>
              Comment
            </Action>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-[13px] text-ink-3">Viewers can read the conversation but not join it.</p>
      )}
    </section>
  );
}
