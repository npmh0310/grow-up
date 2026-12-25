import { vietnamDate } from "@/lib/dates";
import { bodyOf, memberOf, text } from "@/lib/input";
import { LEVELS, NUDGES, NUDGES_A_DAY, SAVES_A_MONTH, settledStreak, streakOf } from "@/lib/streak";
import { parseSyncCode } from "@/lib/syncCode";
import { leave } from "@/lib/leave";
import { reply, sha, tooManyNew, withDb, withRow, type Sql } from "@/lib/syncServer";
import { shiftDay, type Day } from "@/store/model";

/** From this hour in Vietnam an unfinished day turns the flame grey. */
const LATE = 20;
const FULL = "Lời mời này đã có đủ hai người.";
const count = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 999 ? value as number : null;

type Side = { pair: string; member: string };
interface Pair {
  pair: string; base_day: Day | null; base: number | null; saved: Day[]; days: { day: Day; members: string[] }[];
  mates: { member: string; name: string; day: Day; habits: string; tasks_done: number; tasks_total: number }[];
  nudges: { member: string; count: number; words: number; at: string }[];
}

/**
 * What each side may see, or null where it is not a member. The other side's code never leaves the server, and neither
 * does a task's text: it is never sent. One query, however many pairs; days older than two weeks are read once more and then summed up.
 */
async function views(sql: Sql, sides: Side[]) {
  const today = vietnamDate(new Date()), yesterday = shiftDay(today, -1), week = shiftDay(today, -7);
  const rows = await sql`select p.pair, s.day as base_day, s.streak as base,
      coalesce((select json_agg(m) from friend_mate m where m.pair = p.pair), '[]') as mates,
      coalesce((select json_agg(d) from (select day, json_agg(member) as members from friend_day where pair = p.pair and day > least(coalesce(s.day, ''), ${week}) group by day) d), '[]') as days,
      coalesce((select json_agg(day) from friend_save where pair = p.pair and day > least(coalesce(s.day, ''), ${shiftDay(today, -35)})), '[]') as saved,
      coalesce((select json_agg(json_build_object('member', member, 'count', count, 'words', words, 'at', at::text)) from friend_nudge where pair = p.pair and day = ${today}), '[]') as nudges
    from (select distinct unnest(${sides.map((side) => side.pair)}::text[]) as pair) p left join friend_streak s on s.pair = p.pair` as Pair[];
  const pairs = new Map(rows.map((row) => {
    const both = row.days.filter((entry) => entry.members.length === 2).map((entry) => entry.day);
    return [row.pair, { ...row, both, settled: row.base_day === null ? null : { day: row.base_day, streak: row.base! } }];
  }));
  const old = [...pairs.values()].filter((row) => row.days.some((entry) => entry.day < shiftDay(today, -14)));
  if (old.length) await sql`insert into friend_streak (pair, day, streak)
    select pair, ${week}, streak from unnest(${old.map((row) => row.pair)}::text[], ${old.map((row) => settledStreak(row.both, row.saved, week, row.settled))}::int[]) as t(pair, streak)
    on conflict (pair) do update set day = excluded.day, streak = excluded.streak where friend_streak.day < excluded.day`;
  // A flame that reached its next colour today is news for the friends of both, once per colour and day.
  const up = [...pairs.values()].filter((row) => row.both.includes(today)).map((row) => ({ pair: row.pair, streak: streakOf(row.both, row.saved, today, row.settled).streak }))
    .filter(({ streak }) => streak > 1 && LEVELS.some((level) => level.from === streak));
  if (up.length) await sql`insert into post (id, author, title, streak)
    select left(encode(sha256(decode(u.pair || p.id || ${today}, 'escape')), 'hex'), 32), p.id, 'flame', u.streak
    from unnest(${up.map((row) => row.pair)}::text[], ${up.map((row) => row.streak)}::int[]) as u(pair, streak)
    join friend_mate m on m.pair = u.pair join person p on p.id = m.account on conflict do nothing`;
  return sides.map(({ pair, member }) => {
    const { mates, nudges, days, saved, both, settled } = pairs.get(pair)!;
    if (!mates.some((mate) => mate.member === member)) return null;
    const friend = mates.find((mate) => mate.member !== member);
    const nudge = nudges.find((entry) => entry.member !== member);
    const savesLeft = Math.max(0, SAVES_A_MONTH - saved.filter((day) => day.slice(0, 7) === yesterday.slice(0, 7)).length);
    const { streak, rescue } = streakOf(both, saved, today, settled);
    return {
      day: today, streak, rescue: savesLeft && friend ? rescue : 0, savesLeft,
      late: !both.includes(today) && (new Date().getUTCHours() + 7) % 24 >= LATE,
      week: both.filter((day) => day > week),
      nudgesLeft: NUDGES_A_DAY - (nudges.find((entry) => entry.member === member)?.count ?? 0),
      nudge: nudge ? { at: nudge.at, words: nudge.words } : null,
      friend: friend ? {
        name: friend.name,
        done: days.some((entry) => entry.day === today && entry.members.includes(friend.member)),
        // Written on an earlier day: the habits are still theirs, the ticks are not today's.
        habits: (JSON.parse(friend.habits) as { title: string; done: boolean }[]).map((habit) => ({ ...habit, done: habit.done && friend.day === today })),
        tasks: friend.day === today ? { done: friend.tasks_done, total: friend.tasks_total } : { done: 0, total: 0 },
      } : null,
    };
  });
}

/** What a device sends about its own day, checked; null when it is not in shape. */
function parseRow(value: unknown) {
  const body = value as { day?: unknown; habits?: unknown; tasks?: { done?: unknown; total?: unknown }; days?: unknown } | null | undefined;
  const [done, total] = [count(body?.tasks?.done), count(body?.tasks?.total)];
  if (done === null || total === null || !Array.isArray(body!.habits) || !Array.isArray(body!.days)) return null;
  const today = vietnamDate(new Date()), open = [today, shiftDay(today, -1)], days = body!.days as unknown[];
  return {
    day: text(body!.day, 10), done, total,
    habits: JSON.stringify(body!.habits.slice(0, 30).map((habit) => ({ title: text(habit?.title, 120), done: habit?.done === true })).filter((habit) => habit.title)),
    // Only today and yesterday can still change; a phone that was offline over midnight keeps its evening.
    open, days: open.filter((day) => days.includes(day)),
  };
}
type Row = NonNullable<ReturnType<typeof parseRow>>;

/** Writes the sender's day into every pair it is a member of; other pairs are left alone. */
function save(sql: Sql, sides: (Side & { name: string })[], { day, habits, done, total, open, days }: Row) {
  const [pairs, members, names] = [sides.map((side) => side.pair), sides.map((side) => side.member), sides.map((side) => side.name)];
  return sql.transaction([
    sql`update friend_mate m set name = w.name, day = ${day}, habits = ${habits}, tasks_done = ${done}, tasks_total = ${total}
      from unnest(${pairs}::text[], ${members}::text[], ${names}::text[]) as w(pair, member, name) where m.pair = w.pair and m.member = w.member`,
    sql`delete from friend_day d using unnest(${pairs}::text[], ${members}::text[]) as w(pair, member)
      where d.pair = w.pair and d.member = w.member and d.day = any(${open}::text[]) and d.day <> all(${days}::text[])`,
    sql`insert into friend_day (pair, member, day) select m.pair, m.member, d.day from friend_mate m
      join unnest(${pairs}::text[], ${members}::text[]) as w(pair, member) on m.pair = w.pair and m.member = w.member
      cross join unnest(${days}::text[]) as d(day) on conflict do nothing`,
  ]);
}

/** Who sent an invitation, for whoever holds it, and only while a place is free. */
export async function GET(request: Request) {
  return withRow(request, async (sql, pair) => {
    const mates = await sql`select name from friend_mate where pair = ${pair}`;
    if (mates.length === 0) return reply({ error: "Không thấy lời mời này." }, 404);
    return mates.length > 1 ? reply({ error: FULL }, 409) : reply({ from: mates[0].name });
  });
}

/** Opens a pair or joins it with the sender's own side. */
export async function PUT(request: Request) {
  const member = memberOf(request);
  const body = await bodyOf(request);
  const name = text(body?.name, 30), row = parseRow(body);
  if (!member || !name || !row) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  return withRow(request, async (sql, pair) => {
    const mates = await sql`select member, slot from friend_mate where pair = ${pair}`;
    if (!mates.some((mate) => mate.member === member)) {
      if (mates.length > 1) return reply({ error: FULL }, 409);
      const [gone] = await sql`select 1 from friend_gone where member = ${member}`;
      if (gone) return reply({ error: "Bạn đã rời chuỗi này." }, 410);
      const busy = await tooManyNew(sql, request);
      if (busy) return busy;
      // Two people joining at the same instant want the same slot: the later one gets nothing.
      const [joined] = await sql`insert into friend_mate (pair, member, slot, name, day, habits, tasks_done, tasks_total)
        values (${pair}, ${member}, ${mates[0]?.slot === 1 ? 2 : 1}, ${name}, ${row.day}, ${row.habits}, ${row.done}, ${row.total}) on conflict do nothing returning member`;
      if (!joined) return reply({ error: FULL }, 409);
      // Both places are taken now, so an invitation by name has done its work.
      if (mates.length) await sql`delete from friend_ask where pair = ${pair}`;
    }
    await save(sql, [{ pair, member, name }], row);
    return reply({ view: (await views(sql, [{ pair, member }]))[0] });
  });
}

/** shortcut: pairs answered in one call; the app asks for any beyond that one by one, send several calls when people have that many friends. */
const MAX_PAIRS = 50;
/** All pairs of one device: `{ pairs: [{ code, me, name? }], row? }`. A pair with a name gets the row; `views` answers in the same order, null for a pair that has to be joined. */
export async function PATCH(request: Request) {
  const body = await bodyOf(request);
  const row = parseRow(body?.row);
  const asked = Array.isArray(body?.pairs) ? body.pairs.slice(0, MAX_PAIRS).map((entry) => {
    const [code, me] = [entry?.code, entry?.me].map((value) => parseSyncCode(typeof value === "string" ? value : ""));
    return code && me ? { pair: sha(code), member: sha(me), name: text(entry.name, 30) } : null;
  }) : [];
  const sides = asked.filter((side) => side !== null);
  if (!sides.length || sides.length < asked.length || (body!.row !== undefined && !row)) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  return withDb(request, async (sql) => {
    const changed = sides.filter((side) => side.name);
    if (row && changed.length) await save(sql, changed, row);
    return reply({ views: await views(sql, sides) });
  }, undefined, sides[0].member);
}

/** `{ nudge: index }` pokes the friend, `{ rescue: true }` saves yesterday. */
export async function POST(request: Request) {
  const member = memberOf(request);
  const body = await bodyOf(request);
  const words = body?.nudge;
  const nudging = Number.isInteger(words) && NUDGES[words as number] !== undefined;
  if (!member || (!nudging && body?.rescue !== true)) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  return withRow(request, async (sql, pair) => {
    const [seen] = await views(sql, [{ pair, member }]);
    if (!seen?.friend) return reply({ error: "Bạn của bạn chưa vào." }, 409);
    if (nudging) {
      const [row] = await sql`insert into friend_nudge (pair, member, day, count, words) values (${pair}, ${member}, ${seen.day}, 1, ${words})
        on conflict (pair, member, day) do update set count = friend_nudge.count + 1, words = excluded.words, at = now() where friend_nudge.count < ${NUDGES_A_DAY}::int returning count`;
      if (!row) return reply({ error: `Hôm nay bạn đã hối đủ ${NUDGES_A_DAY} lần.` }, 409);
    } else {
      // The friend may have been quicker; then there is nothing left to do.
      if (!seen.rescue) return reply({ view: seen });
      await sql`insert into friend_save (pair, day) values (${pair}, ${shiftDay(seen.day, -1)}) on conflict do nothing`;
    }
    return reply({ view: (await views(sql, [{ pair, member }]))[0] });
  });
}

/** Leaves. Without this side's days the streak is over; the one who stays keeps their own for the next friend. */
export async function DELETE(request: Request) {
  const member = memberOf(request);
  if (!member) return reply({ error: "Mã không đúng." }, 401);
  return withRow(request, async (sql, pair) => {
    const [gone] = await sql`delete from friend_mate where pair = ${pair} and member = ${member} returning member`;
    // Not a member: nothing here is theirs to delete.
    if (gone) await sql.transaction(leave(sql, [pair], [member]));
    return reply({ ok: true });
  });
}
