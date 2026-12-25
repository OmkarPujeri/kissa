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

alter table stories enable row level security;
alter table segments enable row level security;
alter table recall_questions enable row level security;
alter table usage enable row level security;
