-- The tables as they were when the app still created them itself; on that database this changes nothing.

create table if not exists sync_state (
  id text primary key, version integer not null, state text not null, updated_at timestamptz not null default now());
create table if not exists sync_photo (
  owner text not null, id text not null, data text not null, gone_at timestamptz, primary key (owner, id));
create table if not exists sync_health (
  owner text not null, day text not null, steps real, km real, updated_at timestamptz not null default now(), primary key (owner, day));
create table if not exists ai_use (
  owner text not null, day text not null, count integer not null, primary key (owner, day));
create table if not exists goal_share (
  id text primary key, goal text not null, created_at timestamptz not null default now());
create table if not exists goal_mate (
  share text not null, member text not null, name text not null, percent integer not null, label text not null,
  updated_at timestamptz not null default now(), primary key (share, member));
-- A streak of two. `slot` is 1 or 2, so a third person can never get in.
create table if not exists friend_mate (
  pair text not null, member text not null, slot integer not null, name text not null, day text not null, habits text not null,
  tasks_done integer not null, tasks_total integer not null, created_at timestamptz not null default now(), primary key (pair, member), unique (pair, slot));
create table if not exists friend_day (pair text not null, member text not null, day text not null, primary key (pair, member, day));
create table if not exists friend_save (pair text not null, day text not null, primary key (pair, day));
create table if not exists friend_nudge (
  pair text not null, member text not null, day text not null, count integer not null, words integer not null, at timestamptz not null default now(), primary key (pair, member, day));
create table if not exists feedback (
  id serial primary key, message text not null, page text, user_agent text, created_at timestamptz not null default now());
alter table feedback add column if not exists done_at timestamptz;
create table if not exists account (id text primary key, owner text not null, code text not null, created_at timestamptz not null default now());
create table if not exists api_use (id text primary key, count integer not null, until timestamptz not null);
