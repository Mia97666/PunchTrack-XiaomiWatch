create table if not exists public.training_sessions (
  id text primary key,
  device_id text,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  total_punches integer not null default 0,
  avg_speed real not null default 0,
  max_speed real not null default 0,
  avg_ppm real not null default 0,
  best_combo integer not null default 0,
  rounds integer not null default 1,
  round_duration_seconds integer not null default 180,
  rest_duration_seconds integer not null default 60,
  round_punches integer[] not null default '{}',
  jab_count integer not null default 0,
  cross_count integer not null default 0,
  hook_count integer not null default 0,
  uppercut_count integer not null default 0,
  avg_power real not null default 0,
  synced_at timestamptz default now(),
  created_at timestamptz default now()
);

alter table public.training_sessions enable row level security;

create policy "Allow anon insert training sessions"
  on public.training_sessions
  for insert
  to anon
  with check (true);

create policy "Allow anon read training sessions"
  on public.training_sessions
  for select
  to anon
  using (true);
