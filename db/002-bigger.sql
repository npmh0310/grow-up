-- The Shortcut's code, so a phone sending steps is found without going through everyone. Same rule as senderOf() in syncServer.ts.
alter table sync_state add column if not exists sender text generated always as (left(encode(sha256(decode('gui-so:' || id, 'escape')), 'hex'), 32)) stored;
create unique index if not exists sync_state_sender on sync_state (sender);
create index if not exists sync_state_updated on sync_state (updated_at);
create index if not exists account_owner on account (owner);
create index if not exists ai_use_day on ai_use (day);
create index if not exists api_use_until on api_use (until);
-- A pair's streak as it stood at the end of `day`, so older days need not be read again.
create table if not exists friend_streak (pair text primary key, day text not null, streak integer not null);
