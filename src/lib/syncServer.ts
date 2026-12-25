import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { parseSyncCode } from "./syncCode";

export type Sql = ReturnType<typeof neon<false, false>>;

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export const sha = (text: string) => createHash("sha256").update(text).digest("hex");
/** The code the phone's Shortcut uses. It can only add numbers, and the sync code cannot be worked out from it. */
export const senderOf = (id: string) => sha(`gui-so:${id}`).slice(0, 32);

const TOO_MANY = "Bạn thao tác nhanh quá, chờ một chút rồi thử lại nhé.";
const addressOf = (request: Request) => request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
/** Counts one call for each key; an answer means one of them went over its limit within `seconds`. Keys are stored hashed. */
async function tooMany(sql: Sql, seconds: number, limits: [key: string, max: number][]) {
  const turn = Math.floor(Date.now() / 1000 / seconds), ids = limits.map(([key]) => sha(`${key}:${turn}`));
  const used = await sql`insert into api_use (id, count, until) select unnest(${ids}::text[]), 1, now() + ${seconds}::int * interval '1 second'
    on conflict (id) do update set count = api_use.count + 1 returning id, count`;
  // Now and then, so old counts do not pile up.
  if (Math.random() < 0.01) await sql`delete from api_use where until < now()`;
  return limits.some(([, max], i) => used.find((use) => use.id === ids[i])?.count > max) ? reply({ error: TOO_MANY }, 429) : null;
}
/** Codes and invitations one address may create in an hour; a whole class can share one address. */
export const tooManyNew = (sql: Sql, request: Request) => tooMany(sql, 3600, [[`moi:${addressOf(request)}`, 300]]);
export const tooManyMessages = (sql: Sql, request: Request) => tooMany(sql, 3600, [[`gop-y:${addressOf(request)}`, 30]]);

/** For things one person does by hand; `what` names both. */
export const tooManyTries = (sql: Sql, what: string, max: number) => tooMany(sql, 3600, [[what, max]]);

/** Runs `work` for the row of the request's code. Only a hash of the code is stored. */
export async function withRow(request: Request, work: (sql: Sql, id: string) => Promise<Response>) {
  const code = parseSyncCode(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  if (!code) return reply({ error: "Mã không đúng." }, 401);
  return withDb(request, (sql) => work(sql, sha(code)), undefined, sha(code));
}

/** Runs `work` for the account behind the request's sync code. Being found and showing photos need one; everything else in the app does not. */
export function withAccount(request: Request, work: (sql: Sql, me: string) => Promise<Response>) {
  return withRow(request, async (sql, owner) => {
    const [account] = await sql`select id from account where owner = ${owner} order by created_at, id limit 1`;
    return account ? work(sql, account.id) : reply({ error: "Bạn đăng nhập trước nhé." }, 403);
  });
}

/** The tables come from db/*.sql, which scripts/migrate.mjs applies when a new version is deployed. */
export const database = () => neon(process.env.DATABASE_URL!);

/** `who` is counted by itself, so people behind one address do not use up each other's turns. */
export async function withDb(request: Request, work: (sql: Sql) => Promise<Response>, failed = "Chưa đồng bộ được, thử lại sau nhé.", who?: string) {
  if (!process.env.DATABASE_URL) return reply({ error: "Chưa nối cơ sở dữ liệu." }, 503);
  try {
    const sql = database();
    const limits: [string, number][] = [[`mang:${addressOf(request)}`, 3000]];
    if (who) limits.unshift([`ma:${who}`, 300]);
    return await tooMany(sql, 60, limits) ?? await work(sql);
  } catch (error) {
    console.error("database request failed", error);
    return reply({ error: failed }, 500);
  }
}
