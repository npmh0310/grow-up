-- What friends see of each other: a photo of something finished, or a flame that reached its next colour. Kept 30 days.
create table if not exists post (
  id text primary key, author text not null references person (id) on delete cascade, title text not null, words text not null default '',
  photo text, streak integer, created_at timestamptz not null default now());
create index if not exists post_author on post (author, created_at);
create index if not exists post_created on post (created_at);
create table if not exists post_like (
  post text not null references post (id) on delete cascade, person text not null references person (id) on delete cascade, primary key (post, person));
