import { bodyOf } from "@/lib/input";
import { lock } from "@/lib/googleLogin";
import { parseSyncCode } from "@/lib/syncCode";
import { reply, sha, tooManyNew, withRow, type Sql } from "@/lib/syncServer";
import { photosOf } from "@/store/model";
import { MAX_SYNC_LENGTH, parseState } from "@/store/storage";

/** Without `state` when the device already has this version. */
async function current(sql: Sql, id: string, status: number, has = 0) {
  const [row] = await sql`select version, case when version <> ${has}::int then state end as state from sync_state where id = ${id}`;
  return row ? reply({ version: row.version, state: row.state ? JSON.parse(row.state) : undefined }, status) : reply({ error: "Không thấy mã này." }, 404);
}

export async function GET(request: Request) {
  const has = Number(request.headers.get("x-version"));
  return withRow(request, (sql, id) => current(sql, id, 200, Number.isInteger(has) && has > 0 && has < 2 ** 31 ? has : 0));
}

/** Saves only on top of the version the device last saw; otherwise answers 409 with the newer copy to merge. */
export async function PUT(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_SYNC_LENGTH) return reply({ error: "Dữ liệu quá lớn để đồng bộ." }, 413);
  let body: { version?: unknown; state?: unknown } | null = null;
  try { body = JSON.parse(raw); } catch { /* answered below */ }
  const version = body?.version;
  const state = parseState(JSON.stringify(body?.state ?? null));
  if (!state || typeof version !== "number" || !Number.isInteger(version) || version < 0) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  const text = JSON.stringify(state);
  return withRow(request, async (sql, id) => {
    const busy = version === 0 && await tooManyNew(sql, request);
    if (busy) return busy;
    const [row] = version === 0
      ? await sql`insert into sync_state (id, version, state) values (${id}, 1, ${text}) on conflict (id) do nothing returning version`
      : await sql`update sync_state set version = version + 1, state = ${text}, updated_at = now() where id = ${id} and version = ${version} returning version`;
    if (!row) return current(sql, id, 409);
    // Photos no longer in the data stay a week, so undo on any device still finds them.
    const used = photosOf(state);
    await sql`update sync_photo set gone_at = case when id = any(${used}::text[]) then null else now() end
      where owner = ${id} and (gone_at is null) <> (id = any(${used}::text[]))`;
    await sql`delete from sync_photo where owner = ${id} and gone_at < now() - interval '7 days'`;
    return reply({ version: row.version });
  });
}

/** Moves everything to the code in the body, account included. The old code opens nothing afterwards. */
export async function POST(request: Request) {
  const next = parseSyncCode(String((await bodyOf(request))?.code ?? ""));
  if (!next) return reply({ error: "Mã không đúng." }, 400);
  return withRow(request, async (sql, id) => {
    const busy = await tooManyNew(sql, request);
    if (busy) return busy;
    const to = sha(next);
    const accounts = await sql`select id from account where owner = ${id}`;
    // A code already in use breaks the primary key, and then nothing moves.
    const [moved] = await sql.transaction([
      sql`update sync_state set id = ${to} where id = ${id} returning id`,
      sql`update sync_photo set owner = ${to} where owner = ${id}`,
      sql`update sync_health set owner = ${to} where owner = ${id}`,
      sql`update ai_use set owner = ${to} where owner = ${id}`,
      ...accounts.map((account) => sql`update account set owner = ${to}, code = ${lock(next, account.id)} where id = ${account.id}`),
    ]);
    return moved.length ? reply({ ok: true }) : reply({ error: "Không thấy mã này." }, 404);
  });
}
