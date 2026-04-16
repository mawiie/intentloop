create extension if not exists "pgcrypto";

create type goal_status as enum (
  'draft_onboarding',
  'research_pending',
  'plan_building',
  'planned',
  'archived'
);

create type conversation_mode as enum (
  'onboarding',
  'planning',
  'revision',
  'freeform'
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  locale text not null default 'en-US',
  timezone text not null default 'America/New_York',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  goal_text text not null default '',
  identity_anchor text not null default '',
  context_summary text not null default '',
  blockers jsonb not null default '[]'::jsonb,
  status goal_status not null default 'draft_onboarding',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  mode conversation_mode not null,
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.conversation_sessions(id) on delete cascade,
  role text not null check (role in ('system', 'user', 'assistant')),
  content text not null,
  plan_patch jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.research_contexts (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references public.goals(id) on delete cascade,
  summary text not null,
  sources jsonb not null default '[]'::jsonb,
  follow_up_questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.implementation_plans (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null unique references public.goals(id) on delete cascade,
  version integer not null default 1,
  goal_statement text not null default '',
  identity_anchor text not null default '',
  context_snapshot text not null default '',
  blockers jsonb not null default '[]'::jsonb,
  if_then_statements jsonb not null default '[]'::jsonb,
  degraded_mode_plans jsonb not null default '[]'::jsonb,
  comb_assessment jsonb,
  friction_audit jsonb not null default '[]'::jsonb,
  stress_tests jsonb not null default '[]'::jsonb,
  prompt_design jsonb,
  revision_notes jsonb not null default '[]'::jsonb,
  specificity_score integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.plan_versions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.implementation_plans(id) on delete cascade,
  version integer not null,
  snapshot jsonb not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.safety_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  event_type text not null check (event_type in ('crisis', 'medical', 'rate_limit')),
  severity text not null check (severity in ('medium', 'high')),
  input_snippet text not null,
  resources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  action text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.account_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('export', 'delete')),
  status text not null check (status in ('pending', 'fulfilled')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, full_name, locale, timezone, preferences)
  values (
    new.id,
    coalesce(new.email, ''),
    new.raw_user_meta_data ->> 'full_name',
    coalesce(new.raw_user_meta_data ->> 'locale', 'en-US'),
    coalesce(new.raw_user_meta_data ->> 'timezone', 'America/New_York'),
    coalesce(new.raw_user_meta_data, '{}'::jsonb)
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    locale = excluded.locale,
    timezone = excluded.timezone,
    preferences = excluded.preferences,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists goals_updated_at on public.goals;
create trigger goals_updated_at before update on public.goals
for each row execute procedure public.set_updated_at();

drop trigger if exists sessions_updated_at on public.conversation_sessions;
create trigger sessions_updated_at before update on public.conversation_sessions
for each row execute procedure public.set_updated_at();

drop trigger if exists plans_updated_at on public.implementation_plans;
create trigger plans_updated_at before update on public.implementation_plans
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.conversation_sessions enable row level security;
alter table public.conversation_messages enable row level security;
alter table public.research_contexts enable row level security;
alter table public.implementation_plans enable row level security;
alter table public.plan_versions enable row level security;
alter table public.safety_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.account_requests enable row level security;

create policy "profiles self access" on public.profiles
for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "goals self access" on public.goals
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "sessions self access" on public.conversation_sessions
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "messages self access" on public.conversation_messages
for all using (
  exists (
    select 1
    from public.conversation_sessions sessions
    where sessions.id = session_id
      and sessions.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.conversation_sessions sessions
    where sessions.id = session_id
      and sessions.user_id = auth.uid()
  )
);

create policy "research self access" on public.research_contexts
for all using (
  exists (
    select 1
    from public.goals goals
    where goals.id = goal_id
      and goals.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.goals goals
    where goals.id = goal_id
      and goals.user_id = auth.uid()
  )
);

create policy "plans self access" on public.implementation_plans
for all using (
  exists (
    select 1
    from public.goals goals
    where goals.id = goal_id
      and goals.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.goals goals
    where goals.id = goal_id
      and goals.user_id = auth.uid()
  )
);

create policy "plan versions self access" on public.plan_versions
for all using (
  exists (
    select 1
    from public.implementation_plans plans
    join public.goals goals on goals.id = plans.goal_id
    where plans.id = plan_id
      and goals.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.implementation_plans plans
    join public.goals goals on goals.id = plans.goal_id
    where plans.id = plan_id
      and goals.user_id = auth.uid()
  )
);

create policy "safety events self access" on public.safety_events
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "audit logs self access" on public.audit_logs
for select using (auth.uid() = user_id);

create policy "account requests self access" on public.account_requests
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists goals_user_idx on public.goals(user_id, updated_at desc);
create index if not exists sessions_goal_idx on public.conversation_sessions(goal_id, updated_at desc);
create index if not exists messages_session_idx on public.conversation_messages(session_id, created_at asc);
create index if not exists plan_versions_plan_idx on public.plan_versions(plan_id, version desc);
