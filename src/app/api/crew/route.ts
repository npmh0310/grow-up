import { vietnamDate } from "@/lib/dates";
import { parseHandle } from "@/lib/handle";
import { bodyOf, text } from "@/lib/input";
import { mutuals } from "@/lib/mutual";
import { isPhotoId, MAX_SHARED_BYTES } from "@/lib/photo";
import { isRude, RUDE_REPLY } from "@/lib/words";
import { NUDGES, NUDGES_A_DAY, streakOf } from "@/lib/streak";
import { reply, sha, tooManyTries, withAccount, type Sql } from "@/lib/syncServer";
import { mondayOf, shiftDay, type Day } from "@/store/model";

const MAX_MATES = 12, MAX_CREWS = 10, MAX_ITEMS = 20, PHOTOS_A_DAY = 10, SHOWN_NOTES = 80;
/** Base64 takes a third more. */
const MAX_BODY = MAX_SHARED_BYTES * 1.4 + 4000;
const BAD = "Dữ liệu không đúng dạng.", GONE = "Không thấy nhóm này.";

type Item = { id: string; title: string; done: boolean };
const itemsOf = (value: unknown): Item[] => !Array.isArray(value) ? [] : value.slice(0, MAX_ITEMS).flatMap((entry) => {
  const id = text(entry?.id, 80), title = text(entry?.title, 120);
  return id && title ? [{ id, title, done: entry.done === true }] : [];
});
const idsOf = (value: unknown) => Array.isArray(value) ? value.slice(0, MAX_ITEMS).map((id) => text(id, 80)).filter(Boolean) : [];
const openDays = () => { const today = vietnamDate(new Date()); return [today, shiftDay(today, -1)]; };

/** A day is kept once two or more brought tasks and everyone who did finished them. */
const settle = (sql: Sql, me: string) => sql`insert into crew_kept (crew, day)
  select d.crew, d.day from crew_day d join crew_mate m on m.crew = d.crew and m.person = ${me}
  where d.day = any(${openDays()}::text[]) and not d.rest and not exists (select 1 from crew_kept where crew = d.crew and day = d.day)
  group by d.crew, d.day having count(*) > 1 and bool_and(not d.items @> '[{"done": false}]'::jsonb) on conflict do nothing`;
/** One line in the chat when `me` finished everything today, however often it is asked. */
const cheer = (sql: Sql, me: string, day: Day) => sql`insert into crew_note (id, crew, author, kind, words)
  select md5(crew || person || day), crew, person, 'done', jsonb_array_length(items)::text from crew_day
  where person = ${me} and day = ${day} and not rest and items <> '[]'::jsonb and not items @> '[{"done": false}]'::jsonb on conflict do nothing`;

/**
 * Every group of `me`, with the messages of `chat` when that is one of them. Titles of tasks are only those their owner brought in.
 * People are named by `key`, which says nothing outside the group; nobody sees messages or nudges across a block.
 */
async function look(sql: Sql, me: string, chat = "") {
  const [today, yesterday] = openDays();
  const friends = await mutuals(sql, me);
  // shortcut: every kept day is read each time, sum up old ones like friend_streak when groups are years old.
  const [, crews, mates, kept, mine, nudges, last, notes, people] = await sql.transaction([
    settle(sql, me),
    sql`select c.id, c.name, c.pool_title, c.pool_goal, c.pool_unit,
        (select count(*)::int from crew_note n where n.crew = c.id and n.author <> ${me} and n.kind = 'text' and n.seq > m.seen) as unread
      from crew_mate m join crew c on c.id = m.crew where m.person = ${me} order by m.seat`,
    sql`select m.crew, m.person = ${me} as mine, left(md5(m.crew || m.person), 16) as key, p.name, d.rest, d.items,
        (select count(*)::int from crew_heart h where h.crew = m.crew and h.day = ${today} and h.person = m.person) as hearts,
        exists (select 1 from crew_heart h where h.crew = m.crew and h.day = ${today} and h.person = m.person and h.sender = ${me}) as liked,
        coalesce((select count from crew_nudge n where n.crew = m.crew and n.day = ${today} and n.sender = ${me} and n.receiver = m.person), 0) as nudged,
        coalesce((select amount::float8 from crew_give g where g.crew = m.crew and g.week = ${mondayOf(today)} and g.person = m.person), 0) as gave
      from crew_mate m join person p on p.id = m.person left join crew_day d on d.crew = m.crew and d.person = m.person and d.day = ${today}
      where m.crew in (select crew from crew_mate where person = ${me}) order by m.seat`,
    sql`select crew, json_agg(day) as days from crew_kept where crew in (select crew from crew_mate where person = ${me}) group by crew`,
    sql`select distinct on (crew) crew, day, items from crew_day where person = ${me} and day < ${today} and items <> '[]'::jsonb order by crew, day desc`,
    sql`select distinct on (n.crew) n.crew, p.name, n.words, n.at::text as at from crew_nudge n join person p on p.id = n.sender
      where n.receiver = ${me} and n.day = ${today} and not exists (select 1 from person_block where person = ${me} and blocked = n.sender) order by n.crew, n.at desc`,
    sql`select distinct on (n.crew) n.crew, n.author = ${me} as mine, p.name, n.kind, n.words, n.photo is not null as photo, n.created_at::text as at
      from crew_note n join person p on p.id = n.author join crew_mate m on m.crew = n.crew and m.person = ${me} where n.seq > m.since
      and not exists (select 1 from report where reporter = ${me} and kind = 'note' and target = n.id) and not exists (select 1 from person_block where (person = ${me} and blocked = n.author) or (person = n.author and blocked = ${me})) order by n.crew, n.seq desc`,
    sql`select n.id, n.author = ${me} as mine, p.name, n.kind, n.words, n.photo is not null as photo, n.created_at::text as at
      from crew_note n join person p on p.id = n.author join crew_mate m on m.crew = n.crew and m.person = ${me}
      where n.crew = ${chat} and n.seq > m.since and n.created_at > now() - interval '30 days'
      and not exists (select 1 from report where reporter = ${me} and kind = 'note' and target = n.id) and not exists (select 1 from person_block where (person = ${me} and blocked = n.author) or (person = n.author and blocked = ${me}))
      order by n.seq desc limit ${SHOWN_NOTES}::int`,
    sql`select handle, name, array(select crew from crew_mate where person = p.id and crew in (select crew from crew_mate where person = ${me})) as crews
      from person p where id = any(${friends}::text[]) and id <> ${me} order by name`,
  ]);
  const of = <Row extends Record<string, unknown>>(rows: Row[], crew: string) => rows.find((row) => row.crew === crew);
  return {
    day: today, friends: people, notes: notes.reverse(),
    crews: crews.map((crew) => {
      const days = (of(kept, crew.id)?.days ?? []) as Day[], before = of(mine, crew.id), group = mates.filter((mate) => mate.crew === crew.id);
      const said = of(last, crew.id), nudge = of(nudges, crew.id);
      return {
        id: crew.id, name: crew.name, unread: crew.unread, streak: streakOf(days, [], today).streak, kept: days.includes(today),
        owner: group[0].mine, pool: crew.pool_title && { title: crew.pool_title, goal: crew.pool_goal, unit: crew.pool_unit },
        mates: group.map(({ key, name, mine: own, rest, items, hearts, liked, nudged, gave }) => ({
          key, name, mine: own, rest: rest === true, hearts, liked, nudgesLeft: NUDGES_A_DAY - nudged, gave,
          // Only the owner needs the ids, to tick them.
          items: ((items ?? []) as Item[]).map(({ id, title, done }) => own ? { id, title, done } : { title, done }),
        })),
        /** What they brought last time, to choose again; yesterday's can still be finished. */
        before: before ? { day: before.day, items: before.items, open: before.day === yesterday } : null,
        nudge: nudge ? { name: nudge.name, words: nudge.words, at: nudge.at } : null,
        last: said ? { mine: said.mine, name: said.name, kind: said.kind, words: said.words, photo: said.photo, at: said.at } : null,
      };
    }),
  };
}
const answer = async (sql: Sql, me: string, chat?: string) => {
  const seen = await look(sql, me, chat);
  return { ...seen, tag: sha(JSON.stringify(seen)).slice(0, 16) };
};

/** `?chat=` adds the messages of that group, `?have=` is the `tag` the device already has, `?photo=` answers one picture. */
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams, photo = asked.get("photo");
  return withAccount(request, async (sql, me) => {
    if (photo) {
      const [row] = await sql`select n.photo from crew_note n join crew_mate m on m.crew = n.crew and m.person = ${me} and n.seq > m.since where n.id = ${photo} and n.photo is not null
        and not exists (select 1 from report where reporter = ${me} and kind = 'note' and target = n.id) and not exists (select 1 from person_block where (person = ${me} and blocked = n.author) or (person = n.author and blocked = ${me}))`;
      return row ? new Response(Buffer.from(row.photo, "base64"), { headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "no-store" } }) : reply({ error: "Ảnh này không còn nữa." }, 404);
    }
    const seen = await answer(sql, me, asked.get("chat") ?? "");
    return reply(seen.tag === asked.get("have") ? { tag: seen.tag } : seen);
  });
}

/** Takes in people who follow each other with `me`, while there is room and nobody inside blocked them or is blocked by them. */
async function takeIn(sql: Sql, me: string, crew: string, handles: string[]) {
  if (!handles.length) return 0;
  const friends = await mutuals(sql, me);
  const [, ...added] = await sql.transaction([
    // Held to the end, so people added at the same moment are counted one after another.
    sql`select 1 from crew where id = ${crew} for update`,
    ...handles.map((handle) => sql`insert into crew_mate (crew, person, since, seen) select ${crew}, p.id, t.seq, t.seq from person p, (select coalesce(max(seq), 0) as seq from crew_note where crew = ${crew}) t
      where p.handle = ${handle} and p.id = any(${friends}::text[]) and (select count(*) from crew_mate where crew = ${crew}) < ${MAX_MATES}::int
        and (select count(*) from crew_mate where person = p.id) < ${MAX_CREWS}::int
        and not exists (select 1 from crew_mate m join person_block b on (b.person = m.person and b.blocked = p.id) or (b.person = p.id and b.blocked = m.person) where m.crew = ${crew})
      on conflict do nothing returning person`),
  ]);
  return added.filter((row) => row.length).length;
}

/**
 * One thing at a time; everything but `create` and `ticks` names its `crew`. `chat: true` answers with the messages too.
 * `create: { id, name, add }`, `add: handles`, `remove: key`, `leave`, `ready: items`, `rest`, `nudge: key, words`, `heart: key, on`,
 * `say: { id, words, photo }`, `unsay: id`, `seen`, `pool: { title, goal, unit } | null`, `give: number`, `ticks: [{ crew, day, done, open }]`.
 */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY) return reply({ error: "Ảnh quá lớn." }, 413);
  const body = await bodyOf(request);
  if (!body) return reply({ error: BAD }, 400);
  return withAccount(request, async (sql, me) => {
    const [today] = openDays(), week = mondayOf(today);
    const crew = text(body.crew, 64);
    const done = async () => reply(await answer(sql, me, body.chat === true ? crew : ""));
    const no = (error: string, status = 409) => reply({ error }, status);

    if (body.create !== undefined) {
      const made = body.create as { id?: unknown; name?: unknown; add?: unknown } | null, name = text(made?.name, 40), id = made?.id;
      if (!isPhotoId(id) || !name) return no(BAD, 400);
      if (isRude(name)) return no(RUDE_REPLY, 400);
      const busy = await tooManyTries(sql, `nhom:${me}`, 20);
      if (busy) return busy;
      const [[person], [room]] = await sql.transaction([
        sql`select 1 from person where id = ${me} for update`,
        sql`select count(*)::int as crews from crew_mate where person = ${me}`,
        // Left behind when the last member deleted their account.
        sql`delete from crew c where created_at < now() - interval '1 day' and not exists (select 1 from crew_mate where crew = c.id)`,
      ]);
      if (!person) return no("Bạn tạo tên riêng trước nhé.");
      if (room.crews >= MAX_CREWS) return no(`Mỗi người ở tối đa ${MAX_CREWS} nhóm.`);
      // Sent again after a lost answer: the group is already there, and only its maker is in it.
      await sql`with fresh as (insert into crew (id, name) values (${id as string}, ${name}) on conflict do nothing returning id)
        insert into crew_mate (crew, person) select id, ${me} from fresh`;
      const [inside] = await sql`select 1 from crew_mate where crew = ${id as string} and person = ${me}`;
      if (!inside) return no(BAD, 400);
      await takeIn(sql, me, id as string, handlesOf(made!.add));
      return done();
    }
    if (body.ticks !== undefined) {
      const ticks = Array.isArray(body.ticks) ? body.ticks.slice(0, MAX_CREWS * 2) : [];
      const updates = ticks.map((tick) => sql`update crew_day set items = (
          select jsonb_agg(case when e->>'id' = any(${idsOf(tick?.done)}::text[]) then e || '{"done": true}' when e->>'id' = any(${idsOf(tick?.open)}::text[]) then e || '{"done": false}' else e end order by n)
          from jsonb_array_elements(items) with ordinality as t(e, n))
        where crew = ${text(tick?.crew, 64)} and person = ${me} and day = ${text(tick?.day, 10)} and day = any(${openDays()}::text[]) and items <> '[]'::jsonb`);
      // The days are judged after this, in `look`: two people finishing at the same moment must see each other's last tick.
      if (updates.length) await sql.transaction([...updates, cheer(sql, me, today)]);
      return done();
    }

    const [inside] = await sql`select 1 from crew_mate where crew = ${crew} and person = ${me}`;
    if (!inside) return no(GONE, 404);
    /** The id behind a key of this group, never `me`. */
    const mate = async (key: unknown) => (await sql`select person from crew_mate where crew = ${crew} and left(md5(crew || person), 16) = ${text(key, 16)} and person <> ${me}`)[0]?.person as string | undefined;

    if (body.add !== undefined) {
      const busy = await tooManyTries(sql, `them:${me}`, 60);
      if (busy) return busy;
      return await takeIn(sql, me, crew, handlesOf(body.add)) ? done() : no("Chưa thêm được. Nhóm đã đủ người, hoặc người này không vào được.");
    }
    if (body.remove !== undefined) {
      const who = await mate(body.remove);
      const [gone] = who ? await sql`delete from crew_mate where crew = ${crew} and person = ${who}
        and (select person from crew_mate where crew = ${crew} order by seat limit 1) = ${me} returning person` : [];
      return gone ? done() : no("Chỉ người lập nhóm mới mời ra được.", 403);
    }
    if (body.leave === true) {
      await sql.transaction([
        sql`delete from crew_mate where crew = ${crew} and person = ${me}`,
        sql`delete from crew where id = ${crew} and not exists (select 1 from crew_mate where crew = ${crew})`,
      ]);
      return done();
    }
    if (body.ready !== undefined) {
      const items = itemsOf(body.ready);
      if (!items.length) return no("Chọn ít nhất một việc nhé.", 400);
      // Adding is fine all day; what was promised stays.
      const [[ready]] = await sql.transaction([
        sql`insert into crew_day (crew, person, day, items) values (${crew}, ${me}, ${today}, ${JSON.stringify(items)}::jsonb)
          on conflict (crew, day, person) do update set rest = false, items = crew_day.items || (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(excluded.items) e
            where not exists (select 1 from jsonb_array_elements(crew_day.items) o where o->>'id' = e->>'id'))
          where jsonb_array_length(crew_day.items) + jsonb_array_length(excluded.items) <= ${MAX_ITEMS * 2}::int returning day`,
        cheer(sql, me, today),
      ]);
      return ready ? done() : no("Nhiều việc quá rồi, xong bớt đã nhé.");
    }
    if (body.rest === true) {
      const [resting] = await sql`insert into crew_day (crew, person, day, rest) values (${crew}, ${me}, ${today}, true)
        on conflict (crew, day, person) do update set rest = true where crew_day.items = '[]'::jsonb returning day`;
      return resting ? done() : no("Bạn đã sẵn sàng rồi, cố xong nhé.");
    }
    if (body.nudge !== undefined) {
      const words = body.words, who = await mate(body.nudge);
      if (!who || !Number.isInteger(words) || !NUDGES[words as number]) return no(BAD, 400);
      const [sent] = await sql`insert into crew_nudge (crew, sender, receiver, day, count, words) values (${crew}, ${me}, ${who}, ${today}, 1, ${words as number})
        on conflict (crew, day, sender, receiver) do update set count = crew_nudge.count + 1, words = excluded.words, at = now() where crew_nudge.count < ${NUDGES_A_DAY}::int returning count`;
      return sent ? done() : no(`Hôm nay bạn đã hối đủ ${NUDGES_A_DAY} lần.`);
    }
    if (body.heart !== undefined) {
      const who = await mate(body.heart);
      if (!who || typeof body.on !== "boolean") return no(BAD, 400);
      if (body.on) await sql`insert into crew_heart (crew, person, day, sender) values (${crew}, ${who}, ${today}, ${me}) on conflict do nothing`;
      else await sql`delete from crew_heart where crew = ${crew} and person = ${who} and day = ${today} and sender = ${me}`;
      return done();
    }
    if (body.say !== undefined) {
      const said = body.say as { id?: unknown; words?: unknown; photo?: unknown } | null, id = said?.id, words = text(said?.words, 500);
      const photo = typeof said?.photo === "string" ? Buffer.from(said.photo, "base64") : null;
      if (photo && photo.length > MAX_SHARED_BYTES) return no("Ảnh quá lớn.", 413);
      if (!isPhotoId(id) || (photo ? photo[0] !== 0xff || photo[1] !== 0xd8 : !words)) return no(BAD, 400);
      if (isRude(words)) return no(RUDE_REPLY, 400);
      const busy = await tooManyTries(sql, `nhan:${me}`, 300);
      if (busy) return busy;
      const [, , [kept]] = await sql.transaction([
        sql`select 1 from person where id = ${me} for update`,
        sql`delete from crew_note where created_at < now() - interval '30 days'`,
        // The same message sent twice, after a lost answer, is one message.
        sql`insert into crew_note (id, crew, author, words, photo) select ${id as string}, ${crew}, ${me}, ${words}, ${photo?.toString("base64") ?? null}::text
          where ${photo === null}::boolean or exists (select 1 from crew_note where id = ${id as string})
            or (select count(*) from crew_note where author = ${me} and photo is not null and created_at > now() - interval '1 day') < ${PHOTOS_A_DAY}::int
          on conflict (id) do update set id = excluded.id where crew_note.author = excluded.author and crew_note.crew = excluded.crew returning id`,
      ]);
      return kept ? done() : no(`Mỗi ngày gửi tối đa ${PHOTOS_A_DAY} ảnh vào nhóm.`);
    }
    if (body.unsay !== undefined) {
      await sql`delete from crew_note where id = ${text(body.unsay, 64)} and crew = ${crew} and author = ${me} and kind = 'text'`;
      return done();
    }
    if (body.seen === true) {
      await sql`update crew_mate set seen = coalesce((select max(seq) from crew_note where crew = ${crew}), 0) where crew = ${crew} and person = ${me}`;
      return done();
    }
    if (body.pool !== undefined) {
      const pool = body.pool as { title?: unknown; goal?: unknown; unit?: unknown } | null, title = text(pool?.title, 60), unit = text(pool?.unit, 12), goal = pool?.goal;
      if (pool && (!title || !unit || !Number.isInteger(goal) || (goal as number) < 1 || (goal as number) > 1_000_000)) return no(BAD, 400);
      if (isRude(`${title} ${unit}`)) return no(RUDE_REPLY, 400);
      // Another unit makes the numbers of before mean nothing.
      await sql.transaction([
        sql`delete from crew_give g using crew c where c.id = ${crew} and g.crew = c.id and g.week = ${week} and c.pool_unit is distinct from ${pool ? unit : null}::text`,
        sql`update crew set pool_title = ${pool ? title : null}::text, pool_goal = ${pool ? goal as number : null}::int, pool_unit = ${pool ? unit : null}::text where id = ${crew}`,
      ]);
      return done();
    }
    if (body.give !== undefined) {
      const amount = body.give;
      if (typeof amount !== "number" || !(amount >= 0 && amount <= 1_000_000)) return no(BAD, 400);
      await sql`insert into crew_give (crew, person, week, amount) values (${crew}, ${me}, ${week}, ${Math.round(amount * 10) / 10})
        on conflict (crew, week, person) do update set amount = excluded.amount`;
      return done();
    }
    return no(BAD, 400);
  });
}
const handlesOf = (value: unknown) => Array.isArray(value) ? value.slice(0, MAX_MATES).flatMap((handle) => parseHandle(handle) ?? []) : [];
