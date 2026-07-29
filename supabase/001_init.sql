create table public.avatars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_path text not null,
  model_path text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.garments (
  id text primary key,
  name text not null,
  category text not null,
  image_path text not null,
  glb_path text,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  avatar_id uuid references public.avatars(id) on delete cascade,
  kind text not null check (kind in ('avatar_3d', 'try_on')),
  status text not null check (status in ('queued', 'processing', 'succeeded', 'failed')),
  error text,
  result_path text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

alter table public.avatars enable row level security;
alter table public.jobs enable row level security;
create policy "users access their avatars" on public.avatars using (auth.uid() = user_id);
create policy "users access their jobs" on public.jobs using (auth.uid() = user_id);
