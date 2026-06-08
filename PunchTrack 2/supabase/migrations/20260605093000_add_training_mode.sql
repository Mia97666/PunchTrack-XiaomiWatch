alter table public.training_sessions
  add column if not exists training_mode text not null default 'type';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'training_sessions_training_mode_check'
  ) then
    alter table public.training_sessions
      add constraint training_sessions_training_mode_check
      check (training_mode in ('speed', 'type')) not valid;
  end if;
end $$;

alter table public.training_sessions
  validate constraint training_sessions_training_mode_check;
