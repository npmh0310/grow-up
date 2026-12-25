// Applies the files in db/ that this database does not have yet, in order. Runs before each production build on Vercel;
// for another database: DATABASE_URL=... npm run migrate. The version still online keeps running meanwhile, so only add, never rename or drop.
import { readdir, readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

// Previews share the production database: an unfinished branch must not change it.
if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
  console.log("Not production: database left as it is.");
  process.exit();
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
const sql = neon(process.env.DATABASE_URL);
const folder = new URL("../db/", import.meta.url);

await sql`create table if not exists migration (name text primary key, applied_at timestamptz not null default now())`;
const applied = new Set((await sql`select name from migration`).map((row) => row.name));
for (const name of (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort()) {
  if (applied.has(name)) continue;
  const statements = (await readFile(new URL(name, folder), "utf8")).split(/;\s*$/m).filter((text) => text.trim());
  // All of a file or nothing; two builds at once wait for each other.
  await sql.transaction([sql`select pg_advisory_xact_lock(7201)`, ...statements.map((text) => sql.query(text)), sql`insert into migration (name) values (${name}) on conflict do nothing`]);
  console.log(`Applied ${name}`);
}
