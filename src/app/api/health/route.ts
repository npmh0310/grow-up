import { reply, senderOf, withRow } from "@/lib/syncServer";

/** What the phone sent lately, and the code its Shortcut uses. */
export async function GET(request: Request) {
  return withRow(request, async (sql, id) => {
    const days = await sql`select day, steps, km, to_char(updated_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US') as at
      from sync_health where owner = ${id} order by day desc limit 60`;
    return reply({ sender: senderOf(id), days });
  });
}
