create table if not exists howbout20_players (
  email text primary key,
  display_name text,
  updated_at timestamptz not null default now()
);

create table if not exists howbout20_runs (
  id text primary key,
  email text not null references howbout20_players (email),
  display_name text not null,
  week_key text not null,
  mode text not null,
  points integer not null,
  wins integer not null,
  losses integer not null,
  playoff_wins integer not null,
  is_perfect boolean not null,
  seed text not null,
  challenged boolean not null default false,
  actions_key text not null,
  created_at timestamptz not null default now(),
  unique (email, seed)
);

create index if not exists howbout20_runs_week_idx on howbout20_runs (week_key);
