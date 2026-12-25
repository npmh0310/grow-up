import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { parseSyncCode } from "./syncCode";

export type Sql = ReturnType<typeof neon<false, false>>;
let ready: Promise<unknown> | null = null;

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

// shortcut: tables created on first use; add migrations when a table has to change.
async function createTables(sql: Sql) {
  await sql`create table if not exists sync_state (
    id text primary key, version integer not null, state text not null, updated_at timestamptz not null default now())`;
  await sql`create table if not exists sync_photo (
    owner text not null, id text not null, data text not null, gone_at timestamptz, primary key (owner, id))`;
  await sql`create table if not exists sync_health (
    owner text not null, day text not null, steps real, km real, updated_at timestamptz not null default now(), primary key (owner, day))`;
  await sql`create table if not exists ai_use (
    owner text not null, day text not null, count integer not null, primary key (owner, day))`;
  await sql`create table if not exists goal_share (
    id text primary key, goal text not null, created_at timestamptz not null default now())`;
  await sql`create table if not exists goal_mate (
    share text not null, member text not null, name text not null, percent integer not null, label text not null,
    updated_at timestamptz not null default now(), primary key (share, member))`;
  await sql`create table if not exists feedback (
    id serial primary key, message text not null, page text, user_agent text, created_at timestamptz not null default now())`;
  await sql`alter table feedback add column if not exists done_at timestamptz`;
  await sql`create table if not exists account (id text primary key, owner text not null, code text not null, created_at timestamptz not null default now())`;
  await sql`create table if not exists api_use (id text primary key, count integer not null, until timestamptz not null)`;
  await sql`delete from api_use where until < now()`;
}

export const sha = (text: string) => createHash("sha256").update(text).digest("hex");
/** The code the phone's Shortcut uses. It can only add numbers, and the sync code cannot be worked out from it. */
export const senderOf = (id: string) => sha(`gui-so:${id}`).slice(0, 32);

const TOO_MANY = "Bạn thao tác nhanh quá, chờ một chút rồi thử lại nhé.";
/** Counts one call of `what` from this address; an answer means it went over `max` within `seconds`. Addresses are stored hashed. */
export async function tooMany(sql: Sql, request: Request, what: string, max: number, seconds: number) {
  const from = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  const id = sha(`${what}:${Math.floor(Date.now() / 1000 / seconds)}:${from}`);
  const [use] = await sql`insert into api_use (id, count, until) values (${id}, 1, now() + ${seconds}::int * interval '1 second')
    on conflict (id) do update set count = api_use.count + 1 returning count`;
  return use.count > max ? reply({ error: TOO_MANY }, 429) : null;
}
/** Codes, invitations and messages one address may create in an hour. */
export const tooManyNew = (sql: Sql, request: Request) => tooMany(sql, request, "moi", 30, 3600);

/** Runs `work` for the row of the request's code. Only a hash of the code is stored. */
export async function withRow(request: Request, work: (sql: Sql, id: string) => Promise<Response>) {
  const code = parseSyncCode(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  if (!code) return reply({ error: "Mã không đúng." }, 401);
  return withDb(request, (sql) => work(sql, sha(code)));
}

/** The database with its tables in place; throws when it cannot be reached. */
export async function database() {
  const sql = neon(process.env.DATABASE_URL!);
  ready ??= createTables(sql);
  try { await ready; } catch (error) { ready = null; throw error; }
  return sql;
}

export async function withDb(request: Request, work: (sql: Sql) => Promise<Response>, failed = "Chưa đồng bộ được, thử lại sau nhé.") {
  if (!process.env.DATABASE_URL) return reply({ error: "Chưa nối cơ sở dữ liệu." }, 503);
  try {
    const sql = await database();
    return await tooMany(sql, request, "goi", 300, 60) ?? await work(sql);
  } catch (error) {
    ready = null;
    console.error("database request failed", error);
    return reply({ error: failed }, 500);
  }
}
