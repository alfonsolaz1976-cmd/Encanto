-- Encanto demo: singleton JSON state for the static prototype.
-- DEMO ONLY: the anon role can read and modify this row. Never store real
-- customer or operational data while using these policies.

create table if not exists public.encanto_demo_state (
  id text primary key check (id = 'encanto-demo'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.encanto_demo_state enable row level security;

grant usage on schema public to anon;
grant select, insert, update on public.encanto_demo_state to anon;

drop policy if exists "Demo anon can read state" on public.encanto_demo_state;
create policy "Demo anon can read state"
  on public.encanto_demo_state
  for select
  to anon
  using (id = 'encanto-demo');

drop policy if exists "Demo anon can initialize state" on public.encanto_demo_state;
create policy "Demo anon can initialize state"
  on public.encanto_demo_state
  for insert
  to anon
  with check (id = 'encanto-demo');

drop policy if exists "Demo anon can update state" on public.encanto_demo_state;
create policy "Demo anon can update state"
  on public.encanto_demo_state
  for update
  to anon
  using (id = 'encanto-demo')
  with check (id = 'encanto-demo');

create or replace function public.encanto_demo_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists encanto_demo_state_updated_at on public.encanto_demo_state;
create trigger encanto_demo_state_updated_at
  before update on public.encanto_demo_state
  for each row
  execute function public.encanto_demo_set_updated_at();

insert into public.encanto_demo_state (id, data)
values ('encanto-demo', '{}'::jsonb)
on conflict (id) do nothing;
