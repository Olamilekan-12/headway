-- Who is here, in a workspace, is shared over a private realtime channel named "workspace:<id>".
-- Private means the database decides who may listen and who may announce, using the same membership test as every table:
-- only members of that workspace. Without these policies the channel would be open to anyone who knew a workspace's id.
-- The topic is checked for its shape before it is read as an id, so a made-up topic is simply refused, never an error.

create policy "presence: members listen" on realtime.messages for select to authenticated
  using (
    realtime.messages.extension = 'presence'
    and case when (select realtime.topic()) ~ '^workspace:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select private.is_member(substr((select realtime.topic()), 11)::uuid)) else false end
  );

create policy "presence: members announce" on realtime.messages for insert to authenticated
  with check (
    realtime.messages.extension = 'presence'
    and case when (select realtime.topic()) ~ '^workspace:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (select private.is_member(substr((select realtime.topic()), 11)::uuid)) else false end
  );
