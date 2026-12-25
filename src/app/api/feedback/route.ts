import { bodyOf } from "@/lib/input";
import { parseFeedback } from "@/lib/feedback";
import { reply, tooManyMessages, withDb } from "@/lib/syncServer";

/** Stores friends' feedback in Neon Postgres (DATABASE_URL, set by the Vercel Neon integration). */
export async function POST(request: Request) {
  const parsed = parseFeedback(await bodyOf(request));
  if ("error" in parsed) return reply(parsed, 400);
  return withDb(request, async (sql) => {
    const busy = await tooManyMessages(sql, request);
    if (busy) return busy;
    await sql`insert into feedback (message, page, user_agent)
      values (${parsed.message}, ${parsed.page}, ${request.headers.get("user-agent")?.slice(0, 300) ?? null})`;
    return reply({ ok: true }, 201);
  }, "Chưa gửi được, thử lại sau nhé.");
}
