create table public.triptab_trips (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.triptab_trips enable row level security;
revoke all on public.triptab_trips from anon, authenticated;
grant select, insert, update, delete on public.triptab_trips to authenticated;

create policy "Owners manage their own trip rows"
on public.triptab_trips for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);
