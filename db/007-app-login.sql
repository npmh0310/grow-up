-- Tickets the app already traded for an account's code (a hash of each), so none works twice.
create table if not exists app_login (id text primary key, at timestamptz not null default now());
create index if not exists app_login_at on app_login (at);
