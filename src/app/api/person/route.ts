import { lock, unlock } from "@/lib/googleLogin";
import { parseHandle } from "@/lib/handle";
import { bodyOf, text } from "@/lib/input";
import { parseSyncCode } from "@/lib/syncCode";
import { isRude, RUDE_REPLY } from "@/lib/words";
import { reply, sha, tooManyTries, withAccount, type Sql } from "@/lib/syncServer";

/** The same words whether nobody has that name, it is hidden, or the asker is blocked. */
const NOBODY = "Không thấy tên riêng này.";
const BAD = "Dữ liệu không đúng dạng.";
const tie = (sender: string, receiver: string) => `${sender}:${receiver}`;

/** What this person sees of others: who asked them, whom they asked, whom they blocked. */
async function look(sql: Sql, me: string) {
  const [mine, asks, asked, blocked] = await sql.transaction([
    sql`select handle, name, open from person where id = ${me}`,
    // Only while the other side is still there and the second place is free.
    sql`select a.sender, a.code, p.handle, p.name from friend_ask a join person p on p.id = a.sender
      where a.receiver = ${me} and not a.dropped and (select count(*) from friend_mate where pair = a.pair) = 1 order by a.created_at desc limit 50`,
    sql`select a.receiver, a.code, p.handle, p.name from friend_ask a join person p on p.id = a.receiver where a.sender = ${me}`,
    sql`select p.handle, p.name from person_block b join person p on p.id = b.blocked where b.person = ${me} order by b.created_at desc`,
  ]);
  return reply({ known: {
    me: mine[0] ?? null, blocked,
    asks: asks.map(({ sender, code, handle, name }) => ({ handle, name, code: unlock(code, tie(sender, me)) })),
    asked: asked.map(({ receiver, code, handle, name }) => ({ handle, name, code: unlock(code, tie(me, receiver)) })),
  } });
}

/** Someone by their exact handle, and how they stand to `me`; undefined for anyone who should not be found. */
async function find(sql: Sql, me: string, handle: string) {
  const [row] = await sql`select p.id, p.handle, p.name, case
      when p.id = ${me} then 'me'
      when exists (select 1 from person_block where person = ${me} and blocked = p.id) then 'blocked'
      when exists (select 1 from friend_mate a join friend_mate b on b.pair = a.pair where a.account = ${me} and b.account = p.id) then 'friend'
      when exists (select 1 from friend_ask where sender = ${me} and receiver = p.id) then 'asked'
      when exists (select 1 from friend_ask a where a.sender = p.id and a.receiver = ${me} and not a.dropped and (select count(*) from friend_mate where pair = a.pair) = 1) then 'asks'
      else 'new' end as standing
    from person p where p.handle = ${handle} and p.open and not exists (select 1 from person_block where person = p.id and blocked = ${me})`;
  return row;
}

/** Marks the pairs this device holds as the account's, then answers with everything new. */
export async function PATCH(request: Request) {
  const body = await bodyOf(request);
  const sides = Array.isArray(body?.pairs) ? body.pairs.slice(0, 50).flatMap((entry) => {
    const [code, me] = [entry?.code, entry?.me].map((value) => parseSyncCode(typeof value === "string" ? value : ""));
    return code && me ? [{ pair: sha(code), member: sha(me) }] : [];
  }) : null;
  if (!sides) return reply({ error: BAD }, 400);
  return withAccount(request, async (sql, me) => {
    if (sides.length) await sql`update friend_mate m set account = ${me}
      from unnest(${sides.map((side) => side.pair)}::text[], ${sides.map((side) => side.member)}::text[]) as w(pair, member)
      where m.pair = w.pair and m.member = w.member and m.account is distinct from ${me}`;
    return look(sql, me);
  });
}

/** Makes the profile or changes it. */
export async function PUT(request: Request) {
  const body = await bodyOf(request);
  const handle = parseHandle(body?.handle), name = text(body?.name, 30), open = body?.open;
  if (!name || typeof open !== "boolean") return reply({ error: BAD }, 400);
  if (!handle) return reply({ error: "Tên riêng gồm 3 đến 20 chữ không dấu, số, dấu chấm hoặc gạch dưới." }, 400);
  if (isRude(name)) return reply({ error: RUDE_REPLY }, 400);
  return withAccount(request, async (sql, me) => {
    const busy = await tooManyTries(sql, `ho-so:${me}`, 30);
    if (busy) return busy;
    const [saved] = await sql`insert into person (id, handle, name, open) select ${me}, ${handle}, ${name}, ${open}::boolean
      where not exists (select 1 from person where handle = ${handle} and id <> ${me})
      on conflict (id) do update set handle = excluded.handle, name = excluded.name, open = excluded.open returning id`;
    return saved ? look(sql, me) : reply({ error: "Tên riêng này đã có người dùng." }, 409);
  });
}

/** One of `{ find }`, `{ ask, code, me }` (a pair the asker has just opened), `{ drop }`, `{ block }`, `{ unblock }`; each names a handle. */
export async function POST(request: Request) {
  const body = await bodyOf(request);
  const what = (["find", "ask", "drop", "block", "unblock"] as const).find((key) => body?.[key] !== undefined);
  const handle = what && parseHandle(body![what]);
  if (!what) return reply({ error: BAD }, 400);
  if (!handle) return reply({ error: NOBODY }, 404);
  return withAccount(request, async (sql, me) => {
    const [profile] = await sql`select 1 from person where id = ${me}`;
    if (!profile) return reply({ error: "Bạn tạo tên riêng trước nhé." }, 409);

    if (what === "find") {
      const busy = await tooManyTries(sql, `tim:${me}`, 100);
      if (busy) return busy;
      const found = await find(sql, me, handle);
      return found ? reply({ found: { handle: found.handle, name: found.name, standing: found.standing } }) : reply({ error: NOBODY }, 404);
    }
    if (what === "ask") {
      const [code, side] = [body!.code, body!.me].map((value) => parseSyncCode(typeof value === "string" ? value : ""));
      if (!code || !side) return reply({ error: BAD }, 400);
      const busy = await tooManyTries(sql, `ket-ban:${me}`, 30);
      if (busy) return busy;
      const found = await find(sql, me, handle);
      if (!found) return reply({ error: NOBODY }, 404);
      if (found.standing !== "new") return reply({ error: { me: "Đây là tên riêng của bạn.", blocked: "Bạn đang chặn người này.", friend: "Hai bạn đã follow nhau.", asked: "Bạn đang follow người này rồi.", asks: "Người này vừa follow bạn, bấm Follow lại nhé." }[found.standing as string] }, 409);
      // Only a pair the asker really holds, with its second place free.
      const [, asked] = await sql.transaction([
        sql`update friend_mate set account = ${me} where pair = ${sha(code)} and member = ${sha(side)}`,
        sql`insert into friend_ask (sender, receiver, pair, code) select ${me}, ${found.id}, ${sha(code)}, ${lock(code, tie(me, found.id))}
          where (select count(*) = 1 and bool_and(member = ${sha(side)}) from friend_mate where pair = ${sha(code)}) on conflict do nothing returning pair`,
      ]);
      return asked.length ? look(sql, me) : reply({ error: "Chưa follow được, bạn thử lại nhé." }, 409);
    }
    const drop = sql`update friend_ask set dropped = true where receiver = ${me} and sender = (select id from person where handle = ${handle})`;
    if (what === "drop") await drop;
    else if (what === "block") await sql.transaction([drop, sql`insert into person_block (person, blocked) select ${me}, id from person where handle = ${handle} and id <> ${me} on conflict do nothing`]);
    else await sql`delete from person_block where person = ${me} and blocked = (select id from person where handle = ${handle})`;
    return look(sql, me);
  });
}
