import { neon } from "@neondatabase/serverless";
import { parseFeedback } from "@/lib/feedback";

let ready: Promise<unknown> | null = null;

/** Stores friends' feedback in Neon Postgres (DATABASE_URL, set by the Vercel Neon integration). */
export async function POST(request: Request) {
  const url = process.env.DATABASE_URL;
  if (!url) return Response.json({ error: "Chưa nối cơ sở dữ liệu." }, { status: 503 });

  const parsed = parseFeedback(await request.json().catch(() => null));
  if ("error" in parsed) return Response.json(parsed, { status: 400 });

  const sql = neon(url);
  // shortcut: table created on first write instead of a migration tool; add migrations when there is a second table.
  ready ??= sql`create table if not exists feedback (
    id serial primary key, message text not null, page text, user_agent text, created_at timestamptz not null default now())`;
  try {
    await ready;
    await sql`insert into feedback (message, page, user_agent)
      values (${parsed.message}, ${parsed.page}, ${request.headers.get("user-agent")?.slice(0, 300) ?? null})`;
  } catch (error) {
    ready = null;
    console.error("feedback insert failed", error);
    return Response.json({ error: "Chưa gửi được, thử lại sau nhé." }, { status: 500 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
