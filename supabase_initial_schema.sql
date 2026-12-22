-- Execute ONLY in the new Daily-Work-Report Supabase project.
begin;
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  company text not null default '',
  position text not null default '',
  updated_at timestamptz not null default now()
);
create table public.job_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  job_date date not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  project text not null default '',
  location text not null default '',
  category text not null default 'Other',
  description text not null default '',
  findings text not null default '',
  follow_up text not null default '',
  status text not null default 'Pending' check (status in ('Pending','In progress','Completed','Blocked')),
  progress integer not null default 0 check (progress between 0 and 100),
  photo_paths text[] not null default '{}',
  photo_captions jsonb not null default '{}'::jsonb, -- photo path -> description
  hold_reason text not null default '', -- why a Pending or Blocked job is waiting
  thread_id uuid, -- id of the first entry when this one continues an earlier job
  job_no text not null default '', -- short job ID, start date/number, e.g. 211226/1
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index job_logs_user_date_idx on public.job_logs(user_id,job_date desc,created_at desc);
alter table public.profiles enable row level security;
alter table public.job_logs enable row level security;
revoke all on public.profiles,public.job_logs from anon;
grant select,insert,update,delete on public.profiles,public.job_logs to authenticated;
create policy "Own profile select" on public.profiles for select to authenticated using ((select auth.uid())=user_id);
create policy "Own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Own profile update" on public.profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Own profile delete" on public.profiles for delete to authenticated using ((select auth.uid())=user_id);
create policy "Own jobs select" on public.job_logs for select to authenticated using ((select auth.uid())=user_id);
create policy "Own jobs insert" on public.job_logs for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Own jobs update" on public.job_logs for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Own jobs delete" on public.job_logs for delete to authenticated using ((select auth.uid())=user_id);
create function public.dwr_touch_updated_at() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
create trigger dwr_jobs_touch before update on public.job_logs for each row execute procedure public.dwr_touch_updated_at();
create trigger dwr_profile_touch before update on public.profiles for each row execute procedure public.dwr_touch_updated_at();
create function public.dwr_assign_job_no() returns trigger language plpgsql set search_path = '' as $$
declare found_no text; prefix text;
begin
  -- A continued job keeps the number of the job it belongs to.
  if new.thread_id is not null then
    select j.job_no into found_no from public.job_logs j
    where j.user_id=new.user_id and coalesce(j.thread_id,j.id)=new.thread_id and j.job_no<>'' order by j.created_at limit 1;
  end if;
  if found_no is null then
    prefix := to_char(new.job_date,'DDMMYY');
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text||prefix,0));
    select prefix||'/'||(coalesce(max(split_part(j.job_no,'/',2)::int),0)+1) into found_no
    from public.job_logs j where j.user_id=new.user_id and split_part(j.job_no,'/',1)=prefix;
  end if;
  new.job_no := found_no;
  return new;
end; $$;
create trigger dwr_jobs_number before insert on public.job_logs for each row execute procedure public.dwr_assign_job_no();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('job-photos','job-photos',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "DWR own photo read" on storage.objects for select to authenticated using (bucket_id='job-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "DWR own photo insert" on storage.objects for insert to authenticated with check (bucket_id='job-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "DWR own photo delete" on storage.objects for delete to authenticated using (bucket_id='job-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
