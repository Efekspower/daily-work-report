-- Monthly warehouse inspection (private to approved accounts).
-- The approved email addresses are NOT stored in this repository: they are added once
-- in the Supabase SQL editor with:  insert into public.inspection_access(email) values ('name@example.com');
begin;
create table if not exists public.inspection_access (email text primary key check (email = lower(email)));
alter table public.inspection_access enable row level security; -- no policies: nobody can read or edit it through the API

create or replace function public.dwr_can_inspect() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.inspection_access a where a.email = lower(coalesce((select auth.jwt()) ->> 'email','')));
$$;
revoke all on function public.dwr_can_inspect() from public, anon;
grant execute on function public.dwr_can_inspect() to authenticated;

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  month text not null unique check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  inspection_date date not null,
  results jsonb not null default '{}'::jsonb,
  findings jsonb not null default '[]'::jsonb,
  comments text not null default '',
  prepared_by text not null default '',
  prepared_date date,
  reviewed_by text not null default '',
  reviewed_date date,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.inspections enable row level security;
create policy "Inspectors read" on public.inspections for select to authenticated using ((select public.dwr_can_inspect()));
create policy "Inspectors insert" on public.inspections for insert to authenticated with check ((select public.dwr_can_inspect()));
create policy "Inspectors update" on public.inspections for update to authenticated using ((select public.dwr_can_inspect())) with check ((select public.dwr_can_inspect()));
create policy "Inspectors delete" on public.inspections for delete to authenticated using ((select public.dwr_can_inspect()));
create trigger dwr_inspections_touch before update on public.inspections for each row execute procedure public.dwr_touch_updated_at();
commit;
