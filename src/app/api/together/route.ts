import { reply, sha, tooManyNew, withRow } from "@/lib/syncServer";
import { parseSyncCode } from "@/lib/syncCode";

const MAX_MATES = 12;
const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const number = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const memberOf = (request: Request) => {
  const me = parseSyncCode(request.headers.get("x-member") ?? "");
  return me && sha(me);
};

/** What a friend needs to start the same goal; the reason stays private. */
function parseGoal(value: unknown) {
  const goal = value as { title?: unknown; year?: unknown; metric?: { start?: unknown; target?: unknown; unit?: unknown } } | null;
  const title = text(goal?.title, 120);
  if (!title || !Number.isInteger(goal!.year)) return null;
  const metric = goal!.metric;
  if (!metric) return { title, year: goal!.year };
  const unit = text(metric.unit, 12);
  return number(metric.start) && number(metric.target) && metric.start !== metric.target && unit ? { title, year: goal!.year, metric: { start: metric.start, target: metric.target, unit } } : null;
}

/** The shared goal and everyone's progress, for whoever holds the invitation. */
export async function GET(request: Request) {
  const member = memberOf(request);
  return withRow(request, async (sql, share) => {
    const [row] = await sql`select goal from goal_share where id = ${share}`;
    if (!row) return reply({ error: "Không thấy lời mời này." }, 404);
    const mates = await sql`select name, percent, label, member from goal_mate where share = ${share} order by percent desc, updated_at`;
    return reply({ goal: JSON.parse(row.goal), mates: mates.map(({ member: id, ...mate }) => ({ ...mate, me: id === member })) });
  });
}

/** Saves the sender's own row. The first one also creates the shared goal. */
export async function PUT(request: Request) {
  const member = memberOf(request);
  const body = await request.json().catch(() => null) as { goal?: unknown; name?: unknown; percent?: unknown; label?: unknown } | null;
  const [name, label, goal, percent] = [text(body?.name, 30), text(body?.label, 40), parseGoal(body?.goal), body?.percent];
  if (!member || !name || !label || !goal || !Number.isInteger(percent) || (percent as number) < 0 || (percent as number) > 100) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  return withRow(request, async (sql, share) => {
    const [known] = await sql`select 1 from goal_share where id = ${share}`;
    if (!known) {
      const busy = await tooManyNew(sql, request);
      if (busy) return busy;
      await sql`insert into goal_share (id, goal) values (${share}, ${JSON.stringify(goal)}) on conflict (id) do nothing`;
    }
    const [row] = await sql`insert into goal_mate (share, member, name, percent, label)
      select ${share}::text, ${member}::text, ${name}::text, ${percent}::int, ${label}::text
      where exists (select 1 from goal_mate where share = ${share} and member = ${member}) or (select count(*) from goal_mate where share = ${share}) < ${MAX_MATES}::int
      on conflict (share, member) do update set name = excluded.name, percent = excluded.percent, label = excluded.label, updated_at = now() returning member`;
    return row ? reply({ ok: true }) : reply({ error: `Mục tiêu này đã đủ ${MAX_MATES} người.` }, 409);
  });
}

/** Leaves; the last one out removes the shared goal. */
export async function DELETE(request: Request) {
  const member = memberOf(request);
  if (!member) return reply({ error: "Mã không đúng." }, 401);
  return withRow(request, async (sql, share) => {
    await sql`delete from goal_mate where share = ${share} and member = ${member}`;
    await sql`delete from goal_share where id = ${share} and not exists (select 1 from goal_mate where share = ${share})`;
    return reply({ ok: true });
  });
}
