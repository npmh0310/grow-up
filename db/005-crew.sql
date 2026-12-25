-- A group that keeps one flame together: everyone brings their own tasks. A row that needs a member goes when they leave.
create table if not exists crew (
  id text primary key, name text not null, pool_title text, pool_goal integer, pool_unit text, created_at timestamptz not null default now());
-- Whoever has the lowest seat, the first in, may take others out. The chat starts for them after note `since`; they read up to `seen`.
create table if not exists crew_mate (
  crew text not null references crew (id) on delete cascade, person text not null references person (id) on delete cascade,
  seat bigint generated always as identity, since bigint not null default 0, seen bigint not null default 0, primary key (crew, person));
create index if not exists crew_mate_person on crew_mate (person);
-- What someone brought on a day: [{ id, title, done }]. `rest`: they said they take the day off.
create table if not exists crew_day (
  crew text not null, person text not null, day text not null, rest boolean not null default false, items jsonb not null default '[]',
  primary key (crew, day, person), foreign key (crew, person) references crew_mate (crew, person) on delete cascade);
create index if not exists crew_day_mate on crew_day (crew, person);
-- Days the group kept; they stay whoever comes or goes later.
create table if not exists crew_kept (crew text not null references crew (id) on delete cascade, day text not null, primary key (crew, day));
create table if not exists crew_nudge (
  crew text not null, sender text not null, receiver text not null, day text not null, count integer not null, words integer not null, at timestamptz not null default now(),
  primary key (crew, day, sender, receiver),
  foreign key (crew, sender) references crew_mate (crew, person) on delete cascade, foreign key (crew, receiver) references crew_mate (crew, person) on delete cascade);
create table if not exists crew_heart (
  crew text not null, person text not null, day text not null, sender text not null, primary key (crew, day, person, sender),
  foreign key (crew, person) references crew_mate (crew, person) on delete cascade, foreign key (crew, sender) references crew_mate (crew, person) on delete cascade);
-- Each person's part of the shared goal, one number per week, keyed by its Monday.
create table if not exists crew_give (
  crew text not null, person text not null, week text not null, amount numeric not null, primary key (crew, week, person),
  foreign key (crew, person) references crew_mate (crew, person) on delete cascade);
-- The chat, kept 30 days. `done`: a line the app adds when someone finished everything; `words` is how many.
create table if not exists crew_note (
  id text primary key, seq bigint generated always as identity, crew text not null references crew (id) on delete cascade, author text not null references person (id) on delete cascade,
  kind text not null default 'text', words text not null default '', photo text, created_at timestamptz not null default now());
create index if not exists crew_note_crew on crew_note (crew, seq);
create index if not exists crew_note_created on crew_note (created_at);
create index if not exists crew_note_author on crew_note (author, created_at)
