-- Someone friends can find by name. Needs an account, and goes with it.
create table if not exists person (
  id text primary key references account (id) on delete cascade, handle text not null unique, name text not null,
  open boolean not null default true, created_at timestamptz not null default now());
-- `code` is the pair's code, encrypted; `dropped` hides it from the receiver only, so the sender is not told.
create table if not exists friend_ask (
  sender text not null references person (id) on delete cascade, receiver text not null references person (id) on delete cascade,
  pair text not null, code text not null, dropped boolean not null default false, created_at timestamptz not null default now(), primary key (sender, receiver));
create index if not exists friend_ask_receiver on friend_ask (receiver);
create index if not exists friend_ask_pair on friend_ask (pair);
create table if not exists person_block (
  person text not null references person (id) on delete cascade, blocked text not null references person (id) on delete cascade,
  created_at timestamptz not null default now(), primary key (person, blocked));
create index if not exists person_block_blocked on person_block (blocked);
-- Whose side of a pair this is, for sides whose owner signed in.
alter table friend_mate add column if not exists account text references account (id) on delete set null;
create index if not exists friend_mate_account on friend_mate (account);
-- Sides that left: another device that has not heard yet must not bring them back.
create table if not exists friend_gone (member text primary key, at timestamptz not null default now());
