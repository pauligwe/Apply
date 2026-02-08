-- Apply: folders, sources, entries (per user via RLS)
-- Run this in Supabase Dashboard → SQL Editor → New query, then Run.

-- Folders (one per user)
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists folders_user_id_idx on public.folders(user_id);

alter table public.folders enable row level security;

create policy "Users can manage own folders"
  on public.folders for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Sources (per folder)
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.folders(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists sources_folder_id_idx on public.sources(folder_id);

alter table public.sources enable row level security;

create policy "Users can manage sources in own folders"
  on public.sources for all
  using (
    exists (
      select 1 from public.folders f
      where f.id = sources.folder_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.folders f
      where f.id = sources.folder_id and f.user_id = auth.uid()
    )
  );

-- Entries (per source)
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources(id) on delete cascade,
  question text not null default '',
  answer text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists entries_source_id_idx on public.entries(source_id);

alter table public.entries enable row level security;

create policy "Users can manage entries in own sources"
  on public.entries for all
  using (
    exists (
      select 1 from public.sources s
      join public.folders f on f.id = s.folder_id
      where s.id = entries.source_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.sources s
      join public.folders f on f.id = s.folder_id
      where s.id = entries.source_id and f.user_id = auth.uid()
    )
  );
