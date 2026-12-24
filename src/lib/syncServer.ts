import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { parseSyncCode } from "./syncCode";

export type Sql = ReturnType<typeof neon<false, false>>;
let ready: Promise<unknown> | null = null;

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

// shortcut: tables created on first use, and anyone can create rows; add a rate limit before sharing the app widely.
async function createTables(sql: Sql) {
  await sql`create table if not exists sync_state (
    id text primary key, version integer not null, state text not null, updated_at timestamptz not null default now())`;
  await sql`create table if not exists sync_photo (
    owner text not null, id text not null, data text not null, gone_at timestamptz, primary key (owner, id))`;
  await sql`create table if not exists sync_health (
    owner text not null, day text not null, steps real, km real, updated_at timestamptz not null default now(), primary key (owner, day))`;
  await sql`create table if not exists ai_use (
    owner text not null, day text not null, count integer not null, primary key (owner, day))`;
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
/** The code the phone's Shortcut uses. It can only add numbers, and the sync code cannot be worked out from it. */
export const senderOf = (id: string) => sha(`gui-so:${id}`).slice(0, 32);

/** Runs `work` for the row of the request's code. Only a hash of the code is stored. */
export async function withRow(request: Request, work: (sql: Sql, id: string) => Promise<Response>) {
  const code = parseSyncCode(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  if (!code) return reply({ error: "Mã không đúng." }, 401);
  return withDb((sql) => work(sql, sha(code)));
}

export async function withDb(work: (sql: Sql) => Promise<Response>) {
  const url = process.env.DATABASE_URL;
  if (!url) return reply({ error: "Chưa nối cơ sở dữ liệu." }, 503);
  const sql = neon(url);
  ready ??= createTables(sql);
  try {
    await ready;
    return await work(sql);
  } catch (error) {
    ready = null;
    console.error("sync failed", error);
    return reply({ error: "Chưa đồng bộ được, thử lại sau nhé." }, 500);
  }
}
