-- BriefReady: Saved Audit History Table & Row Level Security
-- Safe to run multiple times (idempotent).

create table if not exists public.audits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  summary text not null default '',
  audit jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint audits_title_length_check check (char_length(title) between 1 and 200),
  constraint audits_message_length_check check (char_length(message) <= 12000),
  constraint audits_summary_length_check check (char_length(summary) <= 8000),
  constraint audits_audit_size_check check (octet_length(audit::text) <= 262144)
);

create index if not exists audits_user_id_created_at_idx
  on public.audits (user_id, created_at desc);

create or replace function public.set_audits_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_audits_updated_at on public.audits;
create trigger set_audits_updated_at
  before update on public.audits
  for each row
  execute function public.set_audits_updated_at();

alter table public.audits enable row level security;

drop policy if exists "audits_select_own" on public.audits;
create policy "audits_select_own"
  on public.audits
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "audits_insert_own" on public.audits;
create policy "audits_insert_own"
  on public.audits
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "audits_update_own" on public.audits;
create policy "audits_update_own"
  on public.audits
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "audits_delete_own" on public.audits;
create policy "audits_delete_own"
  on public.audits
  for delete
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.audits from anon, public;
grant select, insert, update, delete on public.audits to authenticated;
