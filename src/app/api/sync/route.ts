import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { parseSyncCode } from "@/lib/syncCode";
import { parseState } from "@/store/storage";

const MAX_LENGTH = 1_000_000;
let ready: Promise<unknown> | null = null;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Runs `work` for the row of the request's code. Only a hash of the code is stored. */
async function withRow(request: Request, work: (sql: ReturnType<typeof neon<false, false>>, id: string) => Promise<Response>) {
  const url = process.env.DATABASE_URL;
  if (!url) return reply({ error: "Chưa nối cơ sở dữ liệu." }, 503);
  const code = parseSyncCode(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  if (!code) return reply({ error: "Mã không đúng." }, 401);
  const sql = neon(url);
  // shortcut: table created on first use, and anyone can create rows; add a rate limit before sharing the app widely.
  ready ??= sql`create table if not exists sync_state (
    id text primary key, version integer not null, state text not null, updated_at timestamptz not null default now())`;
  try {
    await ready;
    return await work(sql, createHash("sha256").update(code).digest("hex"));
  } catch (error) {
    ready = null;
    console.error("sync failed", error);
    return reply({ error: "Chưa đồng bộ được, thử lại sau nhé." }, 500);
  }
}

async function current(sql: ReturnType<typeof neon<false, false>>, id: string, status: number) {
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
    const [row] = version === 0
      ? await sql`insert into sync_state (id, version, state) values (${id}, 1, ${text}) on conflict (id) do nothing returning version`
      : await sql`update sync_state set version = version + 1, state = ${text}, updated_at = now() where id = ${id} and version = ${version} returning version`;
    return row ? reply({ version: row.version }) : current(sql, id, 409);
  });
}
