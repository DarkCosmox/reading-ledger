create table books (
  user_id uuid not null references auth.users on delete cascade,
  id text not null,
  data jsonb not null,
  primary key (user_id, id)
);
alter table books enable row level security;
create policy "own rows" on books for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on books to authenticated;
