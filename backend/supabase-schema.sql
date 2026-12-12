-- SYK Cinema AI backend schema
-- Run this in the SQL Editor of a NEW, dedicated Supabase project.
-- Do not run against unrelated SYK Cyber Hub projects.

create table if not exists public.cinema_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Film' check (char_length(title) <= 100),
  project_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cinema_projects_user_updated_idx
  on public.cinema_projects (user_id, updated_at desc);

create table if not exists public.cinema_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.cinema_projects(id) on delete set null,
  prompt text not null check (char_length(prompt) between 1 and 12000),
  status text not null default 'waiting_for_provider'
    check (status in ('waiting_for_provider','queued','processing','succeeded','failed')),
  provider text,
  provider_job_id text,
  result_url text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cinema_jobs_user_created_idx
  on public.cinema_generation_jobs (user_id, created_at desc);

alter table public.cinema_projects enable row level security;
alter table public.cinema_generation_jobs enable row level security;

drop policy if exists "Users read own cinema projects" on public.cinema_projects;
create policy "Users read own cinema projects"
  on public.cinema_projects for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own cinema projects" on public.cinema_projects;
create policy "Users insert own cinema projects"
  on public.cinema_projects for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own cinema projects" on public.cinema_projects;
create policy "Users update own cinema projects"
  on public.cinema_projects for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own cinema projects" on public.cinema_projects;
create policy "Users delete own cinema projects"
  on public.cinema_projects for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read own cinema jobs" on public.cinema_generation_jobs;
create policy "Users read own cinema jobs"
  on public.cinema_generation_jobs for select to authenticated
  using ((select auth.uid()) = user_id);

-- Job creation and status changes are intentionally server-only.
revoke all on public.cinema_generation_jobs from anon, authenticated;
grant select on public.cinema_generation_jobs to authenticated;

grant select, insert, update, delete on public.cinema_projects to authenticated;
