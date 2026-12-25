-- A report of a post, a person (by id) or a chat line, with the words as they were when it was sent in, so the admin can read it after the thing is hidden or changed.
-- One report per person and thing. It goes with the person who made it and with the person it is about (`about`: whose post, line or profile).
create table if not exists report (
  id integer generated always as identity primary key, reporter text not null references person (id) on delete cascade,
  about text not null references person (id) on delete cascade,
  kind text not null check (kind in ('post', 'person', 'note')), target text not null, reason text not null, copy text not null,
  created_at timestamptz not null default now(), handled_at timestamptz, unique (reporter, kind, target));
create index if not exists report_open on report (created_at) where handled_at is null;
