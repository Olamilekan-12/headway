-- Every person has a profile as well as an account, so members and activity can be joined to a name
-- (PostgREST joins follow foreign keys, and these two pointed only at auth.users).
alter table public.members add constraint members_user_id_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade;
alter table public.activity add constraint activity_actor_id_profile_fkey foreign key (actor_id) references public.profiles (id) on delete set null;

-- How many tasks each project has in each status. Runs as the caller, so row level security decides what is counted:
-- asking about a workspace you are not in counts nothing.
create function public.project_counts(p_workspace uuid)
returns table (project_id uuid, status text, total bigint)
language sql stable security invoker set search_path = ''
as $$
  select t.project_id, t.status, count(*) from public.tasks t where t.workspace_id = p_workspace group by t.project_id, t.status
$$;
revoke execute on function public.project_counts(uuid) from public, anon;
grant execute on function public.project_counts(uuid) to authenticated;
