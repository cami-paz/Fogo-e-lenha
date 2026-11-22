-- Fogo e Leña · tabla de sincronización. Pegar en Supabase → SQL Editor → Run (una sola vez).
create table if not exists public.kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists kv_updated_at_idx on public.kv (updated_at);

create or replace function public.kv_touch() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;
drop trigger if exists kv_touch on public.kv;
create trigger kv_touch before insert or update on public.kv
  for each row execute function public.kv_touch();

alter table public.kv enable row level security;
drop policy if exists "kv_anon_all" on public.kv;
create policy "kv_anon_all" on public.kv for all to anon, authenticated using (true) with check (true);
grant select, insert, update, delete on public.kv to anon, authenticated;
