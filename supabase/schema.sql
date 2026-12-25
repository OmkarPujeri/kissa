-- Kissa schema. Run in Supabase SQL editor.
-- RLS is enabled on every table with NO public policies: only the service role
-- key (server-side only) can read or write. Never expose that key to the browser.

create extension if not exists pgcrypto;

create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  language text not null,
  is_demo boolean not null default false,
  characters jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table if not exists segments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  idx int not null,
  speaker_id text not null,
  text text not null,
  pace real not null default 1.0,
  pause_after_ms int not null default 400,
  audio_url text null,
  unique (story_id, idx)
);

create table if not exists recall_questions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  position int not null,
  question text not null,
  key_points jsonb not null default '[]'
);

create table if not exists usage (
  ip_hash text not null,
  day date not null,
  kind text not null,
  count int not null default 0,
  primary key (ip_hash, day, kind)
);

create table if not exists segment_translations (
  story_id uuid not null references stories(id) on delete cascade,
  segment_id uuid not null references segments(id) on delete cascade,
  language text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (segment_id, language)
);

create index if not exists idx_segment_translations_story_lang
  on segment_translations (story_id, language);

create table if not exists waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'create',
  created_at timestamptz not null default now()
);

alter table stories enable row level security;
alter table segments enable row level security;
alter table recall_questions enable row level security;
alter table usage enable row level security;
alter table segment_translations enable row level security;
alter table waitlist enable row level security;

-- Atomic daily usage check + increment (global circuit breaker + per-IP quota).
-- Only callable via service_role (revoked from public/anon/authenticated).
create or replace function increment_usage(
  p_ip_hash text,
  p_day date,
  p_kind text,
  p_ip_limit int,
  p_global_limit int
)
returns table (
  allowed boolean,
  scope text,
  used int,
  limit_val int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_global_count int := 0;
  v_ip_count int := 0;
begin
  perform pg_advisory_xact_lock(hashtext(p_day::text || ':' || p_kind));

  select coalesce(u.count, 0) into v_global_count
  from usage u
  where u.ip_hash = '__global__' and u.day = p_day and u.kind = p_kind;

  if coalesce(v_global_count, 0) >= p_global_limit then
    return query select false, 'global'::text, coalesce(v_global_count, 0), p_global_limit;
    return;
  end if;

  select coalesce(u.count, 0) into v_ip_count
  from usage u
  where u.ip_hash = p_ip_hash and u.day = p_day and u.kind = p_kind;

  if coalesce(v_ip_count, 0) >= p_ip_limit then
    return query select false, 'ip'::text, coalesce(v_ip_count, 0), p_ip_limit;
    return;
  end if;

  insert into usage (ip_hash, day, kind, count)
  values ('__global__', p_day, p_kind, 1)
  on conflict (ip_hash, day, kind)
  do update set count = usage.count + 1
  returning usage.count into v_global_count;

  insert into usage (ip_hash, day, kind, count)
  values (p_ip_hash, p_day, p_kind, 1)
  on conflict (ip_hash, day, kind)
  do update set count = usage.count + 1
  returning usage.count into v_ip_count;

  return query select true, null::text, v_ip_count, p_ip_limit;
end;
$$;

revoke all on function increment_usage(text, date, text, int, int) from public, anon, authenticated;
grant execute on function increment_usage(text, date, text, int, int) to service_role;
