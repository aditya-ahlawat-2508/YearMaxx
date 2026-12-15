-- YearMaxx backend schema (Postgres, written for Supabase-style auth).
-- NOT wired to the app yet: v1 stores everything in the browser (localStorage).
-- Every table is owned by one user and protected by row-level security.

create extension if not exists pgcrypto;

create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'lifetime')),
  settings jsonb not null default '{}'::jsonb,       -- theme, font, density, currency
  voice_month text,                                   -- 'YYYY-MM' the counter below belongs to
  voice_used int not null default 0,
  created_at timestamptz not null default now()
);

create table yearly_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  year int not null,
  title text not null,
  mode text not null check (mode in ('sum', 'milestone')),
  target numeric,
  weight numeric not null default 1,
  archived boolean not null default false
);

create table monthly_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  month text not null,                                -- 'YYYY-MM'
  title text not null,
  type text not null check (type in ('number', 'checklist', 'habit', 'finance')),
  target numeric not null default 1,
  current numeric not null default 0,
  weight numeric not null default 1,
  yearly_goal_id uuid references yearly_goals on delete set null,
  habit_id uuid,
  archived boolean not null default false
);

-- Append-only history, so progress charts survive edits and deletes.
create table goal_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  goal_id uuid not null,
  delta numeric not null,
  at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  date date not null,
  priority smallint not null default 2 check (priority between 1 and 3),
  done boolean not null default false,
  goal_id uuid references monthly_goals on delete set null
);

create table habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  cadence text not null default 'daily' check (cadence in ('daily', 'weekly')),
  per_week smallint
);

create table habit_logs (
  habit_id uuid not null references habits on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  primary key (habit_id, day)
);

create table accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  kind text not null,
  opening numeric not null default 0
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  account_id uuid references accounts on delete set null,
  day date not null,
  kind text not null check (kind in ('income', 'expense', 'saving')),
  amount numeric not null check (amount > 0),
  category text not null,
  source text,
  note text,
  unique (user_id, day, amount, note)                 -- cheap duplicate guard for CSV re-imports
);

create table budgets (
  user_id uuid not null references auth.users on delete cascade,
  category text not null,
  monthly_limit numeric not null,
  primary key (user_id, category)
);

create table holdings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  kind text not null,
  invested numeric not null default 0,
  current numeric not null default 0
);

create table debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  balance numeric not null default 0,
  emi numeric not null default 0
);

-- Row-level security: a signed-in user can only see and change their own rows.
do $$
declare t text;
begin
  foreach t in array array['yearly_goals','monthly_goals','goal_events','tasks','habits','habit_logs',
                           'accounts','transactions','budgets','holdings','debts']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t || '_own', t);
  end loop;
end $$;

alter table profiles enable row level security;
create policy profiles_read on profiles for select using (user_id = auth.uid());
create policy profiles_insert on profiles for insert with check (user_id = auth.uid() and plan = 'free');
-- No update policy on purpose: the plan and voice counter change only from the server
-- (payment webhook, voice endpoint) using the service role, never from the browser.
