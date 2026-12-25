import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { neonConfig } from "@neondatabase/serverless";

const db = await PGlite.create();
for (const file of readdirSync("db").sort()) await db.exec(readFileSync(`db/${file}`, "utf8"));
const asText = new Proxy({}, { get: () => (value: unknown) => value, has: () => true });
type Statement = { query: string; params?: unknown[] };

/** Runs plain SQL to set up or look at the tables. */
export const rows = async (text: string, params: unknown[] = []) => (await db.query(text, params)).rows as Record<string, unknown>[];
/** Statements the routes sent since the last reset. */
export const sent: string[] = [];

/** Neon's HTTP endpoint on a Postgres in memory, so the real driver and the real SQL run. */
neonConfig.fetchFunction = async (_: string, init: RequestInit) => {
  const body = JSON.parse(String(init.body)) as Statement & { queries?: Statement[] };
  const run = async (on: Pick<PGlite, "query">, { query, params }: Statement) => {
    sent.push(query);
    const done = await on.query(query, params, { rowMode: "array", parsers: asText });
    return { command: "", rowCount: done.affectedRows, rows: done.rows, fields: done.fields };
  };
  try {
    return Response.json(body.queries
      ? { results: await db.transaction(async (on) => { const all = []; for (const one of body.queries!) all.push(await run(on as unknown as PGlite, one)); return all; }) }
      : await run(db, body));
  } catch (error) { return Response.json({ message: (error as Error).message }, { status: 400 }); }
};
