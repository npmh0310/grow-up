import type { Sql } from "./syncServer";

/** Takes one side out of each pair: its days and the shared streak go, the friend keeps their own days. */
export const leave = (sql: Sql, pairs: string[], members: string[]) => !pairs.length ? [] : [
  sql`insert into friend_gone (member) select unnest(${members}::text[]) on conflict do nothing`,
  sql`delete from friend_day d using unnest(${pairs}::text[], ${members}::text[]) as w(pair, member) where d.pair = w.pair and d.member = w.member`,
  sql`delete from friend_save where pair = any(${pairs}::text[])`,
  sql`delete from friend_nudge where pair = any(${pairs}::text[])`,
  sql`delete from friend_streak where pair = any(${pairs}::text[])`,
  sql`delete from friend_ask where pair = any(${pairs}::text[])`,
  sql`delete from friend_mate m using unnest(${pairs}::text[], ${members}::text[]) as w(pair, member) where m.pair = w.pair and m.member = w.member`,
];
