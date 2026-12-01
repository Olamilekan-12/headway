-- The inbox: what other people have done to work that is yours. Nothing is copied; it is read from the
-- activity log, which already records everything, and narrowed to tasks you are assigned to or made, and to
-- the moment someone assigned a task to you. What you did yourself is never in it. Read state is one number
-- per person per workspace: the newest activity they have seen.

create table public.inbox_state (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  seen_up_to bigint not null default 0,
  primary key (workspace_id, user_id)
);
alter table public.inbox_state enable row level security;
create policy "inbox: read own" on public.inbox_state for select to authenticated using (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy "inbox: create own" on public.inbox_state for insert to authenticated with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
create policy "inbox: update own" on public.inbox_state for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select private.is_member(workspace_id)));
revoke all on public.inbox_state from anon, authenticated;
grant select on public.inbox_state to authenticated;
grant insert (workspace_id, user_id, seen_up_to) on public.inbox_state to authenticated;
grant update (seen_up_to) on public.inbox_state to authenticated;

-- Runs as the caller, so the activity, task and project policies decide what can be seen at all.
create function public.inbox(p_workspace uuid, p_limit int default 50)
returns table (id bigint, kind text, data jsonb, created_at timestamptz, actor_id uuid, actor_name text, task_id uuid, task_number int, task_title text, project_code text, project_name text, project_line int, unread boolean)
language sql stable security invoker set search_path = ''
as $$
  select a.id, a.kind, a.data, a.created_at, a.actor_id, p.display_name, t.id, t.number, t.title, pr.code, pr.name, pr.line,
         a.id > coalesce(s.seen_up_to, 0)
  from public.activity a
  join public.tasks t on t.id = a.task_id
  join public.projects pr on pr.id = t.project_id
  left join public.profiles p on p.id = a.actor_id
  left join public.inbox_state s on s.workspace_id = a.workspace_id and s.user_id = (select auth.uid())
  where a.workspace_id = p_workspace
    and a.actor_id is distinct from (select auth.uid())
    and a.kind <> 'task.created'
    and (t.assignee_id = (select auth.uid()) or t.created_by = (select auth.uid())
         or (a.kind = 'task.assigned' and a.data->>'to' = (select auth.uid())::text))
  order by a.id desc
  limit least(greatest(p_limit, 1), 100)
$$;

-- Mark everything up to now as seen. Never moves backwards.
create function public.mark_inbox_read(p_workspace uuid)
returns void language sql volatile security invoker set search_path = ''
as $$
  insert into public.inbox_state (workspace_id, user_id, seen_up_to)
  values (p_workspace, (select auth.uid()), coalesce((select max(id) from public.activity where workspace_id = p_workspace), 0))
  on conflict (workspace_id, user_id) do update set seen_up_to = greatest(public.inbox_state.seen_up_to, excluded.seen_up_to)
$$;

revoke execute on function public.inbox(uuid, int), public.mark_inbox_read(uuid) from public, anon;
grant execute on function public.inbox(uuid, int), public.mark_inbox_read(uuid) to authenticated;
