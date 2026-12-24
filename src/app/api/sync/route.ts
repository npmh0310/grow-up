import { reply, tooManyNew, withRow, type Sql } from "@/lib/syncServer";
import { photosOf } from "@/store/model";
import { parseState } from "@/store/storage";

const MAX_LENGTH = 1_000_000;

async function current(sql: Sql, id: string, status: number) {
  const [row] = await sql`select version, state from sync_state where id = ${id}`;
  return row ? reply({ version: row.version, state: JSON.parse(row.state) }, status) : reply({ error: "Không thấy mã này." }, 404);
}

export async function GET(request: Request) {
  return withRow(request, (sql, id) => current(sql, id, 200));
}

/** Saves only on top of the version the device last saw; otherwise answers 409 with the newer copy to merge. */
export async function PUT(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_LENGTH) return reply({ error: "Dữ liệu quá lớn để đồng bộ." }, 413);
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
