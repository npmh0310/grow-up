import type { Sql } from "./syncServer";

/** Account ids of `me` and everyone who follows each other with them, which is what a pair is. Nobody across a block. */
export const mutuals = async (sql: Sql, me: string) => (await sql`select ${me} as id union
  select b.account from friend_mate a join friend_mate b on b.pair = a.pair and b.member <> a.member
  where a.account = ${me} and b.account is not null and not exists (
    select 1 from person_block where (person = ${me} and blocked = b.account) or (person = b.account and blocked = ${me}))`).map((row) => row.id as string);
