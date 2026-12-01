-- Headway: workspaces, people, projects, tasks.
--
-- Everything belongs to a workspace, and a person sees a workspace's rows only if they are a member of it.
-- Ownership is structural wherever it can be: composite foreign keys make it impossible for a task to point
-- at another workspace's project, or for an assignee to be someone outside the workspace, whatever a client sends.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
-- Row level security calls the helper functions below as the signed-in person, so they need to reach the schema.
-- The schema is not exposed through the API, so this makes the helpers callable from policies and from nowhere else.
grant usage on schema private to authenticated;

-- ───────────────────────── people ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  created_at timestamptz not null default now()
);

-- Every account gets a profile the moment it exists, named from its sign-up details or, failing that, its email.
create function private.new_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), nullif(split_part(new.email, '@', 1), ''), 'Someone'), 60));
  return new;
end;
$$;
revoke execute on function private.new_profile() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_profile();

-- ───────────────────────── workspaces and membership ─────────────────────────
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member', 'viewer')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index members_user_idx on public.members (user_id);

-- Helpers for the policies. They are SECURITY DEFINER so that asking "am I a member?" does not itself need
-- permission to read the members table (which would loop). Each only ever reveals the caller's own standing.
create function private.role_in(ws uuid) returns text language sql stable security definer set search_path = ''
as $$ select role from public.members where workspace_id = ws and user_id = (select auth.uid()) $$;

create function private.is_member(ws uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.members where workspace_id = ws and user_id = (select auth.uid())) $$;

create function private.can_write(ws uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce(private.role_in(ws) in ('owner', 'admin', 'member'), false) $$;

create function private.is_admin(ws uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce(private.role_in(ws) in ('owner', 'admin'), false) $$;

create function private.shares_workspace(other uuid) returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.members mine join public.members theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = other
  )
$$;
revoke execute on function private.role_in(uuid), private.is_member(uuid), private.can_write(uuid), private.is_admin(uuid), private.shares_workspace(uuid) from public, anon;
grant execute on function private.role_in(uuid), private.is_member(uuid), private.can_write(uuid), private.is_admin(uuid), private.shares_workspace(uuid) to authenticated;

-- A workspace can never be left without an owner. Checked when the transaction commits, so deleting the
-- whole workspace (which removes every member) is still allowed, and so is handing ownership over in two steps.
create function private.keep_an_owner()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.workspaces w where w.id = old.workspace_id)
     and not exists (select 1 from public.members m where m.workspace_id = old.workspace_id and m.role = 'owner') then
    raise exception 'A workspace needs at least one owner.' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke execute on function private.keep_an_owner() from public, anon, authenticated;
create constraint trigger members_keep_an_owner after delete or update of role on public.members
  deferrable initially deferred for each row execute function private.keep_an_owner();

-- Invitations: a link with an unguessable code, a role, an expiry and a use limit.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  role text not null check (role in ('admin', 'member', 'viewer')),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses integer not null default 1 check (max_uses between 1 and 100),
  uses integer not null default 0 check (uses >= 0),
  revoked_at timestamptz,
  check (expires_at <= created_at + interval '30 days')
);
create index invites_workspace_idx on public.invites (workspace_id);

-- ───────────────────────── projects ─────────────────────────
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  code text not null check (code ~ '^[A-Z]{2,5}$'),
  line smallint not null check (line between 1 and 8),
  description text not null default '' check (char_length(description) <= 2000),
  archived_at timestamptz,
  -- The next task number, handed out by a trigger. Nobody writes it directly, so task keys never collide.
  next_number integer not null default 1,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, code),
  unique (id, workspace_id)
);

-- ───────────────────────── tasks ─────────────────────────
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  project_id uuid not null,
  number integer not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 20000),
  status text not null default 'todo' check (status in ('backlog', 'todo', 'doing', 'review', 'done', 'dropped')),
  priority text not null default 'none' check (priority in ('none', 'low', 'medium', 'high', 'urgent')),
  assignee_id uuid,
  due_on date,
  -- Place in its column: a fractional key, ordered by plain byte comparison (collation "C").
  position text collate "C" not null check (position ~ '^[A-Za-z][0-9A-Za-z]*$' and char_length(position) <= 64),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  -- A task's project must be in the task's own workspace, and its assignee must belong to that workspace.
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade,
  foreign key (workspace_id, assignee_id) references public.members (workspace_id, user_id) on delete set null (assignee_id),
  unique (project_id, number),
  unique (id, workspace_id)
);
create index tasks_board_idx on public.tasks (project_id, status, position, id);
create index tasks_assignee_idx on public.tasks (assignee_id) where assignee_id is not null;
create index tasks_due_idx on public.tasks (workspace_id, due_on) where due_on is not null;

-- Labels, per workspace, attached to tasks. Composite keys again: a label can only tag a task in its own workspace.
create table public.labels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  line smallint not null check (line between 1 and 8),
  unique (id, workspace_id)
);
create unique index labels_name_idx on public.labels (workspace_id, lower(name));

create table public.task_labels (
  task_id uuid not null,
  label_id uuid not null,
  workspace_id uuid not null,
  primary key (task_id, label_id),
  foreign key (task_id, workspace_id) references public.tasks (id, workspace_id) on delete cascade,
  foreign key (label_id, workspace_id) references public.labels (id, workspace_id) on delete cascade
);
create index task_labels_label_idx on public.task_labels (label_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  task_id uuid not null,
  author_id uuid default auth.uid(),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  foreign key (task_id, workspace_id) references public.tasks (id, workspace_id) on delete cascade,
  -- A comment's author must be a member. If they later leave, the comment stays and loses its author.
  foreign key (workspace_id, author_id) references public.members (workspace_id, user_id) on delete set null (author_id)
);
create index comments_task_idx on public.comments (task_id, created_at, id);

-- What happened, written only by the triggers below. Nobody can add to it, edit it or remove a line from it.
create table public.activity (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid,
  task_id uuid,
  actor_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('task.created', 'task.status', 'task.assigned', 'task.priority', 'task.due', 'task.title', 'comment.added')),
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (project_id, workspace_id) references public.projects (id, workspace_id) on delete cascade,
  foreign key (task_id, workspace_id) references public.tasks (id, workspace_id) on delete cascade
);
create index activity_workspace_idx on public.activity (workspace_id, created_at desc, id desc);
create index activity_task_idx on public.activity (task_id, created_at desc);

-- ───────────────────────── triggers ─────────────────────────
-- A task takes the next number in its project. The counter is bumped in the same statement, so two tasks
-- created at once get different numbers.
create function private.number_task()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.projects set next_number = next_number + 1 where id = new.project_id and workspace_id = new.workspace_id
  returning next_number - 1 into new.number;
  -- No such project in this workspace: say so as the foreign key would, instead of failing later on a missing number.
  if new.number is null then
    raise exception 'That project is not in this workspace.' using errcode = '23503';
  end if;
  if new.status = 'done' then new.completed_at := now(); end if;
  return new;
end;
$$;

create function private.touch_task()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status then
    new.completed_at := case when new.status = 'done' then now() else null end;
  end if;
  return new;
end;
$$;

create function private.touch_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.body is distinct from old.body then new.edited_at := now(); end if;
  return new;
end;
$$;

create function private.log_task()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare who uuid := (select auth.uid());
begin
  -- Deleting a workspace removes its members, which clears their tasks' assignees, which lands here. The workspace
  -- is already gone by then, and there is nobody left to tell, so write nothing.
  if not exists (select 1 from public.workspaces where id = new.workspace_id) then return new; end if;
  if tg_op = 'INSERT' then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.created', jsonb_build_object('title', new.title, 'status', new.status));
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.status', jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.assigned', jsonb_build_object('from', old.assignee_id, 'to', new.assignee_id));
  end if;
  if new.priority is distinct from old.priority then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.priority', jsonb_build_object('from', old.priority, 'to', new.priority));
  end if;
  if new.due_on is distinct from old.due_on then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.due', jsonb_build_object('from', old.due_on, 'to', new.due_on));
  end if;
  if new.title is distinct from old.title then
    insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
    values (new.workspace_id, new.project_id, new.id, who, 'task.title', jsonb_build_object('from', old.title, 'to', new.title));
  end if;
  return new;
end;
$$;

create function private.log_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare project uuid;
begin
  select project_id into project from public.tasks where id = new.task_id;
  insert into public.activity (workspace_id, project_id, task_id, actor_id, kind, data)
  values (new.workspace_id, project, new.task_id, new.author_id, 'comment.added', jsonb_build_object('comment_id', new.id));
  return new;
end;
$$;
revoke execute on function private.number_task(), private.touch_task(), private.touch_comment(), private.log_task(), private.log_comment() from public, anon, authenticated;

create trigger tasks_number before insert on public.tasks for each row execute function private.number_task();
create trigger tasks_touch before update on public.tasks for each row execute function private.touch_task();
create trigger tasks_log after insert or update on public.tasks for each row execute function private.log_task();
create trigger comments_touch before update on public.comments for each row execute function private.touch_comment();
create trigger comments_log after insert on public.comments for each row execute function private.log_comment();

-- ───────────────────────── creating a workspace, joining by invite ─────────────────────────
-- A workspace and its first owner have to appear together, and a person with no membership yet has no right to
-- write the members table, so this runs with the table owner's rights. The public function is a thin wrapper
-- that runs as the caller; the powerful one lives in the private schema, out of the API.
create function private.make_workspace(p_name text, p_slug text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ws uuid;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '28000'; end if;
  if (select count(*) from public.members where user_id = uid and role = 'owner') >= 5 then
    raise exception 'You already own five workspaces.' using errcode = '54000';
  end if;
  insert into public.workspaces (name, slug, created_by) values (p_name, p_slug, uid) returning id into ws;
  insert into public.members (workspace_id, user_id, role) values (ws, uid, 'owner');
  return ws;
end;
$$;

create function private.take_invite(p_code text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  inv public.invites%rowtype;
  added integer;
begin
  if uid is null then raise exception 'Sign in first.' using errcode = '28000'; end if;
  select * into inv from public.invites where code = p_code for update;
  -- One message for every way an invite can fail, so a code cannot be probed for what is wrong with it.
  if not found or inv.revoked_at is not null or inv.expires_at <= now() or inv.uses >= inv.max_uses then
    raise exception 'That invite is not valid.' using errcode = 'P0002';
  end if;
  insert into public.members (workspace_id, user_id, role) values (inv.workspace_id, uid, inv.role) on conflict do nothing;
  get diagnostics added = row_count;
  if added > 0 then update public.invites set uses = uses + 1 where id = inv.id; end if;
  return inv.workspace_id;
end;
$$;
revoke execute on function private.make_workspace(text, text), private.take_invite(text) from public, anon;
grant execute on function private.make_workspace(text, text), private.take_invite(text) to authenticated;

create function public.create_workspace(p_name text, p_slug text) returns uuid language sql security invoker set search_path = ''
as $$ select private.make_workspace(p_name, p_slug) $$;
create function public.accept_invite(p_code text) returns uuid language sql security invoker set search_path = ''
as $$ select private.take_invite(p_code) $$;
revoke execute on function public.create_workspace(text, text), public.accept_invite(text) from public, anon;
grant execute on function public.create_workspace(text, text), public.accept_invite(text) to authenticated;

-- ───────────────────────── row level security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;
alter table public.comments enable row level security;
alter table public.activity enable row level security;

-- People are visible to those they share a workspace with, and to themselves.
create policy "profiles: read teammates" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.shares_workspace(id)));
create policy "profiles: edit own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "workspaces: members read" on public.workspaces for select to authenticated using ((select private.is_member(id)));
create policy "workspaces: admins rename" on public.workspaces for update to authenticated using ((select private.is_admin(id))) with check ((select private.is_admin(id)));
create policy "workspaces: owners delete" on public.workspaces for delete to authenticated using ((select private.role_in(id)) = 'owner');

create policy "members: read the team" on public.members for select to authenticated using ((select private.is_member(workspace_id)));
create policy "members: owners change roles" on public.members for update to authenticated using ((select private.role_in(workspace_id)) = 'owner') with check ((select private.role_in(workspace_id)) = 'owner');
create policy "members: leave or be removed" on public.members for delete to authenticated using (
  user_id = (select auth.uid())
  or (select private.role_in(workspace_id)) = 'owner'
  or ((select private.role_in(workspace_id)) = 'admin' and role in ('member', 'viewer'))
);

create policy "invites: admins read" on public.invites for select to authenticated using ((select private.is_admin(workspace_id)));
create policy "invites: admins create" on public.invites for insert to authenticated with check ((select private.is_admin(workspace_id)));
create policy "invites: admins revoke" on public.invites for update to authenticated using ((select private.is_admin(workspace_id))) with check ((select private.is_admin(workspace_id)));

create policy "projects: members read" on public.projects for select to authenticated using ((select private.is_member(workspace_id)));
create policy "projects: writers create" on public.projects for insert to authenticated with check ((select private.can_write(workspace_id)));
create policy "projects: writers edit" on public.projects for update to authenticated using ((select private.can_write(workspace_id))) with check ((select private.can_write(workspace_id)));
create policy "projects: admins delete" on public.projects for delete to authenticated using ((select private.is_admin(workspace_id)));

create policy "tasks: members read" on public.tasks for select to authenticated using ((select private.is_member(workspace_id)));
create policy "tasks: writers create" on public.tasks for insert to authenticated with check ((select private.can_write(workspace_id)));
create policy "tasks: writers edit" on public.tasks for update to authenticated using ((select private.can_write(workspace_id))) with check ((select private.can_write(workspace_id)));
create policy "tasks: admins or authors delete" on public.tasks for delete to authenticated using ((select private.can_write(workspace_id)) and ((select private.is_admin(workspace_id)) or created_by = (select auth.uid())));

create policy "labels: members read" on public.labels for select to authenticated using ((select private.is_member(workspace_id)));
create policy "labels: writers create" on public.labels for insert to authenticated with check ((select private.can_write(workspace_id)));
create policy "labels: writers edit" on public.labels for update to authenticated using ((select private.can_write(workspace_id))) with check ((select private.can_write(workspace_id)));
create policy "labels: writers delete" on public.labels for delete to authenticated using ((select private.can_write(workspace_id)));
create policy "task labels: members read" on public.task_labels for select to authenticated using ((select private.is_member(workspace_id)));
create policy "task labels: writers attach" on public.task_labels for insert to authenticated with check ((select private.can_write(workspace_id)));
create policy "task labels: writers detach" on public.task_labels for delete to authenticated using ((select private.can_write(workspace_id)));

create policy "comments: members read" on public.comments for select to authenticated using ((select private.is_member(workspace_id)));
create policy "comments: writers comment" on public.comments for insert to authenticated with check ((select private.can_write(workspace_id)) and author_id = (select auth.uid()));
create policy "comments: authors edit" on public.comments for update to authenticated using (author_id = (select auth.uid()) and (select private.can_write(workspace_id))) with check (author_id = (select auth.uid()));
create policy "comments: authors or admins delete" on public.comments for delete to authenticated using (author_id = (select auth.uid()) or (select private.is_admin(workspace_id)));

create policy "activity: members read" on public.activity for select to authenticated using ((select private.is_member(workspace_id)));

-- ───────────────────────── privileges (which tables and columns are reachable at all) ─────────────────────────
revoke all on public.profiles, public.workspaces, public.members, public.invites, public.projects, public.tasks, public.labels, public.task_labels, public.comments, public.activity from anon, authenticated;

grant select on public.profiles, public.workspaces, public.members, public.invites, public.projects, public.tasks, public.labels, public.task_labels, public.comments, public.activity to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant update (name) on public.workspaces to authenticated;                    -- the slug is part of the address, so it does not change
grant delete on public.workspaces to authenticated;
grant update (role) on public.members to authenticated;
grant delete on public.members to authenticated;
grant insert (workspace_id, role, expires_at, max_uses) on public.invites to authenticated;
grant update (revoked_at) on public.invites to authenticated;
grant insert (workspace_id, name, code, line, description) on public.projects to authenticated;   -- next_number is the trigger's
grant update (name, description, line, archived_at) on public.projects to authenticated;           -- the code is part of every task key, so it is fixed
grant delete on public.projects to authenticated;
grant insert (workspace_id, project_id, title, description, status, priority, assignee_id, due_on, position) on public.tasks to authenticated;
grant update (title, description, status, priority, assignee_id, due_on, position) on public.tasks to authenticated;   -- number, project and timestamps are not for clients
grant delete on public.tasks to authenticated;
grant insert (workspace_id, name, line) on public.labels to authenticated;
grant update (name, line) on public.labels to authenticated;
grant delete on public.labels to authenticated;
grant insert (task_id, label_id, workspace_id) on public.task_labels to authenticated;
grant delete on public.task_labels to authenticated;
grant insert (workspace_id, task_id, body) on public.comments to authenticated;                    -- the author is stamped by default, not chosen
grant update (body) on public.comments to authenticated;
grant delete on public.comments to authenticated;

-- ───────────────────────── live updates ─────────────────────────
-- Changes to these tables are broadcast, filtered by the same row level security, so a person only hears about their own workspaces.
alter publication supabase_realtime add table public.tasks, public.comments, public.activity, public.projects;
